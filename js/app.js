/* app.js — Kerangka SPA: login, ganti sandi wajib, router hash, sidebar per peran, header (cari, lonceng, akun),
   pemilih angkatan untuk PIC/Superadmin, prefetch data menu, dan polling adaptif. */
(function () {
  'use strict';
  var esc = UI.esc, ic = UI.ic, $ = UI.$, $$ = UI.$$;
  var MENU = {
    peserta: [['Menu Peserta', [['dashboard', 'Dashboard', 'dashboard'], ['jadwal', 'Jadwal', 'calendar_month'], ['materi', 'Materi', 'menu_book'], ['tugas', 'Tugas', 'assignment'], ['absensi', 'Absensi', 'fact_check'], ['judul-aktualisasi', 'Judul Aktualisasi', 'lightbulb'], ['aktualisasi', 'Aktualisasi', 'rocket_launch'], ['evaluasi', 'Evaluasi', 'quiz'], ['survei-layanan', 'Survei Layanan', 'rate_review'], ['sertifikat', 'Sertifikat', 'workspace_premium'], ['profil', 'Profil', 'person']]]],
    widyaiswara: [['Menu Widyaiswara', [['dashboard', 'Dashboard', 'dashboard'], ['jadwal-saya', 'Jadwal Saya', 'calendar_month'], ['materi', 'Materi & Penugasan', 'menu_book'], ['penilaian-tugas', 'Penilaian Tugas', 'grading'], ['acc-dokumen', 'ACC Dokumen', 'task_alt'], ['persetujuan-judul', 'Persetujuan Judul', 'lightbulb'], ['profil', 'Profil', 'person']]]],
    pic: [
      ['Utama', [['dashboard', 'Dashboard', 'dashboard'], ['angkatan-kelompok', 'Angkatan & Kelompok', 'groups']]],
      ['Penjadwalan', [['jadwal', 'Jadwal', 'calendar_month'], ['template', 'Template', 'description'], ['libur', 'Libur', 'event_busy'], ['materi', 'Materi', 'menu_book']]],
      ['Peserta', [['absensi', 'Absensi', 'fact_check'], ['peserta', 'Peserta', 'person_search'], ['impor-data', 'Impor Data', 'upload_file'], ['koreksi-data', 'Koreksi Data', 'edit_note']]],
      ['Akademik', [['tugas-penilaian', 'Tugas & Penilaian', 'assignment'], ['judul-aktualisasi', 'Judul Aktualisasi', 'lightbulb'], ['acc-dokumen', 'ACC Dokumen', 'task_alt'], ['sertifikat', 'Sertifikat', 'workspace_premium']]],
      ['Layanan & Laporan', [['hasil-evaluasi', 'Hasil Evaluasi', 'analytics'], ['survei-layanan', 'Survei Layanan', 'poll'], ['pengumuman', 'Pengumuman', 'campaign'], ['laporan', 'Laporan', 'summarize'], ['profil', 'Profil', 'account_circle']]]
    ]
  };
  MENU.superadmin = MENU.pic.slice(0, 4).concat([MENU.pic[4], ['Sistem', [['program-gelombang', 'Program & Gelombang', 'account_tree'], ['pengguna', 'Pengguna', 'manage_accounts'], ['bank-pertanyaan', 'Bank Pertanyaan', 'checklist'], ['pengaturan', 'Pengaturan', 'settings'], ['backup', 'Backup & Restore', 'backup']]]]);
  var AWALAN_HAL = { peserta: 'ps', widyaiswara: 'wi', pic: 'adm', superadmin: 'adm' };

  var App = window.App = {
    hal: {}, token: 0, timers: [], pengaturan: {}, boot: null, angkatan: localStorage.getItem('sipijar_angkatan') || '',
    get role() { return API.sesi.user ? API.sesi.user.role : ''; },
    get user() { return API.sesi.user || {}; }
  };
  try { App.pengaturan = JSON.parse(localStorage.getItem('sipijar_publik') || '{}'); } catch (e) { }

  /* ======================= Mulai ======================= */
  function mulai() {
    if (!API.urlValid()) return layarKonfig();
    if (API.sesi.token && API.sesi.user) {
      API.publik('publik.info').then(function (p) { App.pengaturan = Object.assign({}, App.pengaturan, p); try { localStorage.setItem('sipijar_publik', JSON.stringify(App.pengaturan)); } catch (e) { } terapkanMerek(); }, function () { });
      kerangka(); muatBoot();
    } else layarLogin();   // layar login memanggil publik.info sendiri sekaligus menampilkan status server
  }
  function terapkanMerek() {
    var s = App.pengaturan; document.title = (s.nama_aplikasi || 'SIPIJAR') + ' — ' + (s.instansi || 'BPSDMD Provinsi NTT');
    $$('[data-merek-nama]').forEach(function (e) { e.textContent = s.nama_aplikasi || 'SIPIJAR'; });
    $$('[data-merek-sub]').forEach(function (e) { e.textContent = s.instansi || 'BPSDMD Provinsi NTT'; });
    $$('[data-logo]').forEach(function (e) { e.innerHTML = s.logo_url ? '<img src="' + esc(s.logo_url) + '" alt="Logo">' : ic('account_balance'); });
    $$('[data-logo-login]').forEach(function (e) { e.innerHTML = logoLogin(); });
    $$('[data-versi]').forEach(function (e) { e.textContent = s.versi ? 'Versi ' + s.versi : ''; });
    $$('[data-helpdesk]').forEach(function (e) { e.textContent = s.telepon ? 'Helpdesk: ' + s.telepon : (s.email_kontak || 'Hubungi PIC angkatan Anda'); });
    var k = $('.kaki'); if (k) k.innerHTML = kakiHtml();
  }
  App.terapkanMerek = terapkanMerek;
  function merek(putih) { return '<div class="merek"><div class="logo" data-logo>' + (App.pengaturan.logo_url ? '<img src="' + esc(App.pengaturan.logo_url) + '" alt="Logo">' : ic('account_balance')) + '</div><div><div class="nama" data-merek-nama>' + esc(App.pengaturan.nama_aplikasi || 'SIPIJAR') + '</div><div class="sub" data-merek-sub>' + esc(App.pengaturan.instansi || 'BPSDMD Provinsi NTT') + '</div></div></div>'; }
  function kakiHtml() { var s = App.pengaturan; return '<div><p class="h-sm">' + esc(s.instansi || 'BPSDMD Provinsi Nusa Tenggara Timur') + '</p><p class="muda">' + esc(s.alamat || '') + '</p></div><div style="text-align:right"><p class="muda">' + [s.telepon ? 'Telp: ' + esc(s.telepon) : '', s.email_kontak ? 'Email: ' + esc(s.email_kontak) : ''].filter(String).join(' | ') + '</p><p class="muda cap">© ' + new Date().getFullYear() + ' ' + esc(s.nama_aplikasi || 'SIPIJAR') + ' · ' + esc(s.subjudul || '') + '</p></div>'; }

  /* ======================= Cangkang layar masuk (login, ganti sandi, konfigurasi) ======================= */
  var LAMBANG = '<svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><path d="M32 4 56 13v17c0 15-10 25-24 30C18 55 8 45 8 30V13z" fill="#FFD500"/><path d="M32 9 51 16v14c0 12-8 20-19 25-11-5-19-13-19-25V16z" fill="#E52329"/><path d="M20 30 32 22l12 8v3H20zM23 35h4v9h-4zM30 35h4v9h-4zM37 35h4v9h-4zM19 46h26v3H19z" fill="#fff"/></svg>';
  function logoLogin() { var s = App.pengaturan; return s.logo_url ? '<img src="' + esc(s.logo_url) + '" alt="Logo ' + esc(s.instansi || 'instansi') + '">' : LAMBANG; }
  var FITUR_LOGIN = [
    ['school', 'Latsar CPNS & Orientasi PPPK', 'Jadwal, materi, tugas, dan absensi pelatihan dalam satu aplikasi.'],
    ['verified', 'E-Sertifikat Ber-QR Valid', 'Keabsahan sertifikat dapat diperiksa siapa saja dengan memindai QR.'],
    ['security', 'Keamanan & Privasi Data', 'Sandi ter-hash, sesi bertanda tangan digital, evaluasi tanpa identitas.']
  ];
  function cangkang(kiriIsi, kananIsi) {
    var s = App.pengaturan;
    document.body.innerHTML = '<div class="lg-latar"><div class="lg-bingkai">' +
      '<aside class="lg-kiri"><div class="lg-hias lg-hias-1"></div><div class="lg-hias lg-hias-2"></div><div class="lg-hias lg-hias-3"></div>' +
        '<div class="lg-isi"><div class="lg-merek"><div class="lg-logo" data-logo-login>' + logoLogin() + '</div><div style="min-width:0"><span class="lg-chip-emas"><i></i>Pemerintah Provinsi NTT</span><h1 data-merek-nama>' + esc(s.nama_aplikasi || 'SIPIJAR') + '</h1><p data-merek-sub>' + esc(s.instansi || 'BPSDMD Provinsi Nusa Tenggara Timur') + '</p></div></div>' + kiriIsi + '</div>' +
        '<div class="lg-kaki-kiri"><span>' + esc(s.slogan || 'Flobamorata ASN Excellence') + '</span><span data-versi>' + (s.versi ? 'Versi ' + esc(s.versi) : '') + '</span></div></aside>' +
      '<main class="lg-kanan" id="utama-login"><div class="lg-form">' + kananIsi + '</div>' +
        '<div class="lg-bantuan"><span>' + ic('support_agent') + '<span data-helpdesk>' + (s.telepon ? 'Helpdesk: ' + esc(s.telepon) : esc(s.email_kontak || 'Hubungi PIC angkatan Anda')) + '</span></span><span class="lg-tautan"><a href="verifikasi.html">Verifikasi dokumen</a><i>•</i><a href="#" data-bantuan>Bantuan</a></span></div></main>' +
    '</div></div>';
    $$('[data-bantuan]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); bantuanLogin(); }; });
  }
  function teksPembuka() { return '<p class="lg-pembuka">Sistem Pelatihan dan Pembelajaran Terintegrasi bagi Aparatur Sipil Negara (ASN) di lingkup Badan Pengembangan Sumber Daya Manusia Daerah Provinsi Nusa Tenggara Timur.</p>'; }
  function bantuanLogin() {
    var s = App.pengaturan;
    UI.modal({ judul: 'Lupa kata sandi atau tidak bisa masuk?', isi: '<div class="tumpuk b-sm"><p style="margin:0"><b>Peserta</b>: hubungi PIC angkatan Anda. PIC dapat membuat kata sandi baru (reset) dari menu Peserta; kata sandi baru wajib Anda ganti saat masuk.</p><p style="margin:0"><b>Widyaiswara & PIC</b>: hubungi Superadmin aplikasi.</p><p style="margin:0"><b>Akun terkunci</b>: setelah 5 kali salah sandi, akun terkunci 15 menit lalu terbuka sendiri.</p>' + (s.telepon || s.email_kontak ? '<div class="info-kartu">' + ic('support_agent') + '<span>' + [s.telepon ? 'Telepon: ' + esc(s.telepon) : '', s.email_kontak ? 'Email: ' + esc(s.email_kontak) : ''].filter(String).join(' · ') + '</span></div>' : '') + '</div>' });
  }
  function cekServer() {
    var el = $('#lg-server'); if (!el) return;
    API.publik('publik.info').then(function (p) {
      App.pengaturan = Object.assign({}, App.pengaturan, p); try { localStorage.setItem('sipijar_publik', JSON.stringify(App.pengaturan)); } catch (e) { }
      terapkanMerek(); var e2 = $('#lg-server'); if (e2) { e2.className = 'lg-server ok'; e2.innerHTML = '<i></i>Server normal'; }
    }, function () { var e2 = $('#lg-server'); if (e2) { e2.className = 'lg-server gagal'; e2.innerHTML = '<i></i>Server tidak terjangkau'; } });
  }

  function layarKonfig() {
    cangkang(teksPembuka(), '<div class="lg-kepala"><span class="lg-chip">Konfigurasi</span><h2>Konfigurasi belum lengkap</h2><p>Isi alamat Web App Apps Script (berakhiran <code>/exec</code>) di berkas <b>js/config.js</b>, lalu unggah ulang ke GitHub.</p></div><pre class="lg-kode">window.SIPIJAR_CONFIG = { GAS_URL: \'https://script.google.com/macros/s/…/exec\' };</pre>');
  }

  /* ======================= Login ======================= */
  function layarLogin(pesan) {
    var ingat = ''; try { ingat = localStorage.getItem('sipijar_ingat_u') || ''; } catch (e) { }
    cangkang(teksPembuka() + '<div class="lg-fitur">' + FITUR_LOGIN.map(function (f) { return '<div><span class="lg-fitur-ik">' + ic(f[0]) + '</span><div style="min-width:0"><h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p></div></div>'; }).join('') + '</div>',
      '<div class="lg-kepala"><div class="lg-chip-baris"><span class="lg-chip">Autentikasi Kedinasan</span><span class="lg-server" id="lg-server"><i></i>Memeriksa server…</span></div><h2>Masuk ke Akun Anda</h2><p>Silakan masukkan Nomor Induk Pegawai (NIP) atau nama pengguna dan kata sandi yang terdaftar.</p></div>' +
      (pesan ? '<div class="info-kartu">' + ic('info') + '<span>' + esc(pesan) + '</span></div>' : '') +
      '<div class="lg-peringatan">' + ic('info') + '<p><b>Pemberitahuan Peserta:</b> Username peserta adalah NIP resmi 18 digit tanpa spasi. Bagi peserta pelatihan baru, wajib mengganti kata sandi awal pada saat login pertama kali.</p></div>' +
      '<form id="f-login" class="lg-f" novalidate>' +
        '<div class="lg-fld"><label for="lg-u">NIP / Nama Pengguna Kedinasan <span class="wajib">*</span></label><div class="lg-inp">' + ic('badge') + '<input id="lg-u" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" required placeholder="199408172022031004" value="' + esc(ingat) + '"></div><span class="lg-bantu">Peserta: 18 digit NIP tanpa spasi atau strip. Pengelola: nama pengguna dari Superadmin.</span></div>' +
        '<div class="lg-fld"><div class="lg-label-baris"><label for="lg-p">Kata Sandi <span class="wajib">*</span></label><a href="#" data-bantuan>Lupa Sandi / Hubungi PIC?</a></div><div class="lg-inp">' + ic('lock') + '<input id="lg-p" name="password" type="password" autocomplete="current-password" required placeholder="••••••••••••"><button type="button" class="lg-mata" id="lg-lihat" aria-label="Tampilkan kata sandi" aria-pressed="false">' + ic('visibility') + '</button></div></div>' +
        '<label class="lg-cek"><input type="checkbox" id="lg-ingat"' + (ingat ? ' checked' : '') + '> Ingat NIP saya di perangkat dinas ini</label>' +
        '<div class="galat-form" hidden></div>' +
        '<button class="lg-masuk" id="lg-kirim"><span>Masuk ke Sistem ' + esc(App.pengaturan.nama_aplikasi || 'SIPIJAR') + '</span>' + ic('arrow_forward') + '</button>' +
        '<div class="lg-info-aman">' + ic('security_update_good') + '<p><b>Proteksi Brute-Force Aktif:</b> Akun dikunci sementara 15 menit jika 5 kali berturut-turut gagal memasukkan sandi.</p></div>' +
      '</form>' +
      '<div class="lg-verif"><div class="lg-verif-ik">' + ic('qr_code_scanner') + '</div><div style="min-width:0;flex:1"><h3>Validasi Sertifikat Publik</h3><p>Cek keabsahan e-sertifikat & Lembar Pengesahan tanpa perlu login</p></div><a class="lg-verif-btn" href="verifikasi.html">Cek QR</a></div>');
    $$('[data-bantuan]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); bantuanLogin(); }; });
    $('#lg-lihat').onclick = function () { var p = $('#lg-p'), lihat = p.type === 'password'; p.type = lihat ? 'text' : 'password'; this.setAttribute('aria-pressed', lihat); this.setAttribute('aria-label', lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); this.innerHTML = ic(lihat ? 'visibility_off' : 'visibility'); };
    $('#f-login').onsubmit = function (e) {
      e.preventDefault();
      var f = this, btn = $('#lg-kirim'), g = $('.galat-form', f), u = $('#lg-u').value.trim(), pw = $('#lg-p').value;
      if (/^[\d\s.-]+$/.test(u)) { u = u.replace(/[\s.-]/g, ''); $('#lg-u').value = u; }   // NIP yang diketik dengan spasi/strip dirapikan
      var tampil = function (m) { g.hidden = false; g.innerHTML = ic('error') + '<span>' + esc(m) + '</span>'; };
      if (!u || !pw) return tampil('Isi NIP/nama pengguna dan kata sandi.');
      if (/^\d+$/.test(u) && u.length !== 18) return tampil('NIP harus 18 digit angka (sekarang ' + u.length + ' digit).');
      var asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span><span>Memverifikasi…</span>'; g.hidden = true;
      API.panggil('auth.login', { username: u, password: pw }, { ulang: 1 }).then(function (r) {
        try { if ($('#lg-ingat').checked) localStorage.setItem('sipijar_ingat_u', u); else localStorage.removeItem('sipijar_ingat_u'); } catch (x) { }
        btn.innerHTML = ic('check_circle') + '<span>Mengarahkan ke dashboard…</span>';
        API.bersihkanCache(true); API.simpanSesi({ token: r.token, user: r.user });
        if (r.wajib_ganti) return layarGantiSandi(pw);
        kerangka(); muatBoot();
      }, function (err) { btn.disabled = false; btn.innerHTML = asli; tampil(err.pesan); $('#lg-p').select(); });
    };
    cekServer();
    setTimeout(function () { var el = ingat ? $('#lg-p') : $('#lg-u'); if (el) el.focus(); }, 50);
  }
  function layarGantiSandi(lama) {
    cangkang('<p class="lg-pembuka">Kata sandi awal hanya untuk masuk pertama kali. Buat kata sandi baru yang hanya Anda ketahui agar akun dan data pelatihan Anda tetap aman.</p>',
      '<div class="lg-kepala"><div class="lg-chip-baris"><span class="lg-chip">Keamanan Akun</span></div><h2>Ganti Kata Sandi</h2><p>Wajib dilakukan sebelum memakai aplikasi.</p></div><form class="lg-f" id="f-gs" novalidate>' +
      '<div class="lg-fld"><label for="gs-lama">Kata sandi saat ini</label><div class="lg-inp">' + ic('lock') + '<input id="gs-lama" type="password" name="lama" autocomplete="current-password" value="' + esc(lama || '') + '" required></div></div>' +
      '<div class="lg-fld"><label for="gs-baru">Kata sandi baru</label><div class="lg-inp">' + ic('key') + '<input id="gs-baru" type="password" name="baru" autocomplete="new-password" required></div><span class="lg-bantu">Minimal 8 karakter, berisi huruf dan angka, bukan NIP.</span></div>' +
      '<div class="lg-fld"><label for="gs-ulang">Ulangi kata sandi baru</label><div class="lg-inp">' + ic('key') + '<input id="gs-ulang" type="password" name="ulang" autocomplete="new-password" required></div></div>' +
      '<div class="galat-form" hidden></div><button class="lg-masuk btn"><span>Simpan & lanjutkan</span>' + ic('arrow_forward') + '</button><button type="button" class="btn hantu blok" id="gs-batal">Keluar</button></form>');
    $('#gs-batal').onclick = function () { keluar(); };
    $('#f-gs').onsubmit = function (e) {
      e.preventDefault();
      var d = UI.bacaForm(this), g = $('.galat-form', this), btn = $('button.btn', this);
      var tampil = function (m) { g.hidden = false; g.innerHTML = ic('error') + '<span>' + esc(m) + '</span>'; };
      if (d.baru !== d.ulang) return tampil('Ulangi kata sandi baru tidak sama.');
      if (d.baru.length < 8 || !/\d/.test(d.baru) || !/[A-Za-z]/.test(d.baru)) return tampil('Kata sandi minimal 8 karakter dan berisi huruf serta angka.');
      btn.classList.add('memuat');
      API.panggil('auth.gantiSandi', { lama: d.lama, baru: d.baru }, { ulang: 0 }).then(function (r) {
        API.simpanSesi({ token: r.token, user: API.sesi.user }); UI.toast('Kata sandi berhasil diganti.'); kerangka(); muatBoot();
      }, function (err) { btn.classList.remove('memuat'); tampil(err.pesan); });
    };
  }
  App.wajibGanti = function () { layarGantiSandi(''); };
  App.sesiHabis = function (pesan) { if (!API.sesi.token) return; API.simpanSesi(null); API.bersihkanCache(true); layarLogin(pesan || 'Sesi berakhir. Silakan masuk kembali.'); };
  function keluar() {
    API.panggil('auth.keluar', {}, { ulang: 0 }).catch(function () { });
    API.simpanSesi(null); API.bersihkanCache(true); hentikanTimer(); layarLogin('Anda telah keluar.');
  }
  App.keluar = keluar;

  /* ======================= Kerangka aplikasi ======================= */
  function kerangka() {
    var role = App.role, u = App.user, admin = role === 'pic' || role === 'superadmin';
    document.body.innerHTML = '<a href="#utama" class="sr">Lewati ke konten</a><header class="kepala">' +
      '<button class="ikon-btn hanya-hp" id="btn-menu" aria-label="Buka menu">' + ic('menu') + '</button>' + merek() +
      '<div class="cari"><span class="ms">search</span><input id="cari-global" type="search" placeholder="' + (admin ? 'Cari menu, peserta, atau jadwal…' : 'Cari jadwal, materi, atau tugas…') + '" autocomplete="off" aria-label="Pencarian"><div class="cari-hasil" hidden></div></div>' +
      '<div class="kepala-kanan">' + (admin ? '<button class="chip-ang" id="btn-ang" title="Pilih angkatan">' + ic('groups') + '<span class="teks-ang">Pilih angkatan</span>' + ic('expand_more') + '</button>' : '') +
      '<button class="ikon-btn" id="btn-notif" aria-label="Notifikasi">' + ic('notifications') + '<span class="titik" hidden></span></button>' +
      '<button class="akun" id="btn-akun" aria-label="Menu akun"><span class="avatar">' + esc(UI.inisial(u.nama)) + '</span><span class="nm"><b>Hi, ' + esc(String(u.nama || '').split(' ')[0]) + '</b><span class="chip-peran">' + esc(labelPeran(role)) + '</span></span></button></div></header>' +
      '<nav class="sisi" id="sisi" aria-label="Menu utama"></nav><div class="selimut" id="selimut" hidden></div>' +
      '<main class="utama" id="utama" tabindex="-1"></main><footer class="kaki">' + kakiHtml() + '</footer>';
    gambarMenu();
    $('#btn-menu').onclick = function () { $('#sisi').classList.add('buka'); $('#selimut').hidden = false; };
    $('#selimut').onclick = tutupLaci;
    $('#btn-notif').onclick = panelNotif;
    $('#btn-akun').onclick = menuAkun;
    if (admin) { $('#btn-ang').onclick = pilihAngkatan; perbaruiChipAngkatan(); }
    pasangCari();
    window.onhashchange = route;
    route();
    mulaiPolling();
  }
  function labelPeran(r) { return { peserta: 'Peserta', widyaiswara: 'Widyaiswara', pic: 'PIC', superadmin: 'Superadmin' }[r] || r; }
  function tutupLaci() { var s = $('#sisi'); if (s) s.classList.remove('buka'); var l = $('#selimut'); if (l) l.hidden = true; }
  function menuRole() {
    var m = MENU[App.role] || [];
    if (App.role === 'widyaiswara') {
      var peran = (App.boot && App.boot.konteks && App.boot.konteks.peran) || null;
      if (peran && peran.indexOf('coach') < 0) m = [[m[0][0], m[0][1].filter(function (x) { return x[0] !== 'persetujuan-judul' && x[0] !== 'acc-dokumen'; })]];
    }
    return m;
  }
  function semuaMenu() { var out = []; menuRole().forEach(function (g) { g[1].forEach(function (x) { out.push(x); }); }); return out; }
  function gambarMenu() {
    var h = '', badge = App.badge || {};
    menuRole().forEach(function (g) {
      h += '<div class="grup">' + esc(g[0]) + '</div>';
      g[1].forEach(function (x) { h += '<a href="#/' + x[0] + '" data-path="' + x[0] + '" title="' + esc(x[1]) + '">' + ic(x[2]) + '<span class="lbl-menu">' + esc(x[1]) + '</span>' + (badge[x[0]] ? '<span class="jml">' + badge[x[0]] + '</span>' : '') + '</a>'; });
    });
    if (App.role === 'peserta' && App.pengaturan.slogan) h += '<div class="motivasi">' + ic('emoji_events') + '<span>' + esc(App.pengaturan.slogan) + '</span></div>';
    h += '<a href="#" class="keluar" id="btn-keluar">' + ic('logout') + '<span class="lbl-menu">Keluar</span></a>';
    var s = $('#sisi'); if (!s) return;
    s.innerHTML = h;
    $('#btn-keluar').onclick = function (e) { e.preventDefault(); UI.konfirmasi({ judul: 'Keluar dari aplikasi?', pesan: 'Data yang tersimpan sementara di perangkat ini akan dihapus.', ya: 'Keluar' }).then(function (ya) { if (ya) keluar(); }); };
    tandaiMenu();
  }
  function tandaiMenu() { var p = pathSaat(); $$('#sisi a[data-path]').forEach(function (a) { var ak = a.dataset.path === p; a.classList.toggle('aktif', ak); if (ak) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
  function pathSaat() { return (location.hash.replace(/^#\/?/, '').split('?')[0] || 'dashboard'); }
  App.param = function () { var q = location.hash.split('?')[1] || '', o = {}; q.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); return o; };

  /* ======================= Router & tampilan ======================= */
  function hentikanTimer() { App.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); App.timers = []; }
  function route() {
    tutupLaci(); hentikanTimer();
    var p = pathSaat(), ada = semuaMenu().some(function (x) { return x[0] === p; });
    var key = AWALAN_HAL[App.role] + '/' + p, hal = App.hal[key] || App.hal['umum/' + p];
    if (!ada || !hal) { if (p !== 'dashboard') { location.hash = '#/dashboard'; return; } }
    tandaiMenu();
    var main = $('#utama'), tok = ++App.token;
    main.onclick = null;
    main.innerHTML = '<div class="kerangka" style="height:44px;width:280px;margin-bottom:20px"></div>' + UI.kerangka(3, 120);
    var view = {
      el: main, tok: tok,
      aktif: function () { return App.token === tok; },
      muat: function (action, data, cb, opts) {
        return API.muat(action, data, function (d, info) { if (view.aktif()) { try { cb(d, info); } catch (e) { console.error(e); view.galat(e); } } }, opts).catch(function (e) { if (view.aktif() && e.kode !== 'SESI') view.galat(e); });
      },
      galat: function (e) { main.innerHTML = '<div class="kartu"><div class="kosong">' + ic('cloud_off') + '<b>Data belum dapat dimuat</b><p class="muted">' + esc(e.pesan || e.message || '') + '</p><button class="btn" id="coba-lagi">' + ic('refresh') + 'Coba lagi</button></div></div>'; $('#coba-lagi').onclick = route; },
      ulang: function (ms, fn) { var t = setInterval(function () { if (document.visibilityState === 'visible' && view.aktif()) fn(); }, ms); App.timers.push(t); }
    };
    App.view = view;
    try { (hal || App.hal[AWALAN_HAL[App.role] + '/dashboard']).render(view, App.param()); }
    catch (e) { console.error(e); view.galat(e); }
    main.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  App.segarkan = function () { route(); };
  App.ke = function (path) { if (location.hash === '#/' + path) route(); else location.hash = '#/' + path; };

  /* ======================= Boot & prefetch ======================= */
  function muatBoot() {
    API.muat('boot', {}, function (b) {
      App.boot = b; App.pengaturan = Object.assign({}, App.pengaturan, b.settings || {});
      if (b.server_waktu) { var srv = Date.parse(b.server_waktu.replace(' ', 'T') + '+08:00'); if (!isNaN(srv)) UI.selisihServer = srv - Date.now(); }
      if (b.wajib_ganti) return layarGantiSandi('');
      if (b.user) { API.simpanSesi({ token: API.sesi.token, user: b.user }); }
      terapkanMerek(); setTitikNotif(b.notif_baru);
      if (App.role === 'widyaiswara') gambarMenu();
      if (App.role === 'pic' || App.role === 'superadmin') {
        var list = (b.konteks && b.konteks.angkatan) || [];
        if (!list.some(function (a) { return a.id === App.angkatan; })) {
          // Pilih angkatan yang sedang berjalan hari ini; bila tidak ada, yang terdekat akan dimulai; lalu angkatan aktif mana pun.
          var hi = UI.hariIni(), aktif = list.filter(function (a) { return a.status === 'aktif'; });
          var akt = aktif.filter(function (a) { return a.tanggal_mulai <= hi && a.tanggal_selesai >= hi; })[0] || aktif.filter(function (a) { return a.tanggal_mulai > hi; }).sort(function (x, y) { return x.tanggal_mulai < y.tanggal_mulai ? -1 : 1; })[0] || aktif[0] || list[0];
          App.angkatan = akt ? akt.id : ''; localStorage.setItem('sipijar_angkatan', App.angkatan);
        }
        perbaruiChipAngkatan();
      }
    }, { ttl: 0 }).then(prefetch);
  }
  function prefetch() {
    var r = App.role, a = App.angkatan, daftar;
    if (r === 'peserta') daftar = ['ps.dashboard', 'ps.jadwal', 'ps.materi', 'ps.tugas', 'ps.absensi', 'ps.evaluasi', 'ps.judul', 'ps.aktualisasi', 'ps.survei', 'ps.sertifikat', 'pengumuman.list', 'profil.get'];
    else if (r === 'widyaiswara') daftar = ['wi.dashboard', 'wi.jadwal', 'wi.materi', 'wi.penilaian', 'acc.list', 'judul.rekap', 'profil.get'];
    else daftar = ['master.data', ['adm.dashboard', { id_angkatan: '' }], 'libur.list', 'template.list', ['pengumuman.list', { semua: true }], 'koreksi.list'].concat(a ? [['jadwal.list', { id_angkatan: a }], ['peserta.list', { id_angkatan: a }], ['absensi.rekap', { id_angkatan: a }], ['tugas.penugasan', { id_angkatan: a }], ['materi.list', { id_angkatan: a }], ['judul.rekap', { id_angkatan: a }], ['acc.list', { id_angkatan: a }], ['survei.list', { id_angkatan: a }], ['evaluasi.hasil', { id_angkatan: a, peran: '' }], ['sertifikat.list', { id_angkatan: a }]] : []).concat(['profil.get']).concat(r === 'superadmin' ? ['pengaturan.get', 'sistem.status', 'pengguna.list', 'evaluasi.bank'] : []);
    setTimeout(function () { daftar.forEach(function (x) { var act = Array.isArray(x) ? x[0] : x, dat = Array.isArray(x) ? x[1] : {}; API.baca(act, dat).catch(function () { }); }); }, 300);
  }
  App.angkatanList = function () { return (App.boot && App.boot.konteks && App.boot.konteks.angkatan) || []; };
  App.angkatanNama = function (id) { var a = App.angkatanList().filter(function (x) { return x.id === (id || App.angkatan); })[0]; return a ? a.nama : ''; };
  function perbaruiChipAngkatan() { var c = $('#btn-ang .teks-ang'); if (c) c.textContent = App.angkatan ? 'Angkatan: ' + (App.angkatanNama() || '…') : 'Pilih angkatan'; }
  function pilihAngkatan() {
    var list = App.angkatanList();
    var m = UI.modal({ judul: 'Pilih angkatan kerja', isi: list.length ? '<div class="daftar">' + list.map(function (a) { return '<button class="item" data-ang="' + esc(a.id) + '" style="border:0;cursor:pointer;text-align:left;' + (a.id === App.angkatan ? 'background:var(--biru-pudar)' : '') + '"><div class="ikon-kotak ik-biru">' + ic('groups') + '</div><div class="isi"><b>' + esc(a.nama) + '</b><span class="b-sm muted">' + esc(a.program + ' · ' + a.gelombang) + ' · ' + UI.tgl(a.tanggal_mulai, true) + ' – ' + UI.tgl(a.tanggal_selesai, true) + '</span></div>' + UI.badge(a.status) + '</button>'; }).join('') + '</div>' : UI.kosong(App.role === 'pic' ? 'Belum ada angkatan yang ditugaskan kepada Anda. Hubungi Superadmin.' : 'Belum ada angkatan. Buat di menu Angkatan & Kelompok.', 'groups') });
    $$('[data-ang]', m.el).forEach(function (b) { b.onclick = function () { App.angkatan = b.dataset.ang; localStorage.setItem('sipijar_angkatan', App.angkatan); perbaruiChipAngkatan(); m.tutup(); prefetch(); route(); }; });
  }
  App.pilihAngkatan = pilihAngkatan;
  App.perluAngkatan = function (view) {
    if (App.angkatan) return true;
    view.el.innerHTML = '<div class="kartu"><div class="kosong">' + ic('groups') + '<b>Pilih angkatan terlebih dahulu</b><p class="muted">Data di menu ini ditampilkan per angkatan.</p><button class="btn" id="btn-pa">Pilih angkatan</button></div></div>';
    $('#btn-pa').onclick = pilihAngkatan; return false;
  };
  App.perbaruiBoot = function () { API.baca('boot', {}).then(function (b) { App.boot = b; perbaruiChipAngkatan(); }, function () { }); };

  /* ======================= Notifikasi & akun ======================= */
  function setTitikNotif(n) { var t = $('#btn-notif .titik'); if (t) { t.hidden = !n; t.textContent = ''; } var b = $('#btn-notif'); if (b) b.setAttribute('aria-label', 'Notifikasi' + (n ? ' (' + n + ' baru)' : '')); }
  var IKON_NOTIF = { jadwal: 'calendar_month', tugas: 'assignment', revisi: 'edit_note', tanda_terima: 'receipt_long', judul: 'lightbulb', acc: 'task_alt', pengumuman: 'campaign', koreksi: 'manage_accounts', sertifikat: 'workspace_premium', kelas: 'videocam', tenggat: 'alarm', periode: 'event_available', survei: 'rate_review', coach: 'school' };
  function panelNotif() {
    var ada = $('.panel-notif'); if (ada) { ada.remove(); return; }
    tutupPop();
    var p = document.createElement('div'); p.className = 'panel-notif'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Notifikasi');
    p.innerHTML = '<div class="kartu-kepala" style="padding:16px 16px 0;margin:0"><h3 class="h-sm">Notifikasi</h3><button class="btn mini lunak" id="n-baca">Tandai dibaca</button></div><div class="daftar-n">' + UI.kerangka(3, 52) + '</div>';
    document.body.appendChild(p);
    var gambar = function (list) {
      $('.daftar-n', p).innerHTML = list.length ? list.map(function (n) { return '<div class="notif' + (n.baru ? ' baru' : '') + '" data-tautan="' + esc(n.tautan || '') + '">' + ic(IKON_NOTIF[n.jenis] || 'notifications') + '<div style="min-width:0"><b class="b-sm" style="display:block">' + esc(n.judul) + '</b><span class="b-sm muted">' + esc(n.pesan) + '</span><div class="cap outline" style="margin-top:2px">' + esc(UI.waktu(n.waktu)) + ' WITA</div></div></div>'; }).join('') : UI.kosong('Belum ada notifikasi.', 'notifications_off');
      $$('.notif', p).forEach(function (el) { el.onclick = function () { if (el.dataset.tautan) location.hash = el.dataset.tautan; p.remove(); }; });
    };
    API.muat('notif.list', {}, gambar, { ttl: 0 });
    $('#n-baca', p).onclick = function () { API.tulis('notif.baca', {}).then(function () { setTitikNotif(0); $$('.notif.baru', p).forEach(function (e) { e.classList.remove('baru'); }); API.bersihkanCache(false, 'notif.list'); }, UI.galat); };
    setTimeout(function () { document.addEventListener('click', function f(e) { if (!p.contains(e.target) && !e.target.closest('#btn-notif')) { p.remove(); document.removeEventListener('click', f); } }); }, 0);
  }
  function tutupPop() { $$('.panel-notif,.menu-akun').forEach(function (e) { e.remove(); }); }
  function menuAkun() {
    var ada = $('.menu-akun'); if (ada) { ada.remove(); return; }
    tutupPop();
    var u = App.user, m = document.createElement('div'); m.className = 'menu-akun';
    m.innerHTML = '<div style="padding:10px 12px"><b>' + esc(u.nama) + '</b><div class="b-sm muted">' + esc(u.nip || u.username || '') + '</div></div><a href="#/profil">' + ic('person') + 'Profil saya</a><button id="ma-sandi">' + ic('lock_reset') + 'Ganti kata sandi</button><button id="ma-segar">' + ic('sync') + 'Muat ulang data</button><button id="ma-keluar" style="color:var(--bahaya)">' + ic('logout') + 'Keluar</button>';
    document.body.appendChild(m);
    $('#ma-sandi', m).onclick = function () { m.remove(); App.dialogSandi(); };
    $('#ma-segar', m).onclick = function () { m.remove(); API.bersihkanCache(false); App.perbaruiBoot(); route(); UI.toast('Data dimuat ulang.'); };
    $('#ma-keluar', m).onclick = function () { m.remove(); keluar(); };
    $$('a', m).forEach(function (a) { a.onclick = function () { m.remove(); }; });
    setTimeout(function () { document.addEventListener('click', function f(e) { if (!m.contains(e.target) && !e.target.closest('#btn-akun')) { m.remove(); document.removeEventListener('click', f); } }); }, 0);
  }
  App.dialogSandi = function () {
    if (API.sesi.user && API.sesi.user.id === 'darurat') { UI.toast('Sandi akses darurat hanya dapat diganti dari editor Apps Script (resetAksesDarurat).', 'warn'); return; }
    UI.formModal({
      judul: 'Ganti kata sandi', label: 'Simpan', ikon: 'lock_reset',
      fields: [{ k: 'lama', label: 'Kata sandi saat ini', tipe: 'sandi', wajib: true, ac: 'current-password' }, { k: 'baru', label: 'Kata sandi baru', tipe: 'sandi', wajib: true, ac: 'new-password', bantu: 'Minimal 8 karakter, huruf dan angka.' }, { k: 'ulang', label: 'Ulangi kata sandi baru', tipe: 'sandi', wajib: true, ac: 'new-password' }],
      simpan: function (d) { if (d.baru !== d.ulang) return Promise.reject(API.Galat('Ulangi kata sandi baru tidak sama.')); return API.panggil('auth.gantiSandi', { lama: d.lama, baru: d.baru }, { ulang: 0 }).then(function (r) { API.simpanSesi({ token: r.token, user: API.sesi.user }); }); },
      pesan: 'Kata sandi berhasil diganti.'
    });
  };

  /* ======================= Pencarian global (menu + data ter-cache) ======================= */
  function pasangCari() {
    var inp = $('#cari-global'), box = $('.cari-hasil'); if (!inp) return;
    var hasil = [], pilih = -1;
    var cari = function () {
      var q = inp.value.trim().toLowerCase(); if (!q) { box.hidden = true; return; }
      hasil = semuaMenu().filter(function (x) { return x[1].toLowerCase().indexOf(q) > -1; }).map(function (x) { return { ikon: x[2], teks: x[1], sub: 'Menu', ke: '#/' + x[0] }; });
      var tambah = function (list, ikon, sub, ke, judul) { (list || []).forEach(function (x) { var t = judul(x); if (t && String(t).toLowerCase().indexOf(q) > -1 && hasil.length < 14) hasil.push({ ikon: ikon, teks: t, sub: sub(x), ke: ke }); }); };
      if (App.role === 'peserta') {
        var j = API.intip('ps.jadwal', {}); tambah(j && j.items, 'calendar_month', function (x) { return UI.tgl(x.tanggal) + ' ' + x.jam_mulai; }, '#/jadwal', function (x) { return x.judul; });
        tambah(API.intip('ps.materi', {}), 'menu_book', function () { return 'Materi'; }, '#/materi', function (x) { return x.judul; });
        tambah(API.intip('ps.tugas', {}), 'assignment', function (x) { return 'Tugas · tenggat ' + UI.waktu(x.tenggat); }, '#/tugas', function (x) { return x.judul; });
      } else if (App.role === 'widyaiswara') {
        var w = API.intip('wi.jadwal', {}); tambah(w && w.items, 'calendar_month', function (x) { return UI.tgl(x.tanggal) + ' · ' + x.angkatan; }, '#/jadwal-saya', function (x) { return x.judul; });
      } else if (App.angkatan) {
        tambah(API.intip('peserta.list', { id_angkatan: App.angkatan }), 'person', function (x) { return 'Peserta · ' + x.nip; }, '#/peserta', function (x) { return x.nama; });
        var ja = API.intip('jadwal.list', { id_angkatan: App.angkatan }); tambah(ja && ja.items, 'calendar_month', function (x) { return 'Jadwal · ' + UI.tgl(x.tanggal); }, '#/jadwal', function (x) { return x.judul; });
      }
      pilih = -1;
      box.hidden = false;
      box.innerHTML = hasil.length ? hasil.map(function (h, i) { return '<a href="' + h.ke + '" data-i="' + i + '">' + ic(h.ikon) + '<span style="min-width:0"><b class="b-sm" style="display:block">' + esc(h.teks) + '</b><span class="cap muted">' + esc(h.sub) + '</span></span></a>'; }).join('') : '<div class="kosong b-sm" style="padding:14px">Tidak ditemukan.</div>';
    };
    inp.oninput = cari;
    inp.onkeydown = function (e) {
      var a = $$('a', box);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pilih = (pilih + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % Math.max(1, a.length); a.forEach(function (x, i) { x.classList.toggle('aktif', i === pilih); }); }
      if (e.key === 'Enter' && a.length) { e.preventDefault(); location.hash = (a[pilih < 0 ? 0 : pilih]).getAttribute('href'); box.hidden = true; inp.value = ''; inp.blur(); }
      if (e.key === 'Escape') { box.hidden = true; inp.blur(); }
    };
    box.onclick = function () { box.hidden = true; inp.value = ''; };
    inp.onblur = function () { setTimeout(function () { box.hidden = true; }, 180); };
  }

  /* ======================= Polling adaptif (hemat kuota eksekusi GAS) ======================= */
  var terakhirAktif = Date.now();
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true }); });
  function mulaiPolling() {
    if (App._poll) clearTimeout(App._poll);
    var cek = function () {
      var diam = Date.now() - terakhirAktif > 5 * 60e3, jeda = diam ? 180e3 : 60e3;
      if (document.visibilityState === 'visible' && API.sesi.token) API.baca('boot', {}).then(function (b) { App.boot = b; setTitikNotif(b.notif_baru); }, function () { });
      App._poll = setTimeout(cek, jeda);
    };
    App._poll = setTimeout(cek, 60e3);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && API.sesi.token && Date.now() - terakhirAktif > 60e3) { terakhirAktif = Date.now(); API.baca('boot', {}).then(function (b) { App.boot = b; setTitikNotif(b.notif_baru); }, function () { }); } });

  /* ======================= Helper halaman bersama ======================= */
  App.kepala = function (judul, sub, aksi, remah) {
    return '<div class="hal-kepala"><div style="min-width:0">' + (remah ? '<nav class="remah" aria-label="Lokasi">' + remah + '</nav>' : '') + '<h1 class="h-lg">' + esc(judul) + '</h1>' + (sub ? '<p class="muted" style="margin:4px 0 0">' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="hal-aksi">' + aksi + '</div>' : '') + '</div>';
  };
  App.remahAngkatan = function () {
    var a = App.angkatanList().filter(function (x) { return x.id === App.angkatan; })[0];
    return a ? '<span>' + esc(a.program) + '</span>' + ic('chevron_right') + '<span>' + esc(a.gelombang) + '</span>' + ic('chevron_right') + '<b>' + esc(a.nama) + '</b>' : '';
  };
  App.tombolMuat = function () { return '<button class="btn kecil hantu" data-segar title="Muat ulang">' + ic('refresh') + '<span class="sinkron" data-sinkron></span></button>'; };

  document.addEventListener('DOMContentLoaded', mulai);
})();
