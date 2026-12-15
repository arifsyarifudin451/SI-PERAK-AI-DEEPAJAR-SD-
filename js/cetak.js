/* =====================================================================
   cetak.js — Cetak PDF A4 (jsPDF + AutoTable, dimuat saat dibutuhkan), salin ke Word, ekspor Excel.
   PDF dibuat di peramban (tidak membebani kuota GAS). Wallpaper TIDAK ikut tercetak.
   ===================================================================== */
var Cetak = {
  siapPdf: function () { return muatSkrip('vendor/jspdf.umd.min.js').then(function () { return Promise.all([muatSkrip('vendor/jspdf.plugin.autotable.min.js'), muatSkrip('vendor/qrcode.js')]); }); },
  siapXlsx: function () { return muatSkrip('vendor/xlsx.mini.min.js'); },
  /** Logo kop (semua dokumen) + TTD Kepsek (hanya dokumen disahkan). */
  aset: function (dok) {
    return Promise.all([Q('aset.kop', {}, { ttl: 3600000 }).catch(function () { return {}; }), dok && dok.id && dok.status === 'disahkan' && BOOT.cfg.adaTtd ? Q('aset.ttd', { id: dok.id }).catch(function () { return {}; }) : Promise.resolve({})])
      .then(function (h) { return { kop: h[0] || {}, ttd: (h[1] || {}).ttd || '' }; });
  },
  /** Teks aman untuk font standar PDF (WinAnsi). */
  bersih: function (s) {
    return String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, '->').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/\t/g, '  ')
      .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF–—•…€×]/g, '');
  },
  namaBerkas: function (s, ext) { return String(s || 'dokumen').replace(/[^\w\s.-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) + '.' + ext; },
  fmtGambar: function (u) { return /^data:image\/jpe?g/.test(u) ? 'JPEG' : /^data:image\/webp/.test(u) ? 'WEBP' : 'PNG'; },

  /* ------------------------------ PDF ------------------------------ */
  _baru: function (orientasi) {
    var d = new window.jspdf.jsPDF({ orientation: orientasi === 'l' ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true });
    var ctx = { d: d, W: d.internal.pageSize.getWidth(), H: d.internal.pageSize.getHeight(), M: orientasi === 'l' ? 14 : 18, y: 0 };
    ctx.lebar = ctx.W - 2 * ctx.M; ctx.y = ctx.M; return ctx;
  },
  _ruang: function (c, perlu) { if (c.y + perlu > c.H - c.M - 6) { c.d.addPage(); c.y = c.M; return true; } return false; },
  _kop: function (c, cfg, kop) {
    var d = c.d, M = c.M, W = c.W, t = 22, y0 = c.y;
    try { if (kop.logoKiri) d.addImage(kop.logoKiri, this.fmtGambar(kop.logoKiri), M, y0, t, t); } catch (e) { }
    try { if (kop.logoKanan) d.addImage(kop.logoKanan, this.fmtGambar(kop.logoKanan), W - M - t, y0, t, t); } catch (e) { }
    var y = y0 + 4, bs = this.bersih;
    d.setTextColor(17, 24, 39);
    [[cfg.kop1, 10.5, 'bold'], [cfg.kop2, 10.5, 'bold'], [String(cfg.sekolah || '').toUpperCase(), 15, 'bold']].forEach(function (x, i) { if (!x[0]) return; if (i === 2) y += 1.6; d.setFont('helvetica', x[2]).setFontSize(x[1]); d.text(bs(x[0]), W / 2, y, { align: 'center' }); y += x[1] * 0.42 + 0.6; });
    var alamat = [cfg.alamat, cfg.kecamatan ? 'Kec. ' + cfg.kecamatan : '', cfg.kabupaten].filter(String).join(', ') + (cfg.npsn ? ' • NPSN ' + cfg.npsn : '') + (cfg.telepon ? ' • Telp. ' + cfg.telepon : '');
    d.setFont('helvetica', 'normal').setFontSize(8.5); d.splitTextToSize(bs(alamat), W - 2 * M - 2 * t - 8).forEach(function (l) { d.text(l, W / 2, y, { align: 'center' }); y += 3.8; });
    y = Math.max(y, y0 + t) + 1.5; d.setLineWidth(0.8); d.line(M, y, W - M, y); d.setLineWidth(0.25); d.line(M, y + 1.1, W - M, y + 1.1);
    c.y = y + 7;
  },
  _paragraf: function (c, teks, o) {
    o = o || {}; var d = c.d, lh = (o.ukuran || 10) * 0.48, x = c.M + (o.indent || 0), self = this;
    d.setFont('helvetica', o.tebal ? 'bold' : 'normal').setFontSize(o.ukuran || 10).setTextColor(17, 24, 39);
    String(teks || '').split('\n').forEach(function (par) {
      d.splitTextToSize(self.bersih(par), c.lebar - (o.indent || 0)).forEach(function (l) { self._ruang(c, lh); d.text(l, x, c.y + lh * 0.75); c.y += lh; });
    });
  },
  _tabel: function (c, head, body, o) {
    o = o || {}; var self = this;
    c.d.autoTable(Object.assign({
      startY: c.y, margin: { left: c.M, right: c.M, top: c.M, bottom: c.M + 6 }, head: head, body: body, theme: 'grid', showHead: 'everyPage',
      styles: { font: 'helvetica', fontSize: o.ukuran || 9, cellPadding: 1.6, textColor: [17, 24, 39], lineColor: [90, 90, 90], lineWidth: 0.15, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: [232, 238, 249], textColor: [17, 24, 39], fontStyle: 'bold', halign: 'center', valign: 'middle' },
      didParseCell: function (h) { if (typeof h.cell.raw === 'string') h.cell.text = self.bersih(h.cell.raw).split('\n'); if (o.sel) o.sel(h); }
    }, o.opsi || {}));
    c.y = c.d.lastAutoTable.finalY + 5;
  },
  _bagian: function (c, jenis, b, v, kur) {
    var self = this, d = c.d;
    if (b.tipe === 'teks') return this._paragraf(c, Render.kosong(v) ? '-' : v);
    if (b.tipe === 'daftar') {
      if (Render.kosong(v)) return this._paragraf(c, b.sumber === 'ref' ? '(Belum diisi Admin)' : '-');
      v.forEach(function (x, i) { self._ruang(c, 5); d.setFont('helvetica', 'normal').setFontSize(10).setTextColor(17, 24, 39); d.text((i + 1) + '.', c.M + 1, c.y + 3.6); self._paragraf(c, x, { indent: 7 }); c.y += 0.8; });
      return;
    }
    if (b.tipe === 'kv') {
      var kunci = b.kunci || Object.keys(v || {}).map(function (k) { return [k, SKEMA.labelIdentitas(jenis)[k] || k]; });
      return this._tabel(c, null, kunci.filter(function (k) { return v && v[k[0]] !== undefined; }).map(function (k) { return [k[1], ':', String(v[k[0]] == null ? '' : v[k[0]])]; }),
        { ukuran: 10, opsi: { theme: 'plain', styles: { fontSize: 10, cellPadding: 0.9, textColor: [17, 24, 39] }, columnStyles: { 0: { cellWidth: c.lebar * 0.32, fontStyle: 'bold' }, 1: { cellWidth: 4 } } } });
    }
    if (b.tipe === 'tabel') {
      var rows = Render.kosong(v) ? [[{ content: b.sumber === 'ref' ? '(Belum diisi Admin)' : '-', colSpan: b.kolom.length }]] : v.map(function (r) { return b.kolom.map(function (k) { return String(r[k[0]] == null ? '' : r[k[0]]); }); });
      var cs = {}; b.kolom.forEach(function (k, i) { cs[i] = { cellWidth: c.lebar * k[2] / 100 }; });
      return this._tabel(c, [b.kolom.map(function (k) { return k[1]; })], rows, { ukuran: b.kolom.length > 12 ? 6.5 : jenis === 'jurnal' || jenis === 'silabus' ? 8 : 9, opsi: { columnStyles: cs, styles: b.kolom.length > 12 ? { fontSize: 6.5, cellPadding: 0.8, halign: 'center', textColor: [17, 24, 39], lineColor: [90, 90, 90], lineWidth: 0.15 } : undefined } });
    }
    if (b.tipe === 'jadwal') {
      if (!v || !v.bulan || !v.bulan.length) return this._paragraf(c, '(Kalender pendidikan belum diisi Admin)');
      var nMinggu = v.bulan.reduce(function (a, x) { return a + x.efektif.length; }, 0), wTp = c.lebar * 0.3, wMg = (c.lebar - 8 - wTp - 10) / nMinggu;
      var h1 = [{ content: 'No', rowSpan: 2 }, { content: 'Tujuan Pembelajaran / Materi', rowSpan: 2 }, { content: 'JP', rowSpan: 2 }].concat(v.bulan.map(function (x) { return { content: x.nama, colSpan: x.efektif.length }; }));
      var h2 = []; v.bulan.forEach(function (x) { x.efektif.forEach(function (e, i) { h2.push({ content: String(i + 1), styles: e ? {} : { fillColor: [209, 213, 219] } }); }); });
      var body = v.baris.map(function (r) { var row = [String(r.no), r.tp + (r.materi ? '\n(' + r.materi + ')' : ''), String(r.jp)]; v.bulan.forEach(function (x, bi) { x.efektif.forEach(function (e, pi) { row.push({ content: '', _s: r.sel[bi] && r.sel[bi][pi] ? 1 : e ? 0 : -1 }); }); }); return row; });
      var cs2 = { 0: { cellWidth: 8, halign: 'center' }, 1: { cellWidth: wTp }, 2: { cellWidth: 10, halign: 'center' } }; for (var i = 0; i < nMinggu; i++) cs2[i + 3] = { cellWidth: wMg };
      return this._tabel(c, [h1, h2], body, { ukuran: 7.5, opsi: { columnStyles: cs2, styles: { fontSize: 7.5, cellPadding: 1, lineColor: [90, 90, 90], lineWidth: 0.15 } },
        sel: function (h) { if (h.section === 'body' && h.cell.raw && h.cell.raw._s !== undefined) h.cell.styles.fillColor = h.cell.raw._s === 1 ? [47, 107, 255] : h.cell.raw._s === -1 ? [209, 213, 219] : [255, 255, 255]; } });
    }
  },
  _sampul: function (c, dok, cfg, kop) {
    var d = c.d, W = c.W, H = c.H, bs = this.bersih, isi = dok.isi, m = isi.meta || {}, id = isi.identitas || {}, K = SKEMA.kur(dok.kurikulum || m.kurikulum), y = c.M + 12, t = 36;
    var logos = [kop.logoKanan || kop.logoKiri].filter(Boolean), x0 = W / 2 - (logos.length * t + (logos.length - 1) * 8) / 2;
    logos.forEach(function (l, i) { try { d.addImage(l, Cetak.fmtGambar(l), x0 + i * (t + 8), y, t, t); } catch (e) { } });
    y += logos.length ? t + 16 : 10;
    d.setFont('helvetica', 'bold').setFontSize(22).setTextColor(17, 24, 39);
    d.splitTextToSize(bs(Render.judulDok(dok)), W - 40).forEach(function (l) { d.text(l, W / 2, y, { align: 'center' }); y += 9; });
    d.setFont('helvetica', 'normal').setFontSize(11); d.text(bs(K.nama + ' - ' + K.pendekatan), W / 2, y + 1, { align: 'center' }); y += 8;
    if (m.materi) { d.setFont('helvetica', 'bold').setFontSize(13); d.splitTextToSize(bs(m.materi), W - 50).forEach(function (l) { d.text(l, W / 2, y + 2, { align: 'center' }); y += 6; }); }
    var info = [['Mata Pelajaran', id.mapel], ['Kelas / Fase', id.kelas], ['Semester', id.semester], ['Tahun Pelajaran', id.tahun]].filter(function (x) { return x[1]; });
    var bw = Math.min(150, W - 40), bh = info.length * 8 + 10, bx = (W - bw) / 2, by = Math.max(y + 14, H * 0.45);
    d.setDrawColor(31, 42, 68).setLineWidth(0.6); d.roundedRect(bx, by, bw, bh, 4, 4);
    info.forEach(function (x, i) { d.setFont('helvetica', 'normal').setFontSize(11.5); d.text(bs(x[0]), bx + 8, by + 10 + i * 8); d.text(':', bx + 50, by + 10 + i * 8); d.setFont('helvetica', 'bold'); d.text(bs(String(x[1])).slice(0, 60), bx + 54, by + 10 + i * 8); });
    var yb = H - c.M - 42; d.setFont('helvetica', 'normal').setFontSize(10.5); d.text('Disusun oleh:', W / 2, yb, { align: 'center' });
    d.setFont('helvetica', 'bold').setFontSize(12.5); d.text(bs(dok.pemilik_nama || id.guru || ''), W / 2, yb + 6, { align: 'center' });
    d.setFont('helvetica', 'normal').setFontSize(10); if (dok._nipGuru) d.text('NIP. ' + bs(dok._nipGuru), W / 2, yb + 11, { align: 'center' });
    d.setFont('helvetica', 'bold').setFontSize(13); d.text(bs(String(cfg.sekolah || '').toUpperCase()), W / 2, yb + 24, { align: 'center' });
    d.setFont('helvetica', 'normal').setFontSize(10); d.text(bs([cfg.kecamatan ? 'Kecamatan ' + cfg.kecamatan : '', cfg.kabupaten].filter(String).join(', ')), W / 2, yb + 29, { align: 'center' });
    d.text(bs(id.tahun || cfg.tahun || ''), W / 2, yb + 34, { align: 'center' });
  },
  _ttd: function (c, dok, cfg, ttd) {
    var d = c.d, W = c.W, bs = this.bersih; this._ruang(c, 50); var y = c.y + 6, xl = c.M + c.lebar * 0.25, xr = c.M + c.lebar * 0.75;
    var tgl = dok.disahkan_pada ? dok.disahkan_pada.slice(0, 10) : (dok.diubah ? dok.diubah.slice(0, 10) : hariIni());
    d.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(17, 24, 39);
    d.text('Mengetahui,', xl, y, { align: 'center' }); d.text(bs('Kepala ' + (cfg.sekolah || 'Sekolah')), xl, y + 5, { align: 'center' });
    d.text(bs((cfg.kota || cfg.kecamatan || '..........') + ', ' + SKEMA.tglIndo(tgl)), xr, y, { align: 'center' }); d.text(dok.jenis === 'jurnal' ? 'Guru' : 'Guru Kelas / Mata Pelajaran', xr, y + 5, { align: 'center' });
    if (ttd) { try { d.addImage(ttd, this.fmtGambar(ttd), xl - 22, y + 7, 44, 20); } catch (e) { } }
    d.setFont('helvetica', 'bold'); var nk = bs(cfg.kepsek || '................................'), ng = bs(dok.pemilik_nama || '................................');
    d.text(nk, xl, y + 31, { align: 'center' }); d.text(ng, xr, y + 31, { align: 'center' });
    d.setLineWidth(0.2); d.line(xl - d.getTextWidth(nk) / 2, y + 32, xl + d.getTextWidth(nk) / 2, y + 32); d.line(xr - d.getTextWidth(ng) / 2, y + 32, xr + d.getTextWidth(ng) / 2, y + 32);
    d.setFont('helvetica', 'normal'); d.text('NIP. ' + bs(cfg.nipKepsek || '..........................'), xl, y + 36.5, { align: 'center' }); d.text('NIP. ' + bs(dok._nipGuru || '..........................'), xr, y + 36.5, { align: 'center' });
    c.y = y + 42;
  },
  _qr: function (c, dok) {
    if (!dok.kode) return; this._ruang(c, 26); var u = Render.qrDataUrl(Render.urlVerifikasi(dok.kode), 300), d = c.d;
    if (u) d.addImage(u, 'PNG', c.M, c.y, 22, 22);
    d.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(75, 85, 99);
    d.text(['Kode verifikasi: ' + dok.kode, 'Pindai QR untuk memeriksa keaslian dokumen.', 'Status: ' + ({ draf: 'Draf', final: 'Final', disahkan: 'Disahkan' }[dok.status] || '-') + (dok.disahkan_oleh ? ' oleh ' + this.bersih(dok.disahkan_oleh) : '')], c.M + 25, c.y + 6);
    c.y += 26;
  },
  _kaki: function (c, teksKiri, mulai) {
    var d = c.d, n = d.getNumberOfPages();
    for (var i = mulai; i <= n; i++) { d.setPage(i); d.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(120, 128, 150); d.text(this.bersih(teksKiri), c.M, c.H - 8); d.text('Halaman ' + (i - mulai + 1) + ' dari ' + (n - mulai + 1), c.W - c.M, c.H - 8, { align: 'right' }); }
  },
  /** Cetak dokumen perangkat ke PDF A4 (sampul, kop, identitas, isi, TTD, barcode). */
  pdfDokumen: function (dok) {
    var self = this;
    return Promise.all([this.siapPdf(), this.aset(dok)]).then(function (h) {
      var a = h[1], cfg = BOOT.cfg, J = SKEMA.JENIS[dok.jenis], c = self._baru(J.orientasi), kur = dok.kurikulum || (dok.isi.meta || {}).kurikulum;
      self._sampul(c, dok, cfg, a.kop); c.d.addPage(); c.y = c.M;
      self._kop(c, cfg, a.kop);
      c.d.setFont('helvetica', 'bold').setFontSize(13.5); var jd = self.bersih(Render.judulDok(dok)); c.d.text(jd, c.W / 2, c.y, { align: 'center' }); c.d.setLineWidth(0.3); c.d.line(c.W / 2 - c.d.getTextWidth(jd) / 2, c.y + 1, c.W / 2 + c.d.getTextWidth(jd) / 2, c.y + 1);
      c.d.setFont('helvetica', 'normal').setFontSize(9.5); c.d.text(self.bersih(J.mode === 'ai' && dok.jenis !== 'silabus' ? SKEMA.kur(kur).pendekatan : SKEMA.kur(kur).nama), c.W / 2, c.y + 5.5, { align: 'center' }); c.y += 11;
      self._bagian(c, dok.jenis, J.bagian[0], dok.isi.identitas, kur);
      var n = 0;
      J.bagian.slice(1).forEach(function (b) {
        var v = dok.isi.bagian[b.id]; if (b.id === 'rekap' && b.tipe === 'kv' && Render.kosong(v)) return;
        c.y += 3; self._ruang(c, 16); c.d.setFont('helvetica', 'bold').setFontSize(11).setTextColor(17, 24, 39); c.d.text(HURUF[n++] + '. ' + self.bersih(Render.judulBagian(dok.jenis, b, kur)), c.M, c.y + 1); c.y += 5.5;
        self._bagian(c, dok.jenis, b, v, kur); c.y += 2;
      });
      self._ttd(c, dok, cfg, a.ttd); self._qr(c, dok);
      self._kaki(c, (dok.kode ? dok.kode + ' • ' : '') + (cfg.sekolah || '') + ' • SI-PERAK AI', 2);
      c.d.save(self.namaBerkas(dok.judul || J.nama, 'pdf'));
    });
  },
  /** Laporan/tabel ke PDF berkop. o: { judul, sub, kolom:[[k,label,lebar%]], baris, orientasi } */
  pdfTabel: function (o) {
    var self = this;
    return Promise.all([this.siapPdf(), this.aset(null)]).then(function (h) {
      var c = self._baru(o.orientasi || 'l'), cfg = BOOT.cfg; self._kop(c, cfg, h[1].kop);
      c.d.setFont('helvetica', 'bold').setFontSize(13); c.d.text(self.bersih(o.judul), c.W / 2, c.y, { align: 'center' });
      if (o.sub) { c.d.setFont('helvetica', 'normal').setFontSize(9.5); c.d.text(self.bersih(o.sub), c.W / 2, c.y + 5.5, { align: 'center' }); c.y += 5; } c.y += 7;
      var cs = {}; o.kolom.forEach(function (k, i) { if (k[2]) cs[i] = { cellWidth: c.lebar * k[2] / 100 }; });
      self._tabel(c, [o.kolom.map(function (k) { return k[1]; })], o.baris.map(function (r) { return o.kolom.map(function (k) { return String(r[k[0]] == null ? '' : r[k[0]]); }); }), { ukuran: o.ukuran || 8.5, opsi: { columnStyles: cs, styles: { fontSize: o.ukuran || 8.5, cellPadding: o.ukuran ? 0.9 : 1.6, textColor: [17, 24, 39], lineColor: [90, 90, 90], lineWidth: 0.15, valign: 'top', overflow: 'linebreak' } } });
      self._ttd(c, { jenis: 'lap', pemilik_nama: ME.nama, _nipGuru: ME.nip }, cfg, '');
      self._kaki(c, (cfg.sekolah || '') + ' • Dicetak ' + SKEMA.tglIndo(hariIni()) + ' • SI-PERAK AI', 1);
      c.d.save(self.namaBerkas(o.judul, 'pdf'));
    });
  },

  /* ------------------------------ Word ------------------------------ */
  _inlineWord: function (html) {
    var div = document.createElement('div'); div.innerHTML = html;
    $$('table', div).forEach(function (t) { t.setAttribute('border', '1'); t.setAttribute('cellspacing', '0'); t.setAttribute('cellpadding', '4'); t.style.cssText = 'border-collapse:collapse;width:100%;font-family:Arial;font-size:10pt'; });
    $$('table.kv', div).forEach(function (t) { t.setAttribute('border', '0'); t.style.border = '0'; });
    $$('th', div).forEach(function (x) { x.style.cssText = 'border:1px solid #555;background:#E8EEF9;padding:4px;font-weight:bold;text-align:center'; });
    $$('table.dt td', div).forEach(function (x) { x.style.cssText = (x.style.cssText || '') + ';border:1px solid #555;padding:4px;vertical-align:top'; if (x.classList.contains('isi')) x.style.background = '#2F6BFF'; if (x.classList.contains('mati')) x.style.background = '#D1D5DB'; });
    $$('h2,h3', div).forEach(function (x) { x.style.fontFamily = 'Arial'; });
    $$('img,[data-qr]', div).forEach(function (x) { x.remove(); });
    return '<div style="font-family:Arial;font-size:11pt">' + div.innerHTML + '</div>';
  },
  _salinHtml: function (html, teks, namaDoc, lanskap) {
    var hal = lanskap ? '<style>@page Lanskap{size:841.9pt 595.3pt;mso-page-orientation:landscape;margin:1.4cm}div.Lanskap{page:Lanskap}</style>' : '';
    var dok = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8">' + hal + '</head><body>' + (lanskap ? '<div class="Lanskap">' + html + '</div>' : html) + '</body></html>';
    var unduh = function () { var b = new Blob(['﻿', dok], { type: 'application/msword' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = Cetak.namaBerkas(namaDoc, 'doc'); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); };
    var berhasil = function () { var m = UI.modal({ judul: 'Tersalin ke papan klip', isi: '<p>Buka Microsoft Word / Google Docs lalu tekan <b>Ctrl+V</b> (HP: tahan lalu <b>Tempel</b>). Tabel dan format ikut tersalin.</p>', kaki: '<button class="btn btn-sekunder" data-unduh>' + ic('download') + 'Unduh .doc</button><button class="btn btn-primer" data-tutup>Selesai</button>' }); m.el.querySelector('[data-unduh]').onclick = unduh; };
    if (navigator.clipboard && window.ClipboardItem) {
      return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([teks], { type: 'text/plain' }) })]).then(berhasil, function () { Cetak._salinLama(html) ? berhasil() : unduh(); });
    }
    if (Cetak._salinLama(html)) berhasil(); else unduh();
    return Promise.resolve();
  },
  _salinLama: function (html) {
    var d = document.createElement('div'); d.contentEditable = 'true'; d.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff;color:#000'; d.innerHTML = html; document.body.appendChild(d);
    var r = document.createRange(); r.selectNodeContents(d); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } s.removeAllRanges(); d.remove(); return ok;
  },
  wordDokumen: function (dok) {
    var cfg = BOOT.cfg, html = Render.dokumen(dok, { cfg: cfg, kop: {} });
    var div = document.createElement('div'); div.innerHTML = html; var sampul = div.querySelector('.sampul'); if (sampul) sampul.remove();
    return this._salinHtml(this._inlineWord(div.innerHTML), div.innerText, dok.judul || 'dokumen', dok.jenis === 'mef');
  },
  wordTabel: function (o) {
    var html = '<h3 style="text-align:center">' + esc(o.judul) + '</h3>' + (o.sub ? '<p style="text-align:center">' + esc(o.sub) + '</p>' : '') + '<table class="dt"><thead><tr>' + o.kolom.map(function (k) { return '<th>' + esc(k[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      o.baris.map(function (r) { return '<tr>' + o.kolom.map(function (k) { return '<td>' + esc(r[k[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    return this._salinHtml(this._inlineWord(html), o.baris.map(function (r) { return o.kolom.map(function (k) { return r[k[0]]; }).join('\t'); }).join('\n'), o.judul);
  },

  /* ------------------------------ Excel ------------------------------ */
  excelDokumen: function (dok) {
    var self = this;
    return this.siapXlsx().then(function () {
      var J = SKEMA.JENIS[dok.jenis], isi = dok.isi, aoa = [[Render.judulDok(dok)], [BOOT.cfg.sekolah], []], kur = dok.kurikulum || (isi.meta || {}).kurikulum, lbl = SKEMA.labelIdentitas(dok.jenis);
      Object.keys(isi.identitas || {}).forEach(function (k) { aoa.push([lbl[k] || k, isi.identitas[k]]); }); aoa.push([]);
      J.bagian.slice(1).forEach(function (b, i) {
        var v = isi.bagian[b.id]; aoa.push([HURUF[i] + '. ' + Render.judulBagian(dok.jenis, b, kur)]);
        if (b.tipe === 'teks') String(v || '').split('\n').forEach(function (l) { aoa.push([l]); });
        else if (b.tipe === 'daftar') (v || []).forEach(function (x, j) { aoa.push([(j + 1) + '. ' + x]); });
        else if (b.tipe === 'kv') (b.kunci || Object.keys(v || {}).map(function (k) { return [k, k]; })).forEach(function (k) { aoa.push([k[1], (v || {})[k[0]] || '']); });
        else if (b.tipe === 'tabel') { aoa.push(b.kolom.map(function (k) { return k[1]; })); (v || []).forEach(function (r) { aoa.push(b.kolom.map(function (k) { return r[k[0]]; })); }); }
        else if (b.tipe === 'jadwal' && v && v.bulan) {
          var h = ['No', 'Tujuan Pembelajaran', 'JP']; v.bulan.forEach(function (x) { x.efektif.forEach(function (e, p) { h.push(x.nama.slice(0, 3) + ' ' + (p + 1) + (e ? '' : ' (TE)')); }); }); aoa.push(h);
          v.baris.forEach(function (r) { var row = [r.no, r.tp, r.jp]; v.bulan.forEach(function (x, bi) { x.efektif.forEach(function (e, pi) { row.push(r.sel[bi][pi] ? '✓' : ''); }); }); aoa.push(row); });
        }
        aoa.push([]);
      });
      aoa.push(['Kode verifikasi', dok.kode || '-'], ['Status', dok.status || '-']);
      var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 28 }, { wch: 60 }, { wch: 30 }, { wch: 30 }, { wch: 14 }, { wch: 20 }, { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, J.nama.slice(0, 28)); XLSX.writeFile(wb, self.namaBerkas(dok.judul || J.nama, 'xlsx'));
    });
  },
  excelTabel: function (o) {
    var self = this;
    return this.siapXlsx().then(function () {
      var aoa = [[o.judul]].concat(o.sub ? [[o.sub]] : []).concat([[], o.kolom.map(function (k) { return k[1]; })]).concat(o.baris.map(function (r) { return o.kolom.map(function (k) { return r[k[0]]; }); }));
      var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = o.kolom.map(function (k) { return { wch: Math.max(10, (k[2] || 12) * 1.3) }; });
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data'); XLSX.writeFile(wb, self.namaBerkas(o.judul, 'xlsx'));
    });
  },
  /** Templat impor referensi (header saja + contoh). */
  excelTemplat: function (nama, kolom, contoh) {
    var self = this;
    return this.siapXlsx().then(function () { var ws = XLSX.utils.aoa_to_sheet([kolom].concat(contoh || [])); ws['!cols'] = kolom.map(function () { return { wch: 22 }; }); var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data'); XLSX.writeFile(wb, self.namaBerkas(nama, 'xlsx')); });
  },
  bacaExcel: function (file) {
    return this.siapXlsx().then(function () { return file.arrayBuffer(); }).then(function (buf) {
      var wb = XLSX.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
      return XLSX.utils.sheet_to_json(ws, { defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
    });
  },
  /* ------------------------------ Kalender Pendidikan resmi ------------------------------ */
  /** Baca berkas Kaldik Disdik: temukan tabel "Rincian Kalender Pendidikan" (kolom TGL & URAIAN) dan tahun pelajaran. */
  bacaKaldik: function (file) {
    return this.siapXlsx().then(function () { return file.arrayBuffer(); }).then(function (buf) {
      var wb = XLSX.read(buf, { type: 'array' }), hasil = { tahun: '', baris: [], sheet: '' };
      wb.SheetNames.forEach(function (nama) {
        if (hasil.baris.length) return;
        var aoa = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, raw: false, defval: '' });
        aoa.forEach(function (r) { r.forEach(function (v) { var m = String(v).match(/TAHUN\s+(?:AJARAN|PELAJARAN)\s*(\d{4})\s*\/\s*(\d{4})/i); if (m && !hasil.tahun) hasil.tahun = m[1] + '/' + m[2]; }); });
        for (var i = 0; i < aoa.length && !hasil.baris.length; i++) {
          var r = aoa[i], cu = -1, ct = -1;
          r.forEach(function (v, j) { var s = String(v).toUpperCase(); if (/URAIAN/.test(s) && cu < 0) cu = j; if (/^TGL|TANGGAL/.test(s.trim()) && ct < 0) ct = j; });
          if (cu < 0 || ct < 0) continue;
          for (var k = i + 1, kosong = 0; k < aoa.length && kosong < 3; k++) {
            var tg = String(aoa[k][ct] || '').trim(), ur = String(aoa[k][cu] || '').trim(), no = String(aoa[k][Math.min(ct, cu) - 1] || '').trim();
            if (/^note/i.test(no) || /^note/i.test(tg)) break;
            if (!tg && !ur) { kosong++; continue; } kosong = 0;
            if (ur) hasil.baris.push({ tanggal: tg, uraian: ur.replace(/\s+/g, ' ') });
          }
          hasil.sheet = nama;
        }
      });
      // Sheet "Analisis Kalender Pendidikan" (bila ada) → jumlah hari libur per bulan untuk cek silang
      hasil.analisis = {};
      wb.SheetNames.forEach(function (nama) {
        var aoa = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, raw: true, defval: '' }), cb = -1;
        aoa.forEach(function (r) {
          if (cb < 0) r.forEach(function (v, j) { if (String(v).trim().toUpperCase() === 'BULAN') cb = j; });
          if (cb < 0) return; var bl = String(r[cb] || '').trim(), m = bl.match(/^([A-Za-z]+)\s+(\d{4})$/);
          if (!m || SKEMA.BULAN.map(function (x) { return x.toLowerCase(); }).indexOf(m[1].toLowerCase()) < 0) return;
          var n = function (i) { var v = Number(r[cb + i]); return isFinite(v) ? v : 0; };
          hasil.analisis[m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2]] = { nasional: n(4), khusus: n(5), semester: n(6), akhir: n(7), cuti: n(8) };
        });
      });
      return hasil;
    });
  },
  /** PDF Kalender Pendidikan format resmi: hlm. 1 kalender 12 bulan berwarna + rincian; hlm. 2 analisis + minggu efektif. */
  pdfKaldik: function (d) {
    var self = this;
    return this.siapPdf().then(function () {
      var cfg = BOOT.cfg, doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true }), W = 297, M = 8, bs = self.bersih;
      var hexRgb = function (h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
      var kepala = function (j1) {
        doc.setTextColor(17, 24, 39).setFont('helvetica', 'bold').setFontSize(12.5); doc.text(j1, W / 2, 11, { align: 'center' });
        doc.setFontSize(10); doc.text(bs(String(cfg.sekolah || '').toUpperCase() + (cfg.kabupaten ? ' - ' + cfg.kabupaten.toUpperCase() : '')), W / 2, 16, { align: 'center' });
        doc.text('TAHUN PELAJARAN ' + d.tahun, W / 2, 21, { align: 'center' });
      };
      kepala('KALENDER PENDIDIKAN');
      var gx = M, gw = 176, bw = (gw - 8) / 3, lab = 13, kw = (bw - lab) / 6, rh = 3.7, th = 4.6, by0 = 26, gap = 3.2;
      d.bulan.forEach(function (b, i) {
        var x = gx + (i % 3) * (bw + 4), y = by0 + Math.floor(i / 3) * (th + 7 * rh + gap), mat = matriksBulan(b);
        doc.setFillColor(232, 238, 249).setDrawColor(150, 150, 150).setLineWidth(0.15); doc.rect(x, y, bw, th, 'FD');
        doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(11, 31, 75); doc.text(b.nama.toUpperCase() + ' ' + b.tahun, x + bw / 2, y + 3.2, { align: 'center' });
        mat.forEach(function (baris, di) {
          var yy = y + th + di * rh; doc.setFont('helvetica', 'bold').setFontSize(5.6).setTextColor(55, 65, 81); doc.rect(x, yy, lab, rh); doc.text(NAMA_HARI[di], x + 1, yy + 2.6);
          baris.forEach(function (h, ki) {
            var xx = x + lab + ki * kw, w = h ? warnaHari(h) : null;
            if (w) { doc.setFillColor.apply(doc, hexRgb(w.warna)); doc.rect(xx, yy, kw, rh, 'FD'); } else doc.rect(xx, yy, kw, rh);
            if (h) { var tc = w ? hexRgb(w.teks === '#fff' ? '#ffffff' : '#111111') : [17, 24, 39]; doc.setTextColor.apply(doc, tc).setFont('helvetica', h.ket.length && !w ? 'bolditalic' : 'bold').setFontSize(6.3); doc.text(String(h.tgl), xx + kw / 2, yy + 2.65, { align: 'center' }); }
          });
          for (var ki = baris.length; ki < 6; ki++) doc.rect(x + lab + ki * kw, yy, kw, rh);
        });
      });
      // legenda
      var ly = by0 + 4 * (th + 7 * rh + gap) + 1, leg = [SKEMA.WARNA_AKHIR_PEKAN].concat(SKEMA.JENIS_KAL.filter(function (j) { return SKEMA.KAL[j].warna; }).map(function (j) { return SKEMA.KAL[j]; }));
      doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(17, 24, 39); doc.text('Keterangan:', gx, ly + 2.5);
      leg.forEach(function (k, i) { var x = gx + 18 + (i % 4) * 39.5, y = ly + Math.floor(i / 4) * 4.4; doc.setFillColor.apply(doc, hexRgb(k.warna)); doc.setDrawColor(120, 120, 120); doc.rect(x, y, 3.4, 3.2, 'FD'); doc.setFont('helvetica', 'normal').setFontSize(6.2).setTextColor(17, 24, 39); doc.text(bs(k.label).slice(0, 34), x + 4.6, y + 2.5); });
      // rincian
      var rx = gx + gw + 5;
      doc.setFont('helvetica', 'bold').setFontSize(8.5); doc.text('RINCIAN KALENDER PENDIDIKAN', rx + (W - M - rx) / 2, by0 + 2, { align: 'center' });
      doc.autoTable({ startY: by0 + 4, margin: { left: rx, right: M, top: 26, bottom: 10 }, theme: 'grid', head: [['NO', 'TGL, BULAN, DAN THN', 'URAIAN KEGIATAN']],
        body: d.rincian.map(function (r) { return [String(r.no), bs(r.tanggal), bs(r.uraian)]; }),
        styles: { font: 'helvetica', fontSize: 6.2, cellPadding: 0.9, textColor: [17, 24, 39], lineColor: [120, 120, 120], lineWidth: 0.12 }, headStyles: { fillColor: [232, 238, 249], textColor: [17, 24, 39], fontStyle: 'bold', halign: 'center' },
        columnStyles: { 0: { cellWidth: 7, halign: 'center' }, 1: { cellWidth: 30 } } });
      // halaman 2: analisis
      doc.addPage(); kepala('ANALISIS KALENDER PENDIDIKAN');
      doc.setFont('helvetica', 'normal').setFontSize(8.5); doc.text('PERINCIAN JUMLAH MINGGU DAN HARI EFEKTIF KALENDER AKADEMIK JENJANG SD', W / 2, 25.5, { align: 'center' });
      var K = SKEMA.KOLOM_ANALISIS, angka = K.slice(2), body = [], no = 0, gabung = {};
      d.analisis.forEach(function (m, si) {
        if (!m.ok) { body.push([{ content: bs(m.peringatan), colSpan: 21 }]); return; }
        m.bulan.forEach(function (b) { no++; body.push([String(no), b.nama + ' ' + b.tahun].concat(angka.map(function (k) { return String(b[k[0]]); }))); });
        body.push([{ content: 'JUMLAH SEMESTER ' + (si ? 'GENAP' : 'GANJIL'), colSpan: 2, styles: { fontStyle: 'bold', halign: 'left' } }].concat(angka.map(function (k) { gabung[k[0]] = (gabung[k[0]] || 0) + (m.total[k[0]] || 0); return { content: String(m.total[k[0]]), styles: { fontStyle: 'bold' } }; })));
      });
      if (d.analisis[0].ok && d.analisis[1].ok) body.push([{ content: 'JUMLAH', colSpan: 2, styles: { fontStyle: 'bold' } }].concat(angka.map(function (k) { return { content: String(Math.round(gabung[k[0]] * 10) / 10), styles: { fontStyle: 'bold' } }; })));
      var h1 = [{ content: 'No', rowSpan: 2 }, { content: 'BULAN', rowSpan: 2 }, { content: 'Jumlah Hari', rowSpan: 2 }, { content: 'HARI LIBUR', colSpan: 8 }, { content: 'KEGIATAN KHUSUS SEKOLAH (HETB)', colSpan: 6 }, { content: 'Jumlah Hari Efektif Sekolah', rowSpan: 2 }, { content: 'Jumlah Hari Efektif Belajar', rowSpan: 2 }, { content: 'Jumlah Minggu Efektif Sekolah', rowSpan: 2 }, { content: 'Jumlah Minggu Efektif', rowSpan: 2 }];
      var h2 = ['Sabtu', 'Minggu', 'Umum/ Nasional', 'Puasa/ Idul Fitri', 'Semester', 'Akhir Tahun Pelajaran', 'Khusus', 'JUMLAH', 'Awal Masuk Sekolah', 'MPLS', 'Formatif/ Sumatif', 'Pembagian Rapor', 'Lain-lain', 'JUMLAH'];
      var h3 = K.map(function (k, i) { return '(' + (i + 1) + ')'; }), cs = { 0: { cellWidth: 8 }, 1: { cellWidth: 26, halign: 'left' } };
      doc.autoTable({ startY: 29, margin: { left: M + 4, right: M + 4, top: 26, bottom: 12 }, theme: 'grid', head: [h1, h2, h3], body: body, columnStyles: cs,
        styles: { font: 'helvetica', fontSize: 7, cellPadding: 1, halign: 'center', valign: 'middle', textColor: [17, 24, 39], lineColor: [90, 90, 90], lineWidth: 0.15 }, headStyles: { fillColor: [232, 238, 249], textColor: [17, 24, 39], fontStyle: 'bold', fontSize: 6.5 } });
      var y = doc.lastAutoTable.finalY + 8;
      doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(17, 24, 39);
      var catat = ['Hari Efektif Sekolah = Jumlah Hari - Hari Libur; Hari Efektif Belajar = Hari Efektif Sekolah - Kegiatan Khusus Sekolah (HETB).', 'Minggu Efektif = Hari Efektif Belajar : ' + d.hariBelajar + ' hari belajar per minggu. Sumber tanggal: Kalender Pendidikan yang diisi Admin.'];
      catat.forEach(function (l, i) { doc.text(bs(l), M + 4, y + i * 4.5); });
      var xr = W - M - 50, yt = Math.min(y + 4, 160), tgl = SKEMA.tglIndo(hariIni());
      doc.text(bs((cfg.kota || cfg.kecamatan || '') + ', ' + tgl), xr, yt, { align: 'center' }); doc.text('Kepala ' + bs(cfg.sekolah || 'Sekolah'), xr, yt + 5, { align: 'center' });
      doc.setFont('helvetica', 'bold'); doc.text(bs(cfg.kepsek || '................................'), xr, yt + 26, { align: 'center' }); doc.setFont('helvetica', 'normal'); doc.text('NIP. ' + bs(cfg.nipKepsek || '..........................'), xr, yt + 31, { align: 'center' });
      var n = doc.getNumberOfPages(); for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(120, 128, 150); doc.text(bs((cfg.sekolah || '') + ' • SI-PERAK AI'), M, 205); doc.text('Halaman ' + i + ' dari ' + n, W - M, 205, { align: 'right' }); }
      doc.save(self.namaBerkas('Kalender Pendidikan ' + d.tahun.replace('/', '-') + ' ' + (cfg.sekolah || ''), 'pdf'));
    });
  },
  /** Excel Kalender Pendidikan: sheet Kalender (tata letak resmi 4×3 bulan + rincian) dan sheet Analisis. */
  excelKaldik: function (d) {
    var self = this;
    return this.siapXlsx().then(function () {
      var cfg = BOOT.cfg, A = [], set = function (r, c, v) { while (A.length <= r) A.push([]); A[r][c] = v; };
      set(0, 1, 'KALENDER PENDIDIKAN'); set(1, 1, String(cfg.sekolah || '').toUpperCase()); set(2, 1, 'TAHUN PELAJARAN ' + d.tahun);
      set(0, 24, 'RINCIAN KALENDER PENDIDIKAN'); set(4, 24, 'NO'); set(4, 25, 'TGL, BULAN, DAN THN'); set(4, 26, 'URAIAN KEGIATAN'); set(4, 27, 'KATEGORI');
      d.bulan.forEach(function (b, i) {
        var r0 = 4 + Math.floor(i / 3) * 9, c0 = 1 + (i % 3) * 8, mat = matriksBulan(b);
        set(r0, c0, b.nama.toUpperCase() + ' ' + b.tahun);
        mat.forEach(function (baris, di) { set(r0 + 1 + di, c0, NAMA_HARI[di]); baris.forEach(function (h, ki) { if (h) set(r0 + 1 + di, c0 + 1 + ki, h.jenis && h.jenis !== 'akhir pekan' && h.jenis !== 'luar' ? h.tgl + '*' : h.tgl); }); });
      });
      d.rincian.forEach(function (r, i) { set(5 + i, 24, r.no); set(5 + i, 25, r.tanggal); set(5 + i, 26, r.uraian); set(5 + i, 27, r.jenis); });
      var lr = 4 + 4 * 9 + 1; set(lr, 1, 'Keterangan: tanda * = tanggal kegiatan/libur (lihat Rincian). Warna kategori tersedia pada cetak PDF.');
      for (var i = 0; i < A.length; i++) for (var j = 0; j < (A[i] || []).length; j++) if (A[i][j] === undefined) A[i][j] = '';
      var ws1 = XLSX.utils.aoa_to_sheet(A); ws1['!cols'] = []; for (var c = 0; c < 28; c++) ws1['!cols'].push({ wch: c === 25 ? 26 : c === 26 ? 44 : c === 27 ? 24 : [1, 9, 17].indexOf(c) > -1 ? 10 : 4.5 });
      var K = SKEMA.KOLOM_ANALISIS, B = [['PERINCIAN JUMLAH MINGGU DAN HARI EFEKTIF KALENDER AKADEMIK'], ['JENJANG SD — ' + String(cfg.sekolah || '').toUpperCase()], ['TAHUN PELAJARAN ' + d.tahun], [], K.map(function (k) { return k[1]; }), K.map(function (k, i) { return '(' + (i + 1) + ')'; })], no = 0;
      d.analisis.forEach(function (m, si) { if (!m.ok) { B.push([m.peringatan]); return; } m.bulan.forEach(function (b) { no++; B.push([no, b.nama + ' ' + b.tahun].concat(K.slice(2).map(function (k) { return b[k[0]]; }))); }); B.push(['', 'JUMLAH SEMESTER ' + (si ? 'GENAP' : 'GANJIL')].concat(K.slice(2).map(function (k) { return m.total[k[0]]; }))); });
      var ws2 = XLSX.utils.aoa_to_sheet(B); ws2['!cols'] = K.map(function (k, i) { return { wch: i === 1 ? 18 : 10 }; });
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws1, 'Kalender Pendidikan'); XLSX.utils.book_append_sheet(wb, ws2, 'Analisis Kalender Pendidikan');
      XLSX.writeFile(wb, self.namaBerkas('Kalender Pendidikan ' + d.tahun.replace('/', '-'), 'xlsx'));
    });
  },
  /** Tombol ekspor standar untuk tabel laporan. */
  tombol: function () { return '<div class="baris"><button class="btn btn-sekunder btn-sm" data-ekspor="pdf">' + ic('printer', 'sm') + 'Unduh PDF</button><button class="btn btn-sekunder btn-sm" data-ekspor="word">' + ic('copy', 'sm') + 'Salin untuk Word</button><button class="btn btn-sekunder btn-sm" data-ekspor="excel">' + ic('file-spreadsheet', 'sm') + 'Ekspor Excel</button></div>'; },
  jalankan: function (jenis, o, btn) { var f = { pdf: 'pdfTabel', word: 'wordTabel', excel: 'excelTabel' }[jenis]; return UI.sibuk(btn, function () { return Cetak[f](o); }).catch(UI.galat); }
};
