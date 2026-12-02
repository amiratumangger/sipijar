/* hal-admin.js — Halaman PIC & Superadmin (bagian 1): dashboard pengelola, angkatan & kelompok, jadwal (salin,
   template, terbit, ekspor PDF berwarna), template, libur, materi, absensi (atur metode, tampilkan kode, izin/sakit),
   peserta, impor data massal. Semua data dibatasi server pada angkatan yang ditugaskan. */
(function () {
  'use strict';
  var esc = UI.esc, ic = UI.ic, $ = UI.$, $$ = UI.$$, H = App.hal, K = App.komponen;
  var METODE = { tombol: 'Tombol', kode: 'Kode', keduanya: 'Tombol / Kode', tidak: 'Tanpa absen' };
  App.adm = {};
  function kelompokAngkatan(md, id) { return (md.kelompok || []).filter(function (k) { return k.id_angkatan === (id || App.angkatan); }); }
  function opsiWi(md) { return (md.widyaiswara || []).map(function (w) { return { v: w.id, l: w.nama }; }); }
  function sukses(pesan, awalan) { return function () { (awalan || []).forEach(function (a) { API.bersihkanCache(false, a); }); if (pesan) UI.toast(pesan); App.segarkan(); }; }
  /** Tampilkan daftar akun awal (sekali saja) + unduh Excel/cetak. */
  App.adm.akunAwal = function (list, judul) {
    if (!list || !list.length) return;
    var m = UI.modal({ judul: judul || 'Daftar akun awal', lebar: 'lebar', wajib: true, isi: '<div class="peringatan-kartu" style="box-shadow:none;margin-bottom:12px">' + ic('warning') + '<span><b>Kata sandi awal hanya ditampilkan sekali.</b> Unduh atau cetak sekarang untuk dibagikan ke pemilik akun. Pemilik wajib menggantinya saat login pertama.</span></div><div class="tbl-wrap" style="max-height:50vh"><table class="tbl"><thead><tr><th>Nama</th><th>Username / NIP</th><th>Kata sandi awal</th></tr></thead><tbody>' + list.map(function (a) { return '<tr><td>' + esc(a.nama) + '</td><td class="mono">' + esc(a.username) + '</td><td class="mono"><b>' + esc(a.sandi) + '</b></td></tr>'; }).join('') + '</tbody></table></div>', kaki: '<button class="btn lunak" id="aa-x">' + ic('table_view') + 'Unduh Excel</button><button class="btn lunak" id="aa-p">' + ic('print') + 'Cetak</button><button class="btn" data-tutup>Sudah saya simpan</button>' });
    var url = App.pengaturan.url_frontend || (location.origin + location.pathname.replace(/index\.html$/, ''));
    $('#aa-x', m.el).onclick = function () { UI.unduhXlsx('akun-awal-' + UI.hariIni(), [{ nama: 'Akun awal', rows: [['Nama', 'Username/NIP', 'Kata sandi awal', 'Angkatan', 'Kelompok', 'Alamat aplikasi']].concat(list.map(function (a) { return [a.nama, String(a.username), a.sandi, a.angkatan || '', a.kelompok || '', url]; })) }]); };
    $('#aa-p', m.el).onclick = function () { UI.cetak('Daftar Akun Awal', '<p class="kecil">Alamat aplikasi: ' + esc(url) + ' — wajib ganti kata sandi saat login pertama.</p><table><thead><tr><th>Nama</th><th>Username/NIP</th><th>Kata sandi awal</th></tr></thead><tbody>' + list.map(function (a) { return '<tr><td>' + esc(a.nama) + '</td><td>' + esc(a.username) + '</td><td><b>' + esc(a.sandi) + '</b></td></tr>'; }).join('') + '</tbody></table>'); };
  };

  /* ======================= Dashboard PIC/Superadmin ======================= */
  H['adm/dashboard'] = { render: function (v) {
    var filter = '';
    v.el.innerHTML = App.kepala(App.role === 'superadmin' ? 'Dashboard Superadmin' : 'Dashboard Pengelola (PIC)', '', '<button class="btn" id="d-salin">' + ic('content_copy') + 'Salin Jadwal</button><a class="btn sek" href="#/template">' + ic('note_add') + 'Buat Template</a><a class="btn sek" href="#/libur">' + ic('event_busy') + 'Input Libur</a>', App.remahAngkatan()) + '<div id="isi-d">' + UI.kerangka(3, 120) + '</div>';
    $('#d-salin').onclick = function () { location.hash = '#/jadwal?salin=1'; };
    var gambar = function (d) {
      var k = d.kpi;
      $('#isi-d').innerHTML = '<div class="tumpuk"><div class="kpi-grid">' +
        kartu('Angkatan aktif', k.angkatan_aktif, 'groups', 'ik-biru', esc(k.nama_angkatan.slice(0, 3).join(', ') + (k.nama_angkatan.length > 3 ? '…' : ''))) +
        kartu('Total peserta', k.peserta, 'badge', 'ik-biru', 'Aktif di angkatan ditugaskan') +
        kartu('Kehadiran hari ini', k.kehadiran_hari_ini === null ? '-' : k.kehadiran_hari_ini + '%', 'fact_check', 'ik-hijau', k.sasaran_hari_ini ? k.hadir_hari_ini + ' / ' + k.sasaran_hari_ini + ' hadir' : 'Tidak ada absensi hari ini', k.kehadiran_hari_ini !== null && k.kehadiran_hari_ini >= 90 ? UI.badge('hadir', 'Optimal') : '') +
        kartu('Tugas menunggu dinilai', k.tugas_menunggu, 'assignment_late', 'ik-kuning', 'Status terkumpul', k.tugas_menunggu ? '<span class="lencana l-warn">Perlu dinilai</span>' : '', '#/tugas-penilaian') +
        kartu('Dokumen menunggu ACC', k.dokumen_acc, 'task_alt', 'ik-biru', 'Rancangan & laporan', '', '#/acc-dokumen') +
        kartu('Koreksi data menunggu', k.koreksi, 'edit_note', 'ik-kuning', 'Pengajuan nama/instansi/NIP', k.koreksi ? '<span class="lencana l-warn">Menunggu</span>' : '', '#/koreksi-data') +
        kartu('Judul menunggu keputusan', k.judul, 'lightbulb', 'ik-biru', 'Usulan judul aktualisasi', '', '#/judul-aktualisasi') + '</div>' +
        '<div class="g-12"><section class="kartu s-8"><div class="kartu-kepala"><div><h2 class="h-sm">Tren Kehadiran & Progres Pembelajaran</h2><p class="b-sm muted">Per minggu sejak angkatan dimulai · dihitung ' + esc(UI.waktu(d.dihitung)) + '</p></div><div class="hal-aksi"><select class="inp" id="d-ang" style="height:38px;width:auto"><option value="">Semua angkatan</option>' + d.angkatan.map(function (a) { return '<option value="' + esc(a.id_angkatan) + '"' + (filter === a.id_angkatan ? ' selected' : '') + '>' + esc(a.nama) + '</option>'; }).join('') + '</select><button class="btn kecil hantu" id="d-segar" title="Hitung ulang">' + ic('refresh') + '</button></div></div><div id="d-tren"></div></section>' +
        '<section class="kartu s-4"><div class="kartu-kepala"><h2 class="h-sm">Akses Cepat & Pengingat</h2>' + (d.pengingat.filter(function (p) { return p.mendesak; }).length ? '<span class="lencana l-bahaya">' + d.pengingat.filter(function (p) { return p.mendesak; }).length + ' mendesak</span>' : '') + '</div><div class="daftar">' + (d.pengingat.length ? d.pengingat.map(function (p) { return '<a class="item" href="' + esc(p.tautan) + '" style="text-decoration:none;color:inherit"><span class="ikon-kotak ' + (p.mendesak ? 'ik-kuning' : 'ik-biru') + '" style="width:36px;height:36px">' + ic(p.ikon) + '</span><div class="isi"><b style="white-space:normal">' + esc(p.judul) + '</b><span class="cap muted">' + esc(p.sub) + '</span></div>' + ic('chevron_right') + '</a>'; }).join('') : UI.kosong('Tidak ada pengingat. Semua beres!', 'task_alt')) + '</div></section></div>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2 class="h-sm">Ringkasan Angkatan Ditugaskan</h2><p class="b-sm muted">Pantau kehadiran dan progres tiap angkatan</p></div><a class="lbl tebal" href="#/angkatan-kelompok">Kelola semua angkatan →</a></div><div id="d-tbl"></div></section></div>';
      UI.grafikGaris($('#d-tren'), { judul: 'Tren kehadiran & progres', label: d.tren.map(function (t) { return 'Minggu ' + t.minggu; }), seri: [{ nama: 'Kehadiran', warna: '#0B4DBB', data: d.tren.map(function (t) { return t.kehadiran; }) }, { nama: 'Progres pembelajaran', warna: '#22A559', data: d.tren.map(function (t) { return t.progres; }) }], sufiks: '%' });
      UI.tabel($('#d-tbl'), { data: d.angkatan, cari: false, ekspor: { nama: 'Ringkasan angkatan' }, kolom: [{ k: 'nama', label: 'Angkatan', r: function (a) { return '<b>' + esc(a.nama) + '</b><span class="sub">' + esc(a.program + ' · ' + a.gelombang) + '</span>'; } }, { k: 'kelompok', label: 'Kelompok', r: function (a) { return a.kelompok + ' kelompok'; } }, { k: 'peserta', label: 'Peserta', r: function (a) { return a.peserta + ' peserta'; } }, { k: 'kehadiran', label: 'Kehadiran', r: function (a) { return a.kehadiran === null ? '-' : '<b style="color:var(--ok)">' + a.kehadiran + '%</b>'; } }, { k: 'progres', label: 'Progres', r: function (a) { return '<div class="bar-mini"><div class="jalur"><div class="isi" style="width:' + a.progres + '%"></div></div><span class="lbl">' + a.progres + '%</span></div>'; } }, { k: 'status', label: 'Status', r: function (a) { return UI.badge(a.status); } }, { label: 'Aksi', cls: 'kanan', r: function (a) { return '<button class="btn mini lunak" data-pilih="' + esc(a.id_angkatan) + '">Detail</button>'; } }] });
      $('#d-ang').onchange = function () { filter = this.value; muat(); };
      $('#d-segar').onclick = function () { muat(true); };
      $('#d-tbl').addEventListener('click', function (e) { var b = e.target.closest('[data-pilih]'); if (b) { App.angkatan = b.dataset.pilih; localStorage.setItem('sipijar_angkatan', App.angkatan); App.perbaruiBoot(); location.hash = '#/laporan'; } });
    };
    var muat = function (paksa) { v.muat('adm.dashboard', { id_angkatan: filter, fresh: paksa ? true : undefined }, gambar, paksa ? { paksa: true } : {}); };
    muat();
  } };
  function kartu(label, angka, ik, w, ket, chip, href) {
    return '<' + (href ? 'a href="' + href + '" style="text-decoration:none;color:inherit"' : 'div') + ' class="kpi"><div class="atas"><span class="lbl muted">' + esc(label) + '</span><span class="ikon-kotak ' + w + '" style="width:36px;height:36px">' + ic(ik) + '</span></div><div><div style="display:flex;gap:8px;align-items:center"><span class="angka">' + esc(angka) + '</span>' + (chip || '') + '</div><div class="ket">' + ket + '</div></div></' + (href ? 'a' : 'div') + '>';
  }

  /* ======================= Angkatan & kelompok (+ periode layanan, arsip) ======================= */
  H['adm/angkatan-kelompok'] = { render: function (v) {
    var sa = App.role === 'superadmin', tab = 'angkatan';
    v.el.innerHTML = App.kepala('Angkatan & Kelompok', sa ? 'Buat angkatan, tugaskan PIC, kelola kelompok & coach.' : 'Kelola angkatan yang ditugaskan kepada Anda beserta kelompok & coach-nya.', sa ? '<button class="btn" id="ak-baru">' + ic('add') + 'Angkatan baru</button>' : '', App.remahAngkatan()) + '<div class="tab" id="ak-tab" style="margin-bottom:16px;width:fit-content"><button data-t="angkatan" class="aktif">Angkatan</button><button data-t="kelompok">Kelompok & coach</button><button data-t="periode">Periode layanan</button></div><div class="kartu" id="ak-isi">' + UI.kerangka(4, 50) + '</div>';
    var md;
    var gambar = function () {
      if (!md) return;
      var el = $('#ak-isi');
      if (tab === 'angkatan') {
        UI.tabel(el, { data: md.angkatan, ekspor: { nama: 'Daftar angkatan' }, filter: [{ k: 'status', label: 'Status', opsi: ['aktif', 'selesai', 'arsip'] }],
          kolom: [{ k: 'nama', label: 'Angkatan', r: function (a) { return '<b>' + esc(a.nama) + '</b><span class="sub">' + esc(a.program + ' · ' + a.gelombang) + '</span>'; } }, { k: 'tanggal_mulai', label: 'Periode', r: function (a) { return esc(UI.tgl(a.tanggal_mulai, true)) + ' – ' + esc(UI.tgl(a.tanggal_selesai, true)); } }, { k: 'jumlah_peserta', label: 'Peserta', cls: 'tengah' }, { k: 'pic', label: 'PIC', r: function (a) { return esc(a.pic.map(function (p) { return p.nama; }).join(', ') || '-'); }, teks: function (a) { return a.pic.map(function (p) { return p.nama; }).join(', '); } }, { k: 'metode_absen_default', label: 'Absen bawaan', r: function (a) { return esc(METODE[a.metode_absen_default] || '-'); } }, { k: 'status', label: 'Status', r: function (a) { return UI.badge(a.status) + (a.penilaian_selesai === 'ya' ? ' <span class="lencana l-ok">Penilaian selesai</span>' : ''); } },
            { label: 'Aksi', cls: 'kanan', r: function (a) { return '<div class="aksi">' + (a.status !== 'arsip' ? '<button class="btn mini lunak" data-ea="' + esc(a.id_angkatan) + '">' + ic('edit') + 'Ubah</button>' : '') + (sa ? '<button class="btn mini lunak" data-pic="' + esc(a.id_angkatan) + '">' + ic('supervisor_account') + 'PIC</button>' : '') + (a.status !== 'arsip' ? '<button class="btn mini hantu" data-arsip="' + esc(a.id_angkatan) + '">' + ic('archive') + 'Arsipkan</button>' : a.id_folder ? '<button class="btn mini lunak" data-rekap="' + esc(a.id_folder) + '">' + ic('download') + 'Rekap akhir</button>' : '') + (sa && !a.jumlah_peserta ? '<button class="btn mini merah" data-ha="' + esc(a.id_angkatan) + '">' + ic('delete') + '</button>' : '') + '</div>'; } }] });
      } else if (tab === 'kelompok') {
        if (!App.perluAngkatan({ el: el })) return;
        el.innerHTML = '<div class="kartu-kepala"><div><h2 class="h-sm">Kelompok ' + esc(App.angkatanNama()) + '</h2><p class="b-sm muted">Coach kelompok memutuskan judul aktualisasi & memberi ACC dokumen pesertanya.</p></div><button class="btn kecil" id="kl-baru">' + ic('add') + 'Kelompok</button></div><div id="kl-tbl"></div>';
        UI.tabel($('#kl-tbl', el), { data: kelompokAngkatan(md), cari: false, kolom: [{ k: 'nama_kelompok', label: 'Kelompok', r: function (k) { return '<b>' + esc(k.nama_kelompok) + '</b>'; } }, { k: 'nama_coach', label: 'Coach', r: function (k) { return k.nama_coach ? esc(k.nama_coach) : '<span class="lencana l-warn">Belum ada coach</span>'; } }, { k: 'jumlah_peserta', label: 'Peserta', cls: 'tengah' }, { k: 'metode_absen_default', label: 'Absen bawaan', r: function (k) { return esc(METODE[k.metode_absen_default] || 'Ikut angkatan'); } }, { label: 'Aksi', cls: 'kanan', r: function (k) { return '<div class="aksi"><button class="btn mini lunak" data-ek="' + esc(k.id_kelompok) + '">' + ic('edit') + 'Ubah</button>' + (!k.jumlah_peserta ? '<button class="btn mini merah" data-hk="' + esc(k.id_kelompok) + '">' + ic('delete') + '</button>' : '') + '</div>'; } }], kosong: 'Belum ada kelompok.' });
        $('#kl-baru', el).onclick = function () { formKelompok(); };
      } else {
        if (!App.perluAngkatan({ el: el })) return;
        el.innerHTML = UI.kerangka(2, 80);
        v.muat('periode.list', { id_angkatan: App.angkatan }, function (list) {
          var label = { judul_aktualisasi: ['Pengajuan judul aktualisasi', 'Peserta hanya dapat mengajukan judul dalam rentang ini. Setelah ditutup, pengajuan terkunci kecuali dibuka kembali.'], evaluasi_peran: ['Evaluasi per peran', 'Evaluasi widyaiswara dibuka setelah sesi terakhirnya selesai; evaluasi Penyelenggara dibuka sesuai periode ini. Semua ditutup pada waktu tutup.'] };
          el.innerHTML = '<div class="tumpuk">' + list.map(function (p) { var a = p.aktif; return '<div class="item" style="flex-wrap:wrap;align-items:flex-start;padding:16px"><span class="ikon-kotak ik-biru">' + ic(p.jenis === 'evaluasi_peran' ? 'quiz' : 'lightbulb') + '</span><div class="isi" style="min-width:220px"><b>' + esc(label[p.jenis][0]) + '</b><span class="b-sm muted" style="display:block;white-space:normal">' + esc(label[p.jenis][1]) + '</span><span class="b-sm" style="display:block;margin-top:6px">' + (p.buka || p.tutup ? esc(UI.waktu(p.buka)) + ' – ' + esc(UI.waktu(p.tutup)) + ' WITA' : 'Belum diatur') + '</span></div>' + UI.badge(a.status) + '<button class="btn mini" data-per="' + esc(p.jenis) + '">' + ic('edit_calendar') + 'Atur</button></div>'; }).join('') + '</div>';
          $$('[data-per]', el).forEach(function (b) { b.onclick = function () { var p = list.filter(function (x) { return x.jenis === b.dataset.per; })[0]; UI.formModal({ judul: 'Atur periode: ' + label[p.jenis][0], fields: [{ k: 'buka_t', label: 'Buka (tanggal)', tipe: 'tanggal', wajib: true, col: 6 }, { k: 'buka_j', label: 'Jam', tipe: 'jam', wajib: true, col: 6, bawaan: '00:00' }, { k: 'tutup_t', label: 'Tutup (tanggal)', tipe: 'tanggal', wajib: true, col: 6 }, { k: 'tutup_j', label: 'Jam', tipe: 'jam', wajib: true, col: 6, bawaan: '23:59' }, { k: 'umumkan', label: 'Kirim notifikasi ke peserta', tipe: 'cek', bawaan: true }, { k: 'nonaktif', label: 'Nonaktifkan periode (tanpa batas waktu)', tipe: 'cek' }], nilai: { buka_t: String(p.buka || '').slice(0, 10), buka_j: String(p.buka || '').slice(11, 16) || '00:00', tutup_t: String(p.tutup || '').slice(0, 10), tutup_j: String(p.tutup || '').slice(11, 16) || '23:59' }, simpan: function (d) { return API.tulis('periode.simpan', { id_angkatan: App.angkatan, jenis: p.jenis, buka: d.buka_t + ' ' + d.buka_j, tutup: d.tutup_t + ' ' + d.tutup_j, umumkan: d.umumkan, status: d.nonaktif ? 'nonaktif' : 'aktif' }, { hapus: ['periode.', 'judul.', 'evaluasi.'] }); }, pesan: 'Periode tersimpan.', setelah: gambar }); }; });
        }, { ttl: 0 });
      }
    };
    var formAngkatan = function (a) {
      a = a || {};
      var f = [{ k: 'nama', label: 'Nama angkatan', wajib: true, col: 8, ph: 'mis. Angkatan XII' }, { k: 'nomor_angkatan', label: 'Nomor', col: 4, ph: 'XII' }];
      if (sa) f.push({ k: 'id_gelombang', label: 'Gelombang', tipe: 'select', wajib: true, opsi: md.gelombang.map(function (g) { var p = md.program.filter(function (x) { return x.id_program === g.id_program; })[0] || {}; return { v: g.id_gelombang, l: (p.nama_program || '') + ' — ' + g.nama }; }) });
      f.push({ k: 'tanggal_mulai', label: 'Tanggal mulai', tipe: 'tanggal', wajib: true, col: 6 }, { k: 'tanggal_selesai', label: 'Tanggal selesai', tipe: 'tanggal', wajib: true, col: 6 }, { k: 'metode_absen_default', label: 'Metode absensi bawaan', tipe: 'select', kosong: false, opsi: ['tombol', 'kode', 'keduanya'].map(function (m) { return { v: m, l: METODE[m] }; }), col: 6 });
      if (sa && a.id_angkatan) f.push({ k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: ['aktif', 'selesai'], col: 6 });
      if (sa && !a.id_angkatan) f.push({ k: 'pic_ids', label: 'Tugaskan PIC', tipe: 'multi', opsi: md.pic.map(function (p) { return { v: p.id, l: p.nama }; }) });
      UI.formModal({ judul: a.id_angkatan ? 'Ubah angkatan' : 'Angkatan baru', lebar: 'lebar', fields: f, nilai: a, simpan: function (d) { d.id_angkatan = a.id_angkatan || ''; if (d.tanggal_selesai < d.tanggal_mulai) return Promise.reject(API.Galat('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')); return API.tulis('angkatan.simpan', d, { hapus: ['master.', 'adm.', 'boot'] }); }, setelah: function () { App.perbaruiBoot(); sukses(null, ['master.'])(); } });
    };
    var formKelompok = function (k) {
      k = k || {};
      UI.formModal({ judul: k.id_kelompok ? 'Ubah kelompok' : 'Kelompok baru', fields: [{ k: 'nama_kelompok', label: 'Nama kelompok', wajib: true, ph: 'mis. Kelompok A' }, { k: 'id_coach', label: 'Coach (widyaiswara)', tipe: 'select', opsi: opsiWi(md), kosong: '— Belum ditetapkan —', bantu: 'Bila coach berhalangan, ganti di sini. Judul yang masih menunggu ikut pindah ke coach baru.' }, { k: 'metode_absen_default', label: 'Metode absensi bawaan kelompok', tipe: 'select', opsi: ['tombol', 'kode', 'keduanya'].map(function (m) { return { v: m, l: METODE[m] }; }), kosong: 'Ikuti bawaan angkatan' }], nilai: k, simpan: function (d) { d.id_kelompok = k.id_kelompok || ''; d.id_angkatan = App.angkatan; return API.tulis('kelompok.simpan', d, { hapus: ['master.', 'judul.'] }); }, setelah: sukses(null, ['master.']) });
    };
    $$('#ak-tab button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; $$('#ak-tab button').forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); }; });
    if ($('#ak-baru')) $('#ak-baru').onclick = function () { if (md) formAngkatan(); };
    $('#ak-isi').addEventListener('click', function (e) {
      var t = function (s) { var b = e.target.closest('[' + s + ']'); return b ? b.getAttribute(s) : null; }, id = null; /* sekali isi: callback async (konfirmasi/modal) membaca id ini belakangan */
      if (!id && (id = t('data-ea'))) formAngkatan(md.angkatan.filter(function (a) { return a.id_angkatan === id; })[0]);
      if (!id && (id = t('data-ek'))) formKelompok(md.kelompok.filter(function (k) { return k.id_kelompok === id; })[0]);
      if (!id && (id = t('data-rekap'))) UI.bukaBerkas(id);
      if (!id && (id = t('data-hk'))) UI.konfirmasi({ judul: 'Hapus kelompok?', pesan: 'Kelompok kosong akan dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('kelompok.hapus', { id_kelompok: id }, { hapus: ['master.'] }).then(sukses('Kelompok dihapus.'), UI.galat); });
      if (!id && (id = t('data-ha'))) UI.konfirmasi({ judul: 'Hapus angkatan?', pesan: 'Hanya angkatan tanpa peserta & jadwal yang dapat dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('angkatan.hapus', { id_angkatan: id }, { hapus: ['master.', 'boot'] }).then(function () { App.perbaruiBoot(); sukses('Angkatan dihapus.')(); }, UI.galat); });
      if (!id && (id = t('data-pic'))) { var a = md.angkatan.filter(function (x) { return x.id_angkatan === id; })[0]; UI.formModal({ judul: 'PIC ' + a.nama, fields: [{ k: 'pic_ids', label: 'PIC yang ditugaskan (boleh lebih dari satu)', tipe: 'multi', opsi: md.pic.map(function (p) { return { v: p.id, l: p.nama }; }) }], nilai: { pic_ids: a.pic.map(function (p) { return p.id; }) }, simpan: function (d) { return API.tulis('angkatan.pic', { id_angkatan: id, pic_ids: d.pic_ids || [] }, { hapus: ['master.'] }); }, pesan: 'Penugasan PIC tersimpan.', setelah: sukses(null, ['master.']) }); }
      if (!id && (id = t('data-arsip'))) { var ar = md.angkatan.filter(function (x) { return x.id_angkatan === id; })[0]; UI.konfirmasi({ judul: 'Arsipkan ' + ar.nama + '?', html: 'Rekap akhir disimpan sebagai spreadsheet di folder Arsip, lalu data operasional (jadwal, absensi, progres, pengumpulan) dipindah ke spreadsheet arsip tahunan agar database aktif tetap ringan. Sertifikat & QR tetap valid. <b>Angkatan menjadi baca-saja.</b>', ketik: ar.nama, bahaya: true, ya: 'Arsipkan' }).then(function (k) { if (!k) return; UI.toast('Mengarsipkan… mohon tunggu.', 'info'); API.tulis('angkatan.arsip', { id_angkatan: id, konfirmasi: k }, { hapus: ['master.', 'adm.', 'boot'], ms: 330000 }).then(function () { App.perbaruiBoot(); sukses('Angkatan diarsipkan.')(); }, UI.galat); }); }
    });
    v.muat('master.data', {}, function (d) { md = d; gambar(); });
  } };

  /* ======================= Jadwal ======================= */
  H['adm/jadwal'] = { render: function (v, param) {
    if (!App.perluAngkatan(v)) return;
    var md, data, fKel = '', fSt = '';
    v.el.innerHTML = App.kepala('Jadwal ' + App.angkatanNama(), 'Susun agenda, salin dari angkatan lain, terapkan template, lalu terbitkan ke akun peserta & widyaiswara.', '<button class="btn sek kecil" id="j-pdf">' + ic('picture_as_pdf') + 'Ekspor PDF</button><button class="btn sek kecil" id="j-tpl">' + ic('description') + 'Dari template</button><button class="btn sek kecil" id="j-salin">' + ic('content_copy') + 'Salin jadwal</button><button class="btn kecil" id="j-baru">' + ic('add') + 'Agenda</button>', App.remahAngkatan()) +
      '<div class="kartu"><div class="kartu-kepala"><div class="hal-aksi"><select class="inp" id="j-kel" style="height:38px;width:auto"><option value="">Semua kelompok</option></select><select class="inp" id="j-st" style="height:38px;width:auto"><option value="">Draf & terbit</option><option value="draf">Draf saja</option><option value="terbit">Terbit saja</option></select></div><div class="hal-aksi"><span class="b-sm muted" id="j-info"></span><button class="btn kecil hijau" id="j-terbit">' + ic('publish') + 'Terbitkan semua draf</button></div></div><div id="j-isi">' + UI.kerangka(4, 60) + '</div></div>';
    var gambar = function () {
      if (!md || !data) return;
      var kel = kelompokAngkatan(md), selK = $('#j-kel');
      if (selK.options.length === 1) kel.forEach(function (k) { selK.insertAdjacentHTML('beforeend', '<option value="' + esc(k.id_kelompok) + '">' + esc(k.nama_kelompok) + '</option>'); });
      var items = data.items.filter(function (j) { return (!fKel || !j.id_kelompok || j.id_kelompok === fKel) && (!fSt || j.status_terbit === fSt); });
      var draf = data.items.filter(function (j) { return j.status_terbit === 'draf'; }).length;
      $('#j-info').textContent = data.items.length + ' agenda · ' + draf + ' draf';
      $('#j-terbit').disabled = !draf;
      var per = {}; items.forEach(function (j) { (per[j.tanggal] = per[j.tanggal] || []).push(j); });
      var libur = {}; data.libur.forEach(function (l) { libur[l.tanggal] = l.keterangan; });
      var warna = { sinkron: '#DFF5E1', asinkron: '#FFFFFF', libur: '#FDE2E4', lainnya: '#FFF4CC' };
      $('#j-isi').innerHTML = Object.keys(per).length ? Object.keys(per).sort().map(function (t) {
        return '<div style="margin-bottom:14px"><div style="background:#E3ECFB;border-radius:8px;padding:6px 12px;display:flex;justify-content:space-between;gap:8px"><b class="b-sm">' + esc(UI.tglHari(t)) + '</b>' + (libur[t] ? '<span class="lencana l-bahaya">Libur: ' + esc(libur[t]) + '</span>' : '') + '</div>' + per[t].map(function (j) {
          return '<div class="agenda-baris" style="background:' + warna[j.jenis] + (j.jenis === 'asinkron' ? ';box-shadow:inset 3px 0 0 #C3C6D5' : '') + '"><span class="b-sm tebal mono jam">' + esc(j.jam_mulai) + '–' + esc(j.jam_selesai) + '</span><div style="min-width:0"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><b>' + esc(j.judul) + '</b>' + UI.badge(j.status_terbit) + UI.badge(j.jenis, K.jenisLabel[j.jenis]) + (j.kelompok ? '<span class="lencana l-netral">' + esc(j.kelompok) + '</span>' : '') + (j.metode_absen !== 'tidak' ? '<span class="lencana l-info">' + ic('how_to_reg') + esc(METODE[j.metode_absen]) + ' ' + esc(j.absen_buka) + '–' + esc(j.absen_tutup) + '</span>' : '') + '</div><span class="cap muted">' + (j.widyaiswara.length ? esc(j.widyaiswara.map(function (w) { return w.nama + ' (' + (K.peranLabel[w.peran] || w.peran) + ')'; }).join(', ')) : 'Belum ada widyaiswara') + (j.tautan_kelas ? ' · ' + ic('link') + ' tautan kelas' : '') + '</span></div><div class="aksi"><button class="btn mini lunak" data-ej="' + esc(j.id_jadwal) + '">' + ic('edit') + '</button>' + (j.status_terbit === 'draf' ? '<button class="btn mini hijau" data-tj="' + esc(j.id_jadwal) + '" title="Terbitkan">' + ic('publish') + '</button>' : '') + '<button class="btn mini hantu" data-hj="' + esc(j.id_jadwal) + '" aria-label="Hapus">' + ic('delete') + '</button></div></div>';
        }).join('') + '</div>';
      }).join('') : UI.kosong('Belum ada jadwal. Tambah agenda, salin dari angkatan lain, atau terapkan template.', 'calendar_month');
    };
    var formAgenda = function (j) {
      j = j || { jenis: 'sinkron', metode_absen: '', widyaiswara: [] };
      var wiRows = (j.widyaiswara || []).slice(), opsiW = opsiWi(md);
      var barisWi = function () { return '<div class="pilih-wi" id="wi-list">' + wiRows.map(function (w, i) { return '<div class="baris"><select class="inp" data-wi="' + i + '"><option value="">— Widyaiswara —</option>' + opsiW.map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === w.id ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select><select class="inp" data-pr="' + i + '">' + Object.keys(K.peranLabel).map(function (p) { return '<option value="' + p + '"' + (p === w.peran ? ' selected' : '') + '>' + K.peranLabel[p] + '</option>'; }).join('') + '</select><button type="button" class="ikon-btn" data-xw="' + i + '" aria-label="Hapus baris">' + ic('close') + '</button></div>'; }).join('') + '<button type="button" class="btn mini lunak" id="wi-tambah" style="justify-self:start">' + ic('person_add') + 'Tambah widyaiswara</button></div>'; };
      var m = UI.formModal({
        judul: j.id_jadwal ? 'Ubah agenda' : 'Agenda baru', lebar: 'lebar',
        fields: [{ k: 'judul', label: 'Judul agenda', wajib: true, maks: 200 }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true, col: 4 }, { k: 'jam_mulai', label: 'Jam mulai (WITA)', tipe: 'jam', wajib: true, col: 4 }, { k: 'jam_selesai', label: 'Jam selesai', tipe: 'jam', wajib: true, col: 4 },
          { k: 'jenis', label: 'Jenis', tipe: 'select', kosong: false, opsi: Object.keys(K.jenisLabel).map(function (x) { return { v: x, l: K.jenisLabel[x] }; }), col: 6 }, { k: 'id_kelompok', label: 'Kelompok', tipe: 'select', opsi: kelompokAngkatan(md).map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }), kosong: 'Semua kelompok', col: 6 },
          { k: 'tautan_kelas', label: 'Tautan kelas virtual (Zoom/Meet)', tipe: 'url', ph: 'https://' },
          { k: 'metode_absen', label: 'Metode absensi', tipe: 'select', opsi: ['tombol', 'kode', 'keduanya', 'tidak'].map(function (x) { return { v: x, l: METODE[x] }; }), kosong: 'Bawaan (sinkron: ikut kelompok/angkatan; lainnya: tanpa absen)', col: 6 }, { k: 'kode_berganti_menit', label: 'Kode berganti tiap (menit)', tipe: 'angka', min: 0, max: 60, col: 6, bantu: '0/kosong = kode tetap' },
          { k: 'absen_buka', label: 'Absen dibuka', tipe: 'jam', col: 6, bantu: 'Kosong = jam mulai' }, { k: 'absen_tutup', label: 'Absen ditutup', tipe: 'jam', col: 6, bantu: 'Kosong = jam selesai' },
          { k: 'keterangan', label: 'Keterangan', tipe: 'textarea', baris: 2 }, { k: 'wi', tipe: 'html', label: 'Widyaiswara & peran', html: '<div id="wi-wadah">' + barisWi() + '</div>' }],
        nilai: j,
        siap: function (el) {
          var wadah = $('#wi-wadah', el);
          var ikat = function () {
            $('#wi-tambah', el).onclick = function () { sinkron(); wiRows.push({ id: '', peran: 'pemateri' }); wadah.innerHTML = barisWi(); ikat(); };
            $$('[data-xw]', el).forEach(function (b) { b.onclick = function () { sinkron(); wiRows.splice(+b.dataset.xw, 1); wadah.innerHTML = barisWi(); ikat(); }; });
          };
          var sinkron = function () { wiRows = wiRows.map(function (w, i) { return { id: $('[data-wi="' + i + '"]', el).value, peran: $('[data-pr="' + i + '"]', el).value }; }); };
          ikat(); el._sinkronWi = sinkron;
        },
        ubah: function (d, el) { el._sinkronWi(); d.widyaiswara = wiRows.filter(function (w) { return w.id; }); delete d.wi; return d; },
        simpan: function (d) { d.id_jadwal = j.id_jadwal || ''; d.id_angkatan = App.angkatan; return API.tulis('jadwal.simpan', d, { hapus: ['jadwal.', 'adm.'] }); },
        pesan: 'Agenda tersimpan.', setelah: sukses(null, ['jadwal.'])
      });
    };
    var dialogSalin = function () {
      var asal = md.semua_angkatan || md.angkatan, timpa = {};
      var m = UI.modal({ judul: 'Salin jadwal ke ' + App.angkatanNama(), lebar: 'sangat', isi: '<div class="form" id="sl-f">' + UI.fieldHtml({ k: 'sumber_angkatan', label: 'Jadwal sumber (angkatan)', tipe: 'select', wajib: true, col: 6, opsi: asal.map(function (a) { return { v: a.id_angkatan, l: a.nama + ' · ' + a.program + ' ' + a.gelombang }; }) }) + UI.fieldHtml({ k: 'sumber_kelompok', label: 'Kelompok sumber', tipe: 'select', col: 6, kosong: 'Semua agenda', opsi: [] }) +
        UI.fieldHtml({ k: 'tujuan_kelompok', label: 'Kelompok tujuan', tipe: 'select', col: 4, kosong: 'Petakan otomatis per nama', opsi: kelompokAngkatan(md).map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }) }) + UI.fieldHtml({ k: 'tanggal_mulai', label: 'Tanggal mulai', tipe: 'tanggal', wajib: true, col: 4 }) + '<div class="fld c4" style="align-content:end"><label class="cek"><input type="checkbox" name="lewati_akhir_pekan"' + (App.pengaturan.akhir_pekan_libur !== 'tidak' ? ' checked' : '') + '> Lewati Sabtu & Minggu</label><label class="cek"><input type="checkbox" name="salin_widyaiswara" checked> Salin penugasan widyaiswara</label></div></div><div style="margin-top:12px;display:flex;justify-content:flex-end"><button class="btn sek" id="sl-pra">' + ic('preview') + 'Pratinjau</button></div><div id="sl-hasil" style="margin-top:14px"></div>',
        kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="sl-simpan" disabled>' + ic('save') + 'Simpan sebagai draf</button>' });
      var f = $('#sl-f', m.el), selSK = $('[name=sumber_kelompok]', f);
      $('[name=sumber_angkatan]', f).onchange = function () { var id = this.value; selSK.innerHTML = '<option value="">Semua agenda</option>' + (md.semua_kelompok || []).filter(function (k) { return k.id_angkatan === id; }).map(function (k) { return '<option value="' + esc(k.id_kelompok) + '">' + esc(k.nama_kelompok) + '</option>'; }).join(''); };
      var payload = function () { var d = UI.bacaForm(f); d.tujuan_angkatan = App.angkatan; d.timpa = timpa; return d; };
      $('#sl-pra', m.el).onclick = function () {
        if (!UI.cekWajib(f)) return; var b = this; b.classList.add('memuat');
        API.panggil('jadwal.salinPratinjau', payload()).then(function (r) {
          b.classList.remove('memuat');
          $('#sl-hasil', m.el).innerHTML = '<div class="info-kartu" style="margin-bottom:10px">' + ic('info') + '<span>' + r.items.length + ' agenda akan dibuat sebagai <b>draf</b>, berakhir ' + esc(UI.tglHari(r.tanggal_selesai)) + '. Ubah tanggal per baris bila perlu menempatkan agenda pada hari libur.</span></div><div class="tbl-wrap" style="max-height:44vh"><table class="tbl"><thead><tr><th>Hari ke</th><th>Agenda</th><th>Tanggal asal</th><th>Tanggal baru</th><th>Catatan</th></tr></thead><tbody>' + r.items.map(function (x) { return '<tr><td class="tengah">' + x.hari_ke + '</td><td><b>' + esc(x.judul) + '</b><span class="sub">' + esc(x.jam_mulai + '–' + x.jam_selesai + ' · ' + (K.jenisLabel[x.jenis] || x.jenis)) + '</span></td><td class="b-sm">' + esc(UI.tgl(x.tanggal_asal, true)) + '</td><td><input type="date" class="inp" style="height:36px" data-timpa="' + x.idx + '" value="' + esc(x.tanggal_baru) + '"></td><td class="b-sm">' + (x.peringatan ? '<span class="lencana l-bahaya">' + esc(x.peringatan) + '</span>' : '') + (x.libur_dilewati && x.libur_dilewati.length ? '<span class="sub">Melewati: ' + esc(x.libur_dilewati.join(', ')) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
          $$('[data-timpa]', m.el).forEach(function (inp) { inp.onchange = function () { timpa[inp.dataset.timpa] = inp.value; }; });
          $('#sl-simpan', m.el).disabled = false;
        }, function (e) { b.classList.remove('memuat'); UI.galat(e); });
      };
      $('#sl-simpan', m.el).onclick = function () { var b = this; b.classList.add('memuat'); API.tulis('jadwal.salinSimpan', payload(), { hapus: ['jadwal.'] }).then(function (r) { m.tutup(); UI.toast(r.dibuat + ' agenda disalin sebagai draf' + (r.diganti ? ' (menggantikan ' + r.diganti + ' draf salinan sebelumnya)' : '') + '.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); }); };
    };
    var dialogTemplate = function () {
      v.muat('template.list', {}, function (tpls) {
        tpls = tpls.filter(function (t) { return t.status !== 'nonaktif' && t.items.length; }); var timpa = {};
        if (!tpls.length) { UI.toast('Belum ada template berisi agenda. Buat di menu Template.', 'warn'); return; }
        var m = UI.modal({ judul: 'Terapkan template ke ' + App.angkatanNama(), lebar: 'sangat', isi: '<div class="form" id="tp-f">' + UI.fieldHtml({ k: 'id_template', label: 'Template', tipe: 'select', wajib: true, col: 6, opsi: tpls.map(function (t) { return { v: t.id_template, l: t.nama_template + ' (' + t.jumlah_hari + ' hari, ' + t.items.length + ' agenda)' }; }) }) + UI.fieldHtml({ k: 'tanggal_mulai', label: 'Tanggal mulai (hari ke-1)', tipe: 'tanggal', wajib: true, col: 3 }) + UI.fieldHtml({ k: 'id_kelompok', label: 'Kelompok', tipe: 'select', col: 3, kosong: 'Semua', opsi: kelompokAngkatan(md).map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }) }) + '<div class="fld"><label class="cek"><input type="checkbox" name="lewati_akhir_pekan"' + (App.pengaturan.akhir_pekan_libur !== 'tidak' ? ' checked' : '') + '> Lewati Sabtu & Minggu</label></div></div><div style="display:flex;justify-content:flex-end"><button class="btn sek" id="tp-pra">' + ic('preview') + 'Pratinjau</button></div><div id="tp-hasil" style="margin-top:12px"></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="tp-simpan" disabled>' + ic('save') + 'Buat draf jadwal</button>' });
        var f = $('#tp-f', m.el), pl = function (pra) { var d = UI.bacaForm(f); d.id_angkatan = App.angkatan; d.pratinjau = pra; d.timpa = timpa; return d; };
        $('#tp-pra', m.el).onclick = function () { if (!UI.cekWajib(f)) return; API.panggil('template.terapkan', pl(true)).then(function (r) { $('#tp-hasil', m.el).innerHTML = '<div class="tbl-wrap" style="max-height:44vh"><table class="tbl"><thead><tr><th>Hari ke</th><th>Agenda</th><th>Tanggal</th><th></th></tr></thead><tbody>' + r.items.map(function (x) { return '<tr><td class="tengah">' + x.hari_ke + '</td><td><b>' + esc(x.judul) + '</b><span class="sub">' + esc(x.jam_mulai + '–' + x.jam_selesai) + '</span></td><td><input type="date" class="inp" style="height:36px" data-timpa="' + x.idx + '" value="' + esc(x.tanggal_baru) + '"></td><td>' + (x.peringatan ? '<span class="lencana l-bahaya">' + esc(x.peringatan) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'; $$('[data-timpa]', m.el).forEach(function (i) { i.onchange = function () { timpa[i.dataset.timpa] = i.value; }; }); $('#tp-simpan', m.el).disabled = false; }, UI.galat); };
        $('#tp-simpan', m.el).onclick = function () { var b = this; b.classList.add('memuat'); API.tulis('template.terapkan', pl(false), { hapus: ['jadwal.'] }).then(function (r) { m.tutup(); UI.toast(r.dibuat + ' agenda draf dibuat dari template.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); }); };
      });
    };
    var ekspor = function () {
      var kel = kelompokAngkatan(md), m = UI.modal({ judul: 'Ekspor PDF jadwal', isi: '<div class="form">' + UI.fieldHtml({ k: 'per', label: 'Cakupan', tipe: 'select', kosong: false, opsi: [{ v: 'angkatan', l: 'Per angkatan (semua agenda)' }, { v: 'kelompok', l: 'Per kelompok' }, { v: 'wi', l: 'Per widyaiswara' }] }) + UI.fieldHtml({ k: 'kel', label: 'Kelompok', tipe: 'select', kosong: false, opsi: kel.map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }) }) + UI.fieldHtml({ k: 'wi', label: 'Widyaiswara', tipe: 'select', kosong: false, opsi: opsiWi(md) }) + UI.fieldHtml({ k: 'terbit', label: 'Hanya agenda yang sudah terbit', tipe: 'cek', bawaan: true }) + '</div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="ek-ok">' + ic('print') + 'Cetak / simpan PDF</button>' });
      $('#ek-ok', m.el).onclick = function () {
        var d = UI.bacaForm(m.el), items = data.items.filter(function (j) { return !d.terbit || j.status_terbit === 'terbit'; }), sub = 'Angkatan: ' + esc(App.angkatanNama()), judul = 'Jadwal ' + App.angkatanNama();
        if (d.per === 'kelompok') { var kn = (kel.filter(function (k) { return k.id_kelompok === d.kel; })[0] || {}).nama_kelompok; items = items.filter(function (j) { return !j.id_kelompok || j.id_kelompok === d.kel; }); judul += ' — ' + kn; }
        if (d.per === 'wi') { var wn = (md.widyaiswara.filter(function (w) { return w.id === d.wi; })[0] || {}).nama; items = items.filter(function (j) { return j.widyaiswara.some(function (w) { return w.id === d.wi; }); }); judul = 'Jadwal Widyaiswara — ' + wn; }
        var t0 = items.length ? items[0].tanggal : '', t1 = items.length ? items[items.length - 1].tanggal : '';
        K.cetakJadwal(judul, items, data.libur.filter(function (l) { return l.tanggal >= t0 && l.tanggal <= t1; }), sub, true); m.tutup();
      };
    };
    $('#j-kel').onchange = function () { fKel = this.value; gambar(); };
    $('#j-st').onchange = function () { fSt = this.value; gambar(); };
    $('#j-baru').onclick = function () { if (md) formAgenda(); };
    $('#j-salin').onclick = function () { if (md) dialogSalin(); };
    $('#j-tpl').onclick = function () { if (md) dialogTemplate(); };
    $('#j-pdf').onclick = function () { if (md && data) ekspor(); };
    $('#j-terbit').onclick = function () { UI.konfirmasi({ judul: 'Terbitkan semua draf?', pesan: 'Agenda draf akan muncul di akun peserta & widyaiswara dan mereka menerima notifikasi.', ya: 'Terbitkan' }).then(function (ya) { if (ya) API.tulis('jadwal.terbit', { id_angkatan: App.angkatan }, { hapus: ['jadwal.', 'adm.'] }).then(function (r) { UI.toast(r.diterbitkan + ' agenda diterbitkan.'); App.segarkan(); }, UI.galat); }); };
    $('#j-isi').addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? b.getAttribute(a) : null; }, id;
      if ((id = g('data-ej'))) formAgenda(data.items.filter(function (j) { return j.id_jadwal === id; })[0]);
      if ((id = g('data-tj'))) API.tulis('jadwal.terbit', { id_angkatan: App.angkatan, ids: [id] }, { hapus: ['jadwal.'] }).then(sukses('Agenda diterbitkan.'), UI.galat);
      if ((id = g('data-hj'))) UI.konfirmasi({ judul: 'Hapus agenda?', pesan: 'Agenda dan penugasan widyaiswaranya dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('jadwal.hapus', { id_jadwal: id }, { hapus: ['jadwal.'] }).then(sukses('Agenda dihapus.'), UI.galat); });
    });
    v.muat('master.data', {}, function (d) { md = d; gambar(); if (param.salin === '1' && !v._salin) { v._salin = 1; dialogSalin(); } });
    v.muat('jadwal.list', { id_angkatan: App.angkatan }, function (d) { data = d; gambar(); if (param.salin === '1' && md && !v._salin) { v._salin = 1; dialogSalin(); } });
  } };

  /* ======================= Template jadwal ======================= */
  H['adm/template'] = { render: function (v) {
    var md;
    v.el.innerHTML = App.kepala('Template Jadwal', 'Pola agenda berdasarkan "hari ke-N". Terapkan ke angkatan baru cukup dengan satu tanggal mulai.', '<button class="btn sek" id="tp-dari">' + ic('auto_awesome') + 'Buat dari jadwal angkatan</button><button class="btn" id="tp-baru">' + ic('add') + 'Template baru</button>') + '<div id="tp-isi">' + UI.kerangka(3, 90) + '</div>';
    var opsiProg = function () { return (md ? md.program : []).map(function (p) { return { v: p.id_program, l: p.nama_program }; }); };
    var formT = function (t, salinDari) { t = t || {}; UI.formModal({ judul: salinDari ? 'Salin template' : t.id_template ? 'Ubah template' : 'Template baru', fields: [{ k: 'nama_template', label: 'Nama template', wajib: true }, { k: 'id_program', label: 'Program', tipe: 'select', opsi: opsiProg(), kosong: 'Semua program' }, { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea', baris: 3 }, { k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: ['aktif', 'nonaktif'] }], nilai: salinDari ? { nama_template: t.nama_template + ' (salinan)', id_program: t.id_program, deskripsi: t.deskripsi } : t, simpan: function (d) { d.id_template = salinDari ? '' : (t.id_template || ''); if (salinDari) d.salin_dari = t.id_template; return API.tulis('template.simpan', d, { hapus: ['template.'] }); }, setelah: sukses('Template tersimpan.', ['template.']) }); };
    var editItem = function (t) {
      var rows = t.items.map(function (x) { return Object.assign({}, x); }), opsiJ = Object.keys(K.jenisLabel);
      var baris = function () { return rows.map(function (x, i) { return '<tr><td><input class="inp" type="number" min="1" style="width:70px;height:36px" data-f="hari_ke" data-i="' + i + '" value="' + esc(x.hari_ke) + '"></td><td><input class="inp" type="time" style="height:36px" data-f="jam_mulai" data-i="' + i + '" value="' + esc(x.jam_mulai) + '"></td><td><input class="inp" type="time" style="height:36px" data-f="jam_selesai" data-i="' + i + '" value="' + esc(x.jam_selesai) + '"></td><td><select class="inp" style="height:36px" data-f="jenis" data-i="' + i + '">' + opsiJ.map(function (j) { return '<option value="' + j + '"' + (x.jenis === j ? ' selected' : '') + '>' + K.jenisLabel[j] + '</option>'; }).join('') + '</select></td><td><input class="inp" style="height:36px;min-width:200px" data-f="judul_agenda" data-i="' + i + '" value="' + esc(x.judul_agenda) + '"></td><td><select class="inp" style="height:36px" data-f="metode_absen" data-i="' + i + '"><option value="">Bawaan</option>' + Object.keys(METODE).map(function (m) { return '<option value="' + m + '"' + (x.metode_absen === m ? ' selected' : '') + '>' + METODE[m] + '</option>'; }).join('') + '</select></td><td><button class="ikon-btn" data-x="' + i + '" aria-label="Hapus">' + ic('delete') + '</button></td></tr>'; }).join(''); };
      var m = UI.modal({ judul: 'Agenda template: ' + t.nama_template, lebar: 'sangat', isi: '<div class="tbl-wrap" style="max-height:58vh"><table class="tbl"><thead><tr><th>Hari ke</th><th>Mulai</th><th>Selesai</th><th>Jenis</th><th>Judul agenda</th><th>Absensi</th><th></th></tr></thead><tbody id="ti-b">' + baris() + '</tbody></table></div><button class="btn mini lunak" id="ti-add" style="margin-top:10px">' + ic('add') + 'Tambah baris</button>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="ti-simpan">' + ic('save') + 'Simpan agenda</button>' });
      var tb = $('#ti-b', m.el);
      tb.addEventListener('input', function (e) { var el = e.target; if (el.dataset.f) rows[+el.dataset.i][el.dataset.f] = el.value; });
      tb.addEventListener('change', function (e) { var el = e.target; if (el.dataset.f) rows[+el.dataset.i][el.dataset.f] = el.value; });
      tb.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (b) { rows.splice(+b.dataset.x, 1); tb.innerHTML = baris(); } });
      $('#ti-add', m.el).onclick = function () { var last = rows[rows.length - 1] || { hari_ke: 0, jam_selesai: '08:00' }; rows.push({ hari_ke: last.hari_ke || 1, jam_mulai: last.jam_selesai || '08:00', jam_selesai: '', jenis: 'sinkron', judul_agenda: '', metode_absen: '' }); tb.innerHTML = baris(); };
      $('#ti-simpan', m.el).onclick = function () { var b = this; b.classList.add('memuat'); API.tulis('template.simpanItems', { id_template: t.id_template, items: rows }, { hapus: ['template.'] }).then(function (r) { m.tutup(); UI.toast(r.jumlah + ' agenda template tersimpan.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); }); };
    };
    var gambar = function (list) {
      $('#tp-isi').innerHTML = list.length ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px">' + list.map(function (t) {
        return '<div class="kartu rapat" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;gap:8px"><span class="ikon-kotak ik-biru">' + ic('description') + '</span>' + UI.badge(t.status) + '</div><b class="h-sm">' + esc(t.nama_template) + '</b><span class="b-sm muted">' + esc(t.program || 'Semua program') + ' · ' + t.jumlah_hari + ' hari · ' + t.items.length + ' agenda</span>' + (t.deskripsi ? '<span class="cap muted">' + esc(t.deskripsi) + '</span>' : '') + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto"><button class="btn mini" data-it="' + esc(t.id_template) + '">' + ic('list') + 'Agenda</button><button class="btn mini lunak" data-et="' + esc(t.id_template) + '">' + ic('edit') + 'Ubah</button><button class="btn mini lunak" data-st="' + esc(t.id_template) + '">' + ic('content_copy') + 'Salin</button><button class="btn mini hantu" data-ht="' + esc(t.id_template) + '" aria-label="Hapus">' + ic('delete') + '</button></div></div>';
      }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada template. Buat baru atau buat dari jadwal angkatan yang sudah ada.', 'description') + '</div>';
      $('#tp-isi').onclick = function (e) {
        var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? list.filter(function (t) { return t.id_template === b.getAttribute(a); })[0] : null; }, t;
        if ((t = g('data-it'))) editItem(t); if ((t = g('data-et'))) formT(t); if ((t = g('data-st'))) formT(t, true);
        if ((t = g('data-ht'))) UI.konfirmasi({ judul: 'Hapus template?', pesan: '"' + t.nama_template + '" beserta agendanya dihapus. Jadwal yang sudah dibuat tidak terpengaruh.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('template.hapus', { id_template: t.id_template }, { hapus: ['template.'] }).then(sukses('Template dihapus.'), UI.galat); });
      };
    };
    $('#tp-baru').onclick = function () { formT(); };
    $('#tp-dari').onclick = function () { if (!App.angkatan) { App.pilihAngkatan(); return; } UI.formModal({ judul: 'Buat template dari jadwal ' + App.angkatanNama(), fields: [{ k: 'nama_template', label: 'Nama template', wajib: true, bawaan: 'Pola ' + App.angkatanNama() }, { k: 'id_program', label: 'Program', tipe: 'select', opsi: opsiProg(), kosong: 'Semua program' }], simpan: function (d) { d.id_angkatan = App.angkatan; return API.tulis('template.dariJadwal', d, { hapus: ['template.'] }); }, pesan: 'Template dibuat dari jadwal.', setelah: App.segarkan }); };
    v.muat('master.data', {}, function (d) { md = d; });
    v.muat('template.list', {}, gambar);
  } };

  /* ======================= Libur nasional ======================= */
  H['adm/libur'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Libur Nasional', 'Tanggal libur dilewati otomatis saat salin jadwal & penerapan template.', '<a class="btn sek" href="#/impor-data?jenis=libur">' + ic('upload_file') + 'Impor dari Excel</a><button class="btn" id="lb-baru">' + ic('add') + 'Tambah libur</button>') + '<div class="kartu"><div id="lb-tbl">' + UI.kerangka(4, 46) + '</div></div>';
    var form = function (l) { l = l || {}; UI.formModal({ judul: l.id_libur ? 'Ubah libur' : 'Tambah libur', fields: [{ k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'keterangan', label: 'Keterangan', wajib: true, ph: 'mis. Hari Raya Natal' }], nilai: l, simpan: function (d) { d.id_libur = l.id_libur || ''; return API.tulis('libur.simpan', d, { hapus: ['libur.', 'jadwal.'] }); }, setelah: sukses('Libur tersimpan.', ['libur.']) }); };
    $('#lb-baru').onclick = function () { form(); };
    v.muat('libur.list', {}, function (list) {
      var thn = UI.hariIni().slice(0, 4);
      UI.tabel($('#lb-tbl'), { data: list, ekspor: { nama: 'Libur nasional' }, filter: [{ k: 'tahun', label: 'Tahun', opsi: Array.from(new Set(list.map(function (l) { return l.tanggal.slice(0, 4); }))) }], filterNilai: function (r) { return r.tanggal.slice(0, 4); },
        kolom: [{ k: 'tanggal', label: 'Tanggal', r: function (l) { return '<b>' + esc(UI.tgl(l.tanggal)) + '</b><span class="sub">' + esc(UI.hariNama(l.tanggal)) + '</span>'; } }, { k: 'keterangan', label: 'Keterangan' }, { label: 'Status', r: function (l) { return l.tanggal < UI.hariIni() ? UI.badge('selesai', 'Lewat') : UI.badge('mendatang'); } }, { label: 'Aksi', cls: 'kanan', r: function (l) { return '<div class="aksi"><button class="btn mini lunak" data-el="' + esc(l.id_libur) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-hl="' + esc(l.id_libur) + '" aria-label="Hapus">' + ic('delete') + '</button></div>'; } }], kosong: 'Belum ada data libur ' + thn + '.' });
      $('#lb-tbl').onclick = function (e) {
        var a = e.target.closest('[data-el]'), b = e.target.closest('[data-hl]');
        if (a) form(list.filter(function (l) { return l.id_libur === a.dataset.el; })[0]);
        if (b) UI.konfirmasi({ judul: 'Hapus libur?', pesan: 'Tanggal ini tidak lagi dilewati saat salin jadwal.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('libur.hapus', { id_libur: b.dataset.hl }, { hapus: ['libur.'] }).then(sukses('Libur dihapus.', ['libur.']), UI.galat); });
      };
    });
  } };

  /* ======================= Materi (PIC/SA) ======================= */
  H['adm/materi'] = { render: function (v) {
    var md, jad;
    v.el.innerHTML = App.kepala('Materi', 'Materi per program (berlaku semua angkatan program itu) atau terkait jadwal tertentu. Pratinjau memakai penampil Google Drive.', '<button class="btn" id="mt-baru">' + ic('add') + 'Tambah materi</button>', App.remahAngkatan()) + '<div class="kartu"><div id="mt-tbl">' + UI.kerangka(4, 46) + '</div></div>';
    var opsi = function () { return { program: md ? md.program.map(function (p) { return { v: p.id_program, l: p.nama_program }; }) : [], jadwal: jad ? jad.items.map(function (j) { return { v: j.id_jadwal, l: UI.tgl(j.tanggal, true) + ' · ' + j.judul }; }) : null }; };
    $('#mt-baru').onclick = function () { var o = opsi(); K.formMateri(null, o.jadwal ? { jadwal: o.jadwal } : { program: o.program }, sukses(null, ['materi.'])); };
    v.muat('master.data', {}, function (d) { md = d; });
    if (App.angkatan) v.muat('jadwal.list', { id_angkatan: App.angkatan }, function (d) { jad = d; });
    v.muat('materi.list', { id_angkatan: App.angkatan }, function (list) {
      UI.tabel($('#mt-tbl'), { data: list, ekspor: { nama: 'Daftar materi' }, filter: [{ k: 'tipe', label: 'Tipe', opsi: ['pdf', 'dokumen', 'slide', 'video', 'gambar', 'tautan'] }],
        kolom: [{ k: 'judul', label: 'Materi', r: function (m) { return '<b>' + esc(m.judul) + '</b><span class="sub">' + esc(m.tipe) + (m.wajib === 'ya' ? ' · wajib' : '') + (m.video_pembukaan === 'ya' ? ' · video pembukaan' : '') + '</span>'; } }, { k: 'jadwal', label: 'Cakupan', r: function (m) { return m.jadwal ? esc(m.jadwal) + '<span class="sub">' + esc(UI.tgl(m.tanggal, true)) + '</span>' : esc(m.program); } }, { k: 'pengunggah', label: 'Pengunggah' }, { k: 'waktu', label: 'Diunggah', r: function (m) { return esc(UI.waktu(m.waktu)); } }, { label: 'Aksi', cls: 'kanan', r: function (m) { return '<div class="aksi"><button class="btn mini lunak" data-lm="' + esc(m.id_materi) + '">' + ic('visibility') + '</button><button class="btn mini lunak" data-em="' + esc(m.id_materi) + '">' + ic('edit') + '</button><button class="btn mini hantu" data-hm="' + esc(m.id_materi) + '">' + ic('delete') + '</button></div>'; } }], kosong: 'Belum ada materi.' });
      $('#mt-tbl').onclick = function (e) {
        var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? list.filter(function (m) { return m.id_materi === b.getAttribute(a); })[0] : null; }, m;
        if ((m = g('data-lm'))) { var src = UI.pratinjauDrive(m); if (src) UI.modal({ judul: m.judul, lebar: 'sangat', isi: '<iframe src="' + esc(src) + '" style="width:100%;height:65vh;border:0;border-radius:12px" allowfullscreen title="Pratinjau"></iframe>' }); else window.open(m.tautan, '_blank', 'noopener'); }
        if ((m = g('data-em'))) { var o = opsi(); K.formMateri(m, o.jadwal ? { jadwal: o.jadwal } : { program: o.program }, sukses(null, ['materi.'])); }
        if ((m = g('data-hm'))) UI.konfirmasi({ judul: 'Hapus materi?', pesan: 'Berkas di Drive tidak ikut dihapus.', bahaya: true, ya: 'Hapus' }).then(function (ya) { if (ya) API.tulis('materi.hapus', { id_materi: m.id_materi }, { hapus: ['materi.'] }).then(sukses('Materi dihapus.', ['materi.']), UI.galat); });
      };
    });
  } };

  /* ======================= Absensi ======================= */
  H['adm/absensi'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    var tab = 'pertemuan', data;
    v.el.innerHTML = App.kepala('Absensi ' + App.angkatanNama(), 'Atur metode (Tombol / Kode / Keduanya) dan jam absensi per pertemuan, tampilkan kode di kelas, input izin & sakit.', '<button class="btn kecil hantu" id="ab-segar">' + ic('refresh') + 'Muat ulang</button>', App.remahAngkatan()) + '<div class="tab" id="ab-tab" style="margin-bottom:16px;width:fit-content"><button data-t="pertemuan" class="aktif">Per pertemuan</button><button data-t="peserta">Per peserta</button><button data-t="kelompok">Per kelompok</button></div><div class="kartu"><div id="ab-isi">' + UI.kerangka(4, 50) + '</div></div>';
    var gambar = function () {
      if (!data) return;
      var el = $('#ab-isi');
      if (tab === 'pertemuan') UI.tabel(el, { data: data.pertemuan, urut: 'tanggal', ekspor: { nama: 'Rekap absensi per pertemuan ' + App.angkatanNama(), kolom: [{ label: 'Tanggal', ambil: function (p) { return p.tanggal; } }, { label: 'Jam', ambil: function (p) { return p.jam; } }, { label: 'Pertemuan', ambil: function (p) { return p.judul; } }, { label: 'Kelompok', ambil: function (p) { return p.kelompok; } }, { label: 'Metode', ambil: function (p) { return METODE[p.metode]; } }, { label: 'Hadir', ambil: function (p) { return p.ringkas.hadir; } }, { label: 'Izin', ambil: function (p) { return p.ringkas.izin; } }, { label: 'Sakit', ambil: function (p) { return p.ringkas.sakit; } }, { label: 'Alpa', ambil: function (p) { return p.ringkas.alpa; } }, { label: '% hadir', ambil: function (p) { return p.persen; } }] }, filter: [{ k: 'jendela', label: 'Jendela', opsi: [{ v: 'buka', l: 'Sedang dibuka' }, { v: 'belum', l: 'Belum dibuka' }, { v: 'tutup', l: 'Ditutup' }] }],
        kolom: [{ k: 'tanggal', label: 'Tanggal', r: function (p) { return '<b>' + esc(UI.tgl(p.tanggal, true)) + '</b><span class="sub">' + esc(p.jam) + '</span>'; } }, { k: 'judul', label: 'Pertemuan', r: function (p) { return esc(p.judul) + '<span class="sub">' + esc(p.kelompok) + '</span>'; } }, { k: 'metode', label: 'Metode', r: function (p) { return '<span class="lencana l-info">' + esc(METODE[p.metode]) + '</span> ' + UI.badge(p.jendela); } },
          { label: 'H / I / S / A', r: function (p) { var r = p.ringkas; return '<span class="mono b-sm"><b style="color:var(--ok)">' + r.hadir + '</b> / ' + r.izin + ' / ' + r.sakit + ' / <b style="color:var(--bahaya)">' + r.alpa + '</b>' + (r.belum ? ' <span class="muted">(' + r.belum + ' belum)</span>' : '') + '</span>'; } }, { k: 'persen', label: '% hadir', r: function (p) { return '<div class="bar-mini"><div class="jalur"><div class="isi" style="width:' + p.persen + '%;background:var(--ok-aksi)"></div></div><span class="lbl">' + p.persen + '%</span></div>'; } },
          { label: 'Aksi', cls: 'kanan', r: function (p) { return '<div class="aksi">' + ((p.metode === 'kode' || p.metode === 'keduanya') ? '<button class="btn mini emas" data-kode="' + esc(p.id_jadwal) + '">' + ic('pin') + 'Tampilkan Kode</button>' : '') + '<button class="btn mini lunak" data-atur="' + esc(p.id_jadwal) + '">' + ic('tune') + 'Atur</button><button class="btn mini" data-det="' + esc(p.id_jadwal) + '">' + ic('groups') + 'Detail</button></div>'; } }], kosong: 'Belum ada pertemuan terbit yang memakai absensi.' });
      else if (tab === 'peserta') UI.tabel(el, { data: data.peserta, ekspor: { nama: 'Rekap absensi per peserta ' + App.angkatanNama() }, filter: [{ k: 'kelompok', label: 'Kelompok', opsi: Array.from(new Set(data.peserta.map(function (p) { return p.kelompok; }))).filter(String) }],
        kolom: [{ k: 'nama', label: 'Peserta', r: function (p) { return '<b>' + esc(p.nama) + '</b><span class="sub">' + esc(p.nip) + '</span>'; }, teks: function (p) { return p.nama; } }, { k: 'nip', label: 'NIP', r: function (p) { return esc(p.nip); } }, { k: 'kelompok', label: 'Kelompok' }, { k: 'hadir', label: 'Hadir', cls: 'tengah' }, { k: 'izin', label: 'Izin', cls: 'tengah' }, { k: 'sakit', label: 'Sakit', cls: 'tengah' }, { k: 'alpa', label: 'Alpa', cls: 'tengah' }, { k: 'persen', label: '% hadir', r: function (p) { return '<b style="color:' + (p.persen >= 90 ? 'var(--ok)' : p.persen >= 75 ? 'var(--warn)' : 'var(--bahaya)') + '">' + p.persen + '%</b>'; } }] });
      else UI.tabel(el, { data: data.kelompok, cari: false, ekspor: { nama: 'Rekap absensi per kelompok' }, kolom: [{ k: 'kelompok', label: 'Kelompok' }, { k: 'peserta', label: 'Peserta', cls: 'tengah' }, { k: 'hadir', label: 'Total hadir', cls: 'tengah' }, { k: 'total', label: 'Total tercatat', cls: 'tengah' }, { k: 'persen', label: '% hadir', r: function (k) { return '<div class="bar-mini"><div class="jalur"><div class="isi" style="width:' + k.persen + '%;background:var(--ok-aksi)"></div></div><span class="lbl">' + k.persen + '%</span></div>'; } }] });
    };
    var muat = function (paksa) { v.muat('absensi.rekap', { id_angkatan: App.angkatan, fresh: paksa ? true : undefined }, function (d) { data = d; gambar(); }, { ttl: 0 }); };
    $$('#ab-tab button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; $$('#ab-tab button').forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); }; });
    $('#ab-segar').onclick = function () { muat(true); };
    $('#ab-isi').addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? b.getAttribute(a) : null; }, id;
      if ((id = g('data-kode'))) App.adm.tampilkanKode(id);
      if ((id = g('data-det'))) detailPertemuan(id, function () { muat(true); });
      if ((id = g('data-atur'))) aturAbsen(data.pertemuan.filter(function (p) { return p.id_jadwal === id; })[0], function () { muat(true); });
    });
    muat();
    v.ulang(30000, function () { if (data && data.pertemuan.some(function (p) { return p.jendela === 'buka'; })) muat(true); });
  } };
  function aturAbsen(p, setelah) {
    var jl = API.intip('jadwal.list', { id_angkatan: App.angkatan }), j = jl ? jl.items.filter(function (x) { return x.id_jadwal === p.id_jadwal; })[0] : null;
    UI.formModal({ judul: 'Atur absensi: ' + p.judul, atas: p.jendela !== 'belum' ? '<div class="peringatan-kartu" style="box-shadow:none;margin-bottom:12px">' + ic('lock') + '<span>Jam absensi sudah dibuka/ditutup: <b>metode tidak dapat diubah</b>, hanya jam & opsi kode.</span></div>' : '', fields: [{ k: 'metode_absen', label: 'Metode', tipe: 'select', kosong: false, opsi: ['tombol', 'kode', 'keduanya', 'tidak'].map(function (m) { return { v: m, l: METODE[m] }; }) }, { k: 'absen_buka', label: 'Jam buka', tipe: 'jam', wajib: true, col: 6 }, { k: 'absen_tutup', label: 'Jam tutup', tipe: 'jam', wajib: true, col: 6 }, { k: 'kode_berganti_menit', label: 'Kode berganti otomatis tiap (menit)', tipe: 'angka', min: 0, max: 60, bantu: '0 = kode tetap. Aktifkan bila ada risiko kode dibagikan ke yang tidak hadir.' }],
      nilai: { metode_absen: p.metode, absen_buka: j ? j.absen_buka : p.jam.split('–')[0], absen_tutup: j ? j.absen_tutup : p.jam.split('–')[1], kode_berganti_menit: j ? j.kode_berganti_menit : '' },
      simpan: function (d) { d.id_jadwal = p.id_jadwal; return API.tulis('absensi.atur', d, { hapus: ['absensi.', 'jadwal.'] }); }, pesan: 'Pengaturan absensi tersimpan.', setelah: setelah });
  }
  function detailPertemuan(id, setelah) {
    var m = UI.modal({ judul: 'Detail kehadiran', lebar: 'sangat', isi: UI.kerangka(4, 46) });
    var muat = function () {
      API.panggil('absensi.detail', { id_jadwal: id }).then(function (d) {
        var j = d.jadwal, r = d.ringkas;
        $('.modal-kepala h3', m.el).textContent = j.judul + ' · ' + UI.tgl(j.tanggal, true);
        m.isi.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + ['hadir', 'izin', 'sakit', 'alpa', 'belum'].map(function (s) { return UI.badge(s, UI.badge(s).replace(/<[^>]+>/g, '') + ': ' + r[s]); }).join('') + '<span class="cap muted" style="align-self:center">Metode ' + esc(METODE[j.metode_absen]) + ' · ' + esc(j.absen_buka) + '–' + esc(j.absen_tutup) + ' WITA</span></div><div class="info-kartu" style="margin-bottom:10px">' + ic('info') + '<span>Centang peserta lalu pilih status untuk input manual (izin/sakit dengan keterangan & lampiran opsional). Kehadiran di Zoom/Meet tidak diverifikasi sistem.</span></div><div id="det-tbl"></div>';
        UI.tabel($('#det-tbl', m.el), { data: d.peserta, per: 15, filter: [{ k: 'status', label: 'Status', opsi: ['hadir', 'izin', 'sakit', 'alpa', 'belum'] }, { k: 'kelompok', label: 'Kelompok', opsi: Array.from(new Set(d.peserta.map(function (x) { return x.kelompok; }))).filter(String) }],
          alat: '<button class="btn kecil lunak" id="det-input">' + ic('edit_note') + 'Input status terpilih</button>',
          kolom: [{ label: '', r: function (x) { return '<input type="checkbox" class="pilih-p" value="' + esc(x.id_peserta) + '" aria-label="Pilih ' + esc(x.nama) + '">'; }, urut: false }, { k: 'nama', label: 'Peserta', r: function (x) { return '<b>' + esc(x.nama) + '</b><span class="sub">' + esc(x.nip) + ' · ' + esc(x.kelompok) + '</span>'; } }, { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status); } }, { k: 'waktu', label: 'Waktu', r: function (x) { return x.waktu ? esc(String(x.waktu).slice(11, 16)) + '<span class="sub">' + esc(x.metode) + '</span>' : '-'; } }, { k: 'keterangan', label: 'Keterangan', r: function (x) { return esc(x.keterangan) + (x.id_lampiran ? ' <a href="#" data-lamp="' + esc(x.id_lampiran) + '">' + ic('attach_file') + '</a>' : ''); } }] });
        m.isi.onclick = function (e) { var a = e.target.closest('[data-lamp]'); if (a) { e.preventDefault(); UI.bukaBerkas(a.dataset.lamp); } };
        $('#det-input', m.el).onclick = function () {
          var ids = $$('.pilih-p:checked', m.el).map(function (c) { return c.value; });
          if (!ids.length) { UI.toast('Centang peserta terlebih dahulu.', 'warn'); return; }
          var lamp = '';
          UI.formModal({ judul: 'Input status untuk ' + ids.length + ' peserta', fields: [{ k: 'status', label: 'Status', tipe: 'select', kosong: false, opsi: [{ v: 'izin', l: 'Izin' }, { v: 'sakit', l: 'Sakit' }, { v: 'hadir', l: 'Hadir (koreksi manual)' }, { v: 'alpa', l: 'Alpa' }] }, { k: 'keterangan', label: 'Keterangan', tipe: 'textarea', baris: 2 }, { k: 'l', tipe: 'html', label: 'Lampiran (opsional, mis. surat sakit)', html: '<div id="zona-iz">' + UI.zonaUnggah({ ket: 'PDF/JPG/PNG maks 5 MB', accept: '.pdf,.jpg,.jpeg,.png' }) + '</div>' }],
            siap: function (el) { UI.pasangUnggah($('#zona-iz', el), { tujuan: 'izin', maksMb: 5, ext: ['pdf', 'jpg', 'jpeg', 'png'], selesai: function (h) { lamp = h.id_file; $('#zona-iz', el).innerHTML = '<div class="ok-kartu">' + ic('attach_file') + esc(h.nama) + '</div>'; } }); },
            simpan: function (dd) { return API.tulis('absensi.input', { id_jadwal: id, ids: ids, status: dd.status, keterangan: dd.keterangan, id_lampiran: lamp }, { hapus: ['absensi.'] }); }, pesan: 'Status kehadiran dicatat.', setelah: function () { muat(); if (setelah) setelah(); } });
        };
      }, function (e) { m.isi.innerHTML = UI.kosong(e.pesan, 'error'); });
    };
    muat();
  }
  /** Mode layar penuh "Tampilkan Kode" untuk ditayangkan di kelas / layar kelas virtual. */
  App.adm.tampilkanKode = function (id) {
    var lay = document.createElement('div'); lay.className = 'layar-penuh'; lay.setAttribute('role', 'dialog'); lay.setAttribute('aria-label', 'Kode absen');
    lay.innerHTML = '<button class="btn btn-putih tutup">' + ic('close') + 'Tutup</button><div class="putar" style="width:40px;height:40px"></div>';
    document.body.appendChild(lay);
    try { if (lay.requestFullscreen) lay.requestFullscreen().catch(function () { }); } catch (e) { }
    var timer, detik, tutup = function () { clearInterval(timer); clearTimeout(lay._t); lay.remove(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } document.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc_);
    var muat = function (baru) {
      API.panggil('absensi.kode', { id_jadwal: id, baru: baru }).then(function (d) {
        var base = (App.pengaturan.url_frontend || (location.origin + location.pathname.replace(/index\.html$/, ''))).replace(/\/+$/, '') + '/#/absensi?j=' + encodeURIComponent(id) + '&kode=' + d.kode;
        var sisaTutup = Math.max(0, Math.round((d.tutup_ms - d.server_ms) / 1000));
        detik = d.sisa_detik;
        lay.innerHTML = '<button class="btn btn-putih tutup">' + ic('close') + 'Tutup</button><p class="eyebrow" style="color:#FFD500;font-size:14px">' + esc(d.judul) + ' · ' + esc(UI.tglHari(d.tanggal)) + '</p><h1 class="display" style="font-size:28px">Kode Absen</h1><div class="kode-besar">' + esc(d.kode) + '</div><div style="display:flex;gap:28px;align-items:center;flex-wrap:wrap;justify-content:center"><div class="qr-box">' + UI.qrSvg(base, 170) + '</div><div style="text-align:left;display:grid;gap:8px"><b style="font-size:18px">Cara absen</b><span>1. Buka menu <b>Absensi</b> di aplikasi</span><span>2. Ketik kode di atas, atau pindai QR</span><span>3. Tekan Kirim</span><span class="lencana ' + (d.jendela === 'buka' ? 'l-ok' : 'l-warn') + '" style="width:fit-content">' + (d.jendela === 'buka' ? 'Absensi dibuka · tutup ' + esc(d.tutup) + ' WITA' : d.jendela === 'belum' ? 'Belum dibuka · mulai ' + esc(d.buka) + ' WITA' : 'Absensi sudah ditutup') + '</span>' + (d.berganti_menit ? '<span>Kode berganti dalam <b id="hitung">' + detik + '</b> detik</span>' : '<span class="cap" style="opacity:.8">Sisa waktu absensi ±' + Math.round(sisaTutup / 60) + ' menit</span>') + '</div></div><button class="btn hantu" style="color:#fff" id="kode-baru">' + ic('autorenew') + 'Buat kode baru</button>';
        $('.tutup', lay).onclick = tutup;
        $('#kode-baru', lay).onclick = function () { UI.konfirmasi({ judul: 'Buat kode baru?', pesan: 'Kode lama langsung tidak berlaku. Gunakan bila kode tersebar ke peserta yang tidak hadir.', ya: 'Buat kode baru' }).then(function (ya) { if (ya) muat(true); }); };
        clearInterval(timer);
        if (d.berganti_menit) timer = setInterval(function () { detik--; var h = $('#hitung', lay); if (h) h.textContent = Math.max(0, detik); if (detik <= 0) { clearInterval(timer); muat(false); } }, 1000);
      }, function (e) { UI.galat(e); tutup(); });
    };
    $('.tutup', lay).onclick = tutup;
    muat(false);
  };

  /* ======================= Peserta ======================= */
  H['adm/peserta'] = { render: function (v) {
    if (!App.perluAngkatan(v)) return;
    var md, list;
    v.el.innerHTML = App.kepala('Peserta ' + App.angkatanNama(), 'Akun peserta: username = NIP. Kata sandi awal acak per peserta dan wajib diganti saat login pertama.', '<a class="btn sek" href="#/impor-data">' + ic('upload_file') + 'Impor dari Excel</a><button class="btn" id="ps-baru">' + ic('person_add') + 'Tambah peserta</button>', App.remahAngkatan()) + '<div class="kartu"><div id="ps-tbl">' + UI.kerangka(5, 46) + '</div></div>';
    var form = function (p) {
      p = p || {};
      UI.formModal({ judul: p.id ? 'Ubah peserta' : 'Tambah peserta', lebar: 'lebar', fields: [{ k: 'nip', label: 'NIP (menjadi username)', wajib: true, col: 6 }, { k: 'nama', label: 'Nama lengkap (dengan gelar)', wajib: true, col: 6 }, { k: 'email', label: 'Email', tipe: 'email', col: 6 }, { k: 'no_hp', label: 'Nomor HP', col: 6 }, { k: 'instansi_unit_kerja', label: 'Instansi / unit kerja' }, { k: 'id_kelompok', label: 'Kelompok', tipe: 'select', opsi: kelompokAngkatan(md).map(function (k) { return { v: k.id_kelompok, l: k.nama_kelompok }; }), kosong: '— Belum ditempatkan —' }], nilai: Object.assign({}, p, { instansi_unit_kerja: p.instansi }),
        simpan: function (d) { d.id = p.id || ''; d.id_angkatan = App.angkatan; return API.tulis('peserta.simpan', d, { hapus: ['peserta.', 'master.'] }); }, pesan: p.id ? 'Data peserta tersimpan.' : 'Peserta ditambahkan.', setelah: function (r) { if (r && r.akun_awal) App.adm.akunAwal(r.akun_awal.map(function (a) { a.angkatan = App.angkatanNama(); return a; })); App.segarkan(); } });
    };
    $('#ps-baru').onclick = function () { if (md) form(); };
    var gambar = function () {
      if (!md || !list) return;
      UI.tabel($('#ps-tbl'), { data: list, per: 20, ekspor: { nama: 'Peserta ' + App.angkatanNama() }, filter: [{ k: 'kelompok', label: 'Kelompok', opsi: kelompokAngkatan(md).map(function (k) { return k.nama_kelompok; }) }, { k: 'status', label: 'Akun', opsi: ['aktif', 'nonaktif'] }],
        kolom: [{ k: 'nama', label: 'Peserta', r: function (p) { return '<b>' + esc(p.nama) + '</b><span class="sub">' + esc(p.nip) + '</span>'; } }, { k: 'nip', label: 'NIP', r: function (p) { return '<span class="mono">' + esc(p.nip) + '</span>'; } }, { k: 'instansi', label: 'Instansi' }, { k: 'kelompok', label: 'Kelompok', r: function (p) { return p.kelompok ? esc(p.kelompok) : '<span class="lencana l-warn">Belum</span>'; } },
          { k: 'status', label: 'Akun', r: function (p) { return UI.badge(p.status) + (p.wajib_ganti_sandi === 'ya' ? '<span class="sub">belum ganti sandi</span>' : ''); } }, { k: 'terakhir_login', label: 'Terakhir masuk', r: function (p) { return p.terakhir_login ? esc(UI.waktu(p.terakhir_login)) : '<span class="muted">Belum pernah</span>'; } },
          { label: 'Aksi', cls: 'kanan', r: function (p) { return '<div class="aksi"><button class="btn mini lunak" data-e="' + esc(p.id) + '" title="Ubah">' + ic('edit') + '</button><button class="btn mini lunak" data-pindah="' + esc(p.id) + '" title="Pindah kelompok">' + ic('swap_horiz') + '</button><button class="btn mini lunak" data-reset="' + esc(p.id) + '" title="Reset sandi">' + ic('key') + '</button><button class="btn mini ' + (p.status === 'aktif' ? 'hantu' : 'hijau') + '" data-st="' + esc(p.id) + '" title="' + (p.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '">' + ic(p.status === 'aktif' ? 'person_off' : 'person_check') + '</button></div>'; } }], kosong: 'Belum ada peserta. Tambah satu per satu atau impor dari Excel.' });
    };
    $('#ps-tbl').addEventListener('click', function (e) {
      var g = function (a) { var b = e.target.closest('[' + a + ']'); return b ? list.filter(function (p) { return p.id === b.getAttribute(a); })[0] : null; }, p;
      if ((p = g('data-e'))) form(p);
      if ((p = g('data-pindah'))) UI.formModal({ judul: 'Pindahkan ' + p.nama, fields: [{ k: 'id_angkatan', label: 'Angkatan', tipe: 'select', kosong: false, opsi: md.angkatan.filter(function (a) { return a.status !== 'arsip'; }).map(function (a) { return { v: a.id_angkatan, l: a.nama }; }) }, { k: 'id_kelompok', label: 'Kelompok', tipe: 'select', opsi: (md.kelompok || []).map(function (k) { return { v: k.id_kelompok, l: (md.angkatan.filter(function (a) { return a.id_angkatan === k.id_angkatan; })[0] || {}).nama + ' — ' + k.nama_kelompok }; }), kosong: '— Tanpa kelompok —' }], nilai: { id_angkatan: App.angkatan, id_kelompok: p.id_kelompok }, simpan: function (d) { d.id_peserta = p.id; return API.tulis('peserta.pindah', d, { hapus: ['peserta.', 'master.'] }); }, pesan: 'Peserta dipindahkan.', setelah: App.segarkan });
      if ((p = g('data-reset'))) UI.konfirmasi({ judul: 'Reset kata sandi ' + p.nama + '?', pesan: 'Kata sandi baru dibuat acak dan semua sesi peserta ini diakhiri.', ya: 'Reset' }).then(function (ya) { if (ya) API.tulis('pengguna.resetSandi', { id: p.id }).then(function (r) { App.adm.akunAwal(r.akun_awal, 'Kata sandi baru'); App.segarkan(); }, UI.galat); });
      if ((p = g('data-st'))) { var akt = p.status === 'aktif'; UI.konfirmasi({ judul: (akt ? 'Nonaktifkan' : 'Aktifkan') + ' akun ' + p.nama + '?', pesan: akt ? 'Peserta tidak dapat masuk dan sesinya diakhiri.' : 'Peserta dapat masuk kembali.', bahaya: akt, ya: akt ? 'Nonaktifkan' : 'Aktifkan' }).then(function (ya) { if (ya) API.tulis('pengguna.status', { id: p.id, status: akt ? 'nonaktif' : 'aktif' }, { hapus: ['peserta.'] }).then(sukses('Status akun diperbarui.'), UI.galat); }); }
    });
    v.muat('master.data', {}, function (d) { md = d; gambar(); });
    v.muat('peserta.list', { id_angkatan: App.angkatan }, function (d) { list = d; gambar(); });
  } };

  /* ======================= Impor data (template Excel/CSV) ======================= */
  var TEMPLAT = {
    peserta: { judul: 'Peserta', kolom: ['NIP', 'Nama', 'Email', 'No_HP', 'Instansi/Unit Kerja', 'Program', 'Gelombang', 'Angkatan', 'Kelompok'], contoh: ['199501012022031001', 'Yohanes B. Lado, S.STP', 'yohanes@contoh.go.id', '081234567890', 'Dinas Kominfo Prov. NTT', 'Pelatihan Dasar CPNS', 'Gelombang II', 'Angkatan XII', 'Kelompok A'], petunjuk: 'NIP 18 digit (format kolom: Teks). Program/Gelombang/Angkatan/Kelompok harus sama persis dengan nama di aplikasi.' },
    widyaiswara: { judul: 'Widyaiswara', kolom: ['NIP', 'Nama', 'Email', 'No_HP', 'Instansi'], contoh: ['197001012000011001', 'Drs. Stefanus Bria, M.Pd', 'stefanus@contoh.go.id', '081300000000', 'BPSDMD Provinsi NTT'], petunjuk: 'NIP menjadi username widyaiswara.' },
    libur: { judul: 'Libur nasional', kolom: ['Tanggal', 'Keterangan'], contoh: [UI.hariIni().slice(0, 4) + '-12-25', 'Hari Raya Natal'], petunjuk: 'Tanggal format YYYY-MM-DD atau DD/MM/YYYY.' },
    riwayat: { judul: 'Riwayat angkatan lama', kolom: ['NIP', 'Nama', 'Program', 'Gelombang', 'Angkatan', 'Kelompok', 'Status_Penyelesaian'], contoh: ['199001012019031001', 'Contoh Alumni', 'Pelatihan Dasar CPNS', 'Gelombang I', 'Angkatan I', 'Kelompok A', 'Lulus'], petunjuk: 'Disimpan sebagai arsip riwayat (tidak membuat akun). Khusus Superadmin.' }
  };
  H['adm/impor-data'] = { render: function (v, param) {
    var jenis = param.jenis || 'peserta', rows = null, namaB = '', hasilV = null;
    var opsiJ = Object.keys(TEMPLAT).filter(function (k) { return k !== 'riwayat' || App.role === 'superadmin'; });
    v.el.innerHTML = App.kepala('Impor Data', 'Unduh template, isi di Excel, unggah kembali. Sistem memvalidasi & menampilkan pratinjau sebelum menyimpan.') +
      '<div class="g-12"><section class="kartu s-4"><h2 class="h-sm" style="margin-bottom:12px">1. Pilih jenis data</h2><div class="daftar" id="im-jenis">' + opsiJ.map(function (k) { return '<button class="item" data-j="' + k + '" style="border:0;cursor:pointer;text-align:left' + (k === jenis ? ';background:var(--biru-pudar)' : '') + '">' + ic({ peserta: 'groups', widyaiswara: 'school', libur: 'event_busy', riwayat: 'history' }[k]) + '<div class="isi"><b>' + esc(TEMPLAT[k].judul) + '</b><span class="cap muted" style="white-space:normal">' + esc(TEMPLAT[k].petunjuk) + '</span></div></button>'; }).join('') + '</div><button class="btn sek blok" id="im-tpl" style="margin-top:14px">' + ic('download') + 'Unduh template Excel</button></section>' +
      '<section class="kartu s-8"><h2 class="h-sm" style="margin-bottom:12px">2. Unggah berkas yang sudah diisi</h2><label class="zona-unggah" id="im-zona">' + ic('upload_file') + '<b>Pilih berkas .xlsx atau .csv</b><span class="b-sm muted">Dibaca di perangkat Anda, lalu divalidasi server</span><input type="file" accept=".xlsx,.csv" hidden></label><div class="form" style="margin-top:12px"><div class="fld c6"><label>Bila NIP/tanggal sudah ada</label><select class="inp" id="im-mode"><option value="lewati">Lewati (jangan ubah data lama)</option><option value="perbarui">Perbarui data lama</option></select></div><div class="fld c6" style="align-content:end"><label class="cek"><input type="checkbox" id="im-kel"> Buat kelompok otomatis bila belum ada</label></div></div><div id="im-hasil" style="margin-top:16px"></div></section></div>';
    var pilih = function (k) { jenis = k; rows = null; $('#im-hasil').innerHTML = ''; $$('#im-jenis [data-j]').forEach(function (b) { b.style.background = b.dataset.j === k ? 'var(--biru-pudar)' : ''; }); $('#im-kel').closest('.fld').hidden = k !== 'peserta'; };
    $$('#im-jenis [data-j]').forEach(function (b) { b.onclick = function () { pilih(b.dataset.j); }; });
    pilih(jenis);
    $('#im-tpl').onclick = function () { var t = TEMPLAT[jenis]; UI.unduhXlsx('template-impor-' + jenis, [{ nama: t.judul, rows: [t.kolom, t.contoh.map(String), ['# Petunjuk: ' + t.petunjuk + ' Hapus baris contoh & petunjuk ini sebelum diunggah (baris diawali # diabaikan).']] }]); };
    var validasi = function () {
      $('#im-hasil').innerHTML = '<div class="info-kartu"><span class="putar"></span><span>Memvalidasi ' + rows.length + ' baris…</span></div>';
      API.panggil('impor.validasi', { jenis: jenis, rows: rows, mode: $('#im-mode').value, buat_kelompok: $('#im-kel').checked }).then(function (r) {
        hasilV = r; var c = r.ringkas;
        $('#im-hasil').innerHTML = '<div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-bottom:12px">' + [['Total baris', c.total, 'ik-biru', 'table_rows'], ['Akan dibuat', c.baru, 'ik-hijau', 'add_circle'], ['Diperbarui', c.perbarui, 'ik-ungu', 'sync'], ['Dilewati', c.lewati, 'ik-biru', 'skip_next'], ['Bermasalah', c.galat, 'ik-merah', 'error']].map(function (x) { return '<div class="kpi lembut"><div class="atas"><span class="lbl muted">' + x[0] + '</span><span class="ikon-kotak ' + x[2] + '" style="width:32px;height:32px">' + ic(x[3]) + '</span></div><span class="angka" style="font-size:24px">' + x[1] + '</span></div>'; }).join('') + '</div><div id="im-tbl"></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;flex-wrap:wrap">' + (c.galat ? '<span class="b-sm muted" style="align-self:center">Perbaiki berkas lalu unggah ulang, atau lanjutkan hanya dengan baris valid.</span>' : '') + '<button class="btn" id="im-simpan"' + (c.baru + c.perbarui ? '' : ' disabled') + '>' + ic('cloud_upload') + 'Impor ' + (c.baru + c.perbarui) + ' baris valid</button></div>';
        UI.tabel($('#im-tbl'), { data: r.baris, per: 10, urut: 'status', filter: [{ k: 'status', label: 'Status', opsi: [{ v: 'galat', l: 'Bermasalah' }, { v: 'baru', l: 'Baru' }, { v: 'perbarui', l: 'Diperbarui' }, { v: 'lewati', l: 'Dilewati' }] }], kolom: [{ k: 'no', label: 'Baris', cls: 'tengah' }, { k: 'nip', label: jenis === 'libur' ? 'Tanggal' : 'NIP' }, { k: 'nama', label: jenis === 'libur' ? 'Keterangan' : 'Nama' }, { k: 'angkatan', label: 'Angkatan / kelompok', r: function (x) { return esc([x.angkatan, x.kelompok].filter(String).join(' / ')); } }, { k: 'status', label: 'Status', r: function (x) { return '<span class="lencana ' + { galat: 'l-bahaya', baru: 'l-ok', perbarui: 'l-info', lewati: 'l-netral' }[x.status] + '">' + { galat: 'Bermasalah', baru: 'Baru', perbarui: 'Diperbarui', lewati: 'Dilewati' }[x.status] + '</span>'; } }, { k: 'pesan', label: 'Keterangan', r: function (x) { return '<span class="b-sm" style="color:var(--bahaya)">' + esc(x.pesan) + '</span>'; } }] });
        $('#im-simpan').onclick = simpan;
      }, function (e) { $('#im-hasil').innerHTML = '<div class="bahaya-kartu">' + ic('error') + '<span>' + esc(e.pesan) + '</span></div>'; });
    };
    var simpan = function () {
      var b = $('#im-simpan'); b.classList.add('memuat');
      var valid = hasilV.baris.filter(function (x) { return x.status === 'baru' || x.status === 'perbarui'; }).map(function (x) { return rows[x.no - 2]; });
      var potong = [], akun = [], total = { baru: 0, perbarui: 0 };
      for (var i = 0; i < valid.length; i += 80) potong.push(valid.slice(i, i + 80));
      var jalan = function (i) {
        if (i >= potong.length) { UI.toast('Impor selesai: ' + total.baru + ' baru, ' + total.perbarui + ' diperbarui.'); API.bersihkanCache(false, 'peserta.'); API.bersihkanCache(false, 'libur.'); API.bersihkanCache(false, 'master.'); $('#im-hasil').innerHTML = '<div class="ok-kartu">' + ic('check_circle') + '<span>Impor selesai: <b>' + total.baru + '</b> data baru, <b>' + total.perbarui + '</b> diperbarui.</span></div>'; if (akun.length) App.adm.akunAwal(akun, 'Akun awal hasil impor (' + akun.length + ')'); return; }
        b.innerHTML = '<span class="putar"></span> Menyimpan batch ' + (i + 1) + '/' + potong.length + '…';
        API.tulis('impor.simpan', { jenis: jenis, rows: potong[i], mode: $('#im-mode').value, buat_kelompok: $('#im-kel').checked, nama_berkas: namaB }, { ms: 330000 }).then(function (r) { total.baru += r.hasil.baru; total.perbarui += r.hasil.perbarui; akun = akun.concat(r.akun_awal || []); jalan(i + 1); }, function (e) { b.classList.remove('memuat'); b.innerHTML = 'Lanjutkan impor'; UI.galat(e); if (akun.length) App.adm.akunAwal(akun, 'Akun yang sudah dibuat sebelum galat'); });
      };
      jalan(0);
    };
    var zona = $('#im-zona'), inp = $('input', zona);
    var baca = function (f) { if (!f) return; namaB = f.name; UI.bacaBerkasTabel(f).then(function (r) { rows = r; if (!rows.length) { UI.toast('Berkas kosong atau header tidak ditemukan.', 'warn'); return; } validasi(); }, UI.galat); inp.value = ''; };
    inp.onchange = function () { baca(inp.files[0]); };
    zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('seret'); });
    zona.addEventListener('dragleave', function () { zona.classList.remove('seret'); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); zona.classList.remove('seret'); baca(e.dataTransfer.files[0]); });
    $('#im-mode').onchange = function () { if (rows) validasi(); };
    $('#im-kel').onchange = function () { if (rows) validasi(); };
  } };
})();
