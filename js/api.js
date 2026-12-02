/* api.js — Klien REST ke Google Apps Script: POST text/plain (bebas CORS preflight), cache SWR berlapis
   (memori + localStorage), deduplikasi permintaan kembar, penggabung (batch) otomatis, coba-ulang adaptif,
   dan unggah berkas per potongan (chunk) yang bisa dilanjutkan saat sinyal putus. */
(function () {
  'use strict';
  var CFG = window.SIPIJAR_CONFIG || {};
  var KUNCI_SESI = 'sipijar_sesi', AWALAN = 'sipijar_c_';
  var sesi = {}; try { sesi = JSON.parse(localStorage.getItem(KUNCI_SESI) || '{}'); } catch (e) { sesi = {}; }
  var mem = {}, inflight = {}, antre = [], timerAntre = null, epoch = 0;
  // Data sensitif (nilai internal, hasil evaluasi, rekap) hanya di memori, tidak ditulis ke localStorage
  var HANYA_MEMORI = /^(tugas\.(pengumpulan|rekap)|evaluasi\.hasil|laporan|survei\.hasil|pengaturan|log\.|backup|migrasi|berkas|absensi\.kode|sistem|peserta\.list|pengguna\.list|wi\.penilaian|koreksi)/;

  function urlValid() { return !!CFG.GAS_URL && /^https?:\/\//.test(CFG.GAS_URL) && CFG.GAS_URL.indexOf('TEMPEL_') < 0; }
  function tidur(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function Galat(pesan, kode) { var e = new Error(pesan); e.pesan = pesan; e.kode = kode || 'GAGAL'; return e; }

  function simpanSesi(o) { sesi = o || {}; try { if (o) localStorage.setItem(KUNCI_SESI, JSON.stringify(o)); else localStorage.removeItem(KUNCI_SESI); } catch (e) { } }
  function lingkup() { return sesi.user ? String(sesi.user.id) : 'anon'; }
  function kunci(action, data) { return action + '|' + JSON.stringify(data || {}); }
  function ambilCache(k) {
    if (mem[k]) return mem[k];
    try { var s = localStorage.getItem(AWALAN + lingkup() + '|' + k); if (s) { mem[k] = JSON.parse(s); return mem[k]; } } catch (e) { }
    return null;
  }
  function taruhCache(k, d) {
    var o = { t: Date.now(), d: d }; mem[k] = o;
    if (HANYA_MEMORI.test(k)) return;
    try { localStorage.setItem(AWALAN + lingkup() + '|' + k, JSON.stringify(o)); }
    catch (e) { bersihkanCache(true); try { localStorage.setItem(AWALAN + lingkup() + '|' + k, JSON.stringify(o)); } catch (e2) { } }
  }
  function bersihkanCache(semuaLokal, awalan) {
    Object.keys(mem).forEach(function (k) { if (!awalan || k.indexOf(awalan) === 0) delete mem[k]; });
    try {
      var hapus = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(AWALAN) === 0 && (semuaLokal || !awalan || k.indexOf(AWALAN + lingkup() + '|' + awalan) === 0)) hapus.push(k); }
      hapus.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { }
  }

  /* ---------- Kirim satu HTTP request ke GAS */
  function kirim(body, ms) {
    if (!urlValid()) return Promise.reject(Galat('Alamat server (GAS_URL) belum diisi di js/config.js.', 'KONFIG'));
    var ctrl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms || 45000);
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        clearTimeout(t);
        try { return JSON.parse(txt); } catch (e) { throw Galat('Server membalas tidak valid. Periksa deployment (akses: Siapa saja).', 'JARINGAN'); }
      }, function (e) { clearTimeout(t); throw Galat(navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Gagal terhubung ke server. Periksa koneksi Anda.', 'JARINGAN'); });
  }
  function tanganiGalatSesi(e) {
    if (e.kode === 'SESI' && window.App && App.sesiHabis) App.sesiHabis(e.pesan);
    if (e.kode === 'WAJIB_GANTI' && window.App && App.wajibGanti) App.wajibGanti();
  }
  /** Panggil satu action dengan coba-ulang. opts.ulang: jumlah coba ulang untuk galat jaringan/sibuk. */
  function panggil(action, data, opts) {
    opts = opts || {};
    var coba = 0, maks = opts.ulang === undefined ? 2 : opts.ulang;
    var jalan = function () {
      return kirim({ action: action, token: sesi.token, data: data || {} }, opts.ms).then(function (res) {
        if (res.success) { if (res.data && res.data.token && action !== 'auth.login') perbaruiToken(res.data.token); return res.data; }
        var e = Galat(res.message || 'Terjadi kesalahan.', res.code);
        if (res.code === 'SIBUK' && coba < Math.max(maks, 2)) throw e;
        e.final = true; throw e;
      }).catch(function (e) {
        if (!e.final && coba < (e.kode === 'SIBUK' ? Math.max(maks, 2) : maks) && (e.kode === 'JARINGAN' || e.kode === 'SIBUK')) {
          coba++; return tidur(500 * Math.pow(2.2, coba) + Math.random() * 400).then(jalan);
        }
        tanganiGalatSesi(e); throw e;
      });
    };
    return jalan();
  }
  function perbaruiToken(t) { if (t && sesi.token !== t) { sesi.token = t; simpanSesi(sesi); } }

  /* ---------- Penggabung baca: panggilan dalam satu "tick" dikirim sebagai satu request batch */
  function siramAntre() {
    timerAntre = null;
    var q = antre.splice(0, 15);
    if (antre.length) timerAntre = setTimeout(siramAntre, 0);
    if (!q.length) return;
    if (q.length === 1) { var x = q[0]; panggil(x.action, x.data, { ulang: 2 }).then(x.ok, x.gagal); return; }
    var coba = 0;
    var jalan = function () {
      kirim({ action: 'batch', token: sesi.token, calls: q.map(function (x) { return { action: x.action, data: x.data }; }) }).then(function (res) {
        if (!res.success) { var e = Galat(res.message, res.code); tanganiGalatSesi(e); q.forEach(function (x) { x.gagal(e); }); return; }
        res.results.forEach(function (r, i) {
          if (r.success) q[i].ok(r.data);
          else { var e2 = Galat(r.message, r.code); tanganiGalatSesi(e2); q[i].gagal(e2); }
        });
      }, function (e) {
        if (coba < 2) { coba++; setTimeout(jalan, 600 * coba + Math.random() * 400); }
        else q.forEach(function (x) { x.gagal(e); });
      });
    };
    jalan();
  }
  /** Baca data (boleh di-cache). Permintaan identik yang sedang berjalan ditumpangi (dedupe). */
  function baca(action, data) {
    var k = epoch + '|' + kunci(action, data);
    if (inflight[k]) return inflight[k];
    var p = new Promise(function (ok, gagal) {
      antre.push({ action: action, data: data || {}, ok: ok, gagal: gagal });
      if (!timerAntre) timerAntre = setTimeout(siramAntre, 0);
    }).then(function (d) { taruhCache(kunci(action, data), d); return d; });
    inflight[k] = p;
    p.then(function () { delete inflight[k]; }, function () { delete inflight[k]; });
    return p;
  }
  /** Stale-While-Revalidate: tampilkan cache seketika, lalu segarkan di latar & panggil cb lagi bila berubah. */
  function muat(action, data, cb, opts) {
    opts = opts || {};
    var k = kunci(action, data), c = ambilCache(k);
    if (c) cb(c.d, { cache: true, umur: Date.now() - c.t });
    if (c && !opts.paksa && Date.now() - c.t < (opts.ttl === undefined ? 8000 : opts.ttl)) return Promise.resolve(c.d);
    return baca(action, data).then(function (d) {
      if (!c || JSON.stringify(c.d) !== JSON.stringify(d)) cb(d, { cache: false });
      return d;
    }, function (e) { if (!c) throw e; if (window.UI && e.kode !== 'SESI') UI.toast('Data belum tersegarkan: ' + e.pesan, 'warn'); return c.d; });
  }
  function intip(action, data) { var c = ambilCache(kunci(action, data)); return c ? c.d : undefined; }
  /** Tulis data. opts.hapus: awalan cache yang dibatalkan. opts.idem: aman diulang saat jaringan putus. */
  function tulis(action, data, opts) {
    opts = opts || {};
    epoch++;
    return panggil(action, data, { ulang: opts.idem ? 3 : 0, ms: opts.ms }).then(function (d) {
      (opts.hapus || []).forEach(function (a) { bersihkanCache(false, a); });
      return d;
    });
  }

  /* ---------- Unggah per potongan (resumable) */
  function keB64(blob) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { gagal(Galat('Berkas tidak dapat dibaca.', 'BERKAS')); };
      r.readAsDataURL(blob);
    });
  }
  function tungguOnline() { return navigator.onLine === false ? new Promise(function (ok) { window.addEventListener('online', function f() { window.removeEventListener('online', f); ok(); }); }) : Promise.resolve(); }
  /** onProg({persen, status: 'unggah'|'sambung'|'selesai', percobaan}) */
  function unggah(file, tujuan, ref, onProg) {
    onProg = onProg || function () { };
    return tulis('upload.mulai', { tujuan: tujuan, ref: ref || {}, nama: file.name, mime: file.type || 'application/octet-stream', ukuran: file.size }, { idem: true }).then(function (m) {
      var off = 0, gagal = 0, t0 = Date.now();
      var langkah = function () {
        var akhir = Math.min(off + m.chunk, file.size);
        return keB64(file.slice(off, akhir)).then(function (b64) {
          return panggil('upload.potong', { uploadId: m.uploadId, offset: off, data: b64 }, { ulang: 0, ms: 120000 });
        }).then(function (r) {
          gagal = 0; off = r.diterima;
          var kbps = off / Math.max(1, (Date.now() - t0) / 1000) / 1024;
          onProg({ persen: Math.round(off / file.size * 100), status: r.selesai ? 'selesai' : 'unggah', kbps: kbps });
          if (r.selesai) return r.hasil;
          return langkah();
        }, function (e) {
          if (['UPLOAD_HABIS', 'VALIDASI', 'AKSES', 'DITOLAK', 'SESI'].indexOf(e.kode) > -1 || ++gagal > 10) throw e;
          onProg({ persen: Math.round(off / file.size * 100), status: 'sambung', percobaan: gagal });
          return tungguOnline().then(function () { return tidur(Math.min(1000 * Math.pow(1.8, gagal), 15000)); })
            .then(function () { return panggil('upload.status', { uploadId: m.uploadId }, { ulang: 2 }); })
            .then(function (st) { if (st.selesai) return st.hasil; off = st.diterima; return langkah(); }, function () { return langkah(); });
        });
      };
      return langkah();
    });
  }
  /** Unduh berkas lewat server (cek hak akses) → Blob. */
  function unduh(idFile) {
    return panggil('berkas.unduh', { id_file: idFile }, { ulang: 1, ms: 90000 }).then(function (d) {
      var bin = atob(d.data), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return { nama: d.nama, mime: d.mime, blob: new Blob([arr], { type: d.mime }) };
    });
  }
  function publik(action, data) { return kirim({ action: action, data: data || {} }).then(function (r) { if (!r.success) throw Galat(r.message, r.code); return r.data; }); }

  window.API = {
    get sesi() { return sesi; }, simpanSesi: simpanSesi, urlValid: urlValid, url: function () { return CFG.GAS_URL; },
    panggil: panggil, baca: baca, muat: muat, intip: intip, tulis: tulis, unggah: unggah, unduh: unduh, publik: publik,
    bersihkanCache: bersihkanCache, Galat: Galat
  };
})();
