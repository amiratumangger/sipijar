/* hal-admin2.js — Halaman PIC & Superadmin (bagian 2): koreksi data, tugas & penilaian, judul aktualisasi, ACC dokumen,
   sertifikat, hasil evaluasi (anonim, ambang responden), survei layanan + IKM (SKM), pengumuman, laporan, serta menu Sistem
   khusus Superadmin: program & gelombang, pengguna, bank pertanyaan, pengaturan, backup/migrasi/log. */
(function () {
  'use strict';
  var esc = UI.esc, ic = UI.ic, $ = UI.$, $$ = UI.$$, H = App.hal, K = App.komponen;
  var LABEL_PERAN = { pengajar: 'Pengajar', penguji: 'Penguji', coach: 'Coach', mentor: 'Mentor', penceramah: 'Penceramah', penyelenggara: 'Penyelenggara' };
  function segar(awalan, pesan) { return function () { (awalan || []).forEach(function (a) { API.bersihkanCache(false, a); }); if (pesan) UI.toast(pesan); App.segarkan(); }; }
  function cari(list, k, v) { return (list || []).filter(function (x) { return String(x[k]) === String(v); })[0]; }
  function kpi(label, angka, ik, w, ket) { return '<div class="kpi"><div class="atas"><span class="lbl muted">' + esc(label) + '</span><span class="ikon-kotak ' + w + '" style="width:36px;height:36px">' + ic(ik) + '</span></div><div><span class="angka">' + esc(angka) + '</span><div class="ket">' + (ket || '') + '</div></div></div>'; }
  function tab(id, daftar, aktif) { return '<div class="tab" id="' + id + '" style="margin-bottom:16px;width:fit-content;max-width:100%;overflow-x:auto">' + daftar.map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === aktif ? ' class="aktif"' : '') + '>' + esc(t[1]) + '</button>'; }).join('') + '</div>'; }
  function pasangTab(id, cb) { $$('#' + id + ' button').forEach(function (b) { b.onclick = function () { $$('#' + id + ' button').forEach(function (x) { x.classList.toggle('aktif', x === b); }); cb(b.dataset.t); }; }); }
  function gabungWaktu(t, j) { return t ? t + ' ' + (j || '00:00') : ''; }

  /* ======================= Koreksi data peserta ======================= */
  H['adm/koreksi-data'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Koreksi Data Peserta', 'Pengajuan perbaikan nama, instansi, atau NIP dari peserta. Perubahan nama otomatis menandai sertifikat yang sudah terbit untuk diterbitkan ulang.') + '<div class="kartu"><div id="kr-tbl">' + UI.kerangka(4, 50) + '</div></div>';
    v.muat('koreksi.list', {}, function (list) {
      UI.tabel($('#kr-tbl'), { data: list, ekspor: { nama: 'Koreksi data peserta' }, urut: null,
        filter: [{ k: 'status', label: 'Status', opsi: [{ v: 'diajukan', l: 'Diajukan' }, { v: 'disetujui', l: 'Disetujui' }, { v: 'ditolak', l: 'Ditolak' }] }, { k: 'angkatan', label: 'Angkatan', opsi: Array.from(new Set(list.map(function (k) { return k.angkatan; }))).filter(String) }, { k: 'kolom', label: 'Data', opsi: [{ v: 'nama', l: 'Nama' }, { v: 'instansi', l: 'Instansi' }, { v: 'nip', l: 'NIP' }] }],
        kolom: [{ k: 'nama', label: 'Peserta', r: function (k) { return '<b>' + esc(k.nama) + '</b><span class="sub">' + esc(k.nip) + ' · ' + esc(k.angkatan) + '</span>'; } },
          { k: 'label_kolom', label: 'Data' },
          { k: 'nilai_baru', label: 'Perubahan', r: function (k) { return '<span class="b-sm muted" style="text-decoration:line-through">' + esc(k.nilai_lama || '-') + '</span><br><b>' + esc(k.nilai_baru) + '</b>'; }, teks: function (k) { return k.nilai_lama + ' → ' + k.nilai_baru; } },
          { k: 'alasan', label: 'Alasan & bukti', r: function (k) { return '<span class="b-sm">' + esc(k.alasan) + '</span>' + (k.id_lampiran ? '<br><a href="#" data-lamp="' + esc(k.id_lampiran) + '" class="b-sm">' + ic('attach_file') + 'Lihat bukti</a>' : ''); } },
          { k: 'waktu_ajukan', label: 'Diajukan', r: function (k) { return esc(UI.waktu(k.waktu_ajukan)); } },
          { k: 'status', label: 'Status', r: function (k) { return UI.badge(k.status) + (k.pemverifikasi ? '<span class="sub">oleh ' + esc(k.pemverifikasi) + '</span>' : '') + (k.catatan ? '<span class="sub">' + esc(k.catatan) + '</span>' : ''); } },
          { label: 'Aksi', cls: 'kanan', r: function (k) { return k.boleh_putuskan ? '<div class="aksi"><button class="btn mini hijau" data-ok="' + esc(k.id_koreksi) + '">' + ic('check') + 'Setujui</button><button class="btn mini merah" data-no="' + esc(k.id_koreksi) + '">' + ic('close') + 'Tolak</button></div>' : k.status === 'diajukan' ? '<span class="lencana l-warn">Menunggu Superadmin</span>' : ''; } }],
        kosong: 'Belum ada pengajuan koreksi data.' });
      $('#kr-tbl').onclick = function (e) {
        var a = e.target.closest('[data-lamp]'); if (a) { e.preventDefault(); UI.bukaBerkas(a.dataset.lamp); return; }
        var ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'), k;
        if (ok) { k = cari(list, 'id_koreksi', ok.dataset.ok); UI.formModal({ judul: 'Setujui koreksi ' + k.label_kolom, label: 'Setujui', ikon: 'check', atas: '<div class="info-kartu" style="margin-bottom:12px">' + ic('info') + '<span><b>' + esc(k.nama) + '</b>: "' + esc(k.nilai_lama) + '" → "<b>' + esc(k.nilai_baru) + '</b>".' + (k.kolom === 'nip' ? ' Username login peserta ikut berubah menjadi NIP baru.' : k.kolom === 'nama' ? ' Sertifikat yang sudah terbit ditandai untuk diterbitkan ulang.' : '') + '</span></div>', fields: [{ k: 'catatan', label: 'Catatan (opsional)', tipe: 'textarea', baris: 2 }], simpan: function (d) { return API.tulis('koreksi.putuskan', { id_koreksi: k.id_koreksi, keputusan: 'setujui', catatan: d.catatan }, { hapus: ['koreksi.', 'peserta.', 'sertifikat.', 'adm.'] }); }, pesan: 'Koreksi disetujui & data diperbarui.', setelah: App.segarkan }); }
        if (no) { k = cari(list, 'id_koreksi', no.dataset.no); UI.formModal({ judul: 'Tolak koreksi ' + k.label_kolom, label: 'Tolak', ikon: 'close', fields: [{ k: 'catatan', label: 'Alasan penolakan (dikirim ke peserta)', tipe: 'textarea', baris: 3, wajib: true }], simpan: function (d) { return API.tulis('koreksi.putuskan', { id_koreksi: k.id_koreksi, keputusan: 'tolak', catatan: d.catatan }, { hapus: ['koreksi.', 'adm.'] }); }, pesan: 'Pengajuan ditolak.', setelah: App.segarkan }); }
      };
    }, { ttl: 0 });
  } };

  /* ======================= Tugas & penilaian ======================= */
  H['adm/tugas-penilaian'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    var tabAktif = 'penugasan', list, md, jad, rekap;
    v.el.innerHTML = App.kepala('Tugas & Penilaian', 'Buat penugasan uraian per agenda, pantau pengumpulan, dan nilai. Nilai & catatan internal tidak pernah tampil ke peserta.', '<button class="btn" id="tg-baru">' + ic('add') + 'Buat penugasan</button>', App.remahAngkatan()) + tab('tg-tab', [['penugasan', 'Daftar penugasan'], ['rekap', 'Rekap per peserta']], 'penugasan') + '<div class="kartu"><div id="tg-isi">' + UI.kerangka(4, 50) + '</div></div>';
    var opsiJ = function () { return jad ? jad.items.filter(function (j) { return j.jenis !== 'libur'; }).map(function (j) { return { v: j.id_jadwal, l: UI.tgl(j.tanggal, true) + ' · ' + j.judul + (j.kelompok ? ' (' + j.kelompok + ')' : '') }; }) : []; };
    var opsiW = function () { return md ? md.widyaiswara.map(function (w) { return { v: w.id, l: w.nama }; }) : []; };
    var gambar = function () {
      var el = $('#tg-isi');
      if (tabAktif === 'penugasan') {
        if (!list) return;
        UI.tabel(el, { data: list, ekspor: { nama: 'Penugasan ' + App.angkatanNama(), kolom: [{ label: 'Judul', ambil: function (p) { return p.judul; } }, { label: 'Agenda', ambil: function (p) { return p.jadwal; } }, { label: 'Tenggat', ambil: function (p) { return p.tenggat; } }, { label: 'Penguji', ambil: function (p) { return p.nama_penguji; } }, { label: 'Diterima', ambil: function (p) { return p.ringkas.diterima; } }, { label: 'Terkumpul', ambil: function (p) { return p.ringkas.terkumpul; } }, { label: 'Perlu revisi', ambil: function (p) { return p.ringkas.perlu_revisi; } }, { label: 'Belum', ambil: function (p) { return p.ringkas.belum; } }] },
          filter: [{ k: 'status', label: 'Status', opsi: ['aktif', 'nonaktif'] }],
          kolom: [{ k: 'judul', label: 'Penugasan', r: function (p) { return '<b>' + esc(p.judul) + '</b><span class="sub">' + esc(UI.tgl(p.tanggal, true) + ' · ' + p.jadwal) + (p.kelompok ? ' · ' + esc(p.kelompok) : '') + '</span>'; } },
            { k: 'tenggat', label: 'Tenggat', r: function (p) { var lewat = String(p.tenggat) < UI.wita().slice(0, 16); return esc(UI.waktu(p.tenggat)) + (lewat ? '<span class="sub">lewat tenggat</span>' : '') + (p.dibuka_kembali ? '<span class="lencana l-info" style="margin-top:4px">Dibuka kembali' + (p.dibuka_kembali === 'semua' ? '' : ' (' + String(p.dibuka_kembali).split(',').length + ' peserta)') + '</span>' : ''); } },
            { k: 'nama_penguji', label: 'Penguji', r: function (p) { return esc(p.nama_penguji || 'Pemateri/penguji jadwal'); } },
            { label: 'Diterima / terkumpul / revisi / belum', r: function (p) { var r = p.ringkas; return '<span class="mono b-sm"><b style="color:var(--ok)">' + r.diterima + '</b> / <b style="color:var(--info)">' + r.terkumpul + '</b> / <b style="color:var(--warn)">' + r.perlu_revisi + '</b> / ' + r.belum + '</span>'; } },
            { k: 'status', label: 'Status', r: function (p) { return UI.badge(p.status) + (p.wajib === 'ya' ? '<span class="sub">wajib</span>' : ''); } },
            { label: 'Aksi', cls: 'kanan', r: function (p) { return '<div class="aksi"><button class="btn mini" data-pg="' + esc(p.id_penugasan) + '">' + ic('grading') + 'Pengumpulan</button><button class="btn mini lunak" data-ep="' + esc(p.id_penugasan) + '" title="Ubah">' + ic('edit') + '</button><button class="btn mini lunak" data-bk="' + esc(p.id_penugasan) + '" title="Buka kembali pengumpulan">' + ic('lock_open') + '</button><button class="btn mini hantu" data-hp="' + esc(p.id_penugasan) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }],
          kosong: 'Belum ada penugasan untuk angkatan ini.' });
      } else {
        if (!rekap) { el.innerHTML = UI.kerangka(4, 46); return; }
        var kol = [{ k: 'nama', label: 'Peserta', r: function (p) { return '<b>' + esc(p.nama) + '</b><span class="sub">' + esc(p.nip) + '</span>'; } }, { k: 'kelompok', label: 'Kelompok' }].concat(rekap.penugasan.map(function (pg) {
          return { label: pg.judul, r: function (p) { var s = p.sel[pg.id] || { s: 'belum' }; return UI.badge(s.s) + (s.n !== undefined && s.n !== '' ? '<span class="sub">nilai ' + esc(s.n) + '</span>' : ''); }, teks: function (p) { var s = p.sel[pg.id] || { s: 'belum' }; return s.s; } };
        }));
        var eksKol = [{ label: 'Nama', ambil: function (p) { return p.nama; } }, { label: 'NIP', ambil: function (p) { return p.nip; } }, { label: 'Kelompok', ambil: function (p) { return p.kelompok; } }];
        rekap.penugasan.forEach(function (pg) { eksKol.push({ label: pg.judul + ' (status)', ambil: function (p) { return (p.sel[pg.id] || {}).s || 'belum'; } }, { label: pg.judul + ' (nilai)', ambil: function (p) { var n = (p.sel[pg.id] || {}).n; return n === undefined ? '' : n; } }); });
        UI.tabel(el, { data: rekap.peserta, per: 20, kolom: kol, ekspor: { nama: 'Rekap tugas ' + App.angkatanNama(), kolom: eksKol, judul: 'Rekap Tugas — ' + App.angkatanNama() }, filter: [{ k: 'kelompok', label: 'Kelompok', opsi: Array.from(new Set(rekap.peserta.map(function (p) { return p.kelompok; }))).filter(String) }], kosong: rekap.penugasan.length ? 'Belum ada peserta.' : 'Belum ada penugasan.' });
      }
    };
    $('#tg-baru').onclick = function () { if (!jad || !md) { UI.toast('Data jadwal masih dimuat…', 'info'); return; } if (!opsiJ().length) { UI.toast('Buat jadwal angkatan ini terlebih dahulu.', 'warn'); return; } K.formPenugasan(null, opsiJ(), opsiW(), segar(['tugas.'])); };
    pasangTab('tg-tab', function (t) { tabAktif = t; if (t === 'rekap' && !rekap) v.muat('tugas.rekap', { id_angkatan: App.angkatan }, function (d) { rekap = d; if (tabAktif === 'rekap') gambar(); }, { ttl: 0 }); gambar(); });
    $('#tg-isi').addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? cari(list, 'id_penugasan', b.getAttribute(a)) : null; }, p;
      if ((p = g('data-pg'))) K.penilaian(p.id_penugasan, function () { API.bersihkanCache(false, 'tugas.'); rekap = null; });
      if ((p = g('data-ep'))) K.formPenugasan(p, opsiJ(), opsiW(), segar(['tugas.']));
      if ((p = g('data-hp'))) UI.konfirmasi({ judul: 'Hapus penugasan?', pesan: 'Bila sudah ada pengumpulan, penugasan dinonaktifkan (riwayat tetap tersimpan).', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('tugas.hapusPenugasan', { id_penugasan: p.id_penugasan }, { hapus: ['tugas.'] }).then(function (r) { segar(null, r.dinonaktifkan ? 'Penugasan dinonaktifkan.' : 'Penugasan dihapus.')(); }, UI.galat); });
      if ((p = g('data-bk'))) {
        var peserta = (API.intip('peserta.list', { id_angkatan: App.angkatan }) || []).filter(function (x) { return x.status === 'aktif'; });
        UI.formModal({ judul: 'Buka kembali: ' + p.judul, label: 'Terapkan', ikon: 'lock_open', atas: '<p class="b-sm muted" style="margin:0 0 12px">Izinkan peserta mengumpulkan setelah tenggat. Status saat ini: <b>' + esc(p.dibuka_kembali ? (p.dibuka_kembali === 'semua' ? 'dibuka untuk semua' : 'dibuka untuk ' + String(p.dibuka_kembali).split(',').length + ' peserta') : 'mengikuti tenggat') + '</b>.</p>',
          fields: [{ k: 'cakupan', label: 'Cakupan', tipe: 'select', kosong: false, opsi: [{ v: 'peserta', l: 'Satu peserta' }, { v: 'semua', l: 'Semua peserta' }, { v: 'tutup', l: 'Tutup kembali (ikuti tenggat)' }] }, { k: 'id_peserta', label: 'Peserta', tipe: 'select', opsi: peserta.map(function (x) { return { v: x.id, l: x.nama + ' · ' + x.nip }; }), bantu: peserta.length ? '' : 'Daftar peserta belum dimuat — buka menu Peserta sekali.' }],
          simpan: function (d) { if (d.cakupan === 'peserta' && !d.id_peserta) return Promise.reject(API.Galat('Pilih peserta.')); return API.tulis('tugas.bukaKembali', { id_penugasan: p.id_penugasan, id_peserta: d.cakupan === 'peserta' ? d.id_peserta : '', tutup: d.cakupan === 'tutup' }, { hapus: ['tugas.'] }); }, pesan: 'Pengaturan pengumpulan diperbarui.', setelah: segar(['tugas.']) });
      }
    });
    v.muat('master.data', {}, function (d) { md = d; });
    v.muat('jadwal.list', { id_angkatan: App.angkatan }, function (d) { jad = d; });
    API.baca('peserta.list', { id_angkatan: App.angkatan }).catch(function () { });
    v.muat('tugas.penugasan', { id_angkatan: App.angkatan }, function (d) { list = d; gambar(); }, { ttl: 0 });
  } };

  /* ======================= Judul aktualisasi (PIC) ======================= */
  H['adm/judul-aktualisasi'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    v.el.innerHTML = App.kepala('Judul Aktualisasi', 'Pantau usulan judul per peserta. Keputusan setuju/revisi diberikan oleh coach kelompok; PIC dapat membuka kembali pengajuan.', '<a class="btn sek" href="#/angkatan-kelompok">' + ic('event_available') + 'Atur periode pengajuan</a>', App.remahAngkatan()) + '<div id="ja-isi">' + UI.kerangka(3, 100) + '</div>';
    v.muat('judul.rekap', { id_angkatan: App.angkatan }, function (d) {
      var c = d.ringkas, p = d.periode || {};
      $('#ja-isi').innerHTML = '<div class="tumpuk"><div class="kpi-grid">' + kpi('Belum mengajukan', c.belum, 'hourglass_empty', 'ik-biru', 'peserta') + kpi('Menunggu keputusan coach', c.diajukan, 'pending_actions', 'ik-kuning', 'diajukan') + kpi('Perlu revisi', c.perlu_revisi, 'edit_note', 'ik-ungu', 'dikembalikan coach') + kpi('Disetujui', c.disetujui, 'task_alt', 'ik-hijau', 'siap aktualisasi') + '</div>' +
        '<div class="' + (p.status === 'buka' || p.status === 'tanpa_batas' ? 'info' : 'peringatan') + '-kartu">' + ic('event_available') + '<span>Periode pengajuan: ' + UI.badge(p.status) + ' ' + (p.ada ? esc(UI.waktu(p.mulai)) + ' – ' + esc(UI.waktu(p.tutup)) + ' WITA' : 'tanpa batas waktu (belum diatur).') + '</span></div><div class="kartu"><div id="ja-tbl"></div></div></div>';
      UI.tabel($('#ja-tbl'), { data: d.peserta, per: 20, ekspor: { nama: 'Judul aktualisasi ' + App.angkatanNama(), kolom: [{ label: 'Nama', ambil: function (x) { return x.nama; } }, { label: 'NIP', ambil: function (x) { return x.nip; } }, { label: 'Instansi', ambil: function (x) { return x.instansi; } }, { label: 'Kelompok', ambil: function (x) { return x.kelompok; } }, { label: 'Coach', ambil: function (x) { return x.coach; } }, { label: 'Judul', ambil: function (x) { return x.judul; } }, { label: 'Versi', ambil: function (x) { return x.versi; } }, { label: 'Status', ambil: function (x) { return x.status; } }, { label: 'Catatan coach', ambil: function (x) { return x.catatan_coach; } }] },
        filter: [{ k: 'status', label: 'Status', opsi: [{ v: 'belum', l: 'Belum' }, { v: 'diajukan', l: 'Diajukan' }, { v: 'perlu_revisi', l: 'Perlu revisi' }, { v: 'disetujui', l: 'Disetujui' }] }, { k: 'kelompok', label: 'Kelompok', opsi: Array.from(new Set(d.peserta.map(function (x) { return x.kelompok; }))).filter(String) }],
        kolom: [{ k: 'nama', label: 'Peserta', r: function (x) { return '<b>' + esc(x.nama) + '</b><span class="sub">' + esc(x.nip) + ' · ' + esc(x.kelompok) + '</span>'; } }, { k: 'coach', label: 'Coach', r: function (x) { return esc(x.coach || '-'); } },
          { k: 'judul', label: 'Judul', r: function (x) { return x.judul ? '<span style="white-space:normal;display:block;max-width:420px">' + esc(x.judul) + '</span><span class="sub">v' + x.versi + ' · ' + esc(UI.waktu(x.waktu_ajukan)) + '</span>' : '<span class="muted">—</span>'; } },
          { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status) + (x.catatan_coach ? '<span class="sub" style="white-space:normal;max-width:220px">' + esc(x.catatan_coach) + '</span>' : ''); } },
          { label: 'Aksi', cls: 'kanan', r: function (x) { return x.status === 'belum' ? '' : '<div class="aksi"><button class="btn mini lunak" data-det="' + esc(x.id_peserta) + '">' + ic('visibility') + '</button><button class="btn mini lunak" data-buka="' + esc(x.id_peserta) + '">' + ic('lock_open') + 'Buka</button></div>'; } }] });
      $('#ja-tbl').onclick = function (e) {
        var b = e.target.closest('[data-det]'), o = e.target.closest('[data-buka]'), x;
        if (b) { x = cari(d.peserta, 'id_peserta', b.dataset.det); UI.modal({ judul: 'Usulan judul: ' + x.nama, lebar: 'lebar', isi: '<div class="tumpuk"><div><span class="cap muted">Judul (versi ' + x.versi + ')</span><p class="h-sm" style="margin:4px 0 0">' + esc(x.judul) + '</p></div>' + (x.ringkasan ? '<div><span class="cap muted">Ringkasan</span><p style="white-space:pre-wrap;margin:4px 0 0">' + esc(x.ringkasan) + '</p></div>' : '') + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + UI.badge(x.status) + '<span class="b-sm muted">Coach: ' + esc(x.coach || '-') + '</span>' + (x.waktu_diputuskan ? '<span class="b-sm muted">Diputuskan ' + esc(UI.waktu(x.waktu_diputuskan)) + '</span>' : '') + '</div>' + (x.catatan_coach ? '<div class="info-kartu">' + ic('chat') + '<span>' + esc(x.catatan_coach) + '</span></div>' : '') + '</div>' }); }
        if (o) { x = cari(d.peserta, 'id_peserta', o.dataset.buka); UI.formModal({ judul: 'Buka kembali pengajuan ' + x.nama, label: 'Buka kembali', ikon: 'lock_open', atas: '<p class="b-sm muted" style="margin:0 0 12px">Peserta dapat mengajukan (ulang) judul walau periode sudah ditutup.</p>', fields: x.status === 'disetujui' ? [{ k: 'buka_persetujuan', label: 'Saya paham: judul yang sudah disetujui akan berubah menjadi "Perlu revisi".', tipe: 'cek', wajib: true }] : [], simpan: function (dd) { if (x.status === 'disetujui' && !dd.buka_persetujuan) return Promise.reject(API.Galat('Centang pernyataan untuk membuka judul yang sudah disetujui.')); return API.tulis('judul.bukaKembali', { id_peserta: x.id_peserta, buka_persetujuan: !!dd.buka_persetujuan }, { hapus: ['judul.'] }); }, pesan: 'Pengajuan dibuka kembali.', setelah: segar(['judul.']) }); }
      };
    }, { ttl: 0 });
  } };

  /* ======================= ACC dokumen (PIC) ======================= */
  H['adm/acc-dokumen'] = { render: function (v) {
    K.halamanAcc(v, { data: App.angkatan ? { id_angkatan: App.angkatan } : {}, tampilAngkatan: !App.angkatan, remah: App.remahAngkatan() });
  } };

  /* ======================= Sertifikat ======================= */
  H['adm/sertifikat'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    v.el.innerHTML = App.kepala('Sertifikat', 'Sertifikat PDF ber-QR diterbitkan untuk peserta yang memenuhi semua syarat. Diproses bertahap di latar agar tidak melebihi batas waktu.', '', App.remahAngkatan()) + '<div id="sr-isi">' + UI.kerangka(3, 100) + '</div>';
    v.muat('sertifikat.list', { id_angkatan: App.angkatan }, function (d) {
      var a = d.angkatan, mem = d.peserta.filter(function (p) { return p.memenuhi; }).length, terbit = d.peserta.filter(function (p) { return p.sertifikat && p.sertifikat.status === 'terbit'; }).length;
      var perluUlang = d.peserta.filter(function (p) { return p.sertifikat && p.sertifikat.status === 'terbit' && /terbit ulang/i.test(p.sertifikat.catatan || ''); }).length;
      $('#sr-isi').innerHTML = '<div class="tumpuk"><div class="kpi-grid">' + kpi('Peserta', d.peserta.length, 'groups', 'ik-biru', App.angkatanNama()) + kpi('Memenuhi syarat', mem, 'verified', 'ik-hijau', 'semua syarat terpenuhi') + kpi('Sudah terbit', terbit, 'workspace_premium', 'ik-kuning', perluUlang ? perluUlang + ' perlu terbit ulang' : 'sertifikat aktif') + kpi('Dalam antrean', d.antre, 'hourglass_top', 'ik-ungu', d.antre ? '<button class="btn mini lunak" id="sr-proses">' + ic('play_arrow') + 'Proses sekarang</button>' : 'tidak ada') + '</div>' +
        '<div class="kartu" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="ikon-kotak ' + (a.penilaian_selesai ? 'ik-hijau' : 'ik-kuning') + '">' + ic(a.penilaian_selesai ? 'task_alt' : 'pending_actions') + '</span><div style="flex:1;min-width:220px"><b>Konfirmasi penilaian internal</b><p class="b-sm muted" style="margin:2px 0 0">' + (a.penilaian_selesai ? 'Penilaian angkatan ini dinyatakan selesai. Sertifikat dapat diterbitkan.' : 'Nyatakan penilaian internal sudah selesai sebelum menerbitkan sertifikat.') + '</p></div><label class="cek"><input type="checkbox" id="sr-konf"' + (a.penilaian_selesai ? ' checked' : '') + (a.status === 'arsip' ? ' disabled' : '') + '> Penilaian selesai</label><button class="btn" id="sr-terbit"' + (a.penilaian_selesai && a.status !== 'arsip' ? '' : ' disabled') + '>' + ic('workspace_premium') + 'Terbitkan sertifikat</button></div>' +
        '<div class="kartu"><div id="sr-tbl"></div></div></div>';
      UI.tabel($('#sr-tbl'), { data: d.peserta, per: 20, ekspor: { nama: 'Sertifikat ' + App.angkatanNama(), kolom: [{ label: 'Nama', ambil: function (p) { return p.nama; } }, { label: 'NIP', ambil: function (p) { return p.nip; } }, { label: 'Kelompok', ambil: function (p) { return p.kelompok; } }, { label: 'Progres %', ambil: function (p) { return p.persen; } }, { label: 'Memenuhi syarat', ambil: function (p) { return p.memenuhi ? 'ya' : 'tidak'; } }, { label: 'Nomor sertifikat', ambil: function (p) { return p.sertifikat ? p.sertifikat.nomor : ''; } }, { label: 'Status', ambil: function (p) { return p.sertifikat ? p.sertifikat.status : 'belum'; } }] },
        filter: [{ k: 'memenuhi', label: 'Syarat', opsi: [{ v: 'true', l: 'Memenuhi' }, { v: 'false', l: 'Belum memenuhi' }] }, { k: 'st', label: 'Sertifikat', opsi: [{ v: 'terbit', l: 'Terbit' }, { v: 'antre', l: 'Dalam antrean' }, { v: 'dicabut', l: 'Dicabut' }, { v: 'belum', l: 'Belum' }] }],
        filterNilai: function (p, k) { return k === 'st' ? (p.sertifikat ? p.sertifikat.status : 'belum') : p[k]; },
        alat: '<button class="btn kecil lunak" id="sr-pilih-semua">' + ic('done_all') + 'Pilih yang memenuhi</button>',
        kolom: [{ label: '', urut: false, r: function (p) { return '<input type="checkbox" class="sr-cek" value="' + esc(p.id_peserta) + '"' + (p.memenuhi ? '' : ' disabled') + ' aria-label="Pilih ' + esc(p.nama) + '">'; } },
          { k: 'nama', label: 'Peserta', r: function (p) { return '<b>' + esc(p.nama) + '</b><span class="sub">' + esc(p.nip) + ' · ' + esc(p.kelompok) + '</span>'; } },
          { k: 'persen', label: 'Progres', r: function (p) { return '<div class="bar-mini"><div class="jalur"><div class="isi" style="width:' + p.persen + '%"></div></div><span class="lbl">' + p.persen + '%</span></div>'; } },
          { label: 'Syarat', r: function (p) { var ok = p.syarat.filter(function (s) { return s.ok; }).length; return '<button class="btn mini ' + (p.memenuhi ? 'hijau' : 'lunak') + '" data-sy="' + esc(p.id_peserta) + '">' + ic(p.memenuhi ? 'verified' : 'rule') + ok + '/' + p.syarat.length + '</button>'; } },
          { label: 'Sertifikat', r: function (p) { var s = p.sertifikat; return s ? UI.badge(s.status) + '<span class="sub mono">' + esc(s.nomor) + '</span>' + (s.status === 'terbit' && /terbit ulang/i.test(s.catatan || '') ? '<span class="lencana l-warn">Perlu terbit ulang</span>' : '') : UI.badge('belum'); } },
          { label: 'Aksi', cls: 'kanan', r: function (p) { var s = p.sertifikat; return s ? '<div class="aksi">' + (s.id_file ? '<button class="btn mini lunak" data-unduh="' + esc(s.id_file) + '">' + ic('download') + 'PDF</button>' : '') + (s.status === 'terbit' ? '<button class="btn mini hantu" data-cabut="' + esc(s.id_sertifikat) + '" title="Cabut">' + ic('block') + '</button>' : '') + '</div>' : ''; } }] });
      var el = v.el;
      var proses = $('#sr-proses', el); if (proses) proses.onclick = function () { proses.classList.add('memuat'); API.tulis('sertifikat.proses', {}, { hapus: ['sertifikat.'], ms: 300000 }).then(function (r) { UI.toast(r.diproses + ' sertifikat diproses' + (r.sisa ? ', ' + r.sisa + ' tersisa (dilanjutkan otomatis)' : '') + '.'); App.segarkan(); }, function (e) { proses.classList.remove('memuat'); UI.galat(e); }); };
      $('#sr-konf', el).onchange = function () { var c = this; API.tulis('angkatan.konfirmasiPenilaian', { id_angkatan: App.angkatan, selesai: c.checked }, { hapus: ['sertifikat.', 'master.'] }).then(segar(null, c.checked ? 'Penilaian dinyatakan selesai.' : 'Konfirmasi penilaian dibatalkan.'), function (e) { c.checked = !c.checked; UI.galat(e); }); };
      $('#sr-pilih-semua', el).onclick = function () { $$('.sr-cek:not([disabled])', el).forEach(function (c) { c.checked = true; }); };
      $('#sr-terbit', el).onclick = function () {
        var ids = $$('.sr-cek:checked', el).map(function (c) { return c.value; });
        UI.formModal({ judul: 'Terbitkan sertifikat', label: 'Terbitkan', ikon: 'workspace_premium', atas: '<div class="info-kartu" style="margin-bottom:12px">' + ic('info') + '<span>' + (ids.length ? '<b>' + ids.length + ' peserta terpilih</b>.' : 'Tidak ada yang dipilih: <b>semua peserta yang memenuhi syarat</b> (' + mem + ') diproses.') + ' Peserta yang sudah memiliki sertifikat terbit dilewati, kecuali ditandai perlu terbit ulang. PDF dibuat bertahap; Anda dapat menutup halaman ini.</span></div>',
          fields: [{ k: 'terbit_ulang', label: 'Terbitkan ulang sertifikat yang sudah terbit (nomor tetap, berkas lama dicabut)', tipe: 'cek' }],
          simpan: function (dd) { return API.tulis('sertifikat.terbitkan', { id_angkatan: App.angkatan, ids: ids, terbit_ulang: !!dd.terbit_ulang }, { hapus: ['sertifikat.'], ms: 300000 }); }, pesan: false,
          setelah: function (r) { UI.toast(r.diantrekan + ' sertifikat diantrekan, ' + r.diproses + ' selesai dibuat' + (r.sisa ? ', ' + r.sisa + ' dilanjutkan otomatis' : '') + '.'); if (r.tidak_memenuhi && r.tidak_memenuhi.length) UI.toast(r.tidak_memenuhi.length + ' peserta belum memenuhi syarat dilewati.', 'warn'); App.segarkan(); } });
      };
      $('#sr-tbl').onclick = function (e) {
        var s = e.target.closest('[data-sy]'), u = e.target.closest('[data-unduh]'), c = e.target.closest('[data-cabut]');
        if (s) { var p = cari(d.peserta, 'id_peserta', s.dataset.sy); UI.modal({ judul: 'Syarat sertifikat: ' + p.nama, isi: '<div class="daftar">' + p.syarat.map(function (x) { return '<div class="item"><span class="ikon-kotak ' + (x.ok ? 'ik-hijau' : 'ik-merah') + '" style="width:34px;height:34px">' + ic(x.ok ? 'check' : 'close') + '</span><div class="isi"><b style="white-space:normal">' + esc(x.label) + '</b><span class="b-sm muted">' + esc(x.detail) + '</span></div></div>'; }).join('') + '</div>' }); }
        if (u) UI.bukaBerkas(u.dataset.unduh);
        if (c) UI.formModal({ judul: 'Cabut sertifikat', label: 'Cabut', ikon: 'block', atas: '<div class="bahaya-kartu" style="margin-bottom:12px">' + ic('warning') + '<span>QR sertifikat akan menampilkan status <b>dicabut</b> saat diverifikasi.</span></div>', fields: [{ k: 'catatan', label: 'Alasan pencabutan', tipe: 'textarea', baris: 3, wajib: true }], simpan: function (dd) { return API.tulis('sertifikat.cabut', { id_sertifikat: c.dataset.cabut, catatan: dd.catatan }, { hapus: ['sertifikat.'] }); }, pesan: 'Sertifikat dicabut.', setelah: App.segarkan });
      };
    }, { ttl: 0 });
  } };

  /* ======================= Hasil evaluasi (anonim) ======================= */
  H['adm/hasil-evaluasi'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    var peran = '';
    v.el.innerHTML = App.kepala('Hasil Evaluasi', 'Rekap anonim per peran & widyaiswara. Hasil hanya tampil bila responden mencapai batas minimal, dan identitas pengisi tidak pernah disimpan bersama jawaban.', '<select class="inp" id="ev-peran" style="height:40px;width:auto"><option value="">Semua peran</option>' + Object.keys(LABEL_PERAN).map(function (p) { return '<option value="' + p + '">' + LABEL_PERAN[p] + '</option>'; }).join('') + '</select><button class="btn sek kecil" id="ev-xlsx">' + ic('table_view') + 'Excel</button>', App.remahAngkatan()) + '<div id="ev-isi">' + UI.kerangka(3, 120) + '</div>';
    var data;
    var gambar = function (d) {
      data = d; var pt = d.partisipasi, per = d.periode || {};
      $('#ev-isi').innerHTML = '<div class="tumpuk"><div class="kpi-grid">' + kpi('Peserta angkatan', pt.peserta, 'groups', 'ik-biru', '') + kpi('Pernah mengisi', pt.pernah_mengisi, 'how_to_reg', 'ik-hijau', UI.angka(pt.peserta ? pt.pernah_mengisi / pt.peserta * 100 : 0, 0) + '% partisipasi') + kpi('Total isian', pt.total_isian, 'quiz', 'ik-ungu', 'form evaluasi terkirim') + kpi('Ambang tampil', d.min_responden, 'visibility_lock', 'ik-kuning', 'responden minimal') + '</div>' +
        '<div class="info-kartu">' + ic('event_available') + '<span>Periode evaluasi per peran: ' + UI.badge(per.status) + ' ' + (per.ada ? esc(UI.waktu(per.mulai)) + ' – ' + esc(UI.waktu(per.tutup)) + ' WITA' : '') + ' · Evaluasi widyaiswara terbuka setelah sesi terakhirnya selesai.</span></div>' +
        (d.hasil.length ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:16px">' + d.hasil.map(function (h, i) {
          return '<section class="kartu"><div class="kartu-kepala"><div style="min-width:0"><span class="lencana l-info">' + esc(h.label_peran) + '</span><h2 class="h-sm" style="margin-top:6px">' + esc(h.nama) + '</h2><p class="b-sm muted" style="margin:2px 0 0">' + h.responden + ' responden</p></div>' + (h.tampil ? '<div style="text-align:right"><span class="angka" style="font-size:30px;font-weight:700">' + UI.angka(h.rata, 2) + '</span><div class="cap muted">rata-rata (1–5)</div></div>' : '') + '</div>' +
            (h.tampil ? '<div id="ev-g' + i + '"></div>' + (h.komentar.length ? '<details style="margin-top:12px"><summary class="b-sm tebal">' + h.komentar.length + ' komentar (urutan diacak)</summary><div class="daftar" style="margin-top:8px">' + h.komentar.map(function (k) { return '<div class="item b-sm" style="white-space:pre-wrap">' + ic('format_quote') + '<span>' + esc(k) + '</span></div>'; }).join('') + '</div></details>' : '') : '<div class="peringatan-kartu">' + ic('visibility_off') + '<span>Hasil disembunyikan untuk menjaga anonimitas: baru <b>' + h.responden + '</b> dari minimal <b>' + d.min_responden + '</b> responden.</span></div>') + '</section>';
        }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada evaluasi yang terisi untuk angkatan ini.', 'quiz') + '</div>') + '</div>';
      d.hasil.forEach(function (h, i) { if (h.tampil) UI.grafikBatang($('#ev-g' + i), { label: h.per_pertanyaan.map(function (q) { return q.teks; }), data: h.per_pertanyaan.map(function (q) { return q.rata; }), max: 5 }); });
    };
    var muat = function () { v.muat('evaluasi.hasil', { id_angkatan: App.angkatan, peran: peran }, gambar, { ttl: 0 }); };
    $('#ev-peran').onchange = function () { peran = this.value; $('#ev-isi').innerHTML = UI.kerangka(3, 120); muat(); };
    $('#ev-xlsx').onclick = function () {
      if (!data) return;
      var rows = [['Peran', 'Nama', 'Responden', 'Pertanyaan', 'Rata-rata (1-5)', 'Jumlah jawaban']];
      data.hasil.forEach(function (h) { if (!h.tampil) rows.push([h.label_peran, h.nama, h.responden, '(disembunyikan, di bawah ambang ' + data.min_responden + ')', '', '']); else h.per_pertanyaan.forEach(function (q) { rows.push([h.label_peran, h.nama, h.responden, q.teks, q.rata, q.n]); }); });
      var kom = [['Peran', 'Nama', 'Komentar']]; data.hasil.forEach(function (h) { h.komentar.forEach(function (k) { kom.push([h.label_peran, h.nama, k]); }); });
      UI.unduhXlsx('hasil-evaluasi-' + App.angkatanNama().replace(/\s+/g, '-'), [{ nama: 'Rekap', rows: rows }, { nama: 'Komentar', rows: kom }]);
    };
    muat();
  } };

  /* ======================= Survei layanan (SKM / kustom) ======================= */
  H['adm/survei-layanan'] = { render: function (v) {
    var sa = App.role === 'superadmin', list;
    v.el.innerHTML = App.kepala('Survei Layanan', 'Survei Kepuasan Masyarakat (SKM, 9 unsur Permenpan RB 14/2017) atau survei kustom. Jawaban anonim; IKM dihitung otomatis.', '<button class="btn" id="sv-baru">' + ic('add') + 'Survei baru</button>', App.remahAngkatan()) + '<div class="kartu"><div id="sv-tbl">' + UI.kerangka(4, 50) + '</div></div>';
    var opsiAng = function () { return App.angkatanList().filter(function (a) { return a.status !== 'arsip'; }).map(function (a) { return { v: a.id, l: a.nama + ' · ' + a.program }; }); };
    var form = function (s) {
      s = s || { format: 'skm', status: 'aktif', id_angkatan: App.angkatan, pertanyaan: [] };
      var qs = (s.pertanyaan || []).filter(function (q) { return q.tipe !== 'skm'; }).map(function (q) { return { unsur: q.unsur || '', teks: q.teks, tipe: q.tipe, opsi: q.opsi || '', wajib: q.wajib !== 'tidak' }; });
      if (!qs.length) qs = [{ unsur: '', teks: '', tipe: 'skala', opsi: '', wajib: true }];
      var kunciQ = s.id_survei && s.responden > 0;
      var barisQ = function () { return qs.map(function (q, i) { return '<div class="kartu rapat" style="display:grid;gap:8px;grid-template-columns:minmax(0,1fr) minmax(0,2fr) 130px auto;align-items:end;margin-bottom:8px"><div class="fld"><label>Unsur</label><input class="inp" data-q="unsur" data-i="' + i + '" value="' + esc(q.unsur) + '" placeholder="opsional"></div><div class="fld"><label>Pertanyaan</label><input class="inp" data-q="teks" data-i="' + i + '" value="' + esc(q.teks) + '"></div><div class="fld"><label>Tipe</label><select class="inp" data-q="tipe" data-i="' + i + '">' + [['skala', 'Skala 1–5'], ['pilihan', 'Pilihan'], ['teks', 'Isian teks']].map(function (t) { return '<option value="' + t[0] + '"' + (q.tipe === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div><button type="button" class="ikon-btn" data-xq="' + i + '" aria-label="Hapus pertanyaan">' + ic('delete') + '</button>' + (q.tipe === 'pilihan' ? '<div class="fld" style="grid-column:1/-1"><label>Opsi jawaban (pisahkan dengan |)</label><input class="inp" data-q="opsi" data-i="' + i + '" value="' + esc(q.opsi) + '" placeholder="Ya|Tidak|Ragu-ragu"></div>' : '') + '<label class="cek" style="grid-column:1/-1"><input type="checkbox" data-q="wajib" data-i="' + i + '"' + (q.wajib ? ' checked' : '') + '> Wajib dijawab</label></div>'; }).join('') + '<button type="button" class="btn mini lunak" id="sv-addq">' + ic('add') + 'Tambah pertanyaan</button>'; };
      var bk = String(s.buka || ''), tt = String(s.tutup || '');
      UI.formModal({
        judul: s.id_survei ? 'Ubah survei' : 'Survei baru', lebar: 'sangat',
        atas: kunciQ ? '<div class="peringatan-kartu" style="margin-bottom:12px">' + ic('lock') + '<span>Sudah ada ' + s.responden + ' responden: format & pertanyaan tidak dapat diubah, hanya nama, deskripsi, waktu, dan status.</span></div>' : '',
        fields: [{ k: 'nama', label: 'Nama survei', wajib: true, col: 8, ph: 'mis. Survei Kepuasan Layanan Latsar Angkatan XII' }, { k: 'format', label: 'Format', tipe: 'select', kosong: false, col: 4, opsi: [{ v: 'skm', l: 'SKM (9 unsur, skala 1–4)' }, { v: 'kustom', l: 'Kustom' }] },
          { k: 'id_angkatan', label: 'Angkatan sasaran', tipe: 'select', opsi: opsiAng(), kosong: sa ? 'Semua angkatan' : '— Pilih angkatan —', wajib: !sa, col: 6 }, { k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: ['aktif', 'nonaktif'], col: 6 },
          { k: 'deskripsi', label: 'Pengantar untuk peserta', tipe: 'textarea', baris: 2 },
          { k: 'buka_t', label: 'Dibuka (tanggal)', tipe: 'tanggal', col: 3 }, { k: 'buka_j', label: 'Jam', tipe: 'jam', col: 3, bawaan: '00:00' }, { k: 'tutup_t', label: 'Ditutup (tanggal)', tipe: 'tanggal', col: 3 }, { k: 'tutup_j', label: 'Jam', tipe: 'jam', col: 3, bawaan: '23:59' },
          { k: 'wajib', label: 'Wajib diisi peserta (bila tidak dicentang: sukarela)', tipe: 'cek' },
          { k: 'qwrap', tipe: 'html', label: 'Pertanyaan survei kustom', html: '<div id="sv-q">' + barisQ() + '</div><p class="b-sm muted" id="sv-skm-info" style="margin:0">Format SKM memakai 9 unsur baku (persyaratan, prosedur, waktu, biaya, produk, kompetensi, perilaku, sarana, pengaduan) + isian saran.</p>' }],
        nilai: Object.assign({}, s, { buka_t: bk.slice(0, 10), buka_j: bk.slice(11, 16) || '00:00', tutup_t: tt.slice(0, 10), tutup_j: tt.slice(11, 16) || '23:59', wajib: s.wajib === 'ya' }),
        siap: function (el) {
          var wadah = $('#sv-q', el), fmt = $('[name=format]', el);
          var tampil = function () { var k = fmt.value === 'kustom'; wadah.hidden = !k; $('#sv-skm-info', el).hidden = k; };
          var ikat = function () {
            $('#sv-addq', el).onclick = function () { qs.push({ unsur: '', teks: '', tipe: 'skala', opsi: '', wajib: true }); wadah.innerHTML = barisQ(); ikat(); };
            $$('[data-xq]', el).forEach(function (b) { b.onclick = function () { qs.splice(+b.dataset.xq, 1); if (!qs.length) qs.push({ unsur: '', teks: '', tipe: 'skala', opsi: '', wajib: true }); wadah.innerHTML = barisQ(); ikat(); }; });
          };
          wadah.addEventListener('input', function (e) { var t = e.target; if (t.dataset.q && t.type !== 'checkbox') qs[+t.dataset.i][t.dataset.q] = t.value; });
          wadah.addEventListener('change', function (e) { var t = e.target; if (!t.dataset.q) return; qs[+t.dataset.i][t.dataset.q] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.q === 'tipe') { wadah.innerHTML = barisQ(); ikat(); } });
          fmt.onchange = tampil; if (kunciQ) { fmt.disabled = true; $$('input,select,button', wadah).forEach(function (x) { x.disabled = true; }); }
          ikat(); tampil();
        },
        simpan: function (d) {
          var o = { id_survei: s.id_survei || '', nama: d.nama, format: kunciQ ? s.format : d.format, id_angkatan: d.id_angkatan, status: d.status, deskripsi: d.deskripsi, buka: d.buka_t ? gabungWaktu(d.buka_t, d.buka_j) : '', tutup: d.tutup_t ? gabungWaktu(d.tutup_t, d.tutup_j) : '', wajib: d.wajib ? 'ya' : 'tidak' };
          if (o.buka && o.tutup && o.tutup <= o.buka) return Promise.reject(API.Galat('Waktu tutup harus setelah waktu buka.'));
          if (o.format === 'kustom') o.pertanyaan = qs.map(function (q) { return { unsur: q.unsur, teks: q.teks, tipe: q.tipe, opsi: q.opsi, wajib: q.wajib }; });
          return API.tulis('survei.simpan', o, { hapus: ['survei.', 'ps.survei'] });
        }, pesan: 'Survei tersimpan.', setelah: segar(['survei.'])
      });
    };
    var hasil = function (s) {
      var filterAng = s.id_angkatan ? '' : (sa ? '' : App.angkatan);
      var m = UI.modal({ judul: 'Hasil: ' + s.nama, lebar: 'sangat', isi: (sa && !s.id_angkatan ? '<div class="fld" style="max-width:340px;margin-bottom:12px"><label>Tampilkan untuk</label><select class="inp" id="sh-ang"><option value="">Semua angkatan</option>' + opsiAng().map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join('') + '</select></div>' : '') + '<div id="sh-isi">' + UI.kerangka(3, 80) + '</div>', kaki: '<button class="btn lunak" id="sh-xlsx" disabled>' + ic('table_view') + 'Excel</button><button class="btn lunak" id="sh-pdf" disabled>' + ic('picture_as_pdf') + 'Cetak</button><button class="btn" data-tutup>Tutup</button>' });
      var r0;
      var muat = function () {
        $('#sh-isi', m.el).innerHTML = UI.kerangka(3, 80);
        API.panggil('survei.hasil', { id_survei: s.id_survei, id_angkatan: filterAng }).then(function (r) {
          r0 = r; var box = $('#sh-isi', m.el);
          if (!r.tampil) { box.innerHTML = '<div class="peringatan-kartu">' + ic('visibility_off') + '<span>Baru <b>' + r.responden + '</b> responden. Hasil tampil setelah minimal <b>' + r.min_responden + '</b> responden untuk menjaga anonimitas.</span></div>'; return; }
          var h = '';
          if (r.skm) { var k = r.skm.kategori; h += '<div class="g-12" style="margin-bottom:16px"><div class="kartu s-4" style="text-align:center;background:var(--biru);color:#fff"><span class="eyebrow" style="color:#FFD500">Indeks Kepuasan Masyarakat</span><div style="font-size:48px;font-weight:800;line-height:1.1;margin:8px 0">' + UI.angka(r.skm.ikm, 2) + '</div><div class="h-sm">Mutu ' + esc(k.mutu) + ' · ' + esc(k.kinerja) + '</div><p class="b-sm" style="opacity:.85;margin:8px 0 0">' + r.responden + ' responden · NRR tertimbang ' + UI.angka(r.skm.nrr_tertimbang, 4) + '</p></div><div class="kartu s-8"><h3 class="h-sm" style="margin-bottom:10px">Nilai rata-rata per unsur (skala 1–4)</h3><div id="sh-unsur"></div></div></div><div class="tbl-wrap" style="margin-bottom:16px"><table class="tbl"><thead><tr><th>Unsur</th><th class="kanan">NRR</th><th class="kanan">Nilai konversi (×25)</th></tr></thead><tbody>' + r.skm.unsur.map(function (u) { return '<tr><td>' + esc(u.unsur) + '</td><td class="kanan mono">' + UI.angka(u.nrr, 3) + '</td><td class="kanan mono">' + UI.angka(u.nilai_konversi, 2) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="cap muted" style="margin:-8px 0 16px">IKM = Σ(NRR × 1/9) × 25. Mutu A ≥ 88,31 · B ≥ 76,61 · C ≥ 65,00 · D di bawahnya.</p>'; }
          h += r.pertanyaan.filter(function (q) { return !r.skm || q.tipe !== 'skm'; }).map(function (q, i) {
            return '<section class="kartu rapat" style="margin-bottom:12px"><b>' + (q.unsur ? esc(q.unsur) + ' — ' : '') + esc(q.teks) + '</b><p class="cap muted" style="margin:2px 0 8px">' + q.n + ' jawaban' + (q.rata !== undefined ? ' · rata-rata ' + UI.angka(q.rata, 2) : '') + '</p>' + (q.distribusi ? '<div id="sh-q' + i + '"></div>' : '<div class="daftar" style="max-height:260px;overflow:auto">' + ((q.teks_jawaban || []).length ? q.teks_jawaban.map(function (t) { return '<div class="item b-sm" style="white-space:pre-wrap">' + ic('format_quote') + '<span>' + esc(t) + '</span></div>'; }).join('') : '<span class="b-sm muted">Belum ada isian.</span>') + '</div>') + '</section>';
          }).join('');
          box.innerHTML = h;
          if (r.skm) UI.grafikBatang($('#sh-unsur', box), { label: r.skm.unsur.map(function (u) { return u.unsur; }), data: r.skm.unsur.map(function (u) { return u.nrr; }), max: 4 });
          r.pertanyaan.filter(function (q) { return !r.skm || q.tipe !== 'skm'; }).forEach(function (q, i) { if (q.distribusi) UI.grafikBatang($('#sh-q' + i, box), { label: q.tipe === 'pilihan' ? q.opsi : q.distribusi.map(function (x, j) { return 'Nilai ' + (j + 1); }), data: q.distribusi, max: Math.max.apply(null, q.distribusi.concat([1])), warna: '#22A559' }); });
          $('#sh-xlsx', m.el).disabled = false; $('#sh-pdf', m.el).disabled = false;
        }, function (e) { $('#sh-isi', m.el).innerHTML = UI.kosong(e.pesan, 'error'); });
      };
      var sel = $('#sh-ang', m.el); if (sel) sel.onchange = function () { filterAng = sel.value; muat(); };
      $('#sh-xlsx', m.el).onclick = function () {
        var r = r0, rows = [['Survei', s.nama], ['Responden', r.responden]];
        if (r.skm) { rows.push(['IKM', r.skm.ikm], ['Mutu', r.skm.kategori.mutu + ' (' + r.skm.kategori.kinerja + ')'], [], ['Unsur', 'NRR', 'Nilai konversi']); r.skm.unsur.forEach(function (u) { rows.push([u.unsur, u.nrr, u.nilai_konversi]); }); }
        var det = [['Unsur', 'Pertanyaan', 'Tipe', 'Jumlah jawaban', 'Rata-rata', 'Distribusi']]; r.pertanyaan.forEach(function (q) { det.push([q.unsur || '', q.teks, q.tipe, q.n, q.rata === undefined ? '' : q.rata, q.distribusi ? q.distribusi.join(' / ') : '']); });
        var teks = [['Pertanyaan', 'Jawaban']]; r.pertanyaan.forEach(function (q) { (q.teks_jawaban || []).forEach(function (t) { teks.push([q.teks, t]); }); });
        UI.unduhXlsx('hasil-survei-' + s.nama.replace(/[^\w]+/g, '-').slice(0, 40), [{ nama: 'Ringkasan', rows: rows }, { nama: 'Per pertanyaan', rows: det }, { nama: 'Saran', rows: teks }]);
      };
      $('#sh-pdf', m.el).onclick = function () { UI.cetak('Hasil ' + s.nama, $('#sh-isi', m.el).innerHTML, s.angkatan + ' · ' + r0.responden + ' responden'); };
      muat();
    };
    $('#sv-baru').onclick = function () { form(); };
    v.muat('survei.list', { id_angkatan: App.angkatan }, function (d) {
      list = d;
      UI.tabel($('#sv-tbl'), { data: list, filter: [{ k: 'status_waktu', label: 'Waktu', opsi: [{ v: 'buka', l: 'Dibuka' }, { v: 'belum', l: 'Belum dibuka' }, { v: 'tutup', l: 'Ditutup' }, { v: 'nonaktif', l: 'Nonaktif' }] }],
        kolom: [{ k: 'nama', label: 'Survei', r: function (s) { return '<b>' + esc(s.nama) + '</b><span class="sub">' + (s.format === 'skm' ? 'SKM · 9 unsur' : 'Kustom · ' + s.pertanyaan.length + ' pertanyaan') + (s.wajib === 'ya' ? ' · wajib' : ' · sukarela') + '</span>'; } },
          { k: 'angkatan', label: 'Sasaran' }, { k: 'buka', label: 'Waktu', r: function (s) { return s.buka || s.tutup ? esc(UI.waktu(s.buka) || '…') + ' –<br>' + esc(UI.waktu(s.tutup) || '…') : '<span class="muted">Tanpa batas</span>'; } },
          { k: 'status_waktu', label: 'Status', r: function (s) { return UI.badge(s.status_waktu); } }, { k: 'responden', label: 'Responden', cls: 'tengah' },
          { label: 'Aksi', cls: 'kanan', r: function (s) { return '<div class="aksi"><button class="btn mini" data-hs="' + esc(s.id_survei) + '">' + ic('analytics') + 'Hasil</button><button class="btn mini lunak" data-es="' + esc(s.id_survei) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-xs="' + esc(s.id_survei) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }],
        kosong: 'Belum ada survei. Buat survei SKM dalam satu klik.' });
      $('#sv-tbl').onclick = function (e) {
        var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? cari(list, 'id_survei', b.getAttribute(a)) : null; }, s;
        if ((s = g('data-hs'))) hasil(s);
        if ((s = g('data-es'))) form(s);
        if ((s = g('data-xs'))) UI.konfirmasi({ judul: 'Hapus survei?', pesan: s.responden ? 'Sudah ada responden: survei akan dinonaktifkan, jawaban tetap tersimpan.' : 'Survei dan pertanyaannya dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('survei.hapus', { id_survei: s.id_survei }, { hapus: ['survei.'] }).then(function (r) { segar(null, r.dinonaktifkan ? 'Survei dinonaktifkan.' : 'Survei dihapus.')(); }, UI.galat); });
      };
    }, { ttl: 0 });
  } };

  /* ======================= Pengumuman ======================= */
  H['adm/pengumuman'] = { render: function (v) {
    var sa = App.role === 'superadmin', md;
    v.el.innerHTML = App.kepala('Pengumuman', 'Kirim pengumuman ke angkatan atau kelompok tertentu. Penerima mendapat notifikasi di aplikasi.', '<button class="btn" id="pg-baru">' + ic('campaign') + 'Buat pengumuman</button>') + '<div class="kartu"><div id="pg-tbl">' + UI.kerangka(4, 50) + '</div></div>';
    var opsiKel = function (idA) { return md ? md.kelompok.filter(function (k) { return k.id_angkatan === idA; }).map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }) : []; };
    var form = function (p) {
      p = p || { id_angkatan: App.angkatan, status: 'aktif' };
      UI.formModal({ judul: p.id_pengumuman ? 'Ubah pengumuman' : 'Pengumuman baru', lebar: 'lebar', label: p.id_pengumuman ? 'Simpan' : 'Kirim', ikon: p.id_pengumuman ? 'save' : 'send',
        fields: [{ k: 'judul', label: 'Judul', wajib: true, maks: 200 }, { k: 'isi', label: 'Isi pengumuman', tipe: 'textarea', baris: 6, wajib: true, maks: 5000 },
          { k: 'id_angkatan', label: 'Angkatan', tipe: 'select', wajib: !sa, kosong: sa ? 'Semua angkatan & pengguna' : '— Pilih angkatan —', opsi: App.angkatanList().filter(function (a) { return a.status !== 'arsip'; }).map(function (a) { return { v: a.id, l: a.nama }; }), col: 6 },
          { k: 'id_kelompok', label: 'Kelompok', tipe: 'select', kosong: 'Semua kelompok', opsi: opsiKel(p.id_angkatan), col: 6 }, { k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: [{ v: 'aktif', l: 'Aktif (tampil)' }, { v: 'arsip', l: 'Arsip (disembunyikan)' }], col: 6 }],
        nilai: p,
        siap: function (el) { var a = $('[name=id_angkatan]', el), k = $('[name=id_kelompok]', el); a.onchange = function () { k.innerHTML = '<option value="">Semua kelompok</option>' + opsiKel(a.value).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join(''); }; },
        simpan: function (d) { d.id_pengumuman = p.id_pengumuman || ''; return API.tulis('pengumuman.simpan', d, { hapus: ['pengumuman.', 'notif.'] }); }, pesan: p.id_pengumuman ? 'Pengumuman diperbarui.' : 'Pengumuman terkirim.', setelah: segar(['pengumuman.']) });
    };
    $('#pg-baru').onclick = function () { form(); };
    v.muat('master.data', {}, function (d) { md = d; });
    v.muat('pengumuman.list', { semua: true }, function (list) {
      UI.tabel($('#pg-tbl'), { data: list, filter: [{ k: 'status', label: 'Status', opsi: ['aktif', 'arsip'] }],
        kolom: [{ k: 'judul', label: 'Pengumuman', r: function (p) { return '<b>' + esc(p.judul) + '</b><span class="sub" style="white-space:normal;max-width:520px;display:block">' + esc(String(p.isi).slice(0, 160)) + (String(p.isi).length > 160 ? '…' : '') + '</span>'; } },
          { k: 'angkatan', label: 'Sasaran', r: function (p) { return esc(p.angkatan) + (p.kelompok ? '<span class="sub">' + esc(p.kelompok) + '</span>' : ''); } }, { k: 'pembuat', label: 'Oleh', r: function (p) { return esc(p.pembuat || '-') + '<span class="sub">' + esc(UI.waktu(p.waktu)) + '</span>'; } },
          { k: 'status', label: 'Status', r: function (p) { return UI.badge(p.status); } },
          { label: 'Aksi', cls: 'kanan', r: function (p) { return '<div class="aksi"><button class="btn mini lunak" data-e="' + esc(p.id_pengumuman) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-h="' + esc(p.id_pengumuman) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }],
        kosong: 'Belum ada pengumuman.' });
      $('#pg-tbl').onclick = function (e) {
        var a = e.target.closest('[data-e]'), b = e.target.closest('[data-h]');
        if (a) form(cari(list, 'id_pengumuman', a.dataset.e));
        if (b) UI.konfirmasi({ judul: 'Hapus pengumuman?', pesan: 'Pengumuman tidak lagi tampil di akun penerima.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('pengumuman.hapus', { id_pengumuman: b.dataset.h }, { hapus: ['pengumuman.'] }).then(segar(null, 'Pengumuman dihapus.'), UI.galat); });
      };
    }, { ttl: 0 });
  } };

  /* ======================= Laporan ======================= */
  H['adm/laporan'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    var kel = '', tabAktif = 'peserta', data;
    v.el.innerHTML = App.kepala('Laporan ' + App.angkatanNama(), 'Rekap kehadiran, progres, tugas, evaluasi, judul aktualisasi, dan sertifikat per peserta & kelompok.', '<select class="inp" id="lp-kel" style="height:40px;width:auto"><option value="">Semua kelompok</option></select><button class="btn sek kecil" id="lp-segar">' + ic('refresh') + 'Hitung ulang</button><button class="btn kecil" id="lp-xlsx">' + ic('table_view') + 'Unduh Excel lengkap</button>', App.remahAngkatan()) + '<div id="lp-ring"></div>' + tab('lp-tab', [['peserta', 'Per peserta'], ['kelompok', 'Per kelompok'], ['penugasan', 'Per penugasan']], 'peserta') + '<div class="kartu"><div id="lp-isi">' + UI.kerangka(5, 46) + '</div></div>';
    var md;
    var rata = function (arr) { var a = arr.filter(function (x) { return x !== null && x !== undefined; }); return a.length ? Math.round(a.reduce(function (s, x) { return s + x; }, 0) / a.length * 10) / 10 : null; };
    var gambar = function () {
      if (!data) return;
      var ps = data.peserta, tot = ps.reduce(function (s, p) { return s + p.tugas_total; }, 0), dit = ps.reduce(function (s, p) { return s + p.tugas_diterima; }, 0);
      $('#lp-ring').innerHTML = '<div class="kpi-grid" style="margin-bottom:16px">' + kpi('Peserta', ps.length, 'groups', 'ik-biru', 'dihitung ' + esc(UI.waktu(data.dihitung))) + kpi('Rata-rata kehadiran', rata(ps.map(function (p) { return p.kehadiran; })) === null ? '-' : rata(ps.map(function (p) { return p.kehadiran; })) + '%', 'fact_check', 'ik-hijau', 'pertemuan yang sudah berlangsung') + kpi('Rata-rata progres', (rata(ps.map(function (p) { return p.progres; })) || 0) + '%', 'trending_up', 'ik-biru', 'kegiatan wajib') + kpi('Tugas diterima', tot ? Math.round(dit / tot * 100) + '%' : '-', 'assignment_turned_in', 'ik-kuning', dit + ' dari ' + tot) + kpi('Sertifikat terbit', ps.filter(function (p) { return p.sertifikat; }).length, 'workspace_premium', 'ik-ungu', 'peserta') + '</div>';
      var el = $('#lp-isi');
      if (tabAktif === 'peserta') UI.tabel(el, { data: ps, per: 20, ekspor: { nama: 'Laporan peserta ' + App.angkatanNama(), judul: 'Laporan Peserta — ' + App.angkatanNama() },
        kolom: [{ k: 'nama', label: 'Peserta', r: function (p) { return '<b>' + esc(p.nama) + '</b>'; }, teks: function (p) { return p.nama; } }, { k: 'nip', label: 'NIP', r: function (p) { return '<span class="mono b-sm">' + esc(p.nip) + '</span>'; } }, { k: 'kelompok', label: 'Kelompok' },
          { k: 'kehadiran', label: 'Hadir', r: function (p) { return p.kehadiran === null ? '-' : '<b style="color:' + (p.kehadiran >= 90 ? 'var(--ok)' : p.kehadiran >= 75 ? 'var(--warn)' : 'var(--bahaya)') + '">' + p.kehadiran + '%</b><span class="sub">H' + p.hadir + ' I' + p.izin + ' S' + p.sakit + ' A' + p.alpa + '</span>'; } },
          { k: 'progres', label: 'Progres', r: function (p) { return '<div class="bar-mini"><div class="jalur"><div class="isi" style="width:' + p.progres + '%"></div></div><span class="lbl">' + p.progres + '%</span></div>'; } },
          { k: 'tugas_diterima', label: 'Tugas', r: function (p) { return '<span class="mono b-sm">' + p.tugas_diterima + '/' + p.tugas_total + '</span>' + (p.tugas_revisi ? '<span class="sub">' + p.tugas_revisi + ' revisi</span>' : ''); }, teks: function (p) { return p.tugas_diterima + '/' + p.tugas_total; } },
          { k: 'nilai_rata', label: 'Nilai', cls: 'tengah', r: function (p) { return p.nilai_rata === null ? '-' : '<b>' + p.nilai_rata + '</b>'; } }, { k: 'evaluasi', label: 'Evaluasi', cls: 'tengah' }, { k: 'judul', label: 'Judul', r: function (p) { return p.judul === '-' ? '-' : UI.badge(p.judul); } }, { k: 'sertifikat', label: 'Sertifikat', r: function (p) { return p.sertifikat ? '<span class="mono b-sm">' + esc(p.sertifikat) + '</span>' : '-'; } }] });
      else if (tabAktif === 'kelompok') { el.innerHTML = '<div class="g-12" style="margin-bottom:16px"><div class="s-6"><h3 class="h-sm" style="margin-bottom:10px">Progres rata-rata per kelompok</h3><div id="lp-g1"></div></div><div class="s-6"><h3 class="h-sm" style="margin-bottom:10px">Kehadiran per kelompok</h3><div id="lp-g2"></div></div></div><div id="lp-t2"></div>'; UI.grafikBatang($('#lp-g1'), { label: data.kelompok.map(function (k) { return k.kelompok; }), data: data.kelompok.map(function (k) { return k.progres; }), max: 100, sufiks: '%' }); UI.grafikBatang($('#lp-g2'), { label: data.kelompok.map(function (k) { return k.kelompok; }), data: data.kelompok.map(function (k) { return k.kehadiran || 0; }), max: 100, sufiks: '%', warna: '#22A559' }); UI.tabel($('#lp-t2'), { data: data.kelompok, cari: false, ekspor: { nama: 'Laporan kelompok ' + App.angkatanNama() }, kolom: [{ k: 'kelompok', label: 'Kelompok' }, { k: 'peserta', label: 'Peserta', cls: 'tengah' }, { k: 'kehadiran', label: 'Kehadiran', r: function (k) { return k.kehadiran + '%'; } }, { k: 'progres', label: 'Progres', r: function (k) { return k.progres + '%'; } }, { k: 'nilai_rata', label: 'Nilai rata-rata', cls: 'tengah', r: function (k) { return k.nilai_rata === null ? '-' : k.nilai_rata; } }, { label: 'Tugas D/T/R/B', r: function (k) { var t = k.tugas; return '<span class="mono b-sm">' + t.diterima + '/' + t.terkumpul + '/' + t.perlu_revisi + '/' + t.belum + '</span>'; }, teks: function (k) { var t = k.tugas; return t.diterima + '/' + t.terkumpul + '/' + t.perlu_revisi + '/' + t.belum; } }] }); }
      else UI.tabel(el, { data: data.penugasan, cari: false, ekspor: { nama: 'Laporan penugasan ' + App.angkatanNama() }, kolom: [{ k: 'judul', label: 'Penugasan' }, { k: 'tenggat', label: 'Tenggat', r: function (p) { return esc(UI.waktu(p.tenggat)); } }, { label: 'Diterima', cls: 'tengah', r: function (p) { return p.ringkas.diterima; }, teks: function (p) { return p.ringkas.diterima; } }, { label: 'Terkumpul', cls: 'tengah', r: function (p) { return p.ringkas.terkumpul; }, teks: function (p) { return p.ringkas.terkumpul; } }, { label: 'Perlu revisi', cls: 'tengah', r: function (p) { return p.ringkas.perlu_revisi; }, teks: function (p) { return p.ringkas.perlu_revisi; } }, { label: 'Belum', cls: 'tengah', r: function (p) { return p.ringkas.belum; }, teks: function (p) { return p.ringkas.belum; } }], kosong: 'Belum ada penugasan.' });
    };
    var muat = function (paksa) { v.muat('laporan.ringkas', { id_angkatan: App.angkatan, id_kelompok: kel, fresh: paksa ? true : undefined }, function (d) { data = d; gambar(); }, paksa ? { paksa: true } : { ttl: 0 }); };
    pasangTab('lp-tab', function (t) { tabAktif = t; gambar(); });
    $('#lp-kel').onchange = function () { kel = this.value; $('#lp-isi').innerHTML = UI.kerangka(5, 46); muat(); };
    $('#lp-segar').onclick = function () { muat(true); };
    $('#lp-xlsx').onclick = function () {
      if (!data) return;
      var P = [['Nama', 'NIP', 'Instansi', 'Kelompok', 'Kehadiran %', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Progres %', 'Tugas diterima', 'Tugas terkumpul', 'Tugas revisi', 'Tugas belum', 'Nilai rata-rata', 'Evaluasi', 'Judul aktualisasi', 'Nomor sertifikat']].concat(data.peserta.map(function (p) { return [p.nama, String(p.nip), p.instansi, p.kelompok, p.kehadiran === null ? '' : p.kehadiran, p.hadir, p.izin, p.sakit, p.alpa, p.progres, p.tugas_diterima, p.tugas_terkumpul, p.tugas_revisi, p.tugas_belum, p.nilai_rata === null ? '' : p.nilai_rata, p.evaluasi, p.judul, p.sertifikat]; }));
      var Kl = [['Kelompok', 'Peserta', 'Kehadiran %', 'Progres %', 'Nilai rata-rata', 'Diterima', 'Terkumpul', 'Perlu revisi', 'Belum']].concat(data.kelompok.map(function (k) { return [k.kelompok, k.peserta, k.kehadiran, k.progres, k.nilai_rata === null ? '' : k.nilai_rata, k.tugas.diterima, k.tugas.terkumpul, k.tugas.perlu_revisi, k.tugas.belum]; }));
      var Pg = [['Penugasan', 'Tenggat', 'Diterima', 'Terkumpul', 'Perlu revisi', 'Belum']].concat(data.penugasan.map(function (p) { return [p.judul, p.tenggat, p.ringkas.diterima, p.ringkas.terkumpul, p.ringkas.perlu_revisi, p.ringkas.belum]; }));
      UI.unduhXlsx('laporan-' + App.angkatanNama().replace(/\s+/g, '-') + '-' + UI.hariIni(), [{ nama: 'Peserta', rows: P }, { nama: 'Kelompok', rows: Kl }, { nama: 'Penugasan', rows: Pg }]);
    };
    v.muat('master.data', {}, function (d) { md = d; var s = $('#lp-kel'); if (s && s.options.length === 1) md.kelompok.filter(function (k) { return k.id_angkatan === App.angkatan; }).forEach(function (k) { s.insertAdjacentHTML('beforeend', '<option value="' + esc(k.id_kelompok) + '">' + esc(k.nama_kelompok) + '</option>'); }); });
    muat();
  } };

  /* ======================= [SA] Program & gelombang ======================= */
  H['adm/program-gelombang'] = { render: function (v) {
    var md;
    v.el.innerHTML = App.kepala('Program & Gelombang', 'Program pelatihan (Latsar CPNS, Orientasi PPPK, BIMTEK, …) beserta gelombangnya. Angkatan dibuat di menu Angkatan & Kelompok.', '<button class="btn sek" id="pr-baru">' + ic('add') + 'Program</button><button class="btn" id="gl-baru">' + ic('add') + 'Gelombang</button>') + '<div class="tumpuk"><section class="kartu"><h2 class="h-sm" style="margin-bottom:12px">Program</h2><div id="pr-tbl">' + UI.kerangka(3, 46) + '</div></section><section class="kartu"><h2 class="h-sm" style="margin-bottom:12px">Gelombang</h2><div id="gl-tbl">' + UI.kerangka(3, 46) + '</div></section></div>';
    var formP = function (p) { p = p || { status: 'aktif', ada_aktualisasi: 'tidak', min_kehadiran: 80 }; UI.formModal({ judul: p.id_program ? 'Ubah program' : 'Program baru', lebar: 'lebar', fields: [{ k: 'nama_program', label: 'Nama program', wajib: true, col: 8 }, { k: 'kode', label: 'Kode (untuk nomor sertifikat)', col: 4, ph: 'LATSAR' }, { k: 'jenis', label: 'Jenis', col: 6, ph: 'Latsar CPNS / Orientasi PPPK / BIMTEK' }, { k: 'min_kehadiran', label: 'Kehadiran minimal untuk sertifikat (%)', tipe: 'angka', min: 0, max: 100, col: 6 }, { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea', baris: 2 }, { k: 'ada_aktualisasi', label: 'Ada aktualisasi (judul, rancangan, laporan)', tipe: 'cek', col: 6 }, { k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: ['aktif', 'nonaktif'], col: 6 }], nilai: Object.assign({}, p, { ada_aktualisasi: p.ada_aktualisasi === 'ya' }), simpan: function (d) { d.id_program = p.id_program || ''; d.ada_aktualisasi = d.ada_aktualisasi ? 'ya' : 'tidak'; return API.tulis('program.simpan', d, { hapus: ['master.'] }); }, pesan: 'Program tersimpan.', setelah: segar(['master.']) }); };
    var formG = function (g) { g = g || { status: 'aktif' }; UI.formModal({ judul: g.id_gelombang ? 'Ubah gelombang' : 'Gelombang baru', fields: [{ k: 'id_program', label: 'Program', tipe: 'select', wajib: true, opsi: md.program.map(function (p) { return { v: p.id_program, l: p.nama_program }; }) }, { k: 'nama', label: 'Nama gelombang', wajib: true, ph: 'mis. Gelombang II' }, { k: 'tanggal_mulai', label: 'Mulai', tipe: 'tanggal', col: 6 }, { k: 'tanggal_selesai', label: 'Selesai', tipe: 'tanggal', col: 6 }, { k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: ['aktif', 'selesai'] }], nilai: g, simpan: function (d) { d.id_gelombang = g.id_gelombang || ''; return API.tulis('gelombang.simpan', d, { hapus: ['master.'] }); }, pesan: 'Gelombang tersimpan.', setelah: segar(['master.']) }); };
    $('#pr-baru').onclick = function () { formP(); };
    $('#gl-baru').onclick = function () { if (md) formG(); };
    v.muat('master.data', {}, function (d) {
      md = d;
      UI.tabel($('#pr-tbl'), { data: d.program, cari: false, kolom: [{ k: 'nama_program', label: 'Program', r: function (p) { return '<b>' + esc(p.nama_program) + '</b><span class="sub">' + esc(p.jenis || '') + '</span>'; } }, { k: 'kode', label: 'Kode', r: function (p) { return '<span class="mono">' + esc(p.kode || '-') + '</span>'; } }, { k: 'min_kehadiran', label: 'Hadir min.', r: function (p) { return esc(p.min_kehadiran || 0) + '%'; } }, { k: 'ada_aktualisasi', label: 'Aktualisasi', r: function (p) { return p.ada_aktualisasi === 'ya' ? UI.badge('aktif', 'Ya') : '<span class="muted">Tidak</span>'; } }, { k: 'status', label: 'Status', r: function (p) { return UI.badge(p.status); } }, { label: 'Aksi', cls: 'kanan', r: function (p) { return '<div class="aksi"><button class="btn mini lunak" data-ep="' + esc(p.id_program) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-hp="' + esc(p.id_program) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }], kosong: 'Belum ada program.' });
      UI.tabel($('#gl-tbl'), { data: d.gelombang.map(function (g) { return Object.assign({ program: (cari(d.program, 'id_program', g.id_program) || {}).nama_program || '-', angkatan: d.semua_angkatan.filter(function (a) { return a.gelombang === g.nama && a.program === ((cari(d.program, 'id_program', g.id_program) || {}).nama_program); }).length }, g); }), filter: [{ k: 'program', label: 'Program', opsi: d.program.map(function (p) { return p.nama_program; }) }], kolom: [{ k: 'nama', label: 'Gelombang', r: function (g) { return '<b>' + esc(g.nama) + '</b><span class="sub">' + esc(g.program) + '</span>'; } }, { k: 'tanggal_mulai', label: 'Periode', r: function (g) { return g.tanggal_mulai ? esc(UI.tgl(g.tanggal_mulai, true)) + ' – ' + esc(UI.tgl(g.tanggal_selesai, true)) : '-'; } }, { k: 'angkatan', label: 'Angkatan', cls: 'tengah' }, { k: 'status', label: 'Status', r: function (g) { return UI.badge(g.status); } }, { label: 'Aksi', cls: 'kanan', r: function (g) { return '<div class="aksi"><button class="btn mini lunak" data-eg="' + esc(g.id_gelombang) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-hg="' + esc(g.id_gelombang) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }], kosong: 'Belum ada gelombang.' });
    });
    v.el.addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? b.getAttribute(a) : null; }, id;
      if (!md) return;
      if ((id = g('data-ep'))) formP(cari(md.program, 'id_program', id));
      if ((id = g('data-eg'))) formG(cari(md.gelombang, 'id_gelombang', id));
      if ((id = g('data-hp'))) UI.konfirmasi({ judul: 'Hapus program?', pesan: 'Hanya program tanpa gelombang yang dapat dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('program.hapus', { id_program: id }, { hapus: ['master.'] }).then(segar(['master.'], 'Program dihapus.'), UI.galat); });
      if ((id = g('data-hg'))) UI.konfirmasi({ judul: 'Hapus gelombang?', pesan: 'Hanya gelombang tanpa angkatan yang dapat dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('gelombang.hapus', { id_gelombang: id }, { hapus: ['master.'] }).then(segar(['master.'], 'Gelombang dihapus.'), UI.galat); });
    });
  } };

  /* ======================= [SA] Pengguna ======================= */
  H['adm/pengguna'] = { render: function (v) {
    var PERAN = { superadmin: 'Superadmin', pic: 'PIC', widyaiswara: 'Widyaiswara', peserta: 'Peserta' }, list;
    v.el.innerHTML = App.kepala('Pengguna', 'Akun Superadmin, PIC, dan widyaiswara. Akun peserta dikelola di menu Peserta / Impor Data. Kata sandi awal acak dan wajib diganti saat login pertama.', '<a class="btn sek" href="#/impor-data?jenis=widyaiswara">' + ic('upload_file') + 'Impor widyaiswara</a><button class="btn" id="pn-baru">' + ic('person_add') + 'Akun baru</button>') + '<div class="kartu"><div id="pn-tbl">' + UI.kerangka(5, 46) + '</div></div>';
    var form = function (u) {
      u = u || { role: 'widyaiswara' };
      UI.formModal({ judul: u.id ? 'Ubah akun' : 'Akun baru', lebar: 'lebar', fields: [{ k: 'role', label: 'Peran', tipe: 'select', kosong: false, opsi: (u.role === 'peserta' ? ['peserta'] : ['widyaiswara', 'pic', 'superadmin']).map(function (r) { return { v: r, l: PERAN[r] }; }), col: 6 }, { k: 'nama', label: 'Nama lengkap (dengan gelar)', wajib: true, col: 6 }, { k: 'nip', label: 'NIP', col: 6, bantu: 'Bila diisi, NIP menjadi username.' }, { k: 'username', label: 'Username', col: 6, bantu: 'Kosongkan untuk memakai NIP.' }, { k: 'email', label: 'Email', tipe: 'email', col: 6 }, { k: 'no_hp', label: 'Nomor HP', col: 6 }, { k: 'instansi_unit_kerja', label: 'Instansi / unit kerja', col: 6 }, { k: 'jabatan', label: 'Jabatan', col: 6 }],
        nilai: u, simpan: function (d) { d.id = u.id || ''; if (!d.nip && !d.username) return Promise.reject(API.Galat('Isi NIP atau username.')); return API.tulis('pengguna.simpan', d, { hapus: ['pengguna.', 'master.'] }); }, pesan: u.id ? 'Akun tersimpan.' : 'Akun dibuat.', setelah: function (r) { if (r && r.akun_awal) App.adm.akunAwal(r.akun_awal); App.segarkan(); } });
    };
    $('#pn-baru').onclick = function () { form(); };
    v.muat('pengguna.list', {}, function (d) {
      list = d.filter(function (u) { return u.role !== 'peserta'; }).concat(d.filter(function (u) { return u.role === 'peserta'; }));
      UI.tabel($('#pn-tbl'), { data: list, per: 20, ekspor: { nama: 'Daftar pengguna' }, filter: [{ k: 'role', label: 'Peran', opsi: Object.keys(PERAN).map(function (r) { return { v: r, l: PERAN[r] }; }) }, { k: 'status', label: 'Status', opsi: ['aktif', 'nonaktif'] }],
        kolom: [{ k: 'nama', label: 'Nama', r: function (u) { return '<b>' + esc(u.nama) + '</b><span class="sub">' + esc(u.instansi_unit_kerja || u.angkatan || '') + '</span>'; } }, { k: 'username', label: 'Username', r: function (u) { return '<span class="mono b-sm">' + esc(u.username) + '</span>'; } }, { k: 'role', label: 'Peran', r: function (u) { return '<span class="lencana ' + (u.role === 'superadmin' ? 'l-bahaya' : u.role === 'pic' ? 'l-info' : u.role === 'widyaiswara' ? 'l-ungu' : 'l-netral') + '">' + esc(PERAN[u.role] || u.role) + '</span>'; }, teks: function (u) { return PERAN[u.role]; } },
          { k: 'status', label: 'Status', r: function (u) { return UI.badge(u.status) + (u.wajib_ganti_sandi === 'ya' ? '<span class="sub">belum ganti sandi</span>' : ''); } }, { k: 'terakhir_login', label: 'Terakhir masuk', r: function (u) { return u.terakhir_login ? esc(UI.waktu(u.terakhir_login)) : '<span class="muted">Belum pernah</span>'; } },
          { label: 'Aksi', cls: 'kanan', r: function (u) { return '<div class="aksi"><button class="btn mini lunak" data-e="' + esc(u.id) + '" title="Ubah">' + ic('edit') + '</button><button class="btn mini lunak" data-r="' + esc(u.id) + '" title="Reset sandi">' + ic('key') + '</button>' + (String(u.id) !== String(App.user.id) ? '<button class="btn mini ' + (u.status === 'aktif' ? 'hantu' : 'hijau') + '" data-s="' + esc(u.id) + '" title="' + (u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '">' + ic(u.status === 'aktif' ? 'person_off' : 'person_check') + '</button>' : '') + '</div>'; } }] });
    }, { ttl: 0 });
    $('#pn-tbl').addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? cari(list, 'id', b.getAttribute(a)) : null; }, u;
      if ((u = g('data-e'))) form(u);
      if ((u = g('data-r'))) UI.konfirmasi({ judul: 'Reset kata sandi ' + u.nama + '?', pesan: 'Kata sandi baru dibuat acak dan semua sesi akun ini diakhiri.', ya: 'Reset' }).then(function (ya) { if (ya) API.tulis('pengguna.resetSandi', { id: u.id }, { hapus: ['pengguna.'] }).then(function (r) { App.adm.akunAwal(r.akun_awal, 'Kata sandi baru'); }, UI.galat); });
      if ((u = g('data-s'))) { var akt = u.status === 'aktif'; UI.konfirmasi({ judul: (akt ? 'Nonaktifkan ' : 'Aktifkan ') + u.nama + '?', pesan: akt ? 'Pengguna tidak dapat masuk dan sesinya diakhiri.' : 'Pengguna dapat masuk kembali.', bahaya: akt, ya: akt ? 'Nonaktifkan' : 'Aktifkan' }).then(function (ya) { if (ya) API.tulis('pengguna.status', { id: u.id, status: akt ? 'nonaktif' : 'aktif' }, { hapus: ['pengguna.', 'master.'] }).then(segar(null, 'Status akun diperbarui.'), UI.galat); }); }
    });
  } };

  /* ======================= [SA] Bank pertanyaan evaluasi ======================= */
  H['adm/bank-pertanyaan'] = { render: function (v) {
    var list, peran = 'pengajar';
    v.el.innerHTML = App.kepala('Bank Pertanyaan Evaluasi', 'Pertanyaan evaluasi per peran (skala 1–5 atau isian). Pertanyaan yang sudah pernah dijawab hanya dapat dinonaktifkan agar rekap lama tetap utuh.', '<button class="btn" id="bp-baru">' + ic('add') + 'Pertanyaan</button>') + tab('bp-tab', Object.keys(LABEL_PERAN).map(function (p) { return [p, LABEL_PERAN[p]]; }), peran) + '<div class="kartu"><div id="bp-isi">' + UI.kerangka(4, 46) + '</div></div>';
    var form = function (q) { q = q || { peran: peran, tipe: 'skala', wajib: 'ya', aktif: 'ya', urutan: (list || []).filter(function (x) { return x.peran === peran; }).length + 1 }; UI.formModal({ judul: q.id_pertanyaan ? 'Ubah pertanyaan' : 'Pertanyaan baru', fields: [{ k: 'peran', label: 'Peran yang dievaluasi', tipe: 'select', kosong: false, opsi: Object.keys(LABEL_PERAN).map(function (p) { return { v: p, l: LABEL_PERAN[p] }; }), col: 6 }, { k: 'tipe', label: 'Tipe jawaban', tipe: 'select', kosong: false, opsi: [{ v: 'skala', l: 'Skala 1–5' }, { v: 'teks', l: 'Isian (komentar)' }], col: 6 }, { k: 'teks', label: 'Pertanyaan', tipe: 'textarea', baris: 3, wajib: true, maks: 500 }, { k: 'urutan', label: 'Urutan', tipe: 'angka', min: 1, col: 4 }, { k: 'wajib', label: 'Wajib dijawab', tipe: 'cek', col: 4 }, { k: 'aktif', label: 'Aktif', tipe: 'cek', col: 4 }], nilai: Object.assign({}, q, { wajib: q.wajib === 'ya', aktif: q.aktif === 'ya' }), simpan: function (d) { d.id_pertanyaan = q.id_pertanyaan || ''; d.wajib = d.wajib ? 'ya' : 'tidak'; d.aktif = d.aktif ? 'ya' : 'tidak'; return API.tulis('evaluasi.simpanPertanyaan', d, { hapus: ['evaluasi.'] }); }, pesan: 'Pertanyaan tersimpan.', setelah: segar(['evaluasi.']) }); };
    var gambar = function () {
      if (!list) return;
      var rows = list.filter(function (q) { return q.peran === peran; });
      UI.tabel($('#bp-isi'), { data: rows, cari: false, urut: 'urutan', kolom: [{ k: 'urutan', label: 'No', cls: 'tengah', r: function (q) { return esc(q.urutan); }, teks: function (q) { return Number(q.urutan); } }, { k: 'teks', label: 'Pertanyaan', r: function (q) { return '<span style="white-space:normal">' + esc(q.teks) + '</span>'; } }, { k: 'tipe', label: 'Tipe', r: function (q) { return q.tipe === 'teks' ? 'Isian' : 'Skala 1–5'; } }, { k: 'wajib', label: 'Wajib', r: function (q) { return q.wajib === 'ya' ? 'Ya' : 'Tidak'; } }, { k: 'aktif', label: 'Status', r: function (q) { return UI.badge(q.aktif === 'ya' ? 'aktif' : 'nonaktif'); } }, { label: 'Aksi', cls: 'kanan', r: function (q) { return '<div class="aksi"><button class="btn mini lunak" data-e="' + esc(q.id_pertanyaan) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-h="' + esc(q.id_pertanyaan) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }], kosong: 'Belum ada pertanyaan untuk peran ' + LABEL_PERAN[peran] + '.' });
    };
    $('#bp-baru').onclick = function () { form(); };
    pasangTab('bp-tab', function (t) { peran = t; gambar(); });
    $('#bp-isi').addEventListener('click', function (e) {
      var a = e.target.closest('[data-e]'), b = e.target.closest('[data-h]');
      if (a) form(cari(list, 'id_pertanyaan', a.dataset.e));
      if (b) UI.konfirmasi({ judul: 'Hapus pertanyaan?', pesan: 'Bila sudah pernah dijawab, pertanyaan hanya dinonaktifkan.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('evaluasi.hapusPertanyaan', { id_pertanyaan: b.dataset.h }, { hapus: ['evaluasi.'] }).then(function (r) { segar(null, r.dinonaktifkan ? 'Pertanyaan dinonaktifkan.' : 'Pertanyaan dihapus.')(); }, UI.galat); });
    });
    v.muat('evaluasi.bank', {}, function (d) { list = d; gambar(); }, { ttl: 0 });
  } };

  /* ======================= [SA] Pengaturan + status sistem ======================= */
  var GRUP_SET = [
    ['Identitas aplikasi', 'badge', ['nama_aplikasi', 'subjudul', 'instansi', 'alamat', 'telepon', 'email_kontak', 'slogan', 'url_frontend']],
    ['Kop, penandatangan & sertifikat', 'workspace_premium', ['kop_baris1', 'kop_baris2', 'penandatangan_nama', 'penandatangan_jabatan', 'penandatangan_nip', 'format_nomor_sertifikat']],
    ['Kebijakan & privasi', 'policy', ['min_responden', 'wi_lihat_hasil_evaluasi', 'nip_hanya_superadmin', 'arsip_akses_pic', 'akhir_pekan_libur']],
    ['Operasional', 'tune', ['ukuran_maks_mb', 'kode_absen_panjang', 'sesi_jam', 'backup_simpan', 'email_notif_aktif']]
  ];
  var PILIHAN_SET = { wi_lihat_hasil_evaluasi: ['ya', 'tidak'], nip_hanya_superadmin: ['ya', 'tidak'], akhir_pekan_libur: ['ya', 'tidak'], email_notif_aktif: ['ya', 'tidak'], arsip_akses_pic: ['baca', 'tutup'] };
  var ANGKA_SET = { min_responden: 1, ukuran_maks_mb: 1, kode_absen_panjang: 4, sesi_jam: 1, backup_simpan: 1 };
  H['adm/pengaturan'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Pengaturan', 'Pengaturan umum aplikasi. Rahasia (kunci sesi, kunci QR, sandi darurat) tersimpan di Script Properties dan tidak pernah ditampilkan.') + '<div class="g-12"><div class="s-8" id="st-form">' + UI.kerangka(4, 120) + '</div><div class="s-4 tumpuk"><section class="kartu" id="st-logo">' + UI.kerangka(1, 120) + '</section><section class="kartu" id="st-aman">' + UI.kerangka(1, 120) + '</section><section class="kartu" id="st-sis">' + UI.kerangka(2, 60) + '</section></div></div>';
    v.muat('pengaturan.get', {}, function (d) {
      var nilai = {}, ket = {};
      d.pengaturan.forEach(function (s) { nilai[s.kunci] = s.nilai; ket[s.kunci] = s.keterangan; });
      var awal = Object.assign({}, nilai);
      $('#st-form').innerHTML = '<form id="f-set" novalidate class="tumpuk">' + GRUP_SET.map(function (g) {
        return '<section class="kartu"><div class="kartu-kepala"><h2 class="h-sm">' + ic(g[1]) + ' ' + esc(g[0]) + '</h2></div><div class="form">' + g[2].map(function (k) {
          var f = { k: k, label: ket[k] || k, col: k === 'alamat' || k === 'url_frontend' || k === 'format_nomor_sertifikat' || k === 'slogan' ? 12 : 6 };
          if (PILIHAN_SET[k]) { f.tipe = 'select'; f.kosong = false; f.opsi = PILIHAN_SET[k]; }
          else if (ANGKA_SET[k]) { f.tipe = 'angka'; f.min = ANGKA_SET[k]; }
          if (k === 'url_frontend') { f.tipe = 'url'; f.ph = 'https://username.github.io/sipijar'; f.bantu = 'Dipakai untuk tautan QR verifikasi & QR kode absen. Isi dengan alamat GitHub Pages Anda.'; }
          if (k === 'format_nomor_sertifikat') f.bantu = 'Penanda: {urut} {kode} {tahun} {angkatan}';
          return UI.fieldHtml(f, nilai[k]);
        }).join('') + '</div></section>';
      }).join('') + '<div class="galat-form" hidden></div><div class="bilah-simpan"><button type="button" class="btn hantu" id="st-reset">Batalkan perubahan</button><button class="btn" id="st-simpan">' + ic('save') + 'Simpan pengaturan</button></div></form>';
      var f = $('#f-set');
      if (!nilai.url_frontend) { var uf = $('[name=url_frontend]', f); if (uf) uf.closest('.fld').insertAdjacentHTML('beforeend', '<button type="button" class="btn mini lunak" id="st-isi-url" style="justify-self:start;margin-top:6px">' + ic('link') + 'Isi dengan alamat halaman ini</button>'); var bu = $('#st-isi-url'); if (bu) bu.onclick = function () { uf.value = (location.origin + location.pathname).replace(/index\.html$/, '').replace(/\/+$/, ''); }; }
      $('#st-reset').onclick = function () { App.segarkan(); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var dt = UI.bacaForm(f), ubah = {};
        Object.keys(dt).forEach(function (k) { if (String(dt[k]) !== String(awal[k] === undefined ? '' : awal[k])) ubah[k] = dt[k]; });
        if (!Object.keys(ubah).length) { UI.toast('Tidak ada perubahan.', 'info'); return; }
        var b = $('#st-simpan'); b.classList.add('memuat');
        API.tulis('pengaturan.simpan', { pengaturan: ubah }, { hapus: ['pengaturan.', 'boot'] }).then(function (r) {
          b.classList.remove('memuat'); Object.assign(awal, ubah); App.pengaturan = Object.assign({}, App.pengaturan, ubah);
          try { localStorage.setItem('sipijar_publik', JSON.stringify(App.pengaturan)); } catch (x) { }
          if (App.terapkanMerek) App.terapkanMerek(); App.perbaruiBoot(); UI.toast(r.disimpan + ' pengaturan disimpan.');
        }, function (err) { b.classList.remove('memuat'); UI.galat(err); });
      };
      var logo = App.pengaturan.logo_url || nilai.logo_url;
      $('#st-logo').innerHTML = '<h2 class="h-sm" style="margin-bottom:12px">Logo instansi</h2><div style="display:flex;gap:14px;align-items:center"><div class="logo" style="width:72px;height:72px;border-radius:16px;background:var(--biru-pudar);display:grid;place-items:center;overflow:hidden" id="st-logo-img">' + (logo ? '<img src="' + esc(logo) + '" alt="Logo" style="max-width:100%;max-height:100%">' : ic('account_balance')) + '</div><div style="display:grid;gap:6px"><label class="btn kecil lunak" style="cursor:pointer">' + ic('upload') + 'Ganti logo<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden id="st-logo-f"></label><span class="cap muted">PNG/JPG/SVG/WebP, maks 1 MB. Tampil di header, login, dan dokumen.</span></div></div>';
      $('#st-logo-f').onchange = function () {
        var fl = this.files[0]; if (!fl) return;
        if (fl.size > 1024 * 1024) { UI.toast('Ukuran logo maksimal 1 MB.', 'warn'); return; }
        var rd = new FileReader();
        rd.onload = function () { UI.toast('Mengunggah logo…', 'info'); API.tulis('pengaturan.logo', { data: rd.result }, { hapus: ['pengaturan.'] }).then(function (r) { App.pengaturan.logo_url = r.logo_url; try { localStorage.setItem('sipijar_publik', JSON.stringify(App.pengaturan)); } catch (x) { } $('#st-logo-img').innerHTML = '<img src="' + esc(r.logo_url) + '" alt="Logo" style="max-width:100%;max-height:100%">'; if (App.terapkanMerek) App.terapkanMerek(); UI.toast('Logo diperbarui.'); }, UI.galat); };
        rd.readAsDataURL(fl);
      };
      var rh = d.rahasia, sd = d.sumber_daya;
      $('#st-aman').innerHTML = '<h2 class="h-sm" style="margin-bottom:12px">' + ic('shield_lock') + ' Keamanan</h2><div class="daftar">' + [['SESSION_SECRET', 'Kunci tanda tangan sesi'], ['QR_SECRET', 'Kunci tanda tangan QR'], ['PASS_PEPPER', 'Pepper kata sandi'], ['EMERGENCY', 'Akses darurat']].map(function (x) { return '<div class="item"><span class="ikon-kotak ' + (rh[x[0]] ? 'ik-hijau' : 'ik-merah') + '" style="width:30px;height:30px">' + ic(rh[x[0]] ? 'check' : 'close') + '</span><div class="isi"><b class="b-sm">' + esc(x[1]) + '</b><span class="cap muted">' + (rh[x[0]] ? 'Tersimpan di Script Properties' : 'Belum ada — jalankan setupAppEnvironment') + '</span></div></div>'; }).join('') + '</div><p class="cap muted" style="margin:10px 0 0">Spreadsheet: <span class="mono">' + esc(sd.spreadsheet) + '</span><br>Folder: <span class="mono">' + esc(sd.folder_root) + '</span><br>Reset akses darurat / rotasi kunci sesi dilakukan dari editor Apps Script (<span class="mono">resetAksesDarurat</span>, <span class="mono">rotasiSecretSesi</span>).</p>';
    }, { ttl: 0 });
    v.muat('sistem.status', {}, function (s) {
      var pakai = Math.round(s.sel_terpakai / s.batas_sel * 1000) / 10;
      $('#st-sis').innerHTML = '<h2 class="h-sm" style="margin-bottom:12px">' + ic('monitor_heart') + ' Status sistem</h2><div class="b-sm" style="display:grid;gap:6px"><span>Versi backend <b>' + esc(s.versi) + '</b> · ' + esc(s.zona_waktu) + '</span><span>Waktu server ' + esc(s.waktu_server) + '</span><span>Kuota email tersisa hari ini: <b>' + (s.kuota_email === null ? '-' : s.kuota_email) + '</b></span><span>Pemicu terjadwal: ' + (s.trigger.length ? s.trigger.map(function (t) { return '<span class="lencana l-netral mono">' + esc(t) + '</span>'; }).join(' ') : '<span class="lencana l-bahaya">tidak ada</span>') + '</span></div><div style="margin-top:12px"><div style="display:flex;justify-content:space-between" class="b-sm"><span>Sel spreadsheet terpakai</span><b>' + pakai + '%</b></div><div class="bar-mini" style="margin-top:4px"><div class="jalur" style="flex:1"><div class="isi" style="width:' + Math.min(100, pakai) + '%;background:' + (pakai > 80 ? 'var(--bahaya)' : pakai > 60 ? 'var(--warn)' : 'var(--biru)') + '"></div></div></div><p class="cap muted" style="margin:4px 0 0">' + UI.angka(s.sel_terpakai) + ' dari ' + UI.angka(s.batas_sel) + ' sel. Arsipkan angkatan selesai agar tetap ringan.</p></div><details style="margin-top:10px"><summary class="b-sm tebal">Jumlah baris per tabel</summary><div class="tbl-wrap" style="margin-top:8px;max-height:260px"><table class="tbl"><tbody>' + s.tabel.map(function (t) { return '<tr><td class="b-sm">' + esc(t.nama) + '</td><td class="kanan mono b-sm">' + UI.angka(t.baris) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    }, { ttl: 0 });
  } };

  /* ======================= [SA] Backup, migrasi, log ======================= */
  H['adm/backup'] = { render: function (v) {
    var tabAktif = 'backup';
    v.el.innerHTML = App.kepala('Backup, Migrasi & Log', 'Salinan spreadsheet dibuat otomatis setiap hari. Migrasi membaca spreadsheet versi lama tanpa mengubahnya.') + tab('bk-tab', [['backup', 'Backup & pemulihan'], ['migrasi', 'Migrasi data lama'], ['log', 'Log aktivitas']], 'backup') + '<div class="kartu"><div id="bk-isi">' + UI.kerangka(4, 50) + '</div></div>';
    var gambar = function () {
      var el = $('#bk-isi');
      if (tabAktif === 'backup') {
        el.innerHTML = '<div class="kartu-kepala"><div><h2 class="h-sm">Salinan backup</h2><p class="b-sm muted">Disimpan di folder Backup pada Drive. Pemulihan membuat salinan "pra-pemulihan" lebih dulu.</p></div><button class="btn" id="bk-buat">' + ic('backup') + 'Backup sekarang</button></div><div id="bk-tbl">' + UI.kerangka(3, 46) + '</div>';
        $('#bk-buat').onclick = function () { var b = this; b.classList.add('memuat'); API.tulis('backup.buat', {}, { hapus: ['backup.'], ms: 300000 }).then(function (r) { UI.toast('Backup dibuat: ' + r.nama); gambar(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); }); };
        v.muat('backup.list', {}, function (list) {
          UI.tabel($('#bk-tbl'), { data: list, cari: false, kolom: [{ k: 'nama', label: 'Nama salinan', r: function (b) { return '<b>' + esc(b.nama) + '</b>'; } }, { k: 'waktu', label: 'Dibuat', r: function (b) { return esc(UI.waktu(b.waktu)); } }, { label: 'Aksi', cls: 'kanan', r: function (b) { return '<div class="aksi"><a class="btn mini lunak" href="https://docs.google.com/spreadsheets/d/' + encodeURIComponent(b.id) + '" target="_blank" rel="noopener">' + ic('open_in_new') + 'Buka</a><button class="btn mini merah" data-pul="' + esc(b.id) + '" data-nm="' + esc(b.nama) + '">' + ic('settings_backup_restore') + 'Pulihkan</button></div>'; } }], kosong: 'Belum ada backup.' });
          $('#bk-tbl').onclick = function (e) { var p = e.target.closest('[data-pul]'); if (!p) return; UI.konfirmasi({ judul: 'Pulihkan dari backup?', html: 'Seluruh data aktif akan <b>diganti</b> dengan isi <b>' + esc(p.dataset.nm) + '</b>. Salinan data saat ini dibuat otomatis sebelum pemulihan.', ketik: 'PULIHKAN', bahaya: true, ya: 'Pulihkan' }).then(function (k) { if (!k) return; UI.toast('Memulihkan… mohon tunggu.', 'info'); API.tulis('backup.pulihkan', { id: p.dataset.pul, konfirmasi: k }, { ms: 330000 }).then(function (r) { API.bersihkanCache(false); UI.toast(r.dipulihkan + ' tabel dipulihkan. Cadangan sebelum pemulihan: ' + r.cadangan_sebelum); App.perbaruiBoot(); gambar(); }, UI.galat); }); };
        }, { ttl: 0 });
      } else if (tabAktif === 'migrasi') {
        el.innerHTML = '<div class="tumpuk"><div class="info-kartu">' + ic('info') + '<span>Masukkan ID atau URL spreadsheet SIPIJAR <b>versi lama</b> (di akun Google yang sama). Spreadsheet lama hanya dibaca. Baris yang sudah ada di aplikasi ini tidak ditimpa; aman diulang sebagai sinkronisasi terakhir sebelum beralih.</span></div><div class="form"><div class="fld c9"><label for="mg-src">ID / URL spreadsheet lama</label><input id="mg-src" placeholder="https://docs.google.com/spreadsheets/d/…"></div><div class="fld c3" style="align-content:end"><button class="btn sek blok" id="mg-pindai">' + ic('search') + 'Pindai</button></div></div><div id="mg-hasil"></div></div>';
        $('#mg-pindai').onclick = function () {
          var src = $('#mg-src').value.trim(), b = this; if (!src) { UI.toast('Isi ID/URL spreadsheet lama.', 'warn'); return; }
          b.classList.add('memuat'); $('#mg-hasil').innerHTML = UI.kerangka(3, 40);
          API.panggil('migrasi.pindai', { sumber: src }, { ms: 330000 }).then(function (r) {
            b.classList.remove('memuat');
            var baru = r.hasil.filter(function (x) { return x.baru > 0; });
            $('#mg-hasil').innerHTML = '<h3 class="h-sm" style="margin:8px 0">Hasil pindai: ' + esc(r.sumber) + '</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tabel</th><th class="tengah">Ada di sumber</th><th class="kanan">Baris baru</th><th class="kanan">Dilewati</th><th>Status</th></tr></thead><tbody>' + r.hasil.map(function (x) { return '<tr data-tb="' + esc(x.tabel) + '"><td class="mono b-sm">' + esc(x.tabel) + '</td><td class="tengah">' + (x.ada_di_sumber ? '✓' : '–') + '</td><td class="kanan mono"><b>' + x.baru + '</b></td><td class="kanan mono">' + x.lewati + '</td><td class="st b-sm">' + esc(x.catatan || (x.baru ? 'siap' : 'tidak ada perubahan')) + '</td></tr>'; }).join('') + '</tbody></table></div><div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn" id="mg-jalan"' + (baru.length ? '' : ' disabled') + '>' + ic('sync') + 'Migrasikan ' + baru.reduce(function (s, x) { return s + x.baru; }, 0) + ' baris dari ' + baru.length + ' tabel</button></div>';
            $('#mg-jalan').onclick = function () {
              var bj = this; bj.disabled = true;
              var i = 0, jalan = function () {
                if (i >= baru.length) { API.bersihkanCache(false); UI.toast('Migrasi selesai.'); bj.innerHTML = ic('check') + 'Selesai'; return; }
                var t = baru[i], sel = $('[data-tb="' + t.tabel + '"] .st', $('#mg-hasil'));
                sel.innerHTML = '<span class="putar"></span> memproses…';
                API.tulis('migrasi.jalankan', { sumber: src, tabel: t.tabel }, { ms: 330000 }).then(function (h) { sel.innerHTML = '<span style="color:var(--ok)">✓ ' + h.baru + ' baris ditambahkan</span>'; i++; jalan(); }, function (e) { sel.innerHTML = '<span style="color:var(--bahaya)">' + esc(e.pesan) + '</span>'; bj.disabled = false; bj.innerHTML = 'Lanjutkan migrasi'; });
              };
              jalan();
            };
          }, function (e) { b.classList.remove('memuat'); $('#mg-hasil').innerHTML = '<div class="bahaya-kartu">' + ic('error') + '<span>' + esc(e.pesan) + '</span></div>'; });
        };
      } else {
        el.innerHTML = '<div id="lg-tbl">' + UI.kerangka(5, 40) + '</div>';
        v.muat('log.list', {}, function (list) {
          UI.tabel($('#lg-tbl'), { data: list, per: 25, ph: 'Cari aksi, pengguna, atau rincian…', ekspor: { nama: 'Log aktivitas' }, filter: [{ k: 'aksi', label: 'Aksi', opsi: Array.from(new Set(list.map(function (l) { return l.aksi; }))).sort() }], kolom: [{ k: 'waktu', label: 'Waktu', r: function (l) { return '<span class="mono b-sm">' + esc(l.waktu) + '</span>'; } }, { k: 'pengguna', label: 'Pengguna' }, { k: 'aksi', label: 'Aksi', r: function (l) { return '<span class="lencana l-netral mono">' + esc(l.aksi) + '</span>'; } }, { k: 'rincian', label: 'Rincian', r: function (l) { return '<span class="b-sm" style="white-space:normal;word-break:break-word">' + esc(String(l.rincian).slice(0, 300)) + '</span>'; } }], kosong: 'Belum ada log.' });
        }, { ttl: 0 });
      }
    };
    pasangTab('bk-tab', function (t) { tabAktif = t; gambar(); });
    gambar();
  } };
})();
