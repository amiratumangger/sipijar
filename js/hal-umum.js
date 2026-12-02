/* hal-umum.js — Profil (semua peran, koreksi data peserta) dan komponen bersama widyaiswara & PIC:
   penilaian tugas (nilai internal), ACC dokumen ber-QR, form penugasan, form materi. */
(function () {
  'use strict';
  var esc = UI.esc, ic = UI.ic, $ = UI.$, $$ = UI.$$, H = App.hal, K = App.komponen = {};
  var KOLOM_LBL = { nama: 'Nama', instansi: 'Instansi/unit kerja', nip: 'NIP' };

  /* ======================= Profil ======================= */
  H['umum/profil'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Profil', 'Data diri dan keamanan akun Anda.') + '<div id="isi-pr">' + UI.kerangka(2, 160) + '</div>';
    v.muat('profil.get', {}, function (d) {
      var u = d.user, ps = App.role === 'peserta', kor = d.koreksi || [];
      var terbuka = function (k) { return kor.filter(function (x) { return x.kolom === k && x.status === 'diajukan'; })[0]; };
      var baris = function (lbl, nilai, kolom) {
        var t = kolom && terbuka(kolom);
        return '<div class="data-baris"><span class="lbl-d lbl muted">' + esc(lbl) + '</span><b>' + esc(nilai || '-') + (t ? '<span class="cap" style="display:block;color:var(--warn)">Diajukan menjadi: ' + esc(t.nilai_baru) + '</span>' : '') + '</b>' + (ps && kolom ? (t ? UI.badge('diajukan', 'Menunggu verifikasi') : '<button class="btn mini sek" data-koreksi="' + kolom + '">' + ic('edit_note') + 'Ajukan Koreksi</button>') : '<span></span>') + '</div>';
      };
      $('#isi-pr').innerHTML = '<div class="g-12"><div class="s-8 tumpuk"><section class="kartu"><div class="kartu-kepala"><div class="profil-mini"><span class="avatar">' + esc(UI.inisial(u.nama)) + '</span><div><h2 class="h-md">' + esc(u.nama) + '</h2><span class="chip-peran">' + esc({ peserta: 'Peserta', widyaiswara: 'Widyaiswara', pic: 'PIC', superadmin: 'Superadmin' }[u.role] || u.role) + '</span></div></div><div style="min-width:180px"><div style="display:flex;justify-content:space-between"><span class="lbl muted">Kelengkapan</span><b class="lbl">' + d.kelengkapan + '%</b></div><div class="progres tipis" style="margin-top:6px"><i style="width:' + d.kelengkapan + '%;background:var(--biru)"></i></div></div></div>' +
        '<h3 class="h-sm" style="margin:8px 0 4px">Data Diri</h3>' + (ps ? '<p class="b-sm muted" style="margin:0 0 6px">Nama, instansi, dan NIP hanya berubah setelah diverifikasi ' + (d.nip_hanya_superadmin ? 'PIC (NIP oleh Superadmin)' : 'PIC') + '.</p>' : '') +
        baris('NIP', u.nip, 'nip') + baris('Nama lengkap', u.nama, 'nama') + baris('Instansi / unit kerja', u.instansi_unit_kerja, 'instansi') + (u.jabatan ? baris('Jabatan', u.jabatan) : '') + baris('Username', u.username) + '</section>' +
        '<section class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Kontak</h3><form id="f-kontak" class="form"><div class="fld c6"><label for="k-email">Email</label><input id="k-email" name="email" type="email" value="' + esc(u.email) + '" autocomplete="email"></div><div class="fld c6"><label for="k-hp">Nomor HP/WhatsApp</label><input id="k-hp" name="no_hp" inputmode="tel" value="' + esc(u.no_hp) + '" placeholder="08xxxxxxxxxx" autocomplete="tel"></div><div class="fld" style="display:flex;justify-content:flex-end"><button class="btn" style="justify-self:end">' + ic('save') + 'Simpan kontak</button></div></form></section>' +
        (ps && kor.length ? '<section class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Riwayat pengajuan koreksi</h3><div id="tbl-kor"></div></section>' : '') + '</div>' +
        '<aside class="s-4 tumpuk">' + (d.konteks ? '<section class="kartu"><h3 class="h-sm">Pelatihan</h3><div class="daftar" style="margin-top:12px">' + [['school', 'Program', d.konteks.program], ['waves', 'Gelombang', d.konteks.gelombang], ['groups', 'Angkatan', d.konteks.angkatan], ['diversity_3', 'Kelompok', d.konteks.kelompok], ['support_agent', 'Coach', d.konteks.coach]].map(function (x) { return '<div class="item">' + ic(x[0]) + '<div class="isi"><span class="cap muted">' + x[1] + '</span><b>' + esc(x[2] || '-') + '</b></div></div>'; }).join('') + '</div></section>' : '') +
        '<section class="kartu"><h3 class="h-sm">Keamanan</h3><p class="b-sm muted">Terakhir masuk: ' + esc(u.terakhir_login ? UI.waktu(u.terakhir_login) + ' WITA' : '-') + '</p><button class="btn sek kecil" id="btn-sandi">' + ic('lock_reset') + 'Ganti kata sandi</button></section></aside></div>';
      $('#btn-sandi').onclick = App.dialogSandi;
      $('#f-kontak').onsubmit = function (e) {
        e.preventDefault(); var b = $('button', this); b.classList.add('memuat');
        API.tulis('profil.simpanKontak', UI.bacaForm(this), { hapus: ['profil', 'boot'] }).then(function () { b.classList.remove('memuat'); UI.toast('Kontak tersimpan.'); }, function (er) { b.classList.remove('memuat'); UI.galat(er); });
      };
      if ($('#tbl-kor')) UI.tabel($('#tbl-kor'), { data: kor, cari: false, per: 5, kolom: [{ k: 'kolom', label: 'Data', r: function (x) { return esc(KOLOM_LBL[x.kolom]); } }, { k: 'nilai_baru', label: 'Perubahan', r: function (x) { return '<span class="sub">' + esc(x.nilai_lama) + ' →</span>' + esc(x.nilai_baru); } }, { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status); } }, { k: 'catatan', label: 'Catatan verifikator' }, { k: 'waktu_ajukan', label: 'Diajukan', r: function (x) { return esc(UI.waktu(x.waktu_ajukan)); } }] });
      $$('[data-koreksi]').forEach(function (b) { b.onclick = function () { ajukanKoreksi(b.dataset.koreksi, u); }; });
    });
  } };
  function ajukanKoreksi(kolom, u) {
    var lama = kolom === 'nama' ? u.nama : kolom === 'nip' ? u.nip : u.instansi_unit_kerja, idLampiran = '';
    UI.formModal({
      judul: 'Ajukan koreksi ' + KOLOM_LBL[kolom], label: 'Kirim pengajuan', ikon: 'send',
      fields: [{ k: 'lama', label: 'Data saat ini', ro: true }, { k: 'nilai_baru', label: KOLOM_LBL[kolom] + ' yang benar', wajib: true, maks: 200 }, { k: 'alasan', label: 'Alasan koreksi', tipe: 'textarea', baris: 3, wajib: true, maks: 1000 }, { k: 'bukti', tipe: 'html', label: 'Bukti pendukung (opsional: SK, ijazah, kartu pegawai — PDF/JPG/PNG maks 5 MB)', html: '<div id="zona-kor">' + UI.zonaUnggah({ ket: 'Hanya dapat dibuka PIC & Superadmin', accept: '.pdf,.jpg,.jpeg,.png' }) + '</div>' }],
      nilai: { lama: lama },
      siap: function (el) { UI.pasangUnggah($('#zona-kor', el), { tujuan: 'koreksi', maksMb: 5, ext: ['pdf', 'jpg', 'jpeg', 'png'], selesai: function (h) { idLampiran = h.id_file; $('#zona-kor', el).innerHTML = '<div class="ok-kartu">' + ic('attach_file') + '<span>' + esc(h.nama) + ' terunggah.</span></div>'; } }); },
      simpan: function (d) { return API.tulis('ps.ajukanKoreksi', { kolom: kolom, nilai_baru: d.nilai_baru, alasan: d.alasan, id_lampiran: idLampiran }, { hapus: ['profil'] }); },
      pesan: 'Pengajuan koreksi terkirim ke PIC.', setelah: App.segarkan
    });
  }

  /* ======================= Penilaian tugas (penguji / PIC) — nilai internal tidak pernah tampil ke peserta ======================= */
  K.penilaian = function (idPenugasan, saatBerubah) {
    var m = UI.modal({ judul: 'Pengumpulan tugas', lebar: 'sangat', isi: UI.kerangka(4, 50) });
    var muat = function () {
      API.panggil('tugas.pengumpulan', { id_penugasan: idPenugasan }).then(function (d) {
        var p = d.penugasan, c = { belum: 0, terkumpul: 0, perlu_revisi: 0, diterima: 0 }; d.peserta.forEach(function (x) { c[x.status]++; });
        $('.modal-kepala h3', m.el).textContent = p.judul;
        m.isi.innerHTML = '<div class="info-kartu" style="margin-bottom:12px">' + ic('lock') + '<span>Nilai dan catatan internal <b>hanya terlihat oleh penguji, PIC, dan Superadmin</b>. Peserta hanya melihat status dan catatan revisi.</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' + ['terkumpul', 'perlu_revisi', 'diterima', 'belum'].map(function (s) { return UI.badge(s, UI.badge(s).replace(/<[^>]+>/g, '') + ': ' + c[s]); }).join('') + '<span class="cap muted" style="align-self:center">Tenggat ' + esc(UI.waktu(p.tenggat)) + ' WITA</span></div><div id="tbl-pg"></div>';
        UI.tabel($('#tbl-pg', m.el), {
          data: d.peserta, per: 12, ekspor: { nama: 'Pengumpulan - ' + p.judul, judul: 'Rekap pengumpulan: ' + p.judul }, filter: [{ k: 'status', label: 'Status', opsi: [{ v: 'belum', l: 'Belum' }, { v: 'terkumpul', l: 'Terkumpul' }, { v: 'perlu_revisi', l: 'Perlu revisi' }, { v: 'diterima', l: 'Diterima' }] }, { k: 'kelompok', label: 'Kelompok', opsi: Array.from(new Set(d.peserta.map(function (x) { return x.kelompok; }))).filter(String) }],
          kolom: [{ k: 'nama', label: 'Peserta', r: function (x) { return '<b>' + esc(x.nama) + '</b><span class="sub">' + esc(x.nip) + ' · ' + esc(x.kelompok) + '</span>'; } },
            { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status) + (x.terlambat ? ' ' + UI.badge('terlambat') : ''); } },
            { k: 'waktu_kumpul', label: 'Dikumpulkan', r: function (x) { return x.versi ? esc(UI.waktu(x.waktu_kumpul)) + '<span class="sub">versi ' + x.versi + '</span>' : '-'; } },
            { k: 'nilai_internal', label: 'Nilai internal', cls: 'tengah', r: function (x) { return x.nilai_internal !== '' ? '<b>' + esc(x.nilai_internal) + '</b>' : '-'; } },
            { k: 'penilai', label: 'Penilai', r: function (x) { return esc(x.penilai || '-'); } },
            { label: 'Aksi', cls: 'kanan', r: function (x) { return x.versi ? '<div class="aksi"><button class="btn mini lunak" data-buka="' + esc(x.id_file) + '">' + ic('visibility') + 'Berkas</button><button class="btn mini" data-nilai="' + esc(x.id_peserta) + '">' + ic('edit') + 'Nilai</button></div>' : ''; } }]
        });
        $('#tbl-pg', m.el).addEventListener('click', function (e) {
          var b = e.target.closest('[data-buka]'); if (b) UI.bukaBerkas(b.dataset.buka);
          var n = e.target.closest('[data-nilai]'); if (n) formNilai(d.peserta.filter(function (x) { return x.id_peserta === n.dataset.nilai; })[0]);
        });
      }, function (e) { m.isi.innerHTML = UI.kosong(e.pesan, 'error'); });
    };
    var formNilai = function (x) {
      UI.formModal({
        judul: 'Nilai: ' + x.nama, lebar: 'lebar', label: 'Simpan penilaian',
        atas: '<div class="item" style="margin-bottom:12px">' + ic('description') + '<div class="isi"><b>' + esc(x.nama_berkas) + '</b><span class="cap muted">Versi ' + x.versi + ' · ' + esc(UI.waktu(x.waktu_kumpul)) + '</span></div><button type="button" class="btn mini lunak" id="buka-b">' + ic('visibility') + 'Buka</button></div>' + (x.riwayat.length > 1 ? '<details style="margin-bottom:12px"><summary class="b-sm">Versi sebelumnya</summary>' + x.riwayat.slice(0, -1).map(function (r) { return '<div class="b-sm" style="margin-top:6px">v' + r.versi + ' · ' + esc(r.nama_berkas) + ' · ' + UI.badge(r.status) + ' <a href="#" data-rb="' + esc(r.id_file) + '">buka</a></div>'; }).join('') + '</details>' : ''),
        fields: [{ k: 'status', label: 'Status pengumpulan', tipe: 'select', wajib: true, kosong: false, opsi: [{ v: 'diterima', l: 'Diterima (selesai)' }, { v: 'perlu_revisi', l: 'Perlu revisi' }, { v: 'terkumpul', l: 'Terkumpul (belum diputuskan)' }], col: 6 }, { k: 'nilai_internal', label: 'Nilai internal (0–100)', tipe: 'angka', min: 0, max: 100, col: 6 }, { k: 'catatan_internal', label: 'Catatan internal (tidak terlihat peserta)', tipe: 'textarea', baris: 3 }, { k: 'catatan_revisi', label: 'Catatan revisi untuk peserta', tipe: 'textarea', baris: 3, bantu: 'Wajib bila status Perlu revisi. Hanya ini yang terlihat oleh peserta.' }],
        nilai: { status: x.status === 'terkumpul' ? 'diterima' : x.status, nilai_internal: x.nilai_internal, catatan_internal: x.catatan_internal, catatan_revisi: x.catatan_revisi },
        siap: function (el) { $('#buka-b', el).onclick = function () { UI.bukaBerkas(x.id_file); }; $$('[data-rb]', el).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); UI.bukaBerkas(a.dataset.rb); }; }); },
        simpan: function (dd) { if (dd.status === 'perlu_revisi' && !dd.catatan_revisi) return Promise.reject(API.Galat('Isi catatan revisi untuk peserta.')); dd.id_pengumpulan = x.id_pengumpulan; return API.tulis('tugas.nilai', dd, { hapus: ['tugas.', 'wi.', 'adm.', 'laporan'] }); },
        pesan: 'Penilaian tersimpan.', setelah: function () { muat(); if (saatBerubah) saatBerubah(); }
      });
    };
    muat();
  };

  /* ======================= ACC dokumen aktualisasi ber-QR (coach / PIC) ======================= */
  K.halamanAcc = function (v, opsi) {
    var data = opsi.data || {};
    v.el.innerHTML = App.kepala('ACC Dokumen', 'Periksa rancangan/laporan aktualisasi, beri ACC (lembar pengesahan ber-QR dibuat otomatis) atau minta revisi.', '', opsi.remah) + '<div class="kartu"><div id="tbl-acc">' + UI.kerangka(4, 50) + '</div></div>';
    v.muat('acc.list', data, function (list) {
      UI.tabel($('#tbl-acc'), {
        data: list, ekspor: { nama: 'Dokumen aktualisasi' }, filter: [{ k: 'status', label: 'Status', opsi: [{ v: 'menunggu', l: 'Menunggu' }, { v: 'disetujui', l: 'Disetujui' }, { v: 'perlu_revisi', l: 'Perlu revisi' }] }, { k: 'jenis', label: 'Jenis', opsi: [{ v: 'rancangan', l: 'Rancangan' }, { v: 'laporan', l: 'Laporan' }] }],
        kolom: [{ k: 'nama', label: 'Peserta', r: function (x) { return '<b>' + esc(x.nama) + '</b><span class="sub">' + esc(x.nip) + ' · ' + esc(x.kelompok) + (opsi.tampilAngkatan ? ' · ' + esc(x.angkatan) : '') + '</span>'; } },
          { k: 'jenis', label: 'Dokumen', r: function (x) { return '<b style="text-transform:capitalize">' + esc(x.jenis) + '</b> v' + x.versi + '<span class="sub">' + esc(x.judul) + '</span>'; } },
          { k: 'waktu_unggah', label: 'Diunggah', r: function (x) { return esc(UI.waktu(x.waktu_unggah)); } },
          { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status); } }, { k: 'coach', label: 'Coach' },
          { label: 'Aksi', cls: 'kanan', r: function (x) { return '<div class="aksi"><button class="btn mini lunak" data-b="' + esc(x.id_file_asli) + '">' + ic('visibility') + 'Periksa</button>' + (x.id_file_lembar_pengesahan ? '<button class="btn mini emas" data-b="' + esc(x.id_file_lembar_pengesahan) + '">' + ic('verified') + 'LP ber-QR</button>' : '') + (x.status === 'menunggu' ? '<button class="btn mini hijau" data-acc="' + esc(x.id_dokumen) + '">' + ic('qr_code') + 'ACC</button><button class="btn mini oranye" data-rev="' + esc(x.id_dokumen) + '">Revisi</button>' : '') + '</div>'; } }]
      });
    });
    $('#tbl-acc').addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]'); if (b) UI.bukaBerkas(b.dataset.b);
      var a = e.target.closest('[data-acc]'), r = e.target.closest('[data-rev]');
      if (a) UI.formModal({ judul: 'Beri ACC dokumen', label: 'ACC & buat QR', ikon: 'qr_code', atas: '<div class="ok-kartu" style="margin-bottom:12px">' + ic('verified') + '<span>Sistem membuat <b>Lembar Pengesahan ber-QR</b> berisi nama Anda dan waktu persetujuan. Dokumen asli peserta tidak diubah.</span></div>', fields: [{ k: 'catatan', label: 'Catatan untuk peserta (opsional)', tipe: 'textarea', baris: 3 }], simpan: function (d) { return API.tulis('acc.putuskan', { id_dokumen: a.dataset.acc, keputusan: 'acc', catatan: d.catatan }, { hapus: ['acc.', 'wi.', 'adm.'], ms: 120000 }); }, pesan: 'Dokumen di-ACC. Lembar pengesahan ber-QR dibuat.', setelah: App.segarkan });
      if (r) UI.formModal({ judul: 'Minta revisi', label: 'Kirim permintaan revisi', ikon: 'edit_note', fields: [{ k: 'catatan', label: 'Catatan revisi untuk peserta', tipe: 'textarea', baris: 4, wajib: true }], simpan: function (d) { return API.tulis('acc.putuskan', { id_dokumen: r.dataset.rev, keputusan: 'revisi', catatan: d.catatan }, { hapus: ['acc.', 'wi.', 'adm.'] }); }, pesan: 'Permintaan revisi terkirim.', setelah: App.segarkan });
    });
  };

  /* ======================= Form penugasan & materi (PIC / pemateri) ======================= */
  K.formPenugasan = function (pg, jadwalOpsi, wiOpsi, setelah) {
    pg = pg || {};
    var t = String(pg.tenggat || ''), tg = t.slice(0, 10), jm = t.slice(11, 16) || '23:59';
    UI.formModal({
      judul: pg.id_penugasan ? 'Ubah penugasan' : 'Buat penugasan uraian', lebar: 'lebar',
      fields: [{ k: 'id_jadwal', label: 'Agenda/jadwal', tipe: 'select', wajib: true, opsi: jadwalOpsi }, { k: 'judul', label: 'Judul penugasan', wajib: true, maks: 200 }, { k: 'instruksi', label: 'Instruksi', tipe: 'textarea', baris: 5, maks: 5000 },
        { k: 'tgl', label: 'Tenggat (tanggal)', tipe: 'tanggal', wajib: true, col: 6 }, { k: 'jam', label: 'Tenggat (jam WITA)', tipe: 'jam', wajib: true, col: 6 },
        { k: 'format_diizinkan', label: 'Format diizinkan', bawaan: 'docx,pdf', col: 6, bantu: 'Pisahkan dengan koma, mis. doc,docx,pdf' }, { k: 'ukuran_maks', label: 'Ukuran maks (MB)', tipe: 'angka', bawaan: 10, min: 1, max: 50, col: 6 },
        { k: 'selesai_jika', label: 'Dihitung selesai (progres) bila', tipe: 'select', kosong: false, opsi: [{ v: 'diterima', l: 'Status Diterima' }, { v: 'terkumpul', l: 'Sudah Terkumpul' }], col: 6 }, { k: 'penguji', label: 'Penguji (bila kosong: penguji/pemateri jadwal)', tipe: 'multi', opsi: wiOpsi || [] },
        { k: 'izinkan_unggah_ulang', label: 'Izinkan unggah ulang sebelum tenggat', tipe: 'cek', bawaan: true, col: 6 }, { k: 'wajib', label: 'Wajib (syarat kelulusan)', tipe: 'cek', bawaan: true, col: 6 }],
      nilai: Object.assign({}, pg, { tgl: tg, jam: jm, penguji: String(pg.penguji || '').split(',').filter(String), izinkan_unggah_ulang: pg.id_penugasan ? pg.izinkan_unggah_ulang === 'ya' : true, wajib: pg.id_penugasan ? pg.wajib === 'ya' : true }),
      simpan: function (d) { d.tenggat = d.tgl + ' ' + d.jam; d.id_penugasan = pg.id_penugasan || ''; d.izinkan_unggah_ulang = d.izinkan_unggah_ulang ? 'ya' : 'tidak'; d.wajib = d.wajib ? 'ya' : 'tidak'; return API.tulis('tugas.simpanPenugasan', d, { hapus: ['tugas.', 'wi.', 'ps.'] }); },
      pesan: 'Penugasan tersimpan.', setelah: setelah
    });
  };
  K.formMateri = function (m, opsi, setelah) {
    m = m || {}; var idFile = m.id_file_drive || '';
    UI.formModal({
      judul: m.id_materi ? 'Ubah materi' : 'Tambah materi', lebar: 'lebar',
      fields: [{ k: 'judul', label: 'Judul materi', wajib: true }, { k: 'tipe', label: 'Tipe', tipe: 'select', wajib: true, kosong: false, opsi: [{ v: 'pdf', l: 'PDF' }, { v: 'dokumen', l: 'Dokumen' }, { v: 'slide', l: 'Slide' }, { v: 'video', l: 'Video' }, { v: 'gambar', l: 'Gambar' }, { v: 'tautan', l: 'Tautan' }], col: 6 },
        opsi.jadwal ? { k: 'id_jadwal', label: 'Terkait jadwal', tipe: 'select', opsi: opsi.jadwal, wajib: !!opsi.wajibJadwal, col: 6, kosong: opsi.wajibJadwal ? '— Pilih —' : '— Materi program (semua jadwal) —' } : { k: 'id_program', label: 'Program', tipe: 'select', opsi: opsi.program || [], col: 6, kosong: 'Semua program' },
        { k: 'berkas', tipe: 'html', label: 'Unggah berkas ke Drive (atau isi tautan di bawah)', html: '<div id="zona-mt">' + (idFile ? '<div class="ok-kartu">' + ic('attach_file') + '<span>Berkas sudah terunggah. Unggah lagi untuk mengganti.</span></div>' : '') + UI.zonaUnggah({ ket: 'PDF, dokumen, slide, video, gambar · maks 200 MB' }) + '</div>' },
        { k: 'tautan', label: 'Atau tautan (Google Drive, YouTube, situs)', tipe: 'url', ph: 'https://' },
        { k: 'wajib', label: 'Wajib dibuka (dihitung dalam progres)', tipe: 'cek', col: 6 }, { k: 'video_pembukaan', label: 'Jadikan video pembukaan', tipe: 'cek', col: 6 }],
      nilai: Object.assign({}, m, { wajib: m.wajib === 'ya', video_pembukaan: m.video_pembukaan === 'ya', id_jadwal: m.id_jadwal || opsi.idJadwal || '' }),
      siap: function (el) { UI.pasangUnggah($('#zona-mt', el), { tujuan: 'materi', ref: {}, maksMb: 200, selesai: function (h) { idFile = h.id_file; $('#zona-mt', el).innerHTML = '<div class="ok-kartu">' + ic('cloud_done') + '<span>' + esc(h.nama) + ' terunggah (' + UI.ukuran(h.ukuran) + ').</span></div>'; var j = $('[name=judul]', el); if (j && !j.value) j.value = h.nama.replace(/\.[^.]+$/, ''); } }); },
      simpan: function (d) { d.id_file_drive = idFile; d.id_materi = m.id_materi || ''; d.wajib = d.wajib ? 'ya' : 'tidak'; d.video_pembukaan = d.video_pembukaan ? 'ya' : 'tidak'; if (!d.id_file_drive && !d.tautan) return Promise.reject(API.Galat('Unggah berkas atau isi tautan materi.')); return API.tulis('materi.simpan', d, { hapus: ['materi.', 'wi.', 'ps.'] }); },
      pesan: 'Materi tersimpan.', setelah: setelah
    });
  };
  K.jenisLabel = { sinkron: 'Sinkron (VCR)', asinkron: 'Asinkron', libur: 'Libur', lainnya: 'Lainnya' };
  K.peranLabel = { pemateri: 'Pemateri', coach: 'Coach', penguji: 'Penguji', mentor: 'Mentor', penceramah: 'Penceramah', lainnya: 'Lainnya' };
  /** Cetak jadwal berwarna (F-05): libur merah muda, sinkron hijau muda, asinkron putih bergaris, lainnya kuning muda + legenda. */
  K.cetakJadwal = function (judul, items, libur, sub, kolomWi) {
    var warna = { libur: '#FDE2E4', sinkron: '#DFF5E1', asinkron: '#FFFFFF', lainnya: '#FFF4CC' };
    var semua = items.map(function (x) { return x; }).concat((libur || []).map(function (l) { return { tanggal: l.tanggal, jam_mulai: '', jam_selesai: '', jenis: 'libur', judul: 'LIBUR: ' + l.keterangan }; }))
      .sort(function (a, b) { return (a.tanggal + a.jam_mulai).localeCompare(b.tanggal + b.jam_mulai); });
    var prev = '', rows = semua.map(function (x) {
      var sep = x.tanggal !== prev ? '<tr><td colspan="' + (kolomWi ? 6 : 5) + '" style="background:#E3ECFB;padding:3px 6px;font-weight:700">' + esc(UI.tglHari(x.tanggal)) + '</td></tr>' : ''; prev = x.tanggal;
      return sep + '<tr style="background:' + warna[x.jenis] + ';' + (x.jenis === 'libur' ? 'color:#8B1A1F;' : '') + '"><td>' + esc(x.jam_mulai ? x.jam_mulai + '–' + x.jam_selesai : '-') + '</td><td><b>' + esc(K.jenisLabel[x.jenis] || x.jenis) + '</b></td><td>' + esc(x.judul) + '</td><td>' + esc(x.kelompok || (x.jenis === 'libur' ? '' : 'Semua')) + '</td>' + (kolomWi ? '<td>' + esc((x.widyaiswara || []).map(function (w) { return w.nama + ' (' + (K.peranLabel[w.peran] || w.peran) + ')'; }).join(', ') || (x.peran ? x.peran.map(function (p) { return K.peranLabel[p] || p; }).join(', ') : '')) + '</td>' : '') + '<td>' + esc(x.metode_absen && x.metode_absen !== 'tidak' ? 'Absen ' + x.metode_absen + ' ' + (x.absen_buka || '') + '–' + (x.absen_tutup || '') : '') + '</td></tr>';
    }).join('');
    var legenda = '<div class="legenda"><span><i style="background:#FDE2E4"></i>Libur</span><span><i style="background:#DFF5E1"></i>Sinkron (Virtual Class Room)</span><span><i style="background:#fff"></i>Asinkron (belajar mandiri)</span><span><i style="background:#FFF4CC"></i>Lainnya (pembukaan, penutupan, upacara)</span><span><i style="background:#E3ECFB"></i>Pemisah hari</span></div>';
    UI.cetak(judul, legenda + '<table><thead><tr><th style="width:80px">Jam (WITA)</th><th style="width:90px">Jenis</th><th>Agenda</th><th style="width:90px">Kelompok</th>' + (kolomWi ? '<th>Widyaiswara</th>' : '') + '<th style="width:110px">Absensi</th></tr></thead><tbody>' + rows + '</tbody></table>', sub, { lanskap: true });
  };
})();
