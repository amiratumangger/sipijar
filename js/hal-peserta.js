/* hal-peserta.js — Halaman peserta: dashboard kalender, jadwal, materi, tugas (unggah tahan putus), absensi dua metode,
   judul aktualisasi, aktualisasi, evaluasi & survei anonim, sertifikat. Tidak ada angka nilai di sisi peserta. */
(function () {
  'use strict';
  var esc = UI.esc, ic = UI.ic, $ = UI.$, $$ = UI.$$, H = App.hal;
  var JENIS = { sinkron: 'Sinkron (VCR)', asinkron: 'Asinkron (mandiri)', libur: 'Libur', lainnya: 'Kegiatan lain' };
  var PERAN = { pemateri: 'Pemateri', coach: 'Coach', penguji: 'Penguji', mentor: 'Mentor', penceramah: 'Penceramah', lainnya: 'Lainnya' };
  var ILUSTRASI = '<svg viewBox="0 0 330 170" aria-hidden="true"><rect x="18" y="14" width="210" height="142" rx="16" fill="rgba(255,255,255,.16)"/><rect x="34" y="34" width="178" height="18" rx="6" fill="rgba(255,255,255,.35)"/>' +
    [0, 1, 2, 3, 4, 5].map(function (i) { return '<rect x="' + (34 + (i % 3) * 61) + '" y="' + (62 + Math.floor(i / 3) * 44) + '" width="52" height="36" rx="8" fill="' + (i === 1 ? '#FFD500' : i === 3 ? '#DFF5E1' : 'rgba(255,255,255,.28)') + '"/>'; }).join('') +
    '<path d="M48 123l8 8 14-16" stroke="#166534" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="262" cy="64" r="46" fill="rgba(255,255,255,.18)"/><path d="M262 64 L262 22 A42 42 0 1 1 223 79 Z" fill="#FFD500" opacity=".9"/><circle cx="262" cy="64" r="22" fill="#0A2E7A" opacity=".55"/><text x="262" y="70" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="Plus Jakarta Sans">75%</text><rect x="236" y="122" width="82" height="34" rx="10" fill="#fff"/><rect x="246" y="134" width="10" height="12" rx="2" fill="#0B4DBB"/><rect x="260" y="130" width="10" height="16" rx="2" fill="#22A559"/><rect x="274" y="126" width="10" height="20" rx="2" fill="#0B4DBB"/><rect x="288" y="133" width="22" height="5" rx="2" fill="#C3C6D5"/></svg>';

  function absenChip(a) { if (!a) return ''; return a.status === 'belum' ? (a.jendela === 'buka' ? '<span class="lencana l-emas">' + ic('how_to_reg') + 'Absen dibuka</span>' : '') : UI.badge(a.status); }
  function agendaHtml(x, opsi) {
    opsi = opsi || {};
    var wi = (x.widyaiswara || []).map(function (w) { return esc(w.nama) + ' <span class="cap muted">(' + esc(PERAN[w.peran] || w.peran) + ')</span>'; }).join(', ');
    return '<div class="agenda' + (x.live ? ' live' : '') + '"><div class="jam">' + esc(x.jam_mulai) + ' – ' + esc(x.jam_selesai) + '<div class="cap" style="opacity:.8">WITA</div></div><div class="isi"><div class="meta">' + (x.live ? UI.badge('live', 'Sedang berlangsung') : x.lewat ? UI.badge('selesai') : '') + UI.badge(x.jenis, JENIS[x.jenis]) + absenChip(x.absen) + '</div><b class="h-sm">' + esc(x.judul) + '</b>' + (wi ? '<span class="b-sm muted">' + wi + '</span>' : '') +
      (x.keterangan ? '<span class="b-sm muted">' + esc(x.keterangan) + '</span>' : '') +
      ((x.materi || (x.tugas && x.tugas.length)) ? '<div class="meta">' + (x.materi ? '<a class="lencana ' + (x.materi.selesai ? 'l-ok' : 'l-info') + '" href="#/materi">' + ic('menu_book') + esc(x.materi.judul) + '</a>' : '') + (x.tugas || []).map(function (t) { return '<a class="lencana ' + (t.status === 'diterima' ? 'l-ok' : t.status === 'perlu_revisi' ? 'l-warn' : 'l-netral') + '" href="#/tugas">' + ic('assignment') + esc(t.judul) + ' · ' + esc(UI.badge(t.status).replace(/<[^>]+>/g, '')) + '</a>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="tombol">' + (x.tautan_kelas && !x.lewat ? '<a class="btn kecil' + (x.live ? '' : ' sek') + '" href="' + esc(x.tautan_kelas) + '" target="_blank" rel="noopener">' + ic('videocam') + 'Masuk kelas</a>' : '') + (x.absen && x.absen.jendela === 'buka' && x.absen.status === 'belum' ? '<a class="btn kecil emas" href="#/absensi">' + ic('how_to_reg') + 'Absen</a>' : '') + '</div></div>';
  }

  /* ======================= Dashboard ======================= */
  H['ps/dashboard'] = { render: function (v) {
    var bulan = UI.hariIni().slice(0, 7), dipilih = UI.hariIni(), dash = null, jad = null;
    v.el.innerHTML = '<div class="tumpuk" id="pd"></div>';
    var gambar = function () {
      if (!dash) return;
      var d = dash, r = d.ringkas, k = d.konteks, nama = (App.user.nama || '').split(',')[0];
      var live = d.agenda_hari_ini.filter(function (a) { return a.live; })[0];
      var kelasHari = d.agenda_hari_ini.filter(function (a) { return a.jenis === 'sinkron'; }).length;
      var tugasHari = (jad ? jad.items : []).reduce(function (s, x) { return s + (x.tugas || []).filter(function (t) { return String(t.tenggat).slice(0, 10) === d.hari_ini; }).length; }, 0);
      var vid = (d.video || []).filter(function (x) { return !x.ditonton; })[0];
      var html = '<section class="banner"><div class="banner-isi"><div><span class="pill">' + esc(k.program || 'Portal Pembelajaran ASN') + ' · ' + esc(k.angkatan || '') + '</span><h1 class="display" style="margin:12px 0 0">Selamat datang kembali, ' + esc(nama) + '!</h1><p class="sub">' + (d.agenda_hari_ini.length ? kelasHari + ' kelas virtual' + (tugasHari ? ' & ' + tugasHari + ' batas akhir tugas' : '') + ' hari ini' : 'Tidak ada agenda hari ini. Manfaatkan untuk belajar mandiri.') + '</p>' +
        '<div class="banner-aksi"><a class="btn btn-putih" href="#/jadwal">' + ic('calendar_today') + 'Lihat Jadwal Hari Ini</a>' + (live ? '<a class="kaca" style="display:flex;gap:10px;align-items:center;text-decoration:none" href="' + esc(live.tautan_kelas || '#/jadwal') + '"' + (live.tautan_kelas ? ' target="_blank" rel="noopener"' : '') + '><span class="denyut"></span><span><span class="cap" style="display:block">Sedang berlangsung</span><b class="lbl" style="color:#fff">' + esc(live.judul) + ' · ' + esc(live.jam_mulai) + '–' + esc(live.jam_selesai) + ' WITA</b></span></a>' : '') + '</div></div><div class="ilustrasi">' + ILUSTRASI + '</div></div></section>';
      if (vid) {
        var src = UI.pratinjauDrive(vid);
        html += '<section class="kartu"><div class="kartu-kepala"><div><span class="eyebrow">Wajib ditonton</span><h2 class="h-md">' + esc(vid.judul) + '</h2></div><button class="btn hijau kecil" data-tonton="' + esc(vid.id_materi) + '">' + ic('check') + 'Sudah saya tonton</button></div>' + (src ? '<div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#0A2E7A"><iframe src="' + esc(src) + '" title="Video pembukaan" allow="autoplay; encrypted-media; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>' : '<a class="btn" href="' + esc(vid.tautan) + '" target="_blank" rel="noopener">' + ic('play_circle') + 'Buka video</a>') + '</section>';
      }
      html += '<section class="aksi-cepat">' +
        ac('biru', 'calendar_month', 'Jadwal', 'Agenda kelas sinkron, asinkron & kegiatan lain', 'Buka Jadwal', '#/jadwal') +
        ac('hijau', 'menu_book', 'Materi', 'Modul, paparan widyaiswara & bahan ajar', 'Akses Materi', '#/materi') +
        ac('ungu', 'assignment', 'Tugas', 'Unggah uraian & pantau status revisi', 'Kelola Tugas', '#/tugas') +
        ac('kuning', 'fact_check', 'Absensi', 'Tekan tombol atau masukkan kode presensi', 'Isi Presensi', '#/absensi') + '</section>';
      html += '<div class="g-12"><div class="s-8 tumpuk">' +
        '<section class="kartu" id="kal"><div class="kartu-kepala"><div><span class="eyebrow">Inti pembelajaran</span><h2 class="h-md">Kalender Kegiatan</h2></div><div class="hal-aksi"><div class="legenda"><span><i style="background:var(--ok-bg);border:1px solid #9BD3A6"></i>Selesai 100%</span><span><i class="t-kelas"></i>Kelas</span><span><i class="t-tugas"></i>Batas tugas</span><span><i class="t-materi"></i>Materi</span></div><div class="tab" role="group" aria-label="Bulan"><button data-bln="-1" aria-label="Bulan sebelumnya">' + ic('chevron_left') + '</button><button class="aktif" style="min-width:120px">' + UI.BULAN[+bulan.slice(5) - 1] + ' ' + bulan.slice(0, 4) + '</button><button data-bln="1" aria-label="Bulan berikutnya">' + ic('chevron_right') + '</button></div></div></div><div id="kal-isi"></div><div id="kal-detail" style="margin-top:14px"></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2 class="h-md">Ringkasan Progres</h2><p class="b-sm muted">Pantauan aktivitas pembelajaran & kepatuhan administrasi</p></div></div><div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">' +
        kpi('task_alt', 'ik-biru', r.kegiatan_selesai + '/' + r.kegiatan_total, 'Kegiatan selesai') +
        kpi('how_to_reg', 'ik-hijau', r.kehadiran === null ? '-' : r.kehadiran + '%', 'Kehadiran', r.pertemuan_lalu ? r.pertemuan_lalu + ' pertemuan' : '') +
        kpi('upload_file', 'ik-ungu', r.tugas_terkumpul + '/' + r.tugas_total, 'Tugas terkumpul') +
        kpi('edit_document', 'ik-kuning', r.tugas_revisi, 'Tugas perlu revisi', r.tugas_revisi ? '<span style="color:var(--bahaya)">Perhatian</span>' : '', r.tugas_revisi ? 'peringatan' : '') +
        kpi('quiz', 'ik-biru', r.evaluasi_terisi + ' dari ' + r.evaluasi_total, 'Evaluasi wajib terisi', r.evaluasi_total - r.evaluasi_terisi ? (r.evaluasi_total - r.evaluasi_terisi) + ' menunggu' : '') + '</div>' +
        '<div class="kpi lembut" style="margin-top:16px"><div class="atas"><b>Progres Pengerjaan Keseluruhan</b><b style="color:var(--biru)">' + r.persen + '%</b></div><div class="progres" role="progressbar" aria-valuenow="' + r.persen + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + r.persen + '%"></i></div></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2 class="h-sm">Tren Progres & Kehadiran</h2><p class="b-sm muted">Persentase kegiatan selesai (kumulatif) dan tingkat kehadiran per minggu</p></div></div><div id="tren"></div></section></div>' +
        '<aside class="s-4 tumpuk">' + profilKartu(d, k) +
        (r.evaluasi_total > r.evaluasi_terisi ? '<div class="peringatan-kartu">' + ic('warning') + '<div><b>Evaluasi wajib belum diisi</b><p class="b-sm" style="margin:4px 0 8px">' + (r.evaluasi_total - r.evaluasi_terisi) + ' dari ' + r.evaluasi_total + ' evaluasi widyaiswara & penyelenggara masih menunggu. Wajib sebelum sertifikat.</p><a href="#/evaluasi" class="lbl tebal" style="color:var(--warn);text-decoration:underline">Isi evaluasi sekarang →</a></div></div>' : '') +
        '<section class="kartu"><div class="kartu-kepala"><h2 class="h-sm">Kegiatan Mendatang</h2><a class="lbl tebal" href="#/jadwal">Lihat semua</a></div><div class="daftar">' + (d.mendatang.length ? d.mendatang.slice(0, 4).map(function (x) { var p = x.tanggal.split('-'); return '<div class="item"><div class="tgl-kotak' + (x.live ? ' aktif' : '') + '">' + (+p[2]) + '<small>' + UI.BLN[+p[1] - 1] + '</small></div><div class="isi"><b>' + esc(x.judul) + '</b><span class="cap muted">' + esc(x.jam_mulai + ' – ' + x.jam_selesai) + ' WITA</span></div>' + UI.badge(x.live ? 'live' : 'mendatang') + '</div>'; }).join('') : UI.kosong('Tidak ada kegiatan mendatang.', 'event_available')) + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2 class="h-sm">Pengumuman</h2>' + ic('campaign') + '</div><div class="daftar">' + (d.pengumuman.length ? d.pengumuman.map(function (p) { return '<div class="item" style="display:block"><span class="cap" style="color:var(--biru)">' + esc(UI.tgl(p.waktu)) + '</span><b class="b-sm" style="display:block;white-space:normal;margin-top:2px">' + esc(p.judul) + '</b><p class="b-sm muted" style="margin:4px 0 0;white-space:pre-line">' + esc(p.isi) + '</p></div>'; }).join('') : UI.kosong('Belum ada pengumuman.', 'campaign')) + '</div></section></aside></div>';
      $('#pd').innerHTML = html;
      kal();
      UI.grafikGaris($('#tren'), { judul: 'Tren progres & kehadiran', label: d.tren.map(function (t) { return 'Minggu ' + t.minggu; }), seri: [{ nama: 'Progres kegiatan', warna: '#0B4DBB', data: d.tren.map(function (t) { return t.progres; }) }, { nama: 'Kehadiran', warna: '#22A559', data: d.tren.map(function (t) { return t.kehadiran; }) }], sufiks: '%' });
      $$('[data-bln]', v.el).forEach(function (b) { b.onclick = function () { var p = bulan.split('-').map(Number), m = p[1] + Number(b.dataset.bln); var dt = new Date(Date.UTC(p[0], m - 1, 1)); bulan = dt.toISOString().slice(0, 7); gambar(); }; });
      var bt = $('[data-tonton]', v.el); if (bt) bt.onclick = function () { bt.classList.add('memuat'); API.tulis('ps.tandaiMateri', { id_materi: bt.dataset.tonton }, { idem: true, hapus: ['ps.'] }).then(function () { UI.toast('Video pembukaan ditandai sudah ditonton.'); App.segarkan(); }, function (e) { bt.classList.remove('memuat'); UI.galat(e); }); };
    };
    var kal = function () {
      var libur = {}; ((jad && jad.libur) || []).forEach(function (l) { libur[l.tanggal] = l.keterangan; });
      UI.kalender($('#kal-isi'), { bulan: bulan, data: dash.kalender, libur: libur, hariIni: dash.hari_ini, dipilih: dipilih, onPilih: function (t) { dipilih = t; kal(); } });
      var items = jad ? jad.items.filter(function (x) { return x.tanggal === dipilih; }) : [], info = dash.kalender[dipilih];
      $('#kal-detail').innerHTML = '<div class="info-kartu" style="background:var(--low);color:var(--teks)">' + ic('event_note') + '<div style="flex:1;min-width:0"><b>' + esc(UI.tglHari(dipilih)) + '</b>' + (libur[dipilih] ? ' · <span style="color:var(--bahaya)">' + esc(libur[dipilih]) + '</span>' : '') + '<div class="daftar" style="margin-top:8px">' + (items.length ? items.map(function (x) { return '<div class="b-sm" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b class="mono">' + esc(x.jam_mulai) + '</b>' + esc(x.judul) + UI.badge(x.jenis, JENIS[x.jenis]) + absenChip(x.absen) + '</div>'; }).join('') : '<span class="b-sm muted">Tidak ada agenda.</span>') + '</div></div>' + (info ? '<span class="lencana ' + (info.persen === 100 ? 'l-ok' : 'l-info') + '">' + info.persen + '% selesai</span>' : '') + '</div>';
    };
    v.muat('ps.jadwal', {}, function (j) { jad = j; if (dash) kal(); });
    v.muat('ps.dashboard', {}, function (d) { dash = d; gambar(); }, { ttl: 5000 });
  } };
  function ac(w, ik, judul, ket, tombol, href) { return '<a class="ac ac-' + w + '" href="' + href + '" style="text-decoration:none;color:inherit"><div class="atas"><div class="ikon-kotak">' + ic(ik) + '</div><div style="min-width:0"><h3 class="h-sm">' + esc(judul) + '</h3><p>' + esc(ket) + '</p></div></div><span class="btn kecil">' + esc(tombol) + ic('arrow_forward') + '</span></a>'; }
  function kpi(ik, w, angka, ket, ekstra, kelas) { return '<div class="kpi ' + (kelas || 'lembut') + '"><div class="atas"><span class="ikon-kotak ' + w + '" style="width:36px;height:36px">' + ic(ik) + '</span><span class="cap muted">' + (ekstra || '') + '</span></div><div><div class="angka" style="font-size:24px;line-height:30px">' + esc(angka) + '</div><div class="cap muted">' + esc(ket) + '</div></div></div>'; }
  function profilKartu(d, k) {
    return '<section class="kartu"><div class="kartu-kepala"><h2 class="h-sm">Profil Peserta</h2><a class="lbl tebal" href="#/profil">Edit</a></div><div class="profil-mini"><span class="avatar">' + esc(UI.inisial(k.nama)) + '</span><div style="min-width:0"><b style="display:block">' + esc(k.nama) + '</b><span class="cap muted" style="display:block">NIP. ' + esc(k.nip) + '</span><span class="cap" style="color:var(--biru)">' + esc(k.program) + ' · ' + esc(k.angkatan) + (k.kelompok ? ' · ' + esc(k.kelompok) : '') + '</span>' + (k.coach ? '<span class="cap muted" style="display:block">Coach: ' + esc(k.coach) + '</span>' : '') + '</div></div><div style="margin-top:14px"><div class="atas" style="display:flex;justify-content:space-between"><span class="lbl muted">Kelengkapan profil</span><b class="lbl" style="color:var(--biru)">' + d.kelengkapan + '%</b></div><div class="progres tipis" style="margin-top:6px"><i style="width:' + d.kelengkapan + '%;background:var(--biru)"></i></div></div></section>';
  }

  /* ======================= Jadwal ======================= */
  H['ps/jadwal'] = { render: function (v) {
    var filter = 'mendatang';
    v.el.innerHTML = App.kepala('Jadwal', 'Agenda pelatihan yang diterbitkan untuk angkatan & kelompok Anda. Waktu dalam WITA.') + '<div class="kartu"><div class="kartu-kepala"><div class="tab" id="tab-j"><button data-f="mendatang" class="aktif">Hari ini & mendatang</button><button data-f="semua">Semua</button><button data-f="lewat">Sudah lewat</button></div><div class="legenda"><span><i style="background:#DFF5E1"></i>Sinkron</span><span><i style="background:#fff;border:1px solid #C3C6D5"></i>Asinkron</span><span><i style="background:#FFF4CC"></i>Lainnya</span><span><i style="background:#FDE2E4"></i>Libur</span></div></div><div id="isi-j">' + UI.kerangka(4, 90) + '</div></div>';
    var data;
    var gambar = function () {
      var hi = UI.hariIni(), items = data.items.filter(function (x) { return filter === 'semua' || (filter === 'lewat' ? x.lewat : !x.lewat || x.tanggal === hi); });
      var libur = data.libur.filter(function (l) { return filter === 'semua' || (filter === 'lewat' ? l.tanggal < hi : l.tanggal >= hi); }).map(function (l) { return { tanggal: l.tanggal, libur: l.keterangan }; });
      var per = {}; items.concat(libur).forEach(function (x) { (per[x.tanggal] = per[x.tanggal] || []).push(x); });
      var tgl = Object.keys(per).sort(); if (filter === 'lewat') tgl.reverse();
      $('#isi-j').innerHTML = tgl.length ? tgl.map(function (t) {
        return '<div style="margin-bottom:18px"><div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><b class="h-sm">' + esc(UI.tglHari(t)) + '</b>' + (t === hi ? '<span class="lencana l-emas">Hari ini</span>' : '') + '</div><div class="daftar">' + per[t].map(function (x) { return x.libur ? '<div class="agenda" style="background:#FDE2E4;color:#8B1A1F">' + ic('event_busy') + '<b>Libur: ' + esc(x.libur) + '</b></div>' : agendaHtml(x); }).join('') + '</div></div>';
      }).join('') : UI.kosong(filter === 'mendatang' ? 'Tidak ada agenda mendatang.' : 'Belum ada jadwal yang diterbitkan.', 'event_available');
    };
    $$('#tab-j button').forEach(function (b) { b.onclick = function () { filter = b.dataset.f; $$('#tab-j button').forEach(function (x) { x.classList.toggle('aktif', x === b); }); if (data) gambar(); }; });
    v.muat('ps.jadwal', {}, function (d) { data = d; gambar(); });
  } };

  /* ======================= Materi ======================= */
  var IKON_TIPE = { pdf: 'picture_as_pdf', dokumen: 'description', slide: 'slideshow', video: 'smart_display', gambar: 'image', tautan: 'link' };
  H['ps/materi'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Materi', 'Buka pratinjau langsung tanpa mengunduh, lalu tandai selesai untuk mencatat progres.') + '<div id="isi-m">' + UI.kerangka(3, 90) + '</div>';
    var gambar = function (list) {
      var sel = list.filter(function (m) { return m.selesai; }).length;
      $('#isi-m').innerHTML = '<div class="kartu" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center"><b>Materi selesai</b><b style="color:var(--biru)">' + sel + ' dari ' + list.length + '</b></div><div class="progres tipis" style="margin-top:8px"><i style="width:' + (list.length ? Math.round(sel / list.length * 100) : 0) + '%"></i></div></div>' +
        (list.length ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">' + list.map(function (m) {
          return '<div class="kartu rapat" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:12px;align-items:flex-start"><span class="ikon-kotak ' + (m.selesai ? 'ik-hijau' : 'ik-biru') + '">' + ic(IKON_TIPE[m.tipe] || 'description') + '</span><div style="min-width:0;flex:1"><b style="display:block">' + esc(m.judul) + '</b><span class="cap muted">' + (m.jadwal ? esc(m.jadwal) + ' · ' + esc(UI.tgl(m.tanggal, true)) : 'Materi program') + '</span></div></div><div class="meta" style="display:flex;gap:6px;flex-wrap:wrap">' + (m.video_pembukaan === 'ya' ? '<span class="lencana l-emas">Video pembukaan</span>' : '') + (m.wajib === 'ya' ? '<span class="lencana l-info">Wajib</span>' : '') + (m.selesai ? UI.badge('selesai') : '') + '</div><div style="display:flex;gap:8px;margin-top:auto"><button class="btn kecil" data-lihat="' + esc(m.id_materi) + '">' + ic('visibility') + 'Pratinjau</button>' + (m.selesai ? '' : '<button class="btn kecil sek" data-selesai="' + esc(m.id_materi) + '">' + ic('check') + 'Tandai selesai</button>') + '</div></div>';
        }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada materi untuk Anda.', 'menu_book') + '</div>');
      $$('[data-lihat]').forEach(function (b) { b.onclick = function () { var m = list.filter(function (x) { return x.id_materi === b.dataset.lihat; })[0], src = UI.pratinjauDrive(m); if (src) UI.modal({ judul: m.judul, lebar: 'sangat', isi: '<div style="position:relative;padding-top:62%;border-radius:12px;overflow:hidden;background:var(--low)"><iframe src="' + esc(src) + '" title="Pratinjau materi" allow="autoplay; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>', kaki: (m.tautan ? '<a class="btn sek" target="_blank" rel="noopener" href="' + esc(m.tautan) + '">' + ic('open_in_new') + 'Buka di tab baru</a>' : '') + (m.selesai ? '' : '<button class="btn" data-tutup data-selesai2="' + esc(m.id_materi) + '">' + ic('check') + 'Tandai selesai</button>') }); else window.open(m.tautan, '_blank', 'noopener');
        var b2 = $('[data-selesai2]'); if (b2) b2.addEventListener('click', function () { tandai(m.id_materi); }); }; });
      $$('[data-selesai]').forEach(function (b) { b.onclick = function () { tandai(b.dataset.selesai); }; });
    };
    var tandai = function (id) {
      var list = API.intip('ps.materi', {}) || [];
      gambar(list.map(function (m) { return m.id_materi === id ? Object.assign({}, m, { selesai: true }) : m; })); // optimistis
      API.tulis('ps.tandaiMateri', { id_materi: id }, { idem: true, hapus: ['ps.'] }).then(function () { UI.toast('Materi ditandai selesai.'); API.baca('ps.materi', {}); }, function (e) { UI.galat(e); gambar(list); });
    };
    v.muat('ps.materi', {}, gambar);
  } };

  /* ======================= Tugas ======================= */
  H['ps/tugas'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Tugas', 'Tulis uraian di Word, lalu unggah berkasnya di sini. Unggahan otomatis dilanjutkan bila sinyal putus.') + '<div id="isi-t">' + UI.kerangka(3, 140) + '</div>';
    var gambar = function (list) {
      if (!list.length) { $('#isi-t').innerHTML = '<div class="kartu">' + UI.kosong('Belum ada penugasan.', 'assignment') + '</div>'; return; }
      $('#isi-t').innerHTML = '<div class="tumpuk">' + list.map(function (t) {
        var lewat = t.lewat_tenggat, sisa = sisaWaktu(t.tenggat);
        return '<section class="kartu" id="t-' + esc(t.id_penugasan) + '"><div class="kartu-kepala" style="align-items:flex-start"><div style="min-width:0"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">' + UI.badge(t.status) + (t.wajib === 'ya' ? '<span class="lencana l-info">Wajib</span>' : '') + (lewat && t.status === 'belum' ? UI.badge('terlambat', 'Tenggat lewat') : '') + '</div><h2 class="h-md">' + esc(t.judul) + '</h2><p class="b-sm muted">' + esc(t.jadwal) + ' · Format ' + esc(String(t.format_diizinkan).toUpperCase()) + ' · maks ' + esc(t.ukuran_maks) + ' MB</p></div><div style="text-align:right"><span class="cap muted">Tenggat</span><div class="tebal">' + esc(UI.waktu(t.tenggat)) + ' WITA</div><span class="cap ' + (lewat ? '' : 'muted') + '" style="' + (lewat ? 'color:var(--bahaya)' : '') + '">' + esc(sisa) + '</span></div></div>' +
          (t.instruksi ? '<div class="b-sm" style="white-space:pre-line;background:var(--low);border-radius:12px;padding:12px 14px;margin-bottom:12px">' + esc(t.instruksi) + '</div>' : '') +
          (t.status === 'perlu_revisi' && t.catatan_revisi ? '<div class="peringatan-kartu" style="margin-bottom:12px;box-shadow:none">' + ic('edit_note') + '<div><b>Catatan revisi dari penguji</b><p class="b-sm" style="margin:4px 0 0;white-space:pre-line">' + esc(t.catatan_revisi) + '</p></div></div>' : '') +
          (t.kode_terima ? '<div class="tanda-terima" style="margin-bottom:12px"><span class="cap">Tanda terima terakhir · versi ' + t.versi + '</span><span class="kode">' + esc(t.kode_terima) + '</span><span class="b-sm">' + esc(t.nama_berkas) + ' · ' + esc(UI.waktu(t.waktu_kumpul)) + ' WITA</span></div>' : '') +
          (t.boleh_unggah ? '<div data-unggah="' + esc(t.id_penugasan) + '">' + UI.zonaUnggah({ ket: String(t.format_diizinkan).toUpperCase() + ' · maks ' + t.ukuran_maks + ' MB' + (t.status !== 'belum' ? ' · unggahan baru menjadi versi ' + (t.versi + 1) : ''), accept: String(t.format_diizinkan).split(',').map(function (e) { return '.' + e; }).join(',') }) + '</div>' : '<p class="b-sm muted" style="margin:0">' + ic('lock') + ' ' + esc(t.alasan) + '</p>') +
          (t.riwayat.length > 1 ? '<details style="margin-top:12px"><summary class="b-sm tebal" style="cursor:pointer">Riwayat versi (' + t.riwayat.length + ')</summary><div class="daftar" style="margin-top:8px">' + t.riwayat.slice().reverse().map(function (r) { return '<div class="item b-sm"><b class="mono">v' + r.versi + '</b><span class="isi">' + esc(r.nama) + '<span class="cap muted" style="display:block">' + esc(UI.waktu(r.waktu)) + ' · ' + esc(r.kode) + '</span></span>' + UI.badge(r.status) + '</div>'; }).join('') + '</div></details>' : '') + '</section>';
      }).join('') + '</div>';
      $$('[data-unggah]').forEach(function (el) {
        var t = list.filter(function (x) { return x.id_penugasan === el.dataset.unggah; })[0];
        UI.pasangUnggah(el, { tujuan: 'tugas', ref: { id_penugasan: t.id_penugasan }, maksMb: Number(t.ukuran_maks), ext: String(t.format_diizinkan).split(','), selesai: function (h) {
          API.bersihkanCache(false, 'ps.');
          UI.modal({ judul: 'Tugas berhasil dikumpulkan', isi: '<div class="tanda-terima"><span class="cap">Tanda terima</span><span class="kode">' + esc(h.kode_terima) + '</span><span class="b-sm">' + esc(h.judul) + ' · versi ' + h.versi + '</span><span class="b-sm">' + esc(h.nama_berkas) + ' · ' + esc(UI.waktu(h.waktu)) + ' WITA</span></div><p class="b-sm muted">Simpan kode ini sebagai bukti. Tanda terima juga dikirim ke notifikasi Anda.</p>', kaki: '<button class="btn" data-tutup>Selesai</button>' });
          App.segarkan();
        } });
      });
    };
    v.muat('ps.tugas', {}, gambar);
  } };
  function sisaWaktu(s) {
    var ms = Date.parse(String(s).replace(' ', 'T') + ':00+08:00') - (Date.now() + UI.selisihServer);
    if (isNaN(ms)) return '';
    if (ms < 0) return 'Tenggat sudah lewat';
    var j = Math.floor(ms / 3600e3); return j >= 48 ? Math.floor(j / 24) + ' hari lagi' : j >= 1 ? j + ' jam lagi' : Math.max(1, Math.floor(ms / 60e3)) + ' menit lagi';
  }

  /* ======================= Absensi (tombol / kode / keduanya) ======================= */
  H['ps/absensi'] = { render: function (v, param) {
    v.el.innerHTML = App.kepala('Absensi', 'Absen hanya dapat dilakukan pada rentang waktu yang ditetapkan PIC, sekali per pertemuan.') + '<div id="isi-a">' + UI.kerangka(3, 110) + '</div>';
    var data, kodeAwal = param.kode || '', jAwal = param.j || '';
    var gambar = function (d) {
      data = d;
      var nowMs = Date.now() + UI.selisihServer, buka = d.items.filter(function (x) { return x.jendela === 'buka'; });
      var nanti = d.items.filter(function (x) { return x.jendela === 'belum'; }).slice(0, 5), riw = d.items.filter(function (x) { return x.jendela === 'tutup' || (x.status !== 'belum' && x.jendela !== 'belum'); }).slice().reverse();
      $('#isi-a').innerHTML = '<div class="kpi-grid" style="margin-bottom:24px">' + [['how_to_reg', 'ik-hijau', d.rekap.hadir, 'Hadir'], ['event_busy', 'ik-biru', d.rekap.izin, 'Izin'], ['sick', 'ik-ungu', d.rekap.sakit, 'Sakit'], ['person_off', 'ik-merah', d.rekap.alpa, 'Alpa']].map(function (k) { return kpi(k[0], k[1], k[2], k[3], d.rekap.total ? Math.round(k[2] / d.rekap.total * 100) + '%' : ''); }).join('') + '</div>' +
        (buka.length ? '<div class="tumpuk" style="margin-bottom:24px">' + buka.map(function (x) {
          var sudah = x.status !== 'belum', sisa = Math.max(0, Math.round((x.tutup_ms - nowMs) / 60000));
          var bisaKode = x.metode === 'kode' || x.metode === 'keduanya', bisaTombol = x.metode === 'tombol' || x.metode === 'keduanya';
          return '<section class="kartu" style="border:2px solid ' + (sudah ? '#9BD3A6' : 'var(--emas)') + '"><div class="kartu-kepala"><div><span class="eyebrow">' + (sudah ? 'Sudah tercatat' : 'Absensi dibuka · tutup ' + esc(x.tutup) + ' WITA (' + sisa + ' menit lagi)') + '</span><h2 class="h-md">' + esc(x.judul) + '</h2><p class="b-sm muted">' + esc(UI.tglHari(x.tanggal)) + ' · ' + esc(x.jam_mulai) + '–' + esc(x.jam_selesai) + ' WITA</p></div>' + (x.tautan_kelas ? '<a class="btn sek kecil" href="' + esc(x.tautan_kelas) + '" target="_blank" rel="noopener">' + ic('videocam') + 'Masuk kelas</a>' : '') + '</div>' +
            (sudah ? '<div class="ok-kartu">' + ic('check_circle', 'isi') + '<div><b>Status: ' + esc(UI.badge(x.status).replace(/<[^>]+>/g, '')) + '</b><div class="b-sm">Tercatat ' + esc(UI.waktu(x.waktu)) + ' WITA' + (x.metode_dipakai ? ' · metode ' + esc(x.metode_dipakai) : '') + '</div></div></div>' :
              '<div class="g-12" style="gap:16px">' + (bisaTombol ? '<div class="' + (bisaKode ? 's-6' : 's-12') + '"><button class="btn emas blok" style="height:56px;font-size:16px" data-absen="' + esc(x.id_jadwal) + '">' + ic('how_to_reg') + 'Absen Sekarang</button>' + (bisaKode ? '<p class="cap muted" style="text-align:center;margin:6px 0 0">Untuk peserta daring</p>' : '') + '</div>' : '') +
              (bisaKode ? '<form class="' + (bisaTombol ? 's-6' : 's-12') + '" data-kodeform="' + esc(x.id_jadwal) + '" style="display:grid;gap:8px"><label class="lbl tebal" for="kd-' + esc(x.id_jadwal) + '">Kode dari PIC</label><div class="inp-baris"><input class="inp kode-input" id="kd-' + esc(x.id_jadwal) + '" inputmode="numeric" autocomplete="one-time-code" maxlength="8" value="' + esc(jAwal === x.id_jadwal || !jAwal ? kodeAwal : '') + '" placeholder="••••••" style="flex:1"><button class="btn" style="height:60px">' + ic('send') + 'Kirim</button></div></form>' : '') + '</div>') + '</section>';
        }).join('') + '</div>' : '<div class="info-kartu" style="margin-bottom:24px">' + ic('schedule') + '<span>Tidak ada absensi yang sedang dibuka. ' + (nanti[0] ? 'Berikutnya: <b>' + esc(nanti[0].judul) + '</b>, ' + esc(UI.tglHari(nanti[0].tanggal)) + ' pukul ' + esc(nanti[0].buka) + ' WITA.' : '') + '</span></div>') +
        '<div class="g-12"><section class="kartu s-8"><div class="kartu-kepala"><h2 class="h-sm">Riwayat kehadiran</h2></div><div id="tbl-a"></div></section><section class="kartu s-4"><div class="kartu-kepala"><h2 class="h-sm">Absensi berikutnya</h2></div><div class="daftar">' + (nanti.length ? nanti.map(function (x) { var p = x.tanggal.split('-'); return '<div class="item"><div class="tgl-kotak">' + (+p[2]) + '<small>' + UI.BLN[+p[1] - 1] + '</small></div><div class="isi"><b>' + esc(x.judul) + '</b><span class="cap muted">Dibuka ' + esc(x.buka) + '–' + esc(x.tutup) + ' WITA · ' + esc({ tombol: 'Tombol', kode: 'Kode', keduanya: 'Tombol/Kode' }[x.metode]) + '</span></div></div>'; }).join('') : UI.kosong('Tidak ada jadwal absensi berikutnya.', 'event_available')) + '</div></section></div>';
      UI.tabel($('#tbl-a'), { data: riw, per: 10, kolom: [{ k: 'tanggal', label: 'Tanggal', r: function (x) { return esc(UI.tgl(x.tanggal, true)) + '<span class="sub">' + esc(x.jam_mulai) + ' WITA</span>'; } }, { k: 'judul', label: 'Pertemuan' }, { k: 'status', label: 'Status', r: function (x) { return UI.badge(x.status); } }, { k: 'waktu', label: 'Waktu absen', r: function (x) { return x.waktu ? esc(String(x.waktu).slice(11, 16)) + (x.metode_dipakai ? '<span class="sub">' + esc(x.metode_dipakai) + '</span>' : '') : '-'; } }, { k: 'keterangan', label: 'Keterangan' }], kosong: 'Belum ada riwayat absensi.' });
      $$('[data-absen]').forEach(function (b) { b.onclick = function () { kirim(b.dataset.absen, '', b); }; });
      $$('[data-kodeform]').forEach(function (f) { f.onsubmit = function (e) { e.preventDefault(); var k = $('input', f).value.replace(/\s/g, ''); if (!k) { UI.toast('Masukkan kode absen.', 'warn'); return; } kirim(f.dataset.kodeform, k, $('button', f)); }; });
      kodeAwal = '';
    };
    var kirim = function (id, kode, btn) {
      btn.classList.add('memuat'); var lama = btn.innerHTML; btn.innerHTML = '<span class="putar"></span> Mencatat…';
      API.tulis('ps.absen', { id_jadwal: id, kode: kode }, { idem: true, hapus: ['ps.'] }).then(function (r) {
        UI.toast('Absen berhasil: HADIR pukul ' + String(r.waktu).slice(11, 16) + ' WITA');
        gambar(Object.assign({}, data, { items: data.items.map(function (x) { return x.id_jadwal === id ? Object.assign({}, x, { status: 'hadir', waktu: r.waktu, metode_dipakai: r.metode }) : x; }) })); // optimistis
        API.baca('ps.absensi', {});
      }, function (e) { btn.classList.remove('memuat'); btn.innerHTML = lama; if (e.kode === 'SUDAH') { UI.toast(e.pesan, 'info'); API.baca('ps.absensi', {}).then(gambar); } else UI.galat(e); });
    };
    v.muat('ps.absensi', {}, gambar, { ttl: 0 });
    v.ulang(30000, function () { API.baca('ps.absensi', {}).then(function (d) { if (v.aktif() && !$('.putar', v.el) && !(document.activeElement && document.activeElement.classList.contains('kode-input'))) gambar(d); }, function () { }); });
  } };

  /* ======================= Judul aktualisasi ======================= */
  H['ps/judul-aktualisasi'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Judul Aktualisasi', 'Ajukan judul kepada coach kelompok Anda. Judul yang disetujui terkunci dan menjadi dasar rancangan aktualisasi.') + '<div id="isi-ja">' + UI.kerangka(2, 160) + '</div>';
    v.muat('ps.judul', {}, function (d) {
      if (!d.ada_aktualisasi) { $('#isi-ja').innerHTML = '<div class="kartu">' + UI.kosong('Program pelatihan Anda tidak memiliki aktualisasi.', 'lightbulb') + '</div>'; return; }
      var t = d.terakhir, st = t ? t.status : 'belum', p = d.periode;
      var langkah = '<div class="stepper"><div class="lgk ' + (t ? 'ok' : 'aktif') + '"><i>1</i>Diajukan</div><span class="garis-s"></span><div class="lgk ' + (st === 'disetujui' ? 'ok' : st === 'perlu_revisi' ? 'warn' : st === 'diajukan' ? 'aktif' : '') + '"><i>' + (st === 'perlu_revisi' ? '!' : '2') + '</i>' + (st === 'perlu_revisi' ? 'Perlu Revisi' : 'Disetujui') + '</div></div>';
      $('#isi-ja').innerHTML = '<div class="g-12"><div class="s-8 tumpuk"><section class="kartu"><div class="kartu-kepala"><div>' + langkah + '</div>' + UI.badge(st) + '</div>' +
        (t ? '<div style="background:var(--low);border-radius:12px;padding:14px 16px"><span class="cap muted">Judul versi ' + t.versi + ' · diajukan ' + esc(UI.waktu(t.waktu_ajukan)) + '</span><h2 class="h-md" style="margin-top:4px">' + esc(t.judul) + '</h2>' + (t.ringkasan ? '<p class="b-sm muted" style="white-space:pre-line">' + esc(t.ringkasan) + '</p>' : '') + '</div>' + (t.catatan_coach ? '<div class="' + (st === 'disetujui' ? 'ok-kartu' : 'peringatan-kartu') + '" style="margin-top:12px;box-shadow:none">' + ic('forum') + '<div><b>Catatan coach</b><p class="b-sm" style="margin:4px 0 0;white-space:pre-line">' + esc(t.catatan_coach) + '</p></div></div>' : '') : '<p class="muted">Anda belum mengajukan judul.</p>') +
        (st === 'disetujui' ? '<div class="ok-kartu" style="margin-top:12px">' + ic('lock') + '<span>Judul disetujui dan terkunci. Lanjutkan ke menu <a href="#/aktualisasi"><b>Aktualisasi</b></a> untuk mengunggah rancangan.</span></div>' : '') + '</section>' +
        (d.boleh_ajukan ? '<section class="kartu"><h2 class="h-sm" style="margin-bottom:12px">' + (t ? 'Ajukan judul revisi (versi ' + (Number(t.versi) + 1) + ')' : 'Ajukan judul') + '</h2>' + UI.formHtml([{ k: 'judul', label: 'Judul aktualisasi', tipe: 'textarea', baris: 2, wajib: true, maks: 300, bantu: 'Judul tidak boleh sama dengan peserta lain di angkatan ini.' }, { k: 'ringkasan', label: 'Ringkasan singkat (opsional)', tipe: 'textarea', baris: 4, maks: 2000 }], { judul: t && st === 'perlu_revisi' ? t.judul : '', ringkasan: t && st === 'perlu_revisi' ? t.ringkasan : '' }) + '<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn" id="aj">' + ic('send') + 'Ajukan ke coach</button></div></section>' : (st !== 'disetujui' ? '<div class="info-kartu">' + ic('info') + '<span>' + esc(d.alasan) + '</span></div>' : '')) +
        '</div><aside class="s-4 tumpuk"><section class="kartu"><h2 class="h-sm">Coach & tenggat</h2><div class="daftar" style="margin-top:12px"><div class="item">' + ic('school') + '<div class="isi"><span class="cap muted">Coach kelompok ' + esc(d.kelompok) + '</span><b>' + esc(d.coach || 'Belum ditetapkan') + '</b></div></div><div class="item">' + ic('alarm') + '<div class="isi"><span class="cap muted">Periode pengajuan</span><b>' + (p.ada ? esc(UI.waktu(p.mulai)) + ' – ' + esc(UI.waktu(p.tutup)) : 'Tanpa batas waktu') + '</b></div>' + UI.badge(p.status) + '</div></div></section>' +
        (d.riwayat.length > 1 ? '<section class="kartu"><h2 class="h-sm">Riwayat versi</h2><div class="daftar" style="margin-top:12px">' + d.riwayat.map(function (r) { return '<div class="item" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><b class="b-sm">Versi ' + r.versi + '</b>' + UI.badge(r.status) + '</div><p class="b-sm" style="margin:4px 0 0">' + esc(r.judul) + '</p>' + (r.catatan_coach ? '<p class="cap muted" style="margin:4px 0 0">Coach: ' + esc(r.catatan_coach) + '</p>' : '') + '</div>'; }).join('') + '</div></section>' : '') + '</aside></div>';
      var b = $('#aj'); if (b) b.onclick = function () {
        var f = $('#isi-ja form'); if (!UI.cekWajib(f)) return;
        var x = UI.bacaForm(f);
        UI.konfirmasi({ judul: 'Ajukan judul?', pesan: 'Judul akan dikirim ke coach untuk diputuskan: "' + x.judul + '"', ya: 'Ajukan' }).then(function (ya) {
          if (!ya) return; b.classList.add('memuat');
          API.tulis('ps.ajukanJudul', x, { hapus: ['ps.'] }).then(function () { UI.toast('Judul diajukan ke coach.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); });
        });
      };
    });
  } };

  /* ======================= Aktualisasi (rancangan & laporan + lembar pengesahan ber-QR) ======================= */
  H['ps/aktualisasi'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Aktualisasi', 'Unggah rancangan & laporan aktualisasi (Word/PDF). Setelah di-ACC coach, unduh Lembar Pengesahan ber-QR.') + '<div id="isi-ak">' + UI.kerangka(2, 160) + '</div>';
    v.muat('ps.aktualisasi', {}, function (d) {
      if (!d.ada_aktualisasi) { $('#isi-ak').innerHTML = '<div class="kartu">' + UI.kosong('Program pelatihan Anda tidak memiliki aktualisasi.', 'rocket_launch') + '</div>'; return; }
      var bagian = function (jenis, label, s) {
        return '<section class="kartu"><div class="kartu-kepala"><div><span class="eyebrow">' + esc(label) + '</span><h2 class="h-md">' + esc(label) + ' Aktualisasi</h2></div>' + (s.dokumen[0] ? UI.badge(s.dokumen[0].status) : UI.badge('belum')) + '</div>' +
          (s.dokumen.length ? '<div class="daftar" style="margin-bottom:12px">' + s.dokumen.map(function (x) {
            return '<div class="item" style="flex-wrap:wrap"><span class="ikon-kotak ' + (x.status === 'disetujui' ? 'ik-hijau' : x.status === 'perlu_revisi' ? 'ik-kuning' : 'ik-biru') + '">' + ic('description') + '</span><div class="isi"><b>' + esc(x.nama_berkas) + '</b><span class="cap muted">Versi ' + x.versi + ' · ' + esc(UI.waktu(x.waktu_unggah)) + ' WITA</span>' + (x.catatan_coach ? '<span class="b-sm" style="display:block;white-space:pre-line;margin-top:4px">' + ic('forum') + ' ' + esc(x.catatan_coach) + '</span>' : '') + '</div>' + UI.badge(x.status) + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn mini lunak" data-berkas="' + esc(x.id_file_asli) + '">' + ic('download') + 'Dokumen</button>' + (x.id_file_lembar_pengesahan ? '<button class="btn mini emas" data-berkas="' + esc(x.id_file_lembar_pengesahan) + '">' + ic('verified') + 'Lembar Pengesahan ber-QR</button>' : '') + '</div></div>';
          }).join('') + '</div>' : '') +
          (s.boleh ? '<div data-akt="' + jenis + '">' + UI.zonaUnggah({ ket: 'DOC, DOCX, atau PDF · maks 25 MB', accept: '.doc,.docx,.pdf' }) + '</div>' : '<p class="b-sm muted" style="margin:0">' + ic('lock') + ' ' + esc(s.alasan) + '</p>') + '</section>';
      };
      $('#isi-ak').innerHTML = '<div class="tumpuk"><div class="info-kartu">' + ic('lightbulb') + '<div><b>Judul: </b>' + (d.judul ? esc(d.judul.judul) + ' ' + UI.badge(d.judul.status) : '<a href="#/judul-aktualisasi">Ajukan judul terlebih dahulu</a>') + '<div class="b-sm">Coach: ' + esc(d.coach || '-') + '</div></div></div>' + bagian('rancangan', 'Rancangan', d.rancangan) + bagian('laporan', 'Laporan', d.laporan) + '</div>';
      $$('[data-berkas]').forEach(function (b) { b.onclick = function () { UI.bukaBerkas(b.dataset.berkas); }; });
      $$('[data-akt]').forEach(function (el) { UI.pasangUnggah(el, { tujuan: 'aktualisasi', ref: { jenis: el.dataset.akt }, maksMb: 25, ext: ['doc', 'docx', 'pdf'], selesai: function (h) { UI.toast('Dokumen ' + h.jenis + ' v' + h.versi + ' terkirim ke coach.'); API.bersihkanCache(false, 'ps.'); App.segarkan(); } }); });
    });
  } };

  /* ======================= Evaluasi per peran (anonim) ======================= */
  var SKALA5 = ['Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];
  H['ps/evaluasi'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Evaluasi', 'Nilai widyaiswara dan penyelenggara sesuai peran yang bertugas di kelompok Anda. Jawaban anonim dan wajib sebelum sertifikat.') + '<div id="isi-ev">' + UI.kerangka(3, 100) + '</div>';
    v.muat('ps.evaluasi', {}, function (d) {
      var persen = d.total ? Math.round(d.selesai / d.total * 100) : 0;
      $('#isi-ev').innerHTML = '<div class="anonim" style="margin-bottom:16px">' + ic('shield_person') + '<span>Jawaban Anda <b>anonim</b>: identitas tidak disimpan bersama isi jawaban, dan hasil hanya tampil sebagai rekap.</span></div>' +
        '<div class="kartu" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between"><b>' + d.selesai + ' dari ' + d.total + ' evaluasi selesai</b><b style="color:var(--biru)">' + persen + '%</b></div><div class="progres tipis" style="margin-top:8px"><i style="width:' + persen + '%"></i></div>' + (d.periode && d.periode.ada ? '<p class="cap muted" style="margin:8px 0 0">Periode: ' + esc(UI.waktu(d.periode.mulai)) + ' – ' + esc(UI.waktu(d.periode.tutup)) + ' WITA</p>' : '') + '</div>' +
        (d.items.length ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">' + d.items.map(function (x) {
          return '<div class="kartu-ev' + (x.sudah ? ' selesai' : '') + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span class="lencana l-info">' + esc(x.label.split(' — ')[0]) + '</span>' + (x.sudah ? UI.badge('selesai') : '<span class="lencana l-netral">Belum diisi</span>') + '</div><b class="h-sm">' + esc(x.nama) + '</b>' + (x.sudah ? '<span class="cap muted">Terkirim ' + esc(UI.tgl(x.tanggal)) + '</span>' : x.terbuka ? '<button class="btn kecil" data-ev="' + esc(x.kunci) + '">' + ic('rate_review') + 'Isi evaluasi</button>' : '<span class="cap muted">' + ic('schedule') + ' ' + esc(x.alasan) + '</span>') + '</div>';
        }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada evaluasi untuk Anda.', 'quiz') + '</div>');
      $$('[data-ev]').forEach(function (b) { b.onclick = function () { formEvaluasi(b.dataset.ev); }; });
    });
  } };
  function formEvaluasi(kunci) {
    API.panggil('ps.evaluasiForm', { kunci: kunci }).then(function (f) {
      var m = UI.modal({ judul: 'Evaluasi ' + f.target.label, lebar: 'lebar', isi: '<div class="anonim">' + ic('shield_person') + '<span>Jawaban Anda anonim. Setelah dikirim, jawaban tidak dapat diubah.</span></div><form id="f-ev">' + f.pertanyaan.map(function (q, i) {
        return '<div class="pertanyaan"><b class="b-sm">' + (i + 1) + '. ' + esc(q.teks) + (q.wajib ? ' <span style="color:var(--merah)">*</span>' : '') + '</b>' + (q.tipe === 'teks' ? '<textarea class="inp" style="height:auto;min-height:80px;padding:10px" name="k_' + esc(q.id_pertanyaan) + '" maxlength="2000"></textarea>' : '<div class="skala" role="radiogroup" aria-label="' + esc(q.teks) + '">' + SKALA5.map(function (l, n) { return '<label title="' + l + '"><input type="radio" name="n_' + esc(q.id_pertanyaan) + '" value="' + (n + 1) + '"><span>' + (n + 1) + ' · ' + l + '</span></label>'; }).join('') + '</div>') + '</div>';
      }).join('') + '<div class="pertanyaan" style="border:0"><b class="b-sm">Komentar umum (opsional)</b><textarea class="inp" style="height:auto;min-height:70px;padding:10px" name="umum" maxlength="2000"></textarea></div></form>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="kirim-ev">' + ic('send') + 'Kirim evaluasi</button>' });
      $('#kirim-ev', m.el).onclick = function () {
        var d = UI.bacaForm($('#f-ev', m.el)), jw = [], kurang = [];
        f.pertanyaan.forEach(function (q) { var n = d['n_' + q.id_pertanyaan], k = d['k_' + q.id_pertanyaan] || ''; if (q.wajib && !(n || k)) kurang.push(q.teks); jw.push({ id_pertanyaan: q.id_pertanyaan, nilai: n ? Number(n) : '', komentar: k }); });
        if (kurang.length) { UI.toast('Masih ada ' + kurang.length + ' pertanyaan wajib yang belum dijawab.', 'warn'); return; }
        UI.konfirmasi({ judul: 'Kirim evaluasi?', pesan: 'Jawaban anonim ini tidak dapat diubah setelah dikirim.', ya: 'Kirim' }).then(function (ya) {
          if (!ya) return; var b = $('#kirim-ev', m.el); b.classList.add('memuat');
          API.tulis('ps.kirimEvaluasi', { kunci: kunci, jawaban: jw, komentar_umum: d.umum }, { hapus: ['ps.'] }).then(function () { m.tutup(); UI.toast('Terima kasih, evaluasi terkirim secara anonim.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); });
        });
      };
    }, UI.galat);
  }

  /* ======================= Survei layanan ======================= */
  H['ps/survei-layanan'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Survei Layanan', 'Nilai layanan penyelenggaraan pelatihan secara umum. Jawaban anonim.') + '<div id="isi-sv">' + UI.kerangka(2, 100) + '</div>';
    v.muat('ps.survei', {}, function (list) {
      $('#isi-sv').innerHTML = '<div class="anonim" style="margin-bottom:16px">' + ic('shield_person') + '<span>Jawaban survei <b>anonim</b>. Hasil hanya dilihat sebagai rekap oleh penyelenggara.</span></div>' + (list.length ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px">' + list.map(function (s) {
        return '<div class="kartu rapat" style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;gap:8px"><span class="lencana ' + (s.format === 'skm' ? 'l-info' : 'l-ungu') + '">' + (s.format === 'skm' ? 'Format SKM' : 'Survei kustom') + '</span>' + (s.sudah ? UI.badge('selesai', 'Sudah diisi') : UI.badge(s.status_waktu)) + '</div><b class="h-sm">' + esc(s.nama) + '</b>' + (s.deskripsi ? '<p class="b-sm muted" style="margin:0">' + esc(s.deskripsi) + '</p>' : '') + '<span class="cap muted">' + (s.buka ? esc(UI.waktu(s.buka)) + ' – ' : '') + (s.tutup ? esc(UI.waktu(s.tutup)) + ' WITA' : '') + (s.wajib === 'ya' ? ' · Wajib' : ' · Sukarela') + '</span>' + (!s.sudah && s.status_waktu === 'buka' ? '<button class="btn kecil" data-sv="' + esc(s.id_survei) + '">' + ic('rate_review') + 'Isi survei</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada survei yang dibuka.', 'poll') + '</div>');
      $$('[data-sv]').forEach(function (b) { b.onclick = function () { formSurvei(b.dataset.sv); }; });
    });
  } };
  function formSurvei(id) {
    API.panggil('ps.surveiForm', { id_survei: id }).then(function (f) {
      var m = UI.modal({ judul: f.survei.nama, lebar: 'lebar', isi: '<div class="anonim">' + ic('shield_person') + '<span>Jawaban anonim dan tidak dapat diubah setelah dikirim.</span></div><form id="f-sv">' + f.pertanyaan.map(function (q, i) {
        var isian;
        if (q.tipe === 'teks') isian = '<textarea class="inp" style="height:auto;min-height:80px;padding:10px" name="t_' + esc(q.id_pertanyaan) + '" maxlength="2000"></textarea>';
        else if (q.tipe === 'pilihan') isian = '<div class="skala">' + q.opsi.map(function (o) { return '<label><input type="radio" name="t_' + esc(q.id_pertanyaan) + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</div>';
        else { var ops = q.tipe === 'skm' ? q.opsi : SKALA5; isian = '<div class="skala">' + ops.map(function (o, n) { return '<label><input type="radio" name="n_' + esc(q.id_pertanyaan) + '" value="' + (n + 1) + '"><span>' + (n + 1) + ' · ' + esc(o) + '</span></label>'; }).join('') + '</div>'; }
        return '<div class="pertanyaan">' + (q.unsur ? '<span class="eyebrow">' + esc(q.unsur) + '</span>' : '') + '<b class="b-sm">' + (i + 1) + '. ' + esc(q.teks) + (q.wajib ? ' <span style="color:var(--merah)">*</span>' : '') + '</b>' + isian + '</div>';
      }).join('') + '</form>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn" id="kirim-sv">' + ic('send') + 'Kirim survei</button>' });
      $('#kirim-sv', m.el).onclick = function () {
        var d = UI.bacaForm($('#f-sv', m.el)), jw = [], kurang = 0;
        f.pertanyaan.forEach(function (q) { var n = d['n_' + q.id_pertanyaan], t = d['t_' + q.id_pertanyaan] || ''; if (q.wajib && !(n || t)) kurang++; jw.push({ id_pertanyaan: q.id_pertanyaan, nilai: n ? Number(n) : '', teks: t }); });
        if (kurang) { UI.toast(kurang + ' pertanyaan wajib belum dijawab.', 'warn'); return; }
        UI.konfirmasi({ judul: 'Kirim survei?', pesan: 'Jawaban tidak dapat diubah setelah dikirim.', ya: 'Kirim' }).then(function (ya) {
          if (!ya) return; var b = $('#kirim-sv', m.el); b.classList.add('memuat');
          API.tulis('ps.kirimSurvei', { id_survei: id, jawaban: jw }, { hapus: ['ps.'] }).then(function () { m.tutup(); UI.toast('Terima kasih, survei terkirim.'); App.segarkan(); }, function (e) { b.classList.remove('memuat'); UI.galat(e); });
        });
      };
    }, UI.galat);
  }

  /* ======================= Sertifikat ======================= */
  H['ps/sertifikat'] = { render: function (v) {
    v.el.innerHTML = App.kepala('Sertifikat', 'Sertifikat ber-QR terbit setelah seluruh syarat terpenuhi dan penilaian internal dinyatakan selesai oleh PIC.') + '<div id="isi-st">' + UI.kerangka(2, 140) + '</div>';
    v.muat('ps.sertifikat', {}, function (d) {
      var aktif = d.sertifikat.filter(function (s) { return s.status === 'terbit'; })[0];
      $('#isi-st').innerHTML = '<div class="g-12"><div class="s-8 tumpuk">' +
        (aktif ? '<section class="kartu" style="background:linear-gradient(135deg,#fff,#E8F0FE)"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><span class="ikon-kotak" style="width:64px;height:64px;background:var(--emas);color:var(--biru-tua)">' + ic('workspace_premium', 'isi') + '</span><div style="flex:1;min-width:200px"><span class="eyebrow">Sertifikat terbit</span><h2 class="h-md">' + esc(aktif.nama_tercetak) + '</h2><p class="b-sm muted" style="margin:2px 0 0">Nomor ' + esc(aktif.nomor) + ' · ' + esc(UI.tgl(aktif.tanggal_terbit)) + '</p></div><button class="btn emas" data-sert="' + esc(aktif.id_file) + '">' + ic('download') + 'Unduh Sertifikat</button></div></section>' :
          d.antre ? '<div class="info-kartu">' + ic('hourglass_top') + '<span>Sertifikat Anda sedang dibuat. Anda akan mendapat notifikasi setelah terbit.</span></div>' :
            '<div class="' + (d.memenuhi ? 'ok-kartu' : 'info-kartu') + '">' + ic(d.memenuhi ? 'check_circle' : 'info') + '<span>' + (d.memenuhi ? (d.penilaian_selesai ? 'Semua syarat terpenuhi. Sertifikat akan diterbitkan oleh PIC.' : 'Semua syarat terpenuhi. Menunggu PIC menyatakan penilaian internal selesai.') : 'Lengkapi syarat di bawah ini agar sertifikat dapat diterbitkan.') + '</span></div>') +
        '<section class="kartu"><h2 class="h-sm" style="margin-bottom:12px">Syarat kelulusan</h2><div class="daftar">' + d.syarat.map(function (s) { return '<div class="item"><span class="ikon-kotak ' + (s.ok ? 'ik-hijau' : 'ik-kuning') + '" style="width:36px;height:36px">' + ic(s.ok ? 'check' : 'pending') + '</span><div class="isi"><b>' + esc(s.label) + '</b><span class="cap muted">' + esc(s.detail) + '</span></div>' + (s.ok ? UI.badge('selesai', 'Terpenuhi') : '<span class="lencana l-warn">Belum</span>') + '</div>'; }).join('') + '</div><p class="cap muted" style="margin:12px 0 0">Syarat berbasis status kegiatan, bukan angka nilai.</p></section></div>' +
        '<aside class="s-4 tumpuk"><section class="kartu"><h2 class="h-sm">Keaslian sertifikat</h2><p class="b-sm muted">Setiap sertifikat memuat QR yang dapat dipindai siapa saja untuk memeriksa keabsahannya di halaman verifikasi publik.</p><a class="btn sek kecil" href="verifikasi.html" target="_blank" rel="noopener">' + ic('qr_code_scanner') + 'Halaman verifikasi</a></section>' +
        (d.sertifikat.length > 1 || (d.sertifikat.length && !aktif) ? '<section class="kartu"><h2 class="h-sm">Riwayat</h2><div class="daftar" style="margin-top:10px">' + d.sertifikat.map(function (s) { return '<div class="item"><div class="isi"><b class="b-sm">' + esc(s.nomor) + '</b><span class="cap muted">' + esc(UI.tgl(s.tanggal_terbit)) + '</span></div>' + UI.badge(s.status) + '</div>'; }).join('') + '</div></section>' : '') + '</aside></div>';
      var b = $('[data-sert]'); if (b) b.onclick = function () { UI.bukaBerkas(b.dataset.sert); };
    });
  } };
})();
