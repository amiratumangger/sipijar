/* qr.js — DIBANGKITKAN OTOMATIS dari backend/QR.gs oleh alat/bangun.py. Jangan disunting manual.
   Penyandi QR mandiri (mode byte, ECC M, versi 1–25) untuk QR kode absen di browser. */
(function () {
  'use strict';
var QR_ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28];
var QR_BLOK_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21];

function qrMatriks_(teks) {
  var data = qrUtf8_(String(teks));
  var ver, cap;
  for (ver = 1; ver <= 25; ver++) {
    cap = qrDataCodewords_(ver) * 8;
    if (4 + (ver < 10 ? 8 : 16) + data.length * 8 <= cap) break;
  }
  if (ver > 25) throw new Error('Teks QR terlalu panjang.');
  var bits = [];
  var tulis = function (v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  tulis(4, 4); tulis(data.length, ver < 10 ? 8 : 16);
  data.forEach(function (b) { tulis(b, 8); });
  tulis(0, Math.min(4, cap - bits.length));
  tulis(0, (8 - bits.length % 8) % 8);
  for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) tulis(pad, 8);
  var cw = [];
  for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }
  var semua = qrTambahEcc_(cw, ver), n = ver * 4 + 17;
  var M = [], F = [];
  for (var y = 0; y < n; y++) { M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
  var set = function (x, y, v) { M[y][x] = v; F[y][x] = true; };
  for (var t = 0; t < n; t++) { set(6, t, t % 2 === 0); set(t, 6, t % 2 === 0); }
  [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (p) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = p[0] + dx, yy = p[1] + dy;
      if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4);
    }
  });
  var pos = qrPosAlign_(ver), na = pos.length;
  for (var a = 0; a < na; a++) for (var c = 0; c < na; c++) {
    if ((a === 0 && c === 0) || (a === 0 && c === na - 1) || (a === na - 1 && c === 0)) continue;
    for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) set(pos[a] + ax, pos[c] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
  }
  qrFormat_(M, F, n, 0, set);
  if (ver >= 7) {
    var rem = ver;
    for (var k = 0; k < 12; k++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    var vb = (ver << 12) | rem;
    for (var q = 0; q < 18; q++) { var bit = ((vb >>> q) & 1) === 1, aa = n - 11 + q % 3, bb = Math.floor(q / 3); set(aa, bb, bit); set(bb, aa, bit); }
  }
  // tata letak codeword (zig-zag)
  var idx = 0;
  for (var right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (var v = 0; v < n; v++) for (var jj = 0; jj < 2; jj++) {
      var x = right - jj, up = ((right + 1) & 2) === 0, yy2 = up ? n - 1 - v : v;
      if (!F[yy2][x] && idx < semua.length * 8) { M[yy2][x] = ((semua[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1; idx++; }
    }
  }
  // pilih mask dengan penalti terkecil
  var terbaik = 0, minP = Infinity;
  for (var m = 0; m < 8; m++) {
    qrMask_(M, F, n, m); qrFormat_(M, F, n, m, set);
    var p = qrPenalti_(M, n);
    if (p < minP) { minP = p; terbaik = m; }
    qrMask_(M, F, n, m);
  }
  qrMask_(M, F, n, terbaik); qrFormat_(M, F, n, terbaik, set);
  return M;
}
function qrUtf8_(s) {
  var out = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { c = 0x10000 + ((c - 0xD800) << 10) + (s.charCodeAt(++i) - 0xDC00); }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
function qrRawModul_(ver) {
  var r = (16 * ver + 128) * ver + 64;
  if (ver >= 2) { var na = Math.floor(ver / 7) + 2; r -= (25 * na - 10) * na - 55; if (ver >= 7) r -= 36; }
  return r;
}
function qrDataCodewords_(ver) { return Math.floor(qrRawModul_(ver) / 8) - QR_ECC_M[ver] * QR_BLOK_M[ver]; }
function qrPosAlign_(ver) {
  if (ver === 1) return [];
  var na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, res = [6];
  for (var p = ver * 4 + 17 - 7; res.length < na; p -= step) res.splice(1, 0, p);
  return res;
}
function qrKali_(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
function qrTambahEcc_(data, ver) {
  var nb = QR_BLOK_M[ver], el = QR_ECC_M[ver], raw = Math.floor(qrRawModul_(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
  var div = []; for (var i = 0; i < el - 1; i++) div.push(0); div.push(1);
  var root = 1;
  for (var a = 0; a < el; a++) { for (var b = 0; b < div.length; b++) { div[b] = qrKali_(div[b], root); if (b + 1 < div.length) div[b] ^= div[b + 1]; } root = qrKali_(root, 2); }
  var blok = [], k = 0;
  for (var bi = 0; bi < nb; bi++) {
    var dat = data.slice(k, k + shortLen - el + (bi < nShort ? 0 : 1)); k += dat.length;
    var rem = div.map(function () { return 0; });
    dat.forEach(function (v) { var f = v ^ rem.shift(); rem.push(0); div.forEach(function (c, ci) { rem[ci] ^= qrKali_(c, f); }); });
    if (bi < nShort) dat.push(0);
    blok.push(dat.concat(rem));
  }
  var out = [];
  for (var ii = 0; ii < blok[0].length; ii++) for (var jj = 0; jj < blok.length; jj++) if (ii !== shortLen - el || jj >= nShort) out.push(blok[jj][ii]);
  return out;
}
function qrFormat_(M, F, n, mask, set) {
  var data = (0 << 3) | mask, rem = data; // level M = 0
  for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  var bits = ((data << 10) | rem) ^ 0x5412, g = function (i) { return ((bits >>> i) & 1) === 1; };
  for (var a = 0; a <= 5; a++) set(8, a, g(a));
  set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
  for (var b = 9; b < 15; b++) set(14 - b, 8, g(b));
  for (var c = 0; c < 8; c++) set(n - 1 - c, 8, g(c));
  for (var d = 8; d < 15; d++) set(8, n - 15 + d, g(d));
  set(8, n - 8, true);
}
function qrMask_(M, F, n, m) {
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    if (F[y][x]) continue;
    var inv;
    switch (m) {
      case 0: inv = (x + y) % 2 === 0; break;
      case 1: inv = y % 2 === 0; break;
      case 2: inv = x % 3 === 0; break;
      case 3: inv = (x + y) % 3 === 0; break;
      case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
      case 5: inv = x * y % 2 + x * y % 3 === 0; break;
      case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
      default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
    if (inv) M[y][x] = !M[y][x];
  }
}
function qrPenalti_(M, n) {
  var p = 0, gelap = 0, y, x;
  var baris = function (get) {
    for (var i = 0; i < n; i++) {
      var run = 1, prev = get(i, 0), arr = [prev];
      for (var j = 1; j < n; j++) {
        var v = get(i, j); arr.push(v);
        if (v === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { run = 1; prev = v; }
      }
      for (var s = 0; s + 7 <= n; s++) {
        if (arr[s] && !arr[s + 1] && arr[s + 2] && arr[s + 3] && arr[s + 4] && !arr[s + 5] && arr[s + 6]) {
          var kiri = true, kanan = true;
          for (var t = 1; t <= 4; t++) { if (s - t >= 0 && arr[s - t]) kiri = false; if (s + 6 + t < n && arr[s + 6 + t]) kanan = false; }
          if (kiri || kanan) p += 40;
        }
      }
    }
  };
  baris(function (i, j) { return M[i][j]; });
  baris(function (i, j) { return M[j][i]; });
  for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
  for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (M[y][x]) gelap++;
  var tot = n * n, k = Math.ceil(Math.abs(gelap * 20 - tot * 10) / tot) - 1;
  return p + Math.max(0, k) * 10;
}

/* ======================= PNG 1-bit (deflate "stored", tanpa kompresi) ======================= */
  window.QR = { matriks: qrMatriks_ };
})();
