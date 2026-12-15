/* =====================================================================
   render.js — pratinjau A4 dokumen (Sampul → Kop & Identitas → Isi → TTD & barcode)
   dan form sunting per bagian. Struktur diambil dari SKEMA (sama dengan server & PDF).
   ===================================================================== */
var HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
var Render = {
  kosong: function (v) { return v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).some(function (k) { return String(v[k] || '').trim(); })); },
  petunjukKosong: function (b) {
    if (b.sumber === 'ref') return '<span class="kosong-ref">Belum diisi Admin.</span>';
    if (b.sumber === 'ai') return '<span class="kosong-ref" style="color:#6B7280">(Belum diisi — gunakan Generate AI atau isi manual.)</span>';
    return '<span class="kosong-ref" style="color:#6B7280">(Tidak ada data.)</span>';
  },
  judulBagian: function (jenis, b, kur) { return b.id === 'profil' ? SKEMA.kur(kur).profil : b.judul; },
  teks: function (v) { return String(v || '').split(/\n{2,}/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); },
  isiBagian: function (jenis, b, v, dok) {
    if (this.kosong(v) && b.tipe !== 'jadwal') return this.petunjukKosong(b);
    if (b.tipe === 'teks') return this.teks(v);
    if (b.tipe === 'daftar') return '<ol>' + v.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if (b.tipe === 'kv') {
      var kunci = b.kunci || (b.id === 'identitas' ? Object.keys(v).map(function (k) { return [k, SKEMA.labelIdentitas(jenis)[k] || k]; }) : Object.keys(v).map(function (k) { return [k, k]; }));
      return '<table class="kv">' + kunci.filter(function (k) { return v[k[0]] !== undefined; }).map(function (k) { return '<tr><td>' + esc(k[1]) + '</td><td>:</td><td style="white-space:pre-line">' + esc(v[k[0]]) + '</td></tr>'; }).join('') + '</table>';
    }
    if (b.tipe === 'tabel') {
      return '<table class="dt' + (b.kolom.length > 12 ? ' rapat' : '') + '"><thead><tr>' + b.kolom.map(function (k) { return '<th style="width:' + k[2] + '%">' + esc(k[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        v.map(function (r) { return '<tr>' + b.kolom.map(function (k) { return '<td>' + esc(r[k[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    }
    if (b.tipe === 'jadwal') return this.jadwal(v);
    return esc(JSON.stringify(v));
  },
  jadwal: function (v) {
    if (!v || !v.bulan || !v.bulan.length) return this.petunjukKosong({ sumber: 'susun' });
    var h1 = '<tr><th rowspan="2" style="width:4%">No</th><th rowspan="2" style="width:26%">Tujuan Pembelajaran / Materi</th><th rowspan="2" style="width:5%">JP</th>' + v.bulan.map(function (b) { return '<th colspan="' + b.efektif.length + '">' + esc(b.nama.slice(0, 3)) + '</th>'; }).join('') + '</tr>';
    var h2 = '<tr>' + v.bulan.map(function (b) { return b.efektif.map(function (e, i) { return '<th' + (e ? '' : ' style="background:#D1D5DB"') + '>' + (i + 1) + '</th>'; }).join(''); }).join('') + '</tr>';
    var badan = v.baris.map(function (r) {
      return '<tr><td>' + r.no + '</td><td class="kiri">' + esc(r.tp) + (r.materi ? '<br><small style="color:#4B5563">' + esc(r.materi) + '</small>' : '') + '</td><td>' + esc(r.jp) + '</td>' +
        v.bulan.map(function (b, bi) { return b.efektif.map(function (e, pi) { var s = r.sel[bi] && r.sel[bi][pi]; return '<td class="' + (s ? 'isi' : e ? '' : 'mati') + '"></td>'; }).join(''); }).join('') + '</tr>';
    }).join('');
    return '<table class="dt jadwal"><thead>' + h1 + h2 + '</thead><tbody>' + (badan || '<tr><td colspan="99" class="kiri">' + this.petunjukKosong({ sumber: 'ref' }) + '</td></tr>') + '</tbody></table>';
  },
  kop: function (cfg, kop) {
    var l = kop && kop.logoKiri ? '<img alt="" src="' + kop.logoKiri + '">' : '', r = kop && kop.logoKanan ? '<img alt="" src="' + kop.logoKanan + '">' : '';
    return '<div class="kop"><div>' + l + '</div><div>' + (cfg.kop1 ? '<div class="k1">' + esc(cfg.kop1) + '</div>' : '') + (cfg.kop2 ? '<div class="k1">' + esc(cfg.kop2) + '</div>' : '') +
      '<div class="k2">' + esc(String(cfg.sekolah || '').toUpperCase()) + '</div><div class="k3">' + esc([cfg.alamat, cfg.kecamatan ? 'Kec. ' + cfg.kecamatan : '', cfg.kabupaten].filter(String).join(', ')) +
      (cfg.npsn ? ' • NPSN ' + esc(cfg.npsn) : '') + (cfg.telepon ? ' • Telp. ' + esc(cfg.telepon) : '') + (cfg.email ? ' • ' + esc(cfg.email) : '') + '</div></div><div>' + r + '</div></div>';
  },
  judulDok: function (dok) { var J = SKEMA.JENIS[dok.jenis]; return J.judul(dok.kurikulum || (dok.isi.meta || {}).kurikulum); },
  sampul: function (dok, cfg, kop) {
    var m = dok.isi.meta || {}, id = dok.isi.identitas || {}, K = SKEMA.kur(dok.kurikulum || m.kurikulum), J = SKEMA.JENIS[dok.jenis];
    var info = [['Mata Pelajaran', id.mapel], ['Kelas / Fase', id.kelas], ['Semester', id.semester], ['Tahun Pelajaran', id.tahun]].filter(function (x) { return x[1]; });
    var logoSampul = kop && (kop.logoKanan || kop.logoKiri);   // sampul: satu logo saja = logo sekolah (logo kanan)
    return '<div class="a4 sampul' + (J.orientasi === 'l' ? ' lanskap' : '') + '"><div><div class="logo-s">' + (logoSampul ? '<img alt="" src="' + logoSampul + '">' : '') + '</div>' +
      '<h1>' + esc(this.judulDok(dok)) + '</h1><div class="pend">' + esc(K.nama + ' — ' + K.pendekatan) + '</div>' + (m.materi ? '<div class="pend" style="margin-top:6px;font-weight:700">' + esc(m.materi) + '</div>' : '') + '</div>' +
      '<div class="info">' + info.map(function (x) { return '<span>' + esc(x[0]) + '</span><span>:</span><b>' + esc(x[1]) + '</b>'; }).join('') + '</div>' +
      '<div class="bawah"><span>Disusun oleh:</span><b>' + esc(dok.pemilik_nama || id.guru || '') + '</b><span>' + (dok._nipGuru ? 'NIP. ' + esc(dok._nipGuru) : '') + '</span>' +
      '<div style="margin-top:22px"><b>' + esc(String(cfg.sekolah || '').toUpperCase()) + '</b><span>' + esc([cfg.kecamatan ? 'Kecamatan ' + cfg.kecamatan : '', cfg.kabupaten].filter(String).join(', ')) + '</span><br><span>' + esc(id.tahun || cfg.tahun) + '</span></div></div></div>';
  },
  ttd: function (dok, cfg, o) {
    var tgl = dok.disahkan_pada ? dok.disahkan_pada.slice(0, 10) : (dok.diubah ? dok.diubah.slice(0, 10) : hariIni());
    var guruLbl = dok.jenis === 'jurnal' ? 'Guru' : 'Guru Kelas / Mata Pelajaran';
    return '<div class="ttd"><div>Mengetahui,<br>Kepala ' + esc(cfg.sekolah || 'Sekolah') + '<div class="ruang">' + (o.ttd ? '<img alt="Tanda tangan" src="' + o.ttd + '">' : '') + '</div><b>' + esc(cfg.kepsek || '……………………………') + '</b><br>NIP. ' + esc(cfg.nipKepsek || '……………………') + '</div>' +
      '<div>' + esc(cfg.kota || cfg.kecamatan || '……………') + ', ' + esc(SKEMA.tglIndo(tgl)) + '<br>' + guruLbl + '<div class="ruang"></div><b>' + esc(dok.pemilik_nama || '……………………………') + '</b><br>NIP. ' + esc(dok._nipGuru || '……………………') + '</div></div>';
  },
  /** Seluruh pratinjau dokumen. o: { cfg, kop, ttd, qr } */
  dokumen: function (dok, o) {
    var J = SKEMA.JENIS[dok.jenis], isi = dok.isi, cfg = o.cfg, kur = dok.kurikulum || (isi.meta || {}).kurikulum, self = this, n = 0;
    var bagian = J.bagian.slice(1).map(function (b) {
      var v = isi.bagian[b.id]; if (b.id === 'rekap' && b.tipe === 'kv' && self.kosong(v)) return '';
      return '<section class="bag" id="bag-' + b.id + '"><h3>' + HURUF[n++] + '. ' + esc(self.judulBagian(dok.jenis, b, kur)) + '</h3>' + self.isiBagian(dok.jenis, b, v, dok) + '</section>';
    }).join('');
    var subjudul = J.mode === 'ai' && dok.jenis !== 'silabus' ? SKEMA.kur(kur).pendekatan : SKEMA.kur(kur).nama;
    return this.sampul(dok, cfg, o.kop) +
      '<div class="a4' + (J.orientasi === 'l' ? ' lanskap' : '') + '">' + this.kop(cfg, o.kop) +
      '<div class="judul-dok"><h2>' + esc(this.judulDok(dok)) + '</h2><p>' + esc(subjudul) + '</p></div>' +
      '<section class="bag" id="bag-identitas"><div class="kotak-id">' + this.isiBagian(dok.jenis, J.bagian[0], isi.identitas, dok) + '</div></section>' + bagian +
      this.ttd(dok, cfg, o) + (dok.kode ? '<div class="verif"><span data-qr="' + esc(dok.kode) + '"></span><div>Kode verifikasi: <b>' + esc(dok.kode) + '</b><br>Pindai untuk memeriksa keaslian dokumen.<br>Status: ' + esc({ draf: 'Draf', final: 'Final', disahkan: 'Disahkan' }[dok.status] || 'Belum disimpan') + '</div></div>' : '') + '</div>';
  },
  urlVerifikasi: function (kode) { return location.origin + location.pathname + '#/v/' + encodeURIComponent(kode); },
  /** Gambar QR ke kanvas (qrcode-generator) — dipakai pratinjau & PDF. */
  qrDataUrl: function (teks, ukuran) {
    if (!window.qrcode) return '';
    var q = qrcode(0, 'M'); q.addData(teks); q.make();
    var n = q.getModuleCount(), s = Math.max(2, Math.floor((ukuran || 200) / (n + 8))), c = document.createElement('canvas'); c.width = c.height = (n + 8) * s;
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * s, (y + 4) * s, s, s);
    return c.toDataURL('image/png');
  },
  pasangQr: function (el) { $$('[data-qr]', el).forEach(function (s) { var u = Render.qrDataUrl(Render.urlVerifikasi(s.dataset.qr), 160); if (u) s.innerHTML = '<img alt="QR verifikasi" src="' + u + '">'; }); }
};

/* ------------------------------ Form sunting per bagian ------------------------------ */
var Sunting = {
  bolehUbah: function (b) { return b.sumber !== 'ref' && b.tipe !== 'jadwal'; },
  form: function (jenis, b, v) {
    if (!this.bolehUbah(b)) return '<div class="peringatan info">' + ic('shield-check') + '<p>' + (b.tipe === 'jadwal' ? 'Jadwal disusun otomatis dari kalender pendidikan dan referensi TP. Gunakan <b>Susun Ulang</b> bila referensi berubah.' : 'Bagian ini diambil dari referensi resmi yang diisi Admin dan tidak dapat diubah di sini.') + '</p></div>';
    if (b.tipe === 'teks') return '<textarea class="input" rows="7" data-f="teks">' + esc(v || '') + '</textarea>';
    if (b.tipe === 'daftar') return '<textarea class="input" rows="6" data-f="daftar" placeholder="Satu butir per baris">' + esc((v || []).join('\n')) + '</textarea><span class="redup" style="font-size:12px">Satu butir per baris.</span>';
    if (b.tipe === 'kv') {
      var kunci = b.kunci || Object.keys(v || {}).map(function (k) { return [k, SKEMA.labelIdentitas(jenis)[k] || k]; });
      return kunci.map(function (k) { return '<div class="medan"><label>' + esc(k[1]) + '</label><textarea class="input" rows="2" style="min-height:44px" data-k="' + k[0] + '">' + esc((v || {})[k[0]] || '') + '</textarea></div>'; }).join('');
    }
    if (b.tipe === 'tabel') {
      return '<div class="sunting-tabel" data-f="tabel">' + (v || []).map(function (r, i) { return Sunting.barisTabel(b, r, i); }).join('') + '</div><button class="btn btn-sekunder btn-sm" data-tambah-baris>' + ic('plus', 'sm') + 'Tambah baris</button>';
    }
    return '';
  },
  barisTabel: function (b, r, i) {
    return '<div class="baris-t" data-i="' + i + '"><div class="kepala-t"><span>Baris ' + (i + 1) + '</span><button class="btn-ikon" style="width:32px;height:32px" data-hapus-baris aria-label="Hapus baris">' + ic('trash-2', 'sm') + '</button></div>' +
      b.kolom.map(function (k) { var lebar = k[2] >= 20; return '<label class="lbl" style="font-size:11.5px">' + esc(k[1]) + '</label>' + (lebar ? '<textarea class="input" rows="2" data-k="' + k[0] + '">' + esc(r[k[0]]) + '</textarea>' : '<input class="input" data-k="' + k[0] + '" value="' + esc(r[k[0]]) + '">'); }).join('') + '</div>';
  },
  baca: function (el, b, lama) {
    if (b.tipe === 'teks') return $('[data-f=teks]', el).value;
    if (b.tipe === 'daftar') return $('[data-f=daftar]', el).value.split('\n').map(function (x) { return x.trim(); }).filter(String);
    if (b.tipe === 'kv') { var o = Object.assign({}, lama || {}); $$('[data-k]', el).forEach(function (i) { o[i.dataset.k] = i.value; }); return o; }
    if (b.tipe === 'tabel') return $$('.baris-t', el).map(function (row) { var i = +row.dataset.i, o = Object.assign({}, i > -1 ? (lama || [])[i] || {} : {}); $$('[data-k]', row).forEach(function (x) { o[x.dataset.k] = x.value; }); return o; });
    return lama;
  }
};
