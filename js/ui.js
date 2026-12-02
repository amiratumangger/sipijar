/* ui.js — Komponen antarmuka: format tanggal, lencana, toast, modal, formulir, tabel (cari/filter/halaman/ekspor),
   grafik SVG (garis & batang), kalender, unggah, XLSX tulis/baca, cetak PDF. Tanpa pustaka luar. */
(function () {
  'use strict';
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n, cls) { return '<span class="ms' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + n + '</span>'; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pecah(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); return m ? { y: +m[1], m: +m[2], d: +m[3], H: m[4], M: m[5] } : null; }
  function tgl(s, pendek) { var p = pecah(s); if (!p) return s || '-'; return p.d + ' ' + (pendek ? BLN : BULAN)[p.m - 1] + ' ' + p.y; }
  function hariNama(s) { var p = pecah(s); if (!p) return ''; return HARI[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()]; }
  function tglHari(s) { return hariNama(s) + ', ' + tgl(s); }
  function waktu(s) { var p = pecah(s); if (!p) return s || '-'; return tgl(s, true) + (p.H ? ', ' + p.H + ':' + p.M : ''); }
  function hariIni() { return wita().slice(0, 10); }
  /** Waktu sekarang di WITA sebagai 'YYYY-MM-DD HH:MM' (memakai selisih jam server bila ada). */
  function wita(ms) {
    var d = new Date((ms || Date.now()) + (UI.selisihServer || 0) + 8 * 3600e3);
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
  function tambahHari(s, n) { var p = pecah(s); var d = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return d.toISOString().slice(0, 10); }
  function angka(n, des) { if (n === null || n === undefined || n === '' || isNaN(n)) return '-'; return Number(n).toLocaleString('id-ID', { maximumFractionDigits: des === undefined ? 1 : des }); }
  function ukuran(b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function inisial(n) { return String(n || '?').replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase() || '?'; }

  /* ---------- Lencana status (warna + teks, tidak hanya warna) */
  var STATUS = {
    hadir: ['l-ok', 'Hadir'], izin: ['l-info', 'Izin'], sakit: ['l-ungu', 'Sakit'], alpa: ['l-bahaya', 'Alpa'], belum: ['l-netral', 'Belum'],
    terkumpul: ['l-info', 'Terkumpul'], perlu_revisi: ['l-warn', 'Perlu revisi'], diterima: ['l-ok', 'Diterima'],
    diajukan: ['l-warn', 'Diajukan'], disetujui: ['l-ok', 'Disetujui'], ditolak: ['l-bahaya', 'Ditolak'], menunggu: ['l-warn', 'Menunggu'],
    terbit: ['l-ok', 'Terbit'], draf: ['l-netral', 'Draf'], antre: ['l-info', 'Dalam antrean'], dicabut: ['l-bahaya', 'Dicabut'],
    aktif: ['l-ok', 'Aktif'], nonaktif: ['l-netral', 'Nonaktif'], selesai: ['l-ok', 'Selesai'], arsip: ['l-netral', 'Arsip'],
    buka: ['l-ok', 'Dibuka'], tutup: ['l-netral', 'Ditutup'], tidak: ['l-netral', 'Tanpa absen'], terlambat: ['l-bahaya', 'Terlambat'],
    sinkron: ['l-ok', 'Sinkron (VCR)'], asinkron: ['l-netral', 'Asinkron'], libur: ['l-bahaya', 'Libur'], lainnya: ['l-emas', 'Lainnya'],
    live: ['l-ok', 'Live'], mendatang: ['l-info', 'Mendatang'], tanpa_batas: ['l-netral', 'Tanpa batas waktu']
  };
  function badge(st, label) {
    var m = STATUS[st] || ['l-netral', st || '-'];
    var isi = st === 'live' ? '<span class="titik-live"></span>' : '';
    return '<span class="lencana ' + m[0] + '">' + isi + esc(label || m[1]) + '</span>';
  }

  /* ---------- Toast */
  function toast(pesan, jenis) {
    var w = $('.toast-wadah'); if (!w) { w = document.createElement('div'); w.className = 'toast-wadah'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'ok');
    t.innerHTML = ic(jenis === 'galat' ? 'error' : jenis === 'warn' ? 'warning' : jenis === 'info' ? 'info' : 'check_circle') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'galat' ? 5200 : 3200);
  }
  function galat(e) { toast(e && (e.pesan || e.message) || 'Terjadi kesalahan.', 'galat'); }

  /* ---------- Modal */
  function modal(o) {
    var lat = document.createElement('div'); lat.className = 'modal-latar';
    lat.innerHTML = '<div class="modal ' + (o.lebar || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="modal-kepala"><h3 class="h-md">' + esc(o.judul) + '</h3><button class="ikon-btn" data-tutup aria-label="Tutup">' + ic('close') + '</button></div><div class="modal-isi">' + (o.isi || '') + '</div>' + (o.kaki !== undefined ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
    document.body.appendChild(lat);
    var sebelum = document.activeElement;
    var tutup = function () { lat.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); if (sebelum && sebelum.focus) try { sebelum.focus(); } catch (e) { } };
    var esc_ = function (e) { if (e.key === 'Escape' && !o.wajib) tutup(); };
    document.addEventListener('keydown', esc_);
    lat.addEventListener('mousedown', function (e) { if (e.target === lat && !o.wajib) tutup(); });
    $$('[data-tutup]', lat).forEach(function (b) { b.onclick = tutup; });
    var f = lat.querySelector('input:not([type=hidden]),select,textarea,button.btn'); if (f) setTimeout(function () { try { f.focus(); } catch (e) { } }, 30);
    return { el: lat, tutup: tutup, isi: lat.querySelector('.modal-isi') };
  }
  function konfirmasi(o) {
    return new Promise(function (ok) {
      var m = modal({
        judul: o.judul || 'Konfirmasi', isi: '<p style="margin:0 0 8px">' + (o.html || esc(o.pesan)) + '</p>' + (o.ketik ? '<div class="fld"><label>Ketik <b>' + esc(o.ketik) + '</b> untuk melanjutkan</label><input class="inp" id="ketik-k" autocomplete="off"></div>' : ''),
        kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'merah' : '') + '" id="ya-k">' + esc(o.ya || 'Ya, lanjutkan') + '</button>',
        saatTutup: function () { ok(false); }
      });
      $('#ya-k', m.el).onclick = function () {
        if (o.ketik && $('#ketik-k', m.el).value.trim() !== o.ketik) { toast('Teks konfirmasi tidak sesuai.', 'warn'); return; }
        o.saatTutup = null; m.el.remove(); ok(o.ketik ? $('#ketik-k', m.el).value.trim() : true);
      };
    });
  }

  /* ---------- Formulir dari spesifikasi field */
  function fieldHtml(f, v) {
    v = v === undefined || v === null ? (f.bawaan === undefined ? '' : f.bawaan) : v;
    var id = 'f_' + f.k, req = f.wajib ? ' required' : '', lbl = '<label for="' + id + '">' + esc(f.label) + (f.wajib ? ' <span class="wajib">*</span>' : '') + '</label>';
    var attr = ' id="' + id + '" name="' + f.k + '"' + req + (f.ro ? ' readonly' : '') + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.maks ? ' maxlength="' + f.maks + '"' : '');
    var inner;
    if (f.tipe === 'select') inner = '<select' + attr + '>' + (f.kosong !== false ? '<option value="">' + esc(f.kosong || '— Pilih —') + '</option>' : '') + (f.opsi || []).map(function (o) { o = typeof o === 'object' ? o : { v: o, l: o }; return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v) ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select>';
    else if (f.tipe === 'textarea') inner = '<textarea' + attr + ' rows="' + (f.baris || 4) + '">' + esc(v) + '</textarea>';
    else if (f.tipe === 'cek') return '<div class="fld c' + (f.col || 12) + '"><label class="cek"><input type="checkbox" name="' + f.k + '"' + ((v === true || v === 'ya') ? ' checked' : '') + '> ' + esc(f.label) + '</label>' + (f.bantu ? '<span class="bantu">' + esc(f.bantu) + '</span>' : '') + '</div>';
    else if (f.tipe === 'multi') inner = '<div class="skala" id="' + id + '">' + (f.opsi || []).map(function (o) { var ada = (v || []).map(String).indexOf(String(o.v)) > -1; return '<label><input type="checkbox" name="' + f.k + '" value="' + esc(o.v) + '"' + (ada ? ' checked' : '') + '><span>' + esc(o.l) + '</span></label>'; }).join('') + '</div>';
    else if (f.tipe === 'html') return '<div class="fld c' + (f.col || 12) + '">' + (f.label ? '<span class="lbl-f">' + esc(f.label) + '</span>' : '') + f.html + '</div>';
    else {
      var tipe = { tanggal: 'date', jam: 'time', angka: 'number', email: 'email', sandi: 'password', url: 'url' }[f.tipe] || 'text';
      var val = v;
      inner = '<input type="' + tipe + '"' + attr + ' value="' + esc(val) + '"' + (f.min !== undefined ? ' min="' + f.min + '"' : '') + (f.max !== undefined ? ' max="' + f.max + '"' : '') + (f.tipe === 'angka' ? ' inputmode="decimal"' : '') + (f.ac ? ' autocomplete="' + f.ac + '"' : '') + '>';
    }
    return '<div class="fld c' + (f.col || 12) + '" data-fld="' + f.k + '">' + lbl + inner + (f.bantu ? '<span class="bantu">' + f.bantu + '</span>' : '') + '</div>';
  }
  function formHtml(fields, nilai) { nilai = nilai || {}; return '<form class="form" novalidate>' + fields.map(function (f) { return fieldHtml(f, f.tipe === 'datetime' ? nilai[f.k] : nilai[f.k]); }).join('') + '<div class="galat-form" hidden></div></form>'; }
  function bacaForm(root) {
    var o = {};
    $$('input,select,textarea', root).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') { if (el.getAttribute('value') !== null) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function cekWajib(root) {
    var ok = true;
    $$('[required]', root).forEach(function (el) {
      var fld = el.closest('.fld'), kosong = !String(el.value || '').trim();
      if (fld) { fld.classList.toggle('galat', kosong); var p = fld.querySelector('.pesan-galat'); if (kosong && !p) fld.insertAdjacentHTML('beforeend', '<span class="pesan-galat">Wajib diisi</span>'); if (!kosong && p) p.remove(); }
      if (kosong) ok = false;
    });
    return ok;
  }
  /** Modal formulir dengan tombol simpan + status memuat + pesan galat di dalam modal. */
  function formModal(o) {
    var m = modal({ judul: o.judul, lebar: o.lebar, isi: (o.atas || '') + formHtml(o.fields, o.nilai) + (o.bawah || ''), kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" data-simpan>' + ic(o.ikon || 'save') + esc(o.label || 'Simpan') + '</button>' });
    var form = $('form', m.el), btn = $('[data-simpan]', m.el), boxG = $('.galat-form', m.el);
    if (o.siap) o.siap(m.el, m);
    var kirim = function (e) {
      if (e) e.preventDefault();
      if (!cekWajib(form)) { toast('Lengkapi kolom yang wajib diisi.', 'warn'); return; }
      var data = bacaForm(m.el);
      if (o.ubah) data = o.ubah(data, m.el);
      if (!data) return;
      btn.classList.add('memuat'); var lama = btn.innerHTML; btn.innerHTML = '<span class="putar"></span> Menyimpan…'; boxG.hidden = true;
      Promise.resolve(o.simpan(data, m)).then(function (r) {
        m.tutup(); if (o.pesan !== false) toast(o.pesan || 'Tersimpan.'); if (o.setelah) o.setelah(r, data);
      }, function (err) { btn.classList.remove('memuat'); btn.innerHTML = lama; boxG.hidden = false; boxG.innerHTML = ic('error') + '<span>' + esc(err.pesan || err.message) + '</span>'; });
    };
    form.addEventListener('submit', kirim); btn.onclick = kirim;
    return m;
  }

  /* ---------- Tabel: cari, filter, urut, halaman, ekspor Excel/PDF */
  function tabel(el, cfg) {
    var st = { q: '', f: {}, hal: 1, urut: cfg.urut || null, arah: 1 }, per = cfg.per || 15;
    var data = function () {
      var q = st.q.toLowerCase();
      var r = (cfg.data || []).filter(function (row) {
        for (var k in st.f) if (st.f[k] !== '' && String(typeof cfg.filterNilai === 'function' ? cfg.filterNilai(row, k) : row[k]) !== st.f[k]) return false;
        if (!q) return true;
        return cfg.kolom.some(function (c) { var v = c.teks ? c.teks(row) : row[c.k]; return String(v === undefined ? '' : v).toLowerCase().indexOf(q) > -1; });
      });
      if (st.urut) { var c = cfg.kolom.filter(function (x) { return x.k === st.urut; })[0]; r = r.slice().sort(function (a, b) { var va = c && c.teks ? c.teks(a) : a[st.urut], vb = c && c.teks ? c.teks(b) : b[st.urut]; return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'id', { numeric: true })) * st.arah; }); }
      return r;
    };
    var gambar = function () {
      var rows = data(), n = rows.length, maxH = Math.max(1, Math.ceil(n / per));
      st.hal = Math.min(st.hal, maxH);
      var potong = rows.slice((st.hal - 1) * per, st.hal * per);
      var tb = $('tbody', el);
      tb.innerHTML = potong.length ? potong.map(function (row, i) {
        return '<tr' + (cfg.idBaris ? ' data-id="' + esc(cfg.idBaris(row)) + '"' : '') + '>' + cfg.kolom.map(function (c) { return '<td class="' + (c.cls || '') + '">' + (c.r ? c.r(row, i) : esc(row[c.k])) + '</td>'; }).join('') + '</tr>';
      }).join('') : '<tr><td colspan="' + cfg.kolom.length + '"><div class="kosong">' + ic(cfg.ikonKosong || 'inbox') + esc(cfg.kosong || 'Belum ada data.') + '</div></td></tr>';
      var kaki = $('.tbl-kaki', el);
      kaki.innerHTML = '<span>' + (n ? ((st.hal - 1) * per + 1) + '–' + Math.min(n, st.hal * per) + ' dari ' + n : '0') + ' baris</span>' +
        (maxH > 1 ? '<div class="halaman"><button data-h="' + (st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">‹</button>' + halamanBtn(st.hal, maxH) + '<button data-h="' + (st.hal + 1) + '"' + (st.hal >= maxH ? ' disabled' : '') + ' aria-label="Berikutnya">›</button></div>' : '');
      if (cfg.setelah) cfg.setelah(el, potong);
    };
    var filters = (cfg.filter || []).map(function (f) { return '<select data-filter="' + f.k + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + ': semua</option>' + f.opsi.map(function (o) { o = typeof o === 'object' ? o : { v: o, l: o }; return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') + '</select>'; }).join('');
    el.innerHTML = '<div class="tbl-alat">' + (cfg.cari !== false ? '<div class="cari-tbl">' + ic('search') + '<input type="search" placeholder="' + esc(cfg.ph || 'Cari…') + '" aria-label="Cari di tabel"></div>' : '') + filters +
      '<span style="flex:1"></span>' + (cfg.alat || '') + (cfg.ekspor ? '<button class="btn kecil lunak" data-xlsx>' + ic('table_view') + 'Excel</button><button class="btn kecil lunak" data-pdf>' + ic('picture_as_pdf') + 'PDF</button>' : '') + '</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + cfg.kolom.map(function (c) { return '<th class="' + (c.cls || '') + '"' + (c.k && c.urut !== false ? ' data-urut="' + c.k + '" style="cursor:pointer"' : '') + '>' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table></div><div class="tbl-kaki"></div>';
    var cari = $('.cari-tbl input', el), tunda;
    if (cari) cari.oninput = function () { clearTimeout(tunda); tunda = setTimeout(function () { st.q = cari.value.trim(); st.hal = 1; gambar(); }, 120); };
    $$('[data-filter]', el).forEach(function (s) { s.onchange = function () { st.f[s.dataset.filter] = s.value; st.hal = 1; gambar(); }; });
    $$('[data-urut]', el).forEach(function (th) { th.onclick = function () { if (st.urut === th.dataset.urut) st.arah *= -1; else { st.urut = th.dataset.urut; st.arah = 1; } gambar(); }; });
    $('.tbl-kaki', el).addEventListener('click', function (e) { var b = e.target.closest('[data-h]'); if (b && !b.disabled) { st.hal = +b.dataset.h; gambar(); } });
    var eks = function () { var kol = cfg.ekspor.kolom || cfg.kolom.filter(function (c) { return c.k || c.teks; }).map(function (c) { return { label: c.label, ambil: function (r) { return c.teks ? c.teks(r) : r[c.k]; } }; }); return { kol: kol, rows: data() }; };
    var bx = $('[data-xlsx]', el); if (bx) bx.onclick = function () { var x = eks(); unduhXlsx(cfg.ekspor.nama || 'data', [{ nama: 'Data', rows: [x.kol.map(function (k) { return k.label; })].concat(x.rows.map(function (r) { return x.kol.map(function (k) { return k.ambil(r); }); })) }]); };
    var bp = $('[data-pdf]', el); if (bp) bp.onclick = function () { var x = eks(); cetak(cfg.ekspor.judul || cfg.ekspor.nama || 'Data', '<table><thead><tr>' + x.kol.map(function (k) { return '<th>' + esc(k.label) + '</th>'; }).join('') + '</tr></thead><tbody>' + x.rows.map(function (r) { return '<tr>' + x.kol.map(function (k) { var v = k.ambil(r); return '<td>' + esc(v === null || v === undefined ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>', cfg.ekspor.sub); };
    gambar();
    return { segarkan: function (d) { if (d) cfg.data = d; gambar(); }, data: data };
  }
  function halamanBtn(h, n) {
    var out = [], tambah = function (i) { out.push('<button data-h="' + i + '"' + (i === h ? ' class="aktif" aria-current="page"' : '') + '>' + i + '</button>'); };
    for (var i = 1; i <= n; i++) { if (i === 1 || i === n || Math.abs(i - h) <= 1) tambah(i); else if (out[out.length - 1] !== '<span>…</span>') out.push('<span>…</span>'); }
    return out.join('');
  }

  /* ---------- Grafik garis (2px, penanda ≥8px bercincin, kisi tipis, tooltip crosshair) */
  function grafikGaris(el, o) {
    var W = 640, H = 220, pl = 44, pr = 16, pt = 14, pb = 34, n = o.label.length, min = o.min || 0, max = o.max === undefined ? 100 : o.max;
    if (!n) { el.innerHTML = '<div class="kosong">' + ic('show_chart') + 'Belum ada data untuk grafik.</div>'; return; }
    var x = function (i) { return n === 1 ? (pl + W - pr) / 2 : pl + i * (W - pl - pr) / (n - 1); }, y = function (v) { return pt + (1 - (v - min) / (max - min)) * (H - pt - pb); };
    var grid = [0, .25, .5, .75, 1].map(function (f) { var v = min + f * (max - min); return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E5E8EC" stroke-width="1"/><text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#434653">' + Math.round(v) + (o.sufiks || '') + '</text>'; }).join('');
    var xl = o.label.map(function (l, i) { return (n <= 8 || i % Math.ceil(n / 8) === 0) ? '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#434653">' + esc(l) + '</text>' : ''; }).join('');
    var seri = o.seri.map(function (s) {
      var pts = s.data.map(function (v, i) { return v === null || v === undefined ? null : [x(i), y(v)]; });
      var d = '', mulai = true; pts.forEach(function (p) { if (!p) { mulai = true; return; } d += (mulai ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' '; mulai = false; });
      return '<path d="' + d + '" fill="none" stroke="' + s.warna + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' + pts.map(function (p) { return p ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + s.warna + '" stroke="#fff" stroke-width="2"/>' : ''; }).join('');
    }).join('');
    el.innerHTML = '<div class="lgd" style="margin-bottom:8px">' + o.seri.map(function (s) { return '<span><i style="background:' + s.warna + '"></i>' + esc(s.nama) + '</span>'; }).join('') + '<a href="#" data-tabel-grafik style="margin-left:auto;font-size:12px">Lihat tabel</a></div><div class="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik') + '">' + grid + xl + '<line class="silang" x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" stroke="#C3C6D5" stroke-width="1" visibility="hidden"/>' + seri + '<rect x="' + pl + '" y="0" width="' + (W - pl - pr) + '" height="' + H + '" fill="transparent" class="hit"/></svg><div class="tip" hidden></div></div>';
    var svg = $('svg', el), tip = $('.tip', el), sil = $('.silang', el);
    var gerak = function (e) {
      var r = svg.getBoundingClientRect(), px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, sx = px * W / r.width;
      var i = Math.max(0, Math.min(n - 1, Math.round((sx - pl) / ((W - pl - pr) / Math.max(1, n - 1)))));
      sil.setAttribute('x1', x(i)); sil.setAttribute('x2', x(i)); sil.setAttribute('visibility', 'visible');
      tip.hidden = false; tip.style.left = (x(i) * r.width / W) + 'px'; tip.style.top = (pt * r.height / H + 10) + 'px';
      tip.innerHTML = '<b>' + esc(o.label[i]) + '</b>' + o.seri.map(function (s) { var v = s.data[i]; return '<span><span style="display:flex;gap:6px;align-items:center"><i style="background:' + s.warna + '"></i>' + esc(s.nama) + '</span><b>' + (v === null || v === undefined ? '-' : angka(v) + (o.sufiks || '')) + '</b></span>'; }).join('');
    };
    var hit = $('.hit', el);
    hit.addEventListener('mousemove', gerak); hit.addEventListener('touchstart', gerak, { passive: true });
    hit.addEventListener('mouseleave', function () { tip.hidden = true; sil.setAttribute('visibility', 'hidden'); });
    $('[data-tabel-grafik]', el).onclick = function (e) { e.preventDefault(); modal({ judul: o.judul || 'Data grafik', isi: '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>' + o.seri.map(function (s) { return '<th class="kanan">' + esc(s.nama) + '</th>'; }).join('') + '</tr></thead><tbody>' + o.label.map(function (l, i) { return '<tr><td>' + esc(l) + '</td>' + o.seri.map(function (s) { return '<td class="kanan">' + (s.data[i] === null || s.data[i] === undefined ? '-' : angka(s.data[i]) + (o.sufiks || '')) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' }); };
  }
  /** Batang horizontal satu seri (label di kiri, nilai di ujung batang, tebal ≤ 24px, ujung membulat 4px). */
  function grafikBatang(el, o) {
    var max = o.max || Math.max.apply(null, o.data.concat([1]));
    el.innerHTML = '<div class="grafik" style="display:grid;gap:10px">' + o.label.map(function (l, i) {
      var v = o.data[i], w = Math.max(0, Math.min(100, (v / max) * 100));
      return '<div style="display:grid;grid-template-columns:minmax(120px,38%) minmax(0,1fr) 56px;gap:10px;align-items:center" title="' + esc(l + ': ' + angka(v, 2) + (o.sufiks || '')) + '"><span class="b-sm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(l) + '</span><div style="height:18px;background:var(--low);border-radius:4px"><div style="height:18px;width:' + w + '%;background:' + (o.warna || '#0B4DBB') + ';border-radius:0 4px 4px 0"></div></div><b class="b-sm mono" style="text-align:right">' + angka(v, 2) + (o.sufiks || '') + '</b></div>';
    }).join('') + '</div>';
  }

  /* ---------- Kalender bulanan (desktop) + daftar harian (HP) */
  function kalender(el, o) {
    var p = pecah(o.bulan + '-01'), awal = new Date(Date.UTC(p.y, p.m - 1, 1)), mulaiHari = awal.getUTCDay(), jml = new Date(Date.UTC(p.y, p.m, 0)).getUTCDate(), hi = o.hariIni;
    var sel = [];
    for (var i = 0; i < mulaiHari; i++) sel.push('<div class="hari kosong-h" aria-hidden="true"></div>');
    var daftar = [];
    for (var d = 1; d <= jml; d++) {
      var t = p.y + '-' + ('0' + p.m).slice(-2) + '-' + ('0' + d).slice(-2), info = o.data[t], lib = o.libur && o.libur[t], wd = new Date(Date.UTC(p.y, p.m - 1, d)).getUTCDay();
      var cls = 'hari' + (t === hi ? ' hariini' : info && info.total && info.persen === 100 ? ' selesai' : lib ? ' libur-h' : '') + (wd === 0 || wd === 6 ? ' weekend' : '') + (o.dipilih === t ? ' dipilih' : '');
      var titik = info ? '<span class="titik-t">' + (info.jenis || []).map(function (j) { return '<i class="t-' + (j === 'kelas' ? 'kelas' : j === 'tugas' ? 'tugas' : j === 'materi' || j === 'video' ? 'materi' : 'selesai') + '"></i>'; }).join('') + '</span>' : '';
      var label = t + (info ? ', ' + info.persen + '% selesai' : '') + (lib ? ', libur ' + lib : '');
      sel.push('<button class="' + cls + '" data-tgl="' + t + '" aria-label="' + esc(label) + '"><span class="tgl">' + d + (t === hi ? '<span class="hi">Hari ini</span>' : '') + '</span>' + (lib && t !== hi ? '<span class="cap" style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + esc(lib) + '</span>' : '') + (info ? '<span class="bawah">' + titik + '<span>' + info.persen + '%</span></span>' : '') + '</button>');
      if (info || lib) daftar.push('<button class="item" data-tgl="' + t + '" style="border:0;text-align:left;cursor:pointer;' + (info && info.total && info.persen === 100 ? 'background:var(--ok-bg)' : t === hi ? 'background:var(--biru-pudar)' : '') + '"><div class="tgl-kotak' + (t === hi ? ' aktif' : '') + '">' + d + '<small>' + BLN[p.m - 1] + '</small></div><div class="isi"><b>' + hariNama(t) + (t === hi ? ' · Hari ini' : '') + '</b><span class="b-sm muted">' + (lib ? esc(lib) : (info.total + ' kegiatan')) + '</span></div>' + (info ? '<b>' + info.persen + '%</b>' : '') + '</button>');
    }
    el.innerHTML = '<div class="kal-kepala">' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (h) { return '<div>' + h + '</div>'; }).join('') + '</div><div class="kal">' + sel.join('') + '</div><div class="kal-daftar">' + (daftar.join('') || '<div class="kosong">' + ic('event_busy') + 'Tidak ada kegiatan bulan ini.</div>') + '</div>';
    el.onclick = function (e) { var b = e.target.closest('[data-tgl]'); if (b && o.onPilih) o.onPilih(b.dataset.tgl); };
  }

  /* ---------- Unggah berkas dengan progres + tanda terima */
  function zonaUnggah(o) {
    return '<label class="zona-unggah" data-zona>' + ic('cloud_upload') + '<b>Pilih berkas atau seret ke sini</b><span class="b-sm muted">' + esc(o.ket || '') + '</span><input type="file" hidden' + (o.accept ? ' accept="' + esc(o.accept) + '"' : '') + '></label><div class="unggah-prog" hidden><div class="inp-baris"><span class="b-sm tebal nama-b" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span><span class="b-sm mono persen-b">0%</span></div><div class="progres tipis"><i style="width:0"></i></div><span class="b-sm muted status-b"></span></div>';
  }
  function pasangUnggah(root, o) {
    var zona = $('[data-zona]', root), inp = $('input[type=file]', zona), prog = $('.unggah-prog', root);
    var mulai = function (file) {
      if (!file) return;
      if (o.maksMb && file.size > o.maksMb * 1048576) { toast('Ukuran berkas melebihi ' + o.maksMb + ' MB.', 'galat'); return; }
      if (o.ext && o.ext.length) { var e = (file.name.split('.').pop() || '').toLowerCase(); if (o.ext.indexOf(e) < 0) { toast('Format tidak diizinkan. Gunakan: ' + o.ext.join(', ').toUpperCase(), 'galat'); return; } }
      zona.hidden = true; prog.hidden = false;
      $('.nama-b', prog).textContent = file.name + ' (' + ukuran(file.size) + ')';
      var bar = $('i', prog), st = $('.status-b', prog), pr = $('.persen-b', prog);
      st.textContent = 'Menyiapkan unggahan…';
      API.unggah(file, o.tujuan, o.ref, function (p) {
        bar.style.width = p.persen + '%'; pr.textContent = p.persen + '%';
        st.innerHTML = p.status === 'sambung' ? ic('wifi_off') + ' Koneksi terputus, menyambung ulang otomatis (percobaan ' + p.percobaan + ')…' : p.status === 'selesai' ? 'Selesai' : 'Mengunggah… ' + (p.kbps ? Math.round(p.kbps) + ' KB/dtk' : '');
      }).then(function (hasil) { if (o.selesai) o.selesai(hasil, file); }, function (err) {
        galat(err); zona.hidden = false; prog.hidden = true; inp.value = '';
      });
    };
    inp.onchange = function () { mulai(inp.files[0]); };
    zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('seret'); });
    zona.addEventListener('dragleave', function () { zona.classList.remove('seret'); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); zona.classList.remove('seret'); mulai(e.dataTransfer.files[0]); });
  }
  /** Buka berkas dari server: PDF/gambar dipratinjau di modal, lainnya diunduh. */
  function bukaBerkas(idFile, namaCadangan) {
    toast('Menyiapkan berkas…', 'info');
    return API.unduh(idFile).then(function (b) {
      var url = URL.createObjectURL(b.blob);
      if (/pdf|image/.test(b.mime)) modal({ judul: b.nama, lebar: 'sangat', isi: '<iframe src="' + url + '" title="Pratinjau" style="width:100%;height:70vh;border:0;border-radius:12px;background:#f1f4f8"></iframe>', kaki: '<a class="btn sek" href="' + url + '" download="' + esc(b.nama) + '">' + ic('download') + 'Unduh</a>', saatTutup: function () { setTimeout(function () { URL.revokeObjectURL(url); }, 1000); } });
      else simpanBlob(b.blob, b.nama || namaCadangan);
    }, galat);
  }
  function simpanBlob(blob, nama) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); }
  function pratinjauDrive(m) {
    var src = m.id_file_drive ? 'https://drive.google.com/file/d/' + m.id_file_drive + '/preview' : '';
    var yt = !src && m.tautan && m.tautan.match(/(?:youtu\.be\/|v=)([\w-]{6,})/);
    var dr = !src && m.tautan && m.tautan.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{10,})/);
    if (yt) src = 'https://www.youtube.com/embed/' + yt[1];
    else if (dr) src = 'https://drive.google.com/file/d/' + dr[1] + '/preview';
    return src;
  }

  /* ---------- XLSX: tulis (zip "stored") */
  var CRC = null;
  function crc32(u8) { if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = CRC[(crc ^ u8[i]) & 255] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = typeof f.isi === 'string' ? enc.encode(f.isi) : f.isi, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true);
      parts.push(new Uint8Array(h.buffer), nama, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nama.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var cdLen = central.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdLen, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }
  function xmlEsc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); }
  function kolomHuruf(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  /** sheets: [{nama, rows:[[..],[..]]}] — baris pertama dicetak tebal (header). */
  function unduhXlsx(namaFile, sheets) {
    var ws = sheets.map(function (sh, si) {
      var lebar = [];
      sh.rows.forEach(function (r) { r.forEach(function (v, j) { lebar[j] = Math.min(60, Math.max(lebar[j] || 8, String(v === null || v === undefined ? '' : v).length + 2)); }); });
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + lebar.map(function (w, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
        sh.rows.map(function (r, i) {
          return '<row r="' + (i + 1) + '">' + r.map(function (v, j) {
            var ref = kolomHuruf(j) + (i + 1), s = i === 0 ? ' s="1"' : '';
            if (v === null || v === undefined || v === '') return '<c r="' + ref + '"' + s + '/>';
            if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
            return '<c r="' + ref + '" t="inlineStr"' + s + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
          }).join('') + '</row>';
        }).join('') + '</sheetData></worksheet>';
    });
    var files = [
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ws.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xmlEsc(String(s.nama).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + ws.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (ws.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FE"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' }
    ].concat(ws.map(function (x, i) { return { nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: x }; }));
    simpanBlob(new Blob([zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), namaFile.replace(/[^\w\- ]+/g, '_') + '.xlsx');
  }
  /* ---------- XLSX/CSV: baca di browser (DecompressionStream deflate-raw) */
  function bacaBerkasTabel(file) {
    var nm = file.name.toLowerCase();
    if (/\.csv$|\.txt$/.test(nm)) return file.text().then(parseCsv);
    if (!/\.xlsx$/.test(nm)) return Promise.reject(API.Galat('Gunakan berkas .xlsx atau .csv.', 'FORMAT'));
    return file.arrayBuffer().then(function (buf) {
      var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1;
      for (var i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw API.Galat('Berkas Excel rusak.', 'FORMAT');
      var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), ent = {}, dec = new TextDecoder();
      for (var k = 0; k < n; k++) {
        var met = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
        var name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
        var lnl = dv.getUint16(lo + 26, true), lel = dv.getUint16(lo + 28, true), ds = lo + 30 + lnl + lel;
        ent[name] = { met: met, data: u8.subarray(ds, ds + csize) };
        p += 46 + nl + el + cl;
      }
      var buka = function (name) {
        var e = ent[name]; if (!e) return Promise.resolve('');
        if (e.met === 0) return Promise.resolve(dec.decode(e.data));
        if (!window.DecompressionStream) return Promise.reject(API.Galat('Browser terlalu lama untuk membaca .xlsx. Simpan sebagai .csv lalu unggah.', 'FORMAT'));
        return new Response(new Blob([e.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      };
      var lembar = Object.keys(ent).filter(function (x) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(x); }).sort()[0];
      return Promise.all([buka('xl/sharedStrings.xml'), buka(lembar)]).then(function (r) {
        var dp = new DOMParser(), ss = [];
        if (r[0]) $$('si', dp.parseFromString(r[0], 'application/xml')).forEach(function (si) { ss.push($$('t', si).map(function (t) { return t.textContent; }).join('')); });
        var rows = [], doc = dp.parseFromString(r[1], 'application/xml');
        $$('row', doc).forEach(function (row) {
          var arr = [];
          $$('c', row).forEach(function (c) {
            var ref = c.getAttribute('r') || '', col = 0, m = ref.match(/^[A-Z]+/);
            if (m) { for (var q = 0; q < m[0].length; q++) col = col * 26 + (m[0].charCodeAt(q) - 64); col--; } else col = arr.length;
            var t = c.getAttribute('t'), v = c.querySelector('v'), val = '';
            if (t === 's') val = ss[+(v ? v.textContent : 0)] || '';
            else if (t === 'inlineStr') val = $$('t', c).map(function (x) { return x.textContent; }).join('');
            else val = v ? v.textContent : '';
            if (t !== 's' && t !== 'inlineStr' && t !== 'str' && val !== '' && !isNaN(val) && !/^0\d/.test(val)) { var num = Number(val); val = Math.abs(num) > 1e15 ? val : num; }
            arr[col] = val;
          });
          rows.push(arr);
        });
        return keObjek(rows);
      });
    });
  }
  function parseCsv(txt) {
    txt = txt.replace(/^﻿/, '');
    var baris1 = txt.split(/\r?\n/)[0] || '', pem = (baris1.match(/;/g) || []).length > (baris1.match(/,/g) || []).length ? ';' : ',';
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === pem) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return keObjek(rows);
  }
  function keObjek(rows) {
    rows = rows.filter(function (r) { return r && r.some(function (v) { return String(v === undefined ? '' : v).trim() !== ''; }); });
    if (!rows.length) return [];
    var h = rows[0].map(function (x) { return String(x || '').trim(); });
    var data = rows.slice(1).filter(function (r) { return !String(r[0] || '').trim().startsWith('#'); }); // baris "#" = petunjuk
    return data.map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i] === undefined ? '' : r[i]; }); return o; });
  }

  /* ---------- Cetak / simpan PDF via dialog cetak browser */
  function cetak(judul, isiHtml, sub, opsi) {
    opsi = opsi || {};
    var s = (window.App && App.pengaturan) || {}, w = window.open('', '_blank');
    if (!w) { toast('Izinkan pop-up untuk mencetak / menyimpan PDF.', 'warn'); return; }
    var logo = s.logo_url ? '<img src="' + esc(s.logo_url) + '" style="height:56px">' : '';
    w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>@page{size:' + (opsi.lanskap ? 'A4 landscape' : 'A4') + ';margin:14mm}body{font-family:"Plus Jakarta Sans",Arial,sans-serif;color:#181c1f;font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.kop{display:flex;gap:14px;align-items:center;border-bottom:3px double #0A2E7A;padding-bottom:8px;margin-bottom:12px}.kop h1{font-size:15px;margin:0;color:#0A2E7A}.kop p{margin:2px 0;font-size:11px}h2{font-size:14px;margin:6px 0 2px}table{width:100%;border-collapse:collapse;margin-top:8px}th{background:#E8F0FE;color:#0A2E7A;text-align:left;padding:6px;border:1px solid #c3c6d5;font-size:10.5px}td{padding:5px 6px;border:1px solid #d7dade;vertical-align:top}.legenda{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0;font-size:10.5px}.legenda span{display:inline-flex;gap:6px;align-items:center}.legenda i{width:22px;height:12px;border:1px solid #999;display:inline-block}.kecil{color:#555;font-size:10px}</style></head><body><div class="kop">' + logo + '<div><p><b>' + esc(s.kop_baris1 || '') + '</b></p><h1>' + esc(s.instansi || 'BPSDMD Provinsi NTT') + '</h1><p>' + esc(s.alamat || '') + '</p></div></div><h2>' + esc(judul) + '</h2>' + (sub ? '<div class="kecil">' + sub + '</div>' : '') + isiHtml + '<p class="kecil" style="margin-top:12px">Dicetak dari ' + esc(s.nama_aplikasi || 'SIPIJAR') + ' · ' + esc(wita()) + ' WITA</p><script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>');
    w.document.close();
  }

  /* ---------- QR (SVG) */
  function qrSvg(teks, ukuranPx) {
    if (!window.QR) return '';
    var M = QR.matriks(teks), n = M.length, q = 4, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + q * 2) + ' ' + (n + q * 2) + '" width="' + (ukuranPx || 180) + '" height="' + (ukuranPx || 180) + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#0A2E7A"/></svg>';
  }

  function kerangka(n, tinggi) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="kerangka" style="height:' + (tinggi || 64) + 'px;margin-bottom:12px"></div>'; return s; }
  function kosong(teks, ikon) { return '<div class="kosong">' + ic(ikon || 'inbox') + esc(teks) + '</div>'; }

  window.UI = {
    esc: esc, ic: ic, $: $, $$: $$, tgl: tgl, tglHari: tglHari, hariNama: hariNama, waktu: waktu, wita: wita, hariIni: hariIni, tambahHari: tambahHari, angka: angka, ukuran: ukuran, inisial: inisial, BULAN: BULAN, BLN: BLN,
    badge: badge, toast: toast, galat: galat, modal: modal, konfirmasi: konfirmasi, formHtml: formHtml, fieldHtml: fieldHtml, bacaForm: bacaForm, cekWajib: cekWajib, formModal: formModal,
    tabel: tabel, grafikGaris: grafikGaris, grafikBatang: grafikBatang, kalender: kalender, zonaUnggah: zonaUnggah, pasangUnggah: pasangUnggah, bukaBerkas: bukaBerkas, simpanBlob: simpanBlob,
    pratinjauDrive: pratinjauDrive, unduhXlsx: unduhXlsx, bacaBerkasTabel: bacaBerkasTabel, parseCsv: parseCsv, cetak: cetak, qrSvg: qrSvg, kerangka: kerangka, kosong: kosong, selisihServer: 0
  };
})();
