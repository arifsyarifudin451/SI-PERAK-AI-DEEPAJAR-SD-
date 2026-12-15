/* =====================================================================
   halaman.js — semua halaman SI-PERAK AI. Setiap halaman mendeklarasikan muat(q) (kunci data
   yang SAMA dengan render, untuk prefetch) dan render(ctx). Halaman hanya memakai Q()/T().
   ===================================================================== */
var WARNA_STATUS = { disahkan: '#1E9E63', final: '#2F6BFF', draf: '#D98A00' };   // tervalidasi CVD (dataviz) untuk tema gelap & terang
function bulanIni() { return hariIni().slice(0, 7); }
function kelasOpsi(pilih) { var a = SKEMA.ROMBEL.slice(); if (pilih && a.indexOf(String(pilih)) < 0) a.unshift(String(pilih)); return a.map(function (k) { return [k, 'Kelas ' + SKEMA.romawi(k) + ' (Fase ' + SKEMA.fase(k) + ')']; }); }
function rombelOpsi(pilih) { var a = SKEMA.ROMBEL.slice(); if (pilih && a.indexOf(String(pilih)) < 0) a.unshift(String(pilih)); return a.map(function (k) { return [k, 'Kelas ' + k]; }); }
function mapelOpsi(kelas) { var a = (BOOT.guruMapel || []).filter(function (g) { return !kelas || String(g.kelas) === String(kelas) || SKEMA.tingkat(g.kelas) === SKEMA.tingkat(kelas); }).map(function (g) { return g.mapel; }); SKEMA.MAPEL.forEach(function (m) { if (a.indexOf(m) < 0) a.push(m); }); return a; }
function tahunOpsi() { var m = String(BOOT.cfg.tahun).match(/(\d{4})/), y = m ? +m[1] : new Date().getFullYear(); return [y - 1, y, y + 1].map(function (x) { return x + '/' + (x + 1); }); }
function semesterNama(s) { return String(s) === '2' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)'; }
function bolehBuat() { return ME.peran === 'GURU' || ME.peran === 'ADMIN'; }
function nipPemilik(dok) { if (dok.pemilik_id === ME.id) return ME.nip; var g = (BOOT.guru || []).filter(function (x) { return x.id === dok.pemilik_id; })[0]; return g ? g.nip : ''; }
function setQ(ctx, perubahan) { var q = Object.assign({}, ctx.q, perubahan); Object.keys(q).forEach(function (k) { if (q[k] === '' || q[k] == null) delete q[k]; }); var s = Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&'); location.hash = '#/' + Router.id + (Router.params.length ? '/' + Router.params.join('/') : '') + (s ? '?' + s : ''); }
/* --------- grafik (SVG/CSS buatan sendiri, tanpa pustaka) --------- */
function donut(seg, besar, kecil) {
  var r = 70, C = 2 * Math.PI * r, tot = seg.reduce(function (a, s) { return a + s.nilai; }, 0), off = 0, gap = tot && seg.filter(function (s) { return s.nilai; }).length > 1 ? 2 : 0;
  var lingkar = seg.map(function (s) { if (!s.nilai) return ''; var p = s.nilai / tot * C, d = Math.max(0, p - gap); var c = '<circle r="' + r + '" cx="90" cy="90" stroke="' + s.warna + '" stroke-dasharray="' + d + ' ' + (C - d) + '" stroke-dashoffset="' + (-off) + '" data-seg="' + esc(s.kunci || '') + '"><title>' + esc(s.label + ': ' + s.nilai) + '</title></circle>'; off += p; return c; }).join('');
  return '<div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="' + esc(kecil + ' ' + besar) + '"><circle r="' + r + '" cx="90" cy="90" stroke="var(--garis)"/>' + lingkar + '</svg><div class="tengah"><div><b>' + esc(besar) + '</b><small>' + esc(kecil) + '</small></div></div></div>';
}
function grafikBatang(items, atribut) {
  var maks = Math.max.apply(null, items.map(function (x) { return x.nilai; }).concat([1]));
  return '<div class="grafik-batang" role="img" aria-label="Grafik batang">' + items.map(function (x) {
    return '<button class="kolom" ' + atribut + '="' + esc(x.kunci) + '" title="' + esc(x.label + ': ' + x.nilai + (x.ket ? ' • ' + x.ket : '')) + '"><span class="nilai">' + (x.nilai || '') + '</span><span class="batang" style="height:' + Math.round(x.nilai / maks * 100) + '%"></span></button>';
  }).join('') + '</div><div class="label-batang">' + items.map(function (x) { return '<span title="' + esc(x.label) + '">' + esc(x.label) + '</span>'; }).join('') + '</div>';
}
function dokItem(d) {
  return '<a class="daftar-item" href="#/dok/' + esc(d.id) + '">' + ikonJenis(d.jenis) + '<div class="rentang"><b>' + esc(d.judul) + '</b><small>' + esc((ME.peran !== 'GURU' ? d.pemilik_nama + ' • ' : '') + 'Diperbarui ' + relatif(d.diubah) + ' • ' + SKEMA.kur(d.kurikulum).nama) + '</small></div>' + lencanaStatus(d.status, d.revisi) + '</a>';
}

/* ================================ BERANDA ================================ */
function pDash(q) { return { kelas: q.kelas || '', semester: q.semester || '', guru: q.guru || '' }; }
Router.daftar('beranda', {
  judul: 'Beranda', kerangka: 'beranda',
  muat: function (q) { return [['dash.data', pDash(q || {})]]; },
  render: function (ctx) {
    var q = HST.beranda = Object.assign(HST.beranda || {}, ctx.q), p = pDash(q);
    return Q('dash.data', p).then(function (d) {
      if (ctx.basi()) return;
      var k = d.kartu, guru = ME.peran === 'GURU', c = BOOT.cfg, nama = ME.nama.split(',')[0];
      var aksiBanner = bolehBuat() ? '<a class="btn btn-kuning" href="#/buat">Buat Perangkat Baru ' + ic('arrow-right') + '</a>' : '<a class="btn btn-kuning" href="#/perangkat?status=final">Tinjau Perangkat ' + ic('arrow-right') + '</a>';
      var html = '<div class="tumpuk">';
      html += '<section class="banner"><div style="position:relative;z-index:1"><span class="chip-hero">' + ic('sparkles', 'sm') + 'Asisten AI Perangkat Ajar • ' + esc(SKEMA.kur(c.kurikulum).nama) + '</span><h1>' + salam() + ', ' + esc(nama) + '!</h1><p>' +
        (guru ? 'Siap menyusun perangkat ajar hari ini? Buat RPP, Modul Ajar, atau Jurnal Mengajar lebih cepat dengan bantuan SI-PERAK AI.' : ME.peran === 'KEPSEK' ? 'Pantau kelengkapan perangkat dan jurnal guru, lalu beri catatan dan pengesahan.' : 'Kelola data sekolah, referensi CP/ATP, kalender pendidikan, dan penyedia AI.') + '</p>' + aksiBanner + '</div>' +
        '<div class="banner-ilus" aria-hidden="true"><span>' + ic('file-text') + '</span><span>' + ic('sparkles') + '</span><span>' + ic('calendar-check') + '</span><span>' + ic('notebook-pen') + '</span></div></section>';
      if (d.kalenderKosong) html += '<div class="peringatan info">' + ic('info') + '<p>' + esc(d.peringatan) + (ME.peran === 'ADMIN' ? ' <a href="#/referensi?tab=kal">Isi kalender pendidikan</a>' : '') + '</p></div>';
      if (ME.peran === 'ADMIN' && !BOOT.aiAktif) html += '<div class="peringatan">' + ic('triangle-alert') + '<p>Penyedia AI belum aktif. Guru tetap dapat menyusun dokumen secara manual. <a href="#/pengaturan?tab=ai">Pasang kunci API</a></p></div>';
      html += '<div class="grid g4">' + [
        ['Total Dokumen', k.total, 'file-text', 'var(--primer)', 'var(--biru-lembut)'], ['Dokumen Disahkan', k.disahkan, 'circle-check', '#1E9E63', 'var(--hijau-lembut)'],
        ['Jurnal Bulan Ini', k.jurnalBulan, 'notebook-pen', 'var(--ungu)', 'var(--ungu-lembut)'], ['Hari Efektif Semester', k.hariEfektif == null ? '–' : k.hariEfektif, 'calendar-days', 'var(--oranye)', 'var(--oranye-lembut)']
      ].map(function (s) { return '<div class="kartu stat"><div><div class="lbl">' + s[0] + '</div><div class="angka">' + s[1] + '</div></div><span class="ikon" style="background:' + s[4] + ';color:' + s[3] + '">' + ic(s[2]) + '</span></div>'; }).join('') + '</div>';
      html += '<div class="kartu-h" style="margin:8px 0 -4px"><h2>Perangkat Pembelajaran</h2><a href="#/perangkat" class="baris" style="gap:4px;font-weight:600">Lihat Semua ' + ic('chevron-right', 'sm') + '</a></div>';
      html += '<div class="jenis-geser">' + d.perJenis.map(function (j) { return '<a class="jenis-kartu" href="#/perangkat?jenis=' + j.jenis + '">' + ikonJenis(j.jenis) + '<b>' + esc(j.nama) + '</b><small>' + j.jumlah + ' Dokumen</small></a>'; }).join('') + '</div>';
      var filter = '<div class="alat" style="margin:0">' + (guru ? '' : '<select class="input" data-f="kelas" aria-label="Filter kelas">' + UI.opsi(kelasOpsi(), q.kelas, 'Semua Kelas') + '</select>') +
        '<select class="input" data-f="semester" aria-label="Filter semester">' + UI.opsi([['1', 'Semester Ganjil'], ['2', 'Semester Genap']], q.semester || c.semester) + '</select>' +
        (guru ? '' : '<select class="input" data-f="guru" aria-label="Filter guru">' + UI.opsi((BOOT.guru || []).map(function (g) { return [g.id, g.nama]; }), q.guru, 'Semua Guru') + '</select>') + '</div>';
      html += '<div class="grid g-7-5"><div class="kartu"><div class="kartu-h"><div><h3>Dokumen per Jenis</h3><p class="sub">Distribusi perangkat ajar ' + esc(semesterNama(d.semester).toLowerCase()) + ' • klik batang untuk rincian</p></div></div>' + filter +
        '<div style="margin-top:14px">' + grafikBatang(d.perJenis.map(function (j) { return { kunci: j.jenis, label: j.nama.replace('Minggu Efektif', 'Efektif').replace('Jurnal Mengajar', 'Jurnal').replace('Modul Ajar', 'Modul'), nilai: j.jumlah, ket: j.disahkan + ' disahkan' }; }), 'data-jenis') + '</div></div>';
      var st = d.status;
      html += '<div class="kartu"><div class="kartu-h"><div><h3>Kelengkapan Perangkat</h3><p class="sub">8 jenis dokumen berstatus Final/Disahkan per guru</p></div></div><div class="donut-wrap">' +
        donut([{ kunci: 'disahkan', label: 'Disahkan', nilai: st.disahkan || 0, warna: WARNA_STATUS.disahkan }, { kunci: 'final', label: 'Final', nilai: st.final || 0, warna: WARNA_STATUS.final }, { kunci: 'draf', label: 'Draf', nilai: st.draf || 0, warna: WARNA_STATUS.draf }], d.lengkap + '%', 'Lengkap') +
        '<div class="legenda">' + ['disahkan', 'final', 'draf'].map(function (s) { return '<span><i style="background:' + WARNA_STATUS[s] + '"></i>' + { disahkan: 'Disahkan', final: 'Final', draf: 'Draf' }[s] + ' (' + (st[s] || 0) + ')</span>'; }).join('') + '</div></div></div></div>';
      var kiri = guru || ME.peran === 'KEPSEK' ? '<div class="kartu"><div class="kartu-h"><div><h3>Progres Jurnal Bulan Ini</h3><p class="sub">' + d.jurnal.terisi + ' hari tercatat • ' + (d.jurnal.target ? d.jurnal.target + ' hari efektif bulan ini' : 'kalender belum diisi') + '</p></div></div><div class="donut-wrap">' +
        donut([{ label: 'Tercatat', nilai: d.jurnal.terisi, warna: WARNA_STATUS.disahkan }, { label: 'Belum', nilai: Math.max(0, d.jurnal.target - d.jurnal.terisi), warna: 'transparent' }], d.jurnal.persen + '%', 'Tercatat') +
        (d.jurnal.tlTerbuka ? '<span class="lencana l-draf">' + d.jurnal.tlTerbuka + ' tindak lanjut terbuka</span>' : '') +
        (guru ? '<a class="btn btn-sekunder btn-blok" href="#/jurnal?isi=1">' + ic('notebook-pen') + 'Isi Jurnal Hari Ini</a>' : '<a class="btn btn-sekunder btn-blok" href="#/laporan?tab=jurnal">Rekap Jurnal per Guru</a>') + '</div></div>' : '';
      if (!guru && d.perGuru.length) kiri += '<div class="kartu"><div class="kartu-h"><div><h3>Dokumen per Guru</h3><p class="sub">Klik untuk memfilter dasbor</p></div></div>' + grafikBatang(d.perGuru.slice(0, 12).map(function (g) { return { kunci: g.id, label: g.nama.replace(/^(Ibu|Bapak|Bu|Pak|Hj\.|H\.|Drs\.|Dr\.)\s+/i, '').split(/[ ,]/)[0] + (g.kelas ? ' (' + g.kelas + ')' : ''), nilai: g.jumlah, ket: g.disahkan + ' disahkan' }; }), 'data-guru') + '</div>';
      html += '<div class="grid g-5-7">' + (kiri ? '<div class="tumpuk">' + kiri + '</div>' : '') + '<div class="kartu"' + (kiri ? '' : ' style="grid-column:1/-1"') + '><div class="kartu-h"><div><h3>Dokumen Terbaru</h3><p class="sub">Aktivitas penyusunan perangkat ajar terakhir</p></div><a href="#/perangkat" style="font-weight:600">Lihat Semua</a></div>' +
        (d.terbaru.length ? d.terbaru.map(dokItem).join('') : UI.kosong('files', 'Belum ada dokumen.', bolehBuat() ? '<div style="margin-top:12px"><a class="btn btn-primer" href="#/buat">' + ic('plus') + 'Buat Perangkat</a></div>' : '')) + '</div></div>';
      ctx.el.innerHTML = html + '</div>';
      ctx.on('change', '[data-f]', function (e, t) { var o = {}; o[t.dataset.f] = t.value; setQ(ctx, o); });
      ctx.on('click', '[data-guru]', function (e, t) { setQ(ctx, { guru: t.dataset.guru }); });
      ctx.on('click', '[data-jenis]', function (e, t) { rincianJenis(t.dataset.jenis, p); });
    });
  }
});
function rincianJenis(jenis, p) {
  Q('dok.list', { jenis: jenis }).then(function (rows) {
    rows = rows.filter(function (d) { return (!p.guru || d.pemilik_id === p.guru) && (!p.kelas || String(d.kelas) === String(p.kelas)); });
    var m = UI.modal({ judul: SKEMA.JENIS[jenis].nama + ' — ' + rows.length + ' dokumen', lebar: true, isi: rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Judul</th><th>Guru</th><th>Kelas</th><th>Status</th><th>Diubah</th></tr></thead><tbody>' + rows.map(function (d) { return '<tr><td><a href="#/dok/' + esc(d.id) + '">' + esc(d.judul) + '</a></td><td>' + esc(d.pemilik_nama) + '</td><td>' + esc(d.kelas) + '</td><td>' + lencanaStatus(d.status, d.revisi) + '</td><td>' + esc(relatif(d.diubah)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('files', 'Belum ada dokumen jenis ini.') });
    m.el.addEventListener('click', function (e) { if (e.target.closest('a[href^="#/dok/"]')) m.tutup(); });
  }).catch(UI.galat);
}

/* ============================= PERANGKAT ============================= */
Router.daftar('perangkat', {
  judul: 'Perangkat Pembelajaran', kerangka: 'tabel',
  muat: function () { return [['dok.list', {}]]; },
  render: function (ctx) {
    var q = ctx.q;
    return Q('dok.list', {}).then(function (semua) {
      if (ctx.basi()) return;
      var cari = (q.q || '').toLowerCase(), rows = semua.filter(function (d) {
        return (!q.jenis || d.jenis === q.jenis) && (!q.status || (q.status === 'revisi' ? d.revisi : d.status === q.status)) && (!q.guru || d.pemilik_id === q.guru) && (!q.kelas || String(d.kelas) === q.kelas) &&
          (!cari || (d.judul + ' ' + d.mapel + ' ' + d.pemilik_nama + ' ' + d.ringkas + ' ' + d.kode).toLowerCase().indexOf(cari) > -1);
      });
      var hitung = {}; semua.forEach(function (d) { hitung[d.jenis] = (hitung[d.jenis] || 0) + 1; });
      var html = '<div class="kepala-hal"><div><h1>Perangkat Pembelajaran</h1><p>' + (ME.peran === 'GURU' ? 'Dokumen milik Anda' : 'Dokumen seluruh guru') + ' • ' + semua.length + ' dokumen</p></div>' + (bolehBuat() ? '<a class="btn btn-primer" href="#/buat' + (q.jenis ? '?jenis=' + q.jenis : '') + '">' + ic('plus') + 'Buat Perangkat</a>' : '') + '</div>';
      html += '<div class="seg" style="margin-bottom:14px;max-width:100%;overflow-x:auto;flex-wrap:nowrap"><button data-jenis="" class="' + (!q.jenis ? 'aktif' : '') + '">Semua</button>' + SKEMA.URUTAN.map(function (j) { return '<button data-jenis="' + j + '" class="' + (q.jenis === j ? 'aktif' : '') + '">' + SKEMA.JENIS[j].nama + (hitung[j] ? ' · ' + hitung[j] : '') + '</button>'; }).join('') + '</div>';
      html += '<div class="alat"><div class="cari cari-tbl" style="max-width:none">' + ic('search') + '<input data-cari placeholder="Cari judul, mapel, guru, kode…" value="' + esc(q.q || '') + '"></div>' +
        '<select class="input" data-f="status" aria-label="Status">' + UI.opsi([['draf', 'Draf'], ['final', ME.peran === 'KEPSEK' ? 'Final (menunggu pengesahan)' : 'Final'], ['disahkan', 'Disahkan'], ['revisi', 'Perlu revisi']], q.status, 'Semua Status') + '</select>' +
        (ME.peran === 'GURU' ? '' : '<select class="input" data-f="kelas" aria-label="Kelas">' + UI.opsi(kelasOpsi(), q.kelas, 'Semua Kelas') + '</select><select class="input" data-f="guru" aria-label="Guru">' + UI.opsi((BOOT.guru || []).map(function (g) { return [g.id, g.nama]; }), q.guru, 'Semua Guru') + '</select>') + '</div>';
      html += '<div class="kartu" style="padding:6px 18px">' + (rows.length ? rows.map(dokItem).join('') : UI.kosong('files', semua.length ? 'Tidak ada dokumen yang cocok dengan filter.' : 'Belum ada dokumen.', bolehBuat() && !semua.length ? '<div style="margin-top:12px"><a class="btn btn-primer" href="#/buat">' + ic('plus') + 'Buat Perangkat Pertama</a></div>' : '')) + '</div>';
      ctx.el.innerHTML = html;
      ctx.on('click', '[data-jenis]', function (e, t) { setQ(ctx, { jenis: t.dataset.jenis }); });
      ctx.on('change', '[data-f]', function (e, t) { var o = {}; o[t.dataset.f] = t.value; setQ(ctx, o); });
      ctx.on('input', '[data-cari]', debounce(function (e, t) { var v = t.value.toLowerCase(); $$('.daftar-item', ctx.el).forEach(function (a) { a.hidden = v && a.textContent.toLowerCase().indexOf(v) < 0; }); }, 120));
      ctx.on('keydown', '[data-cari]', function (e, t) { if (e.key === 'Enter') setQ(ctx, { q: t.value }); });
    });
  }
});

/* ============================== WIZARD ============================== */
var DESKRIPSI = { rpp: 'Rencana pembelajaran lengkap: tujuan, langkah, asesmen, refleksi.', modul: 'Modul ajar lengkap dengan LKPD, asesmen, dan bahan bacaan.', silabus: 'Tabel materi, tujuan, kegiatan, dan penilaian per semester.', atp: 'Alur tujuan bertahap dari referensi CP & TP.', prota: 'Program tahunan, dicek terhadap minggu efektif.', prosem: 'Jadwal mingguan per semester sesuai kalender.', mef: 'Hitung minggu & hari efektif dari kalender pendidikan.', jurnal: 'Rekap jurnal mengajar siap cetak dan ditandatangani.' };
var WIZ = null;
Router.daftar('buat', {
  judul: 'Buat Perangkat Pembelajaran', peran: ['GURU', 'ADMIN'], tanpaSegarDiam: true,
  render: function (ctx) {
    var q = ctx.q, c = BOOT.cfg;
    if (!WIZ || q.baru || (q.jenis && WIZ.jenis !== q.jenis && WIZ.langkah < 2)) {
      var gm = (BOOT.guruMapel || [])[0] || {};
      WIZ = { langkah: q.jenis ? 2 : 1, jenis: q.jenis || '', meta: { kelas: q.kelas || ME.kelas || gm.kelas || '', mapel: q.mapel || gm.mapel || '', semester: q.semester || c.semester || '1', materi: '', alokasi: '', jpMinggu: gm.jp_minggu || '', hariBelajar: String(c.hariBelajar || 5), bulan: q.bulan || '', tpIds: [], kurikulum: c.kurikulum, tahun: c.tahun, judul: '' } };
    }
    gambarWizard(ctx);
  }
});
function gambarWizard(ctx) {
  var W = WIZ, J = SKEMA.JENIS[W.jenis], langkah = [['Pilih Jenis', 1], ['Isi Data', 2], [J && J.mode === 'susun' ? 'Susun Otomatis' : 'Generate AI', 3], ['Tinjau & Simpan', 4]];
  var html = '<div class="wizard"><div class="kepala-hal"><div><h1>Buat Perangkat Pembelajaran</h1><p>Wizard ' + (J ? esc(J.nama) : 'dokumen') + ' berbasis AI untuk ' + esc(BOOT.cfg.sekolah) + '.</p></div><span class="lencana l-ai" style="height:32px;padding:0 14px">' + ic('sparkles', 'sm') + 'DEEPAJAR SD</span></div><div class="kartu" style="padding:24px">';
  html += '<div class="stepper">' + langkah.map(function (s) { var cls = W.langkah === s[1] ? 'aktif' : W.langkah > s[1] ? 'selesai' : ''; return '<div class="step ' + cls + '"><i>' + (W.langkah > s[1] ? ic('check', 'sm') : s[1]) + '</i><div><small>Langkah ' + s[1] + '</small><b>' + s[0] + '</b></div></div>'; }).join('') + '</div><div id="wizIsi"></div></div></div>';
  ctx.el.innerHTML = html;
  var isi = $('#wizIsi', ctx.el);
  if (W.langkah === 1) wizJenis(ctx, isi); else if (W.langkah === 2) wizData(ctx, isi); else wizProses(ctx, isi);
}
function wizJenis(ctx, el) {
  el.innerHTML = '<h2 style="margin-bottom:14px">Pilih jenis dokumen</h2><div class="pilih-jenis">' + SKEMA.URUTAN.map(function (j) { var J = SKEMA.JENIS[j]; return '<button class="jenis-kartu' + (WIZ.jenis === j ? ' dipilih' : '') + '" data-pilih="' + j + '">' + ikonJenis(j) + '<b>' + esc(J.nama) + '</b><p>' + esc(DESKRIPSI[j]) + '</p><span class="lencana ' + (J.mode === 'ai' ? 'l-ai' : 'l-final') + '" style="justify-self:start">' + (J.mode === 'ai' ? 'Generate AI' : 'Susun dari referensi') + '</span></button>'; }).join('') + '</div>';
  el.onclick = function (e) { var b = e.target.closest('[data-pilih]'); if (!b) return; WIZ.jenis = b.dataset.pilih; WIZ.langkah = 2; gambarWizard(ctx); };
}
function wizData(ctx, el) {
  var W = WIZ, m = W.meta, J = SKEMA.JENIS[W.jenis], inp = J.input, c = BOOT.cfg, perlu = function (k) { return inp.indexOf(k) > -1; };
  var f = '<div class="kartu-h"><h2>Identitas ' + esc(J.nama) + '</h2><span class="lencana l-disahkan">' + ic('badge-check', 'sm') + esc(SKEMA.kur(m.kurikulum).nama) + '</span></div><form class="form-grid" id="fWiz" novalidate>';
  f += '<div class="medan"><label>Jenjang</label><input value="SD" readonly></div>';
  if (perlu('kelas')) f += '<div class="medan"><label>Kelas' + (W.jenis === 'mef' ? ' (opsional)' : '') + '</label><select name="kelas">' + UI.opsi(kelasOpsi(m.kelas), m.kelas, W.jenis === 'mef' ? 'Semua kelas' : undefined) + '</select></div>';
  f += '<div class="medan"><label>Fase <span class="redup" style="font-weight:500">• otomatis dari kelas</span></label><input id="wFase" value="' + (m.kelas ? 'Fase ' + SKEMA.fase(m.kelas) : '-') + '" readonly></div>';
  if (perlu('mapel')) f += '<div class="medan"><label>Mata Pelajaran' + (W.jenis === 'mef' || W.jenis === 'jurnal' ? ' (opsional)' : '') + '</label><select name="mapel">' + UI.opsi(mapelOpsi(m.kelas), m.mapel, W.jenis === 'mef' || W.jenis === 'jurnal' ? 'Semua mapel' : undefined) + '</select></div>';
  if (perlu('semester')) f += '<div class="medan"><label>Semester</label><select name="semester">' + UI.opsi([['1', 'Semester 1 (Ganjil)'], ['2', 'Semester 2 (Genap)']], m.semester) + '</select></div>';
  f += '<div class="medan"><label>Tahun Pelajaran</label><select name="tahun">' + UI.opsi(tahunOpsi(), m.tahun) + '</select></div>';
  if (perlu('materi')) f += '<div class="medan penuh"><label>Materi Pokok <span class="redup" style="font-weight:500">• ketik manual atau minta saran AI</span></label><div class="baris" style="flex-wrap:nowrap"><input name="materi" class="rentang" value="' + esc(m.materi) + '" placeholder="mis. Tumbuhan, Sumber Kehidupan di Bumi" required><button type="button" class="btn btn-sekunder" data-ai-materi>' + ic('sparkles', 'sm') + 'Saran AI</button></div><div class="saran-materi" id="materiSaran"></div></div>';
  if (perlu('alokasi')) f += '<div class="medan"><label>Alokasi Waktu (JP)</label><input name="alokasi" type="number" min="1" max="40" value="' + esc(m.alokasi || 4) + '"><span class="petunjuk">1 JP = ' + c.menitJp + ' menit</span></div>';
  if (perlu('jpMinggu')) f += '<div class="medan"><label>JP per Minggu</label><input name="jpMinggu" type="number" min="1" max="20" value="' + esc(m.jpMinggu) + '" placeholder="dari pembagian tugas"><span class="petunjuk">Kosong = ambil dari data Guru–Mapel</span></div>';
  if (perlu('hariBelajar')) f += '<div class="medan"><label>Hari Belajar</label><select name="hariBelajar">' + UI.opsi([['5', '5 hari (Senin–Jumat)'], ['6', '6 hari (Senin–Sabtu)']], m.hariBelajar) + '</select></div>';
  if (perlu('bulan')) f += '<div class="medan"><label>Bulan (opsional)</label><input name="bulan" type="month" value="' + esc(m.bulan) + '"><span class="petunjuk">Kosong = satu semester penuh</span></div>';
  f += '<div class="medan penuh"><label>Judul Dokumen (opsional)</label><input name="judul" value="' + esc(m.judul) + '" placeholder="Otomatis: ' + esc(J.nama) + ' Mapel Kelas — Materi"></div></form>';
  if (perlu('tp') || ['silabus', 'atp', 'prota', 'prosem'].indexOf(W.jenis) > -1) f += '<div class="kotak-ref" id="wRef" style="margin-top:18px"><div class="kerangka" style="height:80px"></div></div>';
  f += '<div class="wiz-kaki"><button class="btn btn-sekunder" data-kembali>' + ic('arrow-left') + 'Kembali</button><button class="btn btn-primer" data-lanjut>' + (J.mode === 'ai' ? 'Lanjut ke Generate AI' : 'Susun Dokumen') + ic('arrow-right') + '</button></div>';
  el.innerHTML = f;
  var form = $('#fWiz', el);
  function baca() { var d = UI.dataForm(form); Object.keys(d).forEach(function (k) { m[k] = d[k]; }); m.tpIds = $$('[data-tp]:checked', el).map(function (x) { return x.value; }); }
  function muatRef() {
    var box = $('#wRef', el); if (!box || !m.kelas || !m.mapel) { if (box) box.innerHTML = '<p class="redup">Pilih kelas dan mata pelajaran untuk melihat referensi.</p>'; return; }
    var p = { tabel: 'tp', kurikulum: m.kurikulum, mapel: m.mapel, kelas: m.kelas }, pc = { tabel: 'cp', kurikulum: m.kurikulum, mapel: m.mapel, kelas: m.kelas };
    Promise.all([Q('ref.list', pc), Q('ref.list', p)]).then(function (h) {
      if (ctx.basi() || !$('#wRef', el)) return;
      var cp = h[0], tp = h[1], pilihTp = perlu('tp'), sem = SKEMA.tpSemester(tp, m.semester), tampil = pilihTp ? tp : (W.jenis === 'silabus' || W.jenis === 'prosem' ? sem : tp);
      var s = '<div class="baris" style="justify-content:space-between"><h3>' + ic('file-text', 'sm') + 'Capaian Pembelajaran (dari Referensi)</h3>' + (cp.some(function (x) { return x.sumber === 'AI'; }) ? '<span class="lencana l-ai">Sumber: Referensi • disusun AI</span>' : '<span class="lencana l-belum">Sumber: Referensi Admin</span>') + '</div>' +
        (cp.length ? cp.map(function (x) { return '<p style="margin:6px 0">' + (x.elemen ? '<b>' + esc(x.elemen) + ':</b> ' : '') + esc(x.cp) + '</p>'; }).join('') : '<p class="redup" style="color:var(--merah)">Belum diisi Admin untuk ' + esc(m.mapel) + ' Fase ' + SKEMA.fase(m.kelas) + ' (' + esc(SKEMA.kur(m.kurikulum).nama) + ').</p>');
      s += '<h3 style="margin-top:14px">' + ic('list-checks', 'sm') + 'Tujuan Pembelajaran ' + (pilihTp ? '— pilih yang dipakai <small id="wTpOto" class="redup" style="font-weight:500"' + (W.tpManual ? ' hidden' : '') + '>(dicentang otomatis dari Referensi sesuai semester &amp; materi pokok)</small>' : '(' + tampil.length + ' TP' + (W.jenis === 'silabus' || W.jenis === 'prosem' ? ', ' + semesterNama(m.semester).toLowerCase() : '') + ')') + '</h3>';
      s += tampil.length ? (pilihTp ? '<div class="daftar-tp">' + tampil.map(function (t) { return '<label><input type="checkbox" data-tp value="' + esc(t.id) + '"' + (m.tpIds.indexOf(String(t.id)) > -1 ? ' checked' : '') + '><span>' + esc(t.tp) + '<br><small class="redup">' + esc([t.elemen, t.materi, t.jp ? t.jp + ' JP' : '', t.semester ? 'Smt ' + t.semester : ''].filter(String).join(' • ')) + '</small></span></label>'; }).join('') + '</div>' : '<ol style="margin:0;padding-left:20px;font-size:13.5px">' + tampil.map(function (t) { return '<li>' + esc(t.tp) + ' <span class="redup">(' + esc(t.jp || 0) + ' JP)</span></li>'; }).join('') + '</ol>') : '<p class="redup" style="color:var(--merah)">Belum diisi Admin. Kolom tujuan akan dibiarkan kosong dengan petunjuk.</p>';
      if (!cp.length || !tp.length) s += '<div class="peringatan info" style="margin-top:12px">' + ic('sparkles') + '<div><p><b>' + (!cp.length ? 'CP' + (tp.length ? '' : ' dan ATP/TP') : 'ATP/TP') + ' belum tersedia.</b> Penyedia AI dapat menyusunnya sesuai ' + (m.kurikulum === 'Merdeka' ? 'CP Kurikulum Merdeka (BSKAP 032/H/KR/2024)' : 'CP terbaru Kemendikdasmen (BSKAP 046/H/KR/2025)') + ', lalu otomatis tersimpan sebagai referensi bertanda <b>AI</b> untuk dipakai guru lain.</p>' +
        '<button type="button" class="btn btn-primer btn-sm" style="margin-top:8px" data-ai-ref="' + (!cp.length ? 'cptp' : 'tp') + '">' + ic('wand-sparkles', 'sm') + 'Buatkan ' + (!cp.length ? 'CP & ATP/TP' : 'ATP/TP') + ' dengan AI</button></div></div>';
      else if (cp.concat(tp).some(function (x) { return x.sumber === 'AI'; })) s += '<p class="sub" style="margin-top:10px">' + ic('sparkles', 'sm') + ' Sebagian referensi disusun AI — Admin dapat memeriksa dan menyuntingnya di menu Referensi.</p>';
      $('#wRef', el).innerHTML = s;
      if (pilihTp) { saranDariTp.tp = tp; if (!m.tpIds.length) autoTp(); saranDariTp(tp); }
    }).catch(function (e) { var b = $('#wRef', el); if (b) b.innerHTML = '<p class="redup">' + esc(e.message) + '</p>'; });
  }
  var saranAi = [];
  /** TP dicentang otomatis dari Referensi (semester + Materi Pokok) selama guru belum mengubah pilihan sendiri. */
  function autoTp() {
    if (!perlu('tp') || W.tpManual) return;
    m.tpIds = SKEMA.tpOtomatis(saranDariTp.tp || [], m.semester, m.materi).map(function (t) { return String(t.id); });
    $$('[data-tp]', el).forEach(function (x) { x.checked = m.tpIds.indexOf(x.value) > -1; });
    var cat = $('#wTpOto', el); if (cat) cat.hidden = !m.tpIds.length;
  }
  function saranDariTp(tp) {
    var box = $('#materiSaran', el); if (!box) return;
    var pilih = $$('[data-tp]:checked', el).map(function (x) { return x.value; }), dariTp = [];
    (tp || []).forEach(function (t) { if ((!pilih.length || pilih.indexOf(String(t.id)) > -1) && t.materi && dariTp.indexOf(t.materi) < 0) dariTp.push(t.materi); });
    box.innerHTML = (dariTp.length ? '<span class="redup">Dari TP:</span>' + dariTp.slice(0, 6).map(function (x) { return '<button type="button" class="chip-saran" data-materi="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') : '') +
      (saranAi.length ? '<span class="redup">' + ic('sparkles', 'sm') + 'Saran AI:</span>' + saranAi.map(function (x) { return '<button type="button" class="chip-saran ai" data-materi="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') : '');
    saranDariTp.tp = tp;
  }
  function aiRefWizard(btn, mode) {
    btn.dataset.sibuk = 'AI menyusun…';
    return UI.sibuk(btn, function () {
      var dasar = { kurikulum: m.kurikulum, kelas: m.kelas, mapel: m.mapel, simpan: true }, langkah = Promise.resolve();
      if (mode === 'cptp') langkah = T('ai.cp', dasar, { batasMs: 240000, lengkap: true }).then(function (r) { UI.toast(r.message, 'ok'); });
      return langkah.then(function () { return T('ai.tp', Object.assign({ jpMinggu: m.jpMinggu || '' }, dasar), { batasMs: 240000, lengkap: true }); }).then(function (r) { UI.toast(r.message, 'ok'); m.tpIds = []; muatRef(); });
    }).catch(function (e) { UI.galat(e); muatRef(); });
  }
  form.addEventListener('change', function (e) {
    baca();
    if (e.target.name === 'kelas') { $('#wFase', el).value = m.kelas ? 'Fase ' + SKEMA.fase(m.kelas) : '-'; var ms = form.querySelector('[name=mapel]'); if (ms) { ms.innerHTML = UI.opsi(mapelOpsi(m.kelas), m.mapel); m.mapel = ms.value; } m.tpIds = []; }
    if (['kelas', 'mapel', 'semester'].indexOf(e.target.name) > -1) { W.tpManual = false; m.tpIds = []; }
    if (e.target.name === 'materi') { autoTp(); saranDariTp(saranDariTp.tp); }
    if (e.target.name === 'mapel') { m.tpIds = []; var g = (BOOT.guruMapel || []).filter(function (x) { return String(x.kelas) === String(m.kelas) && x.mapel === m.mapel; })[0]; var jp = form.querySelector('[name=jpMinggu]'); if (g && jp && !jp.value) jp.value = g.jp_minggu; }
    if (['kelas', 'mapel', 'semester'].indexOf(e.target.name) > -1) muatRef();
  });
  el.addEventListener('change', function (e) { if (e.target.matches('[data-tp]')) { W.tpManual = true; var c = $('#wTpOto', el); if (c) c.hidden = true; baca(); saranDariTp(saranDariTp.tp); } });
  el.onclick = function (e) {
    var t;
    if ((t = e.target.closest('[data-materi]'))) { form.materi.value = t.dataset.materi; baca(); autoTp(); UI.galatForm(form, null); return; }
    if ((t = e.target.closest('[data-ai-ref]'))) { aiRefWizard(t, t.dataset.airef || t.getAttribute('data-ai-ref')); return; }
    if ((t = e.target.closest('[data-ai-materi]'))) {
      baca(); if (!m.kelas || !m.mapel) { UI.toast('Pilih kelas dan mata pelajaran dulu.', 'warn'); return; }
      if (!BOOT.aiAktif) { UI.toast('Penyedia AI belum aktif. Hubungi Admin.', 'warn'); return; }
      t.dataset.sibuk = 'AI…';
      UI.sibuk(t, function () { return API.panggil('ai.materi', { kurikulum: m.kurikulum, kelas: m.kelas, mapel: m.mapel, semester: m.semester, tpIds: m.tpIds }, { batasMs: 180000 }).then(function (r) { saranAi = r.materi; saranDariTp(saranDariTp.tp); UI.toast('Pilih salah satu saran materi, atau ketik sendiri.', 'ok'); }); }).catch(UI.galat);
      return;
    }
    if (e.target.closest('[data-kembali]')) { baca(); WIZ.langkah = 1; gambarWizard(ctx); }
    if (e.target.closest('[data-lanjut]')) {
      baca(); var galat = {};
      if (perlu('materi') && !m.materi.trim()) galat.materi = 'Isi materi pokok';
      if (perlu('kelas') && W.jenis !== 'mef' && !m.kelas) galat.kelas = 'Pilih kelas';
      if (Object.keys(galat).length) { UI.galatForm(form, { fields: galat }); UI.toast('Lengkapi isian yang ditandai.', 'warn'); return; }
      if (perlu('tp') && !m.tpIds.length && $$('[data-tp]', el).length) UI.toast('Tujuan Pembelajaran diambil otomatis dari Referensi.', 'ok');
      WIZ.langkah = 3; gambarWizard(ctx);
    }
  };
  muatRef();
}
function wizProses(ctx, el) {
  var W = WIZ, J = SKEMA.JENIS[W.jenis], grup = J.grup || [], aiOk = BOOT.aiAktif;
  var baris = [['Menyusun identitas & mengambil referensi resmi (CP, TP, kalender)', 'susun']].concat(J.mode === 'ai' ? grup.map(function (g, i) { return ['AI menyusun: ' + g.map(function (id) { var b = SKEMA.bagian(W.jenis, id); return Render.judulBagian(W.jenis, b, W.meta.kurikulum); }).join(', '), 'g' + i]; }) : []);
  el.innerHTML = '<h2 style="margin-bottom:6px">' + (J.mode === 'ai' ? 'Generate AI' : 'Susun otomatis') + '</h2><p class="sub" style="margin-bottom:16px">' + (J.mode === 'ai' ? 'Dokumen panjang disusun per bagian lewat beberapa panggilan AI yang berjalan bersamaan. CP dan TP tetap dari referensi resmi.' : 'Dokumen disusun dari referensi Admin dan kalender pendidikan — tanpa AI, angka dapat dipertanggungjawabkan.') + '</p>' +
    (J.mode === 'ai' && !aiOk ? '<div class="peringatan" style="margin-bottom:14px">' + ic('triangle-alert') + '<p>Penyedia AI belum aktif (hubungi Admin). Bagian AI dapat diisi manual di langkah berikutnya.</p></div>' : '') +
    '<div class="proses-ai">' + baris.map(function (b) { return '<div class="langkah" data-l="' + b[1] + '">' + ic(b[1] === 'susun' ? 'database' : 'sparkles') + '<span>' + esc(b[0]) + '</span><span class="status lencana l-belum">Menunggu</span></div>'; }).join('') + '</div><div id="wPer"></div>' +
    '<div class="wiz-kaki"><button class="btn btn-sekunder" data-kembali>' + ic('arrow-left') + 'Ubah Data</button><button class="btn btn-primer" data-tinjau disabled>Tinjau & Sunting' + ic('arrow-right') + '</button></div>';
  var tanda = function (k, cls, teks) { var s = $('[data-l="' + k + '"] .status', el); if (s) { s.className = 'status lencana ' + cls; s.innerHTML = teks; } };
  var batal = false;
  el.onclick = function (e) {
    if (e.target.closest('[data-kembali]')) { batal = true; WIZ.langkah = 2; gambarWizard(ctx); }
    if (e.target.closest('[data-tinjau]')) {
      var m = W.meta, judul = m.judul || (J.nama + ' ' + (m.mapel || '') + (m.kelas ? ' Kelas ' + SKEMA.romawi(m.kelas) : '') + (m.materi ? ' - ' + m.materi : W.jenis === 'prosem' || W.jenis === 'mef' ? ' ' + semesterNama(m.semester) : '')).replace(/\s+/g, ' ').trim();
      var dok = { id: '', jenis: W.jenis, kurikulum: m.kurikulum, judul: judul, status: '', pemilik_id: ME.id, pemilik_nama: ME.nama, kelas: m.kelas, mapel: m.mapel, semester: m.semester, tahun: m.tahun, isi: W.isi, catatan: [], riwayat: [] };
      try { sessionStorage.setItem('dok_baru', JSON.stringify(dok)); } catch (x) { }
      WIZ = null; location.hash = '#/dok/baru';
    }
  };
  tanda('susun', 'l-final', '<span class="putar" style="width:14px;height:14px;border-width:2px"></span> Memproses');
  var aiJalan = J.mode === 'ai' && aiOk, hasilAi = [], gagalPesan = '';
  /* Bagian AI saling lepas (data resmi dihitung ulang di server tiap panggilan) → langsung dikerjakan paralel bersama penyusunan referensi,
     maks. 3 panggilan sekaligus agar tidak terkena batas kuota penyedia AI. */
  var antre = aiJalan ? grup.map(function (g, i) { return i; }) : [];
  function kerja() {
    if (!antre.length || batal || ctx.basi()) return Promise.resolve();
    var i = antre.shift();
    tanda('g' + i, 'l-ai', '<span class="putar" style="width:14px;height:14px;border-width:2px"></span> AI menulis…');
    return T('ai.dok', { jenis: W.jenis, grup: i, meta: W.meta }, { batasMs: 240000 }).then(function (r) {
      hasilAi[i] = r; tanda('g' + i, 'l-disahkan', ic('check', 'sm') + ' ' + esc(r.penyedia) + ' · ' + (r.ms / 1000).toFixed(1) + ' dtk');
    }, function (e) { tanda('g' + i, 'l-revisi', 'Gagal — isi manual'); if (!gagalPesan) { gagalPesan = e.message; UI.toast(e.message, 'bad'); } }).then(kerja);
  }
  var susun = T('dok.susun', { jenis: W.jenis, meta: W.meta }).then(function (isi) {
    W.isi = isi; tanda('susun', 'l-disahkan', ic('check', 'sm') + ' Selesai');
    if (isi.peringatan && isi.peringatan.length) $('#wPer', el).innerHTML = '<div class="peringatan" style="margin-top:14px">' + ic('triangle-alert') + '<div>' + isi.peringatan.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div></div>';
    if (!aiJalan) grup.forEach(function (g, i) { tanda('g' + i, 'l-belum', 'Isi manual'); });
  }, function (e) { batal = true; tanda('susun', 'l-revisi', 'Gagal'); throw e; });
  Promise.all([susun, Promise.all(aiJalan ? [kerja(), kerja(), kerja()] : [])]).then(function () {
    hasilAi.forEach(function (r, i) { if (!r) return; Object.assign(W.isi.bagian, r.bagian); W.isi.ai = (W.isi.ai || []).concat([{ g: i, penyedia: r.penyedia, model: r.model }]); });
    var b = $('[data-tinjau]', el); if (b && W.isi) b.disabled = false;
  }, function (e) { UI.galat(e); });
}

/* ============================== EDITOR ============================== */
var ED = null;
Router.daftar('dok', {
  judul: function () { return 'Dokumen'; }, tanpaSegarDiam: true,
  peran: ['ADMIN', 'KEPSEK', 'GURU'],
  tinggalkan: function () { if (ED && ED.dirty && !confirm('Perubahan belum disimpan. Tinggalkan halaman?')) { history.pushState(null, '', '#/dok/' + (ED.dok.id || 'baru')); return false; } ED = null; },
  render: function (ctx) {
    var id = ctx.params[0];
    var ambil = id === 'baru' ? Promise.resolve(JSON.parse(sessionStorage.getItem('dok_baru') || 'null')) : Q('dok.get', { id: id });
    muatSkrip('vendor/qrcode.js').catch(function () { });
    return ambil.then(function (dok) {
      if (ctx.basi()) return;
      if (!dok) { ctx.el.innerHTML = '<div class="kartu">' + UI.kosong('file-text', 'Draf dokumen tidak ditemukan.', '<div style="margin-top:12px"><a class="btn btn-primer" href="#/buat">Buat Perangkat</a></div>') + '</div>'; return; }
      dok = JSON.parse(JSON.stringify(dok)); dok._nipGuru = nipPemilik(dok);
      ED = { dok: dok, dirty: id === 'baru', buka: '', tab: 'isi', zoom: 0, mode: 'pratinjau', ctx: ctx, milik: dok.pemilik_id === ME.id || ME.peran === 'ADMIN' && (!dok.id || dok.pemilik_id === ME.id) };
      ED.bisaUbah = (ME.peran === 'GURU' || ME.peran === 'ADMIN') && dok.pemilik_id === ME.id;
      Shell.judul(SKEMA.JENIS[dok.jenis].nama);
      gambarEditor();
      ctx.nanti(function () { pasPratinjau(); muatAsetPratinjau(); });
    });
  }
});
function gambarEditor() {
  var d = ED.dok, J = SKEMA.JENIS[d.jenis], el = ED.ctx.el, kepsek = ME.peran === 'KEPSEK';
  var alat = '';
  if (ED.bisaUbah) alat += '<button class="btn btn-primer" data-aksi="simpan">' + ic('save') + 'Simpan Draf</button><button class="btn btn-garis-hijau" data-aksi="final">' + ic('file-check') + 'Simpan Final</button>';
  alat += '<button class="btn btn-kuning" data-aksi="pdf">' + ic('printer') + 'Cetak PDF</button><button class="btn btn-sekunder" data-aksi="word">' + ic('copy') + 'Salin ke Word</button><button class="btn btn-sekunder" data-aksi="excel">' + ic('file-spreadsheet') + 'Ekspor Excel</button>';
  if (kepsek && d.id) alat += (d.status === 'final' ? '<button class="btn btn-hijau" data-aksi="sahkan">' + ic('badge-check') + 'Sahkan</button>' : '') + (d.status !== 'draf' || !d.revisi ? '<button class="btn btn-merah" data-aksi="revisi">' + ic('message-square') + 'Minta Revisi</button>' : '');
  if (ED.bisaUbah && d.id) alat += '<button class="btn btn-ghost" data-aksi="hapus" aria-label="Hapus dokumen">' + ic('trash-2') + '</button>';
  var html = '<div class="editor" data-mode="' + ED.mode + '"><div class="editor-kepala"><h1><a class="btn-ikon" href="#/perangkat" aria-label="Kembali">' + ic('arrow-left') + '</a><span>' + esc(d.judul) + '</span>' + (d.id ? lencanaStatus(d.status, d.revisi) : '<span class="lencana l-ai">Belum disimpan</span>') + (ED.dirty && d.id ? '<span class="lencana l-draf" id="tandaUbah">Ada perubahan</span>' : '') + '</h1>' +
    '<div class="editor-alat">' + alat + '</div><div class="seg mode-hp"><button data-mode="pratinjau" class="' + (ED.mode === 'pratinjau' ? 'aktif' : '') + '">' + ic('eye', 'sm') + ' Pratinjau</button><button data-mode="sunting" class="' + (ED.mode === 'sunting' ? 'aktif' : '') + '">' + ic('pencil', 'sm') + ' ' + (ED.bisaUbah ? 'Sunting' : 'Bagian') + '</button></div></div>' +
    '<div class="kanvas" id="kanvas"><div class="a4-wrap" id="a4"></div><div class="zoom-bar"><button class="btn-ikon" data-zoom="-1" aria-label="Perkecil">' + ic('zoom-out', 'sm') + '</button><span id="zoomTeks">100%</span><button class="btn-ikon" data-zoom="1" aria-label="Perbesar">' + ic('zoom-in', 'sm') + '</button><span class="redup">|</span><span>' + esc(J.orientasi === 'l' ? 'A4 Lanskap' : 'A4 Potret') + '</span></div></div>' +
    '<aside class="panel-kanan" id="panel"></aside></div>';
  el.innerHTML = html; gambarPratinjau(); gambarPanel();
  el.onclick = klikEditor; el.oninput = inputEditor;
}
function gambarPratinjau() {
  var a4 = $('#a4', ED.ctx.el); if (!a4) return;
  a4.innerHTML = Render.dokumen(ED.dok, { cfg: BOOT.cfg, kop: ED.kop || { logoKiri: urlGambar(BOOT.cfg.logoKiri, 300), logoKanan: urlGambar(BOOT.cfg.logoKanan, 300) }, ttd: ED.ttd || '' });
  if (window.qrcode) Render.pasangQr(a4); else muatSkrip('vendor/qrcode.js').then(function () { Render.pasangQr(a4); }).catch(function () { });
  if (ED.dok.jenis === 'mef') pecahHalaman(a4);   // Minggu Efektif: pratinjau per lembar A4 lanskap
}
/** Pecah isi pratinjau menjadi beberapa lembar seukuran kertas (tabel/daftar panjang dilanjutkan di lembar berikutnya). */
function pecahHalaman(wrap) {
  var asal = wrap.querySelector('.a4:not(.sampul)'); if (!asal || !asal.offsetHeight) return;
  var z = wrap.style.zoom; wrap.style.zoom = 1;
  var cs = getComputedStyle(asal), pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
  var probe = asal.cloneNode(false); wrap.appendChild(probe); var batas = probe.offsetHeight - pt - pb; probe.remove();
  var blok = Array.prototype.slice.call(asal.children), hal = asal.cloneNode(false); asal.parentNode.replaceChild(hal, asal);
  function tinggi(p) { var l = p.lastElementChild; return l ? l.offsetTop + l.offsetHeight + (parseFloat(getComputedStyle(l).marginBottom) || 0) - pt : 0; }
  function baru() { var p = hal.cloneNode(false); hal.parentNode.insertBefore(p, hal.nextSibling); hal = p; }
  function wadah(b) { var w = b.querySelector('table.dt tbody') || b.querySelector('ol, ul'); return w && w.children.length > 1 ? w : null; }
  var aman = 400;
  while (blok.length && aman--) {
    var b = blok.shift(); hal.appendChild(b);
    if (tinggi(hal) <= batas) continue;
    var w = wadah(b), sendiri = hal.children.length === 1;
    if (w) {
      var lanjut = b.cloneNode(true), wl = lanjut.querySelector(w.tagName === 'TBODY' ? 'table.dt tbody' : 'ol, ul'); wl.innerHTML = '';
      while (w.children.length > 1 && tinggi(hal) > batas) wl.insertBefore(w.lastElementChild, wl.firstChild);
      if (tinggi(hal) <= batas && !(wl.children.length === 1 && !sendiri)) {   // jangan sisakan 1 baris sendirian di lembar berikutnya
        if (wl.children.length) {
          lanjut.removeAttribute('id'); var h = lanjut.querySelector('h3'); if (h) h.textContent += ' (lanjutan)';
          if (w.tagName === 'OL') wl.setAttribute('start', (parseInt(w.getAttribute('start'), 10) || 1) + w.children.length);
          blok.unshift(lanjut); baru();
        }
        continue;
      }
      while (wl.firstChild) w.appendChild(wl.firstChild);
    }
    if (!sendiri) { hal.removeChild(b); baru(); blok.unshift(b); }
  }
  wrap.style.zoom = z;
}
var gambarPratinjauNanti = debounce(gambarPratinjau, 250);
function muatAsetPratinjau() { Cetak.aset(ED.dok).then(function (a) { if (!ED) return; ED.kop = a.kop; ED.ttd = a.ttd; gambarPratinjau(); }).catch(function () { }); }
function pasPratinjau() {
  var k = $('#kanvas', ED.ctx.el), a4 = $('#a4', ED.ctx.el); if (!k || !a4 || !ED) return;
  var lebarA4 = SKEMA.JENIS[ED.dok.jenis].orientasi === 'l' ? 1123 : 794, z = ED.zoom || Math.min(1, (k.clientWidth - 24) / lebarA4);
  a4.style.zoom = z; $('#zoomTeks', ED.ctx.el).textContent = Math.round(z * 100) + '%';
}
window.addEventListener('resize', debounce(function () { if (ED && !ED.zoom) pasPratinjau(); }, 150));
function statusBagian(b) { var v = b.id === 'identitas' ? ED.dok.isi.identitas : ED.dok.isi.bagian[b.id]; return !Render.kosong(v); }
function gambarPanel() {
  var p = $('#panel', ED.ctx.el), d = ED.dok, J = SKEMA.JENIS[d.jenis], kur = d.kurikulum, n = J.bagian.filter(statusBagian).length;
  var tab = '<div class="tabs" style="position:sticky;top:0;background:var(--kartu);z-index:2;margin:0 -18px 14px;padding:0 10px">' + [['isi', 'Isi'], ['catatan', 'Catatan' + ((d.catatan || []).length ? ' (' + d.catatan.length + ')' : '')], ['riwayat', 'Riwayat']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (ED.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  var isi = '';
  if (ED.tab === 'isi') {
    isi = '<div class="baris" style="justify-content:space-between;margin-bottom:12px"><h3>Daftar Bagian</h3><span class="ok-ijo" style="font-weight:700;font-size:13px">' + n + ' / ' + J.bagian.length + ' Terisi</span></div>';
    if (ED.bisaUbah && J.mode === 'susun') isi += '<button class="btn btn-sekunder btn-blok btn-sm" style="margin-bottom:12px" data-aksi="susun">' + ic('rotate-ccw', 'sm') + 'Susun ulang dari referensi</button>';
    if ((ED.dok.isi.peringatan || []).length) isi += '<div class="peringatan" style="margin-bottom:12px;font-size:12.5px">' + ic('triangle-alert', 'sm') + '<div>' + ED.dok.isi.peringatan.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div></div>';
    isi += '<div class="daftar-bagian">' + J.bagian.map(function (b, i) {
      var v = b.id === 'identitas' ? d.isi.identitas : d.isi.bagian[b.id], buka = ED.buka === b.id, gi = (J.grup || []).findIndex(function (g) { return g.indexOf(b.id) > -1; });
      var lbl = b.sumber === 'ref' ? '<span class="lencana l-belum" style="height:20px;font-size:10.5px">Referensi</span>' : b.sumber === 'ai' ? '<span class="lencana l-ai" style="height:20px;font-size:10.5px">AI</span>' : '';
      return '<div class="item-bagian' + (buka ? ' buka' : '') + '" data-bag="' + b.id + '"><button data-buka="' + b.id + '"><span class="no">' + (i + 1) + '.</span><span>' + esc(Render.judulBagian(d.jenis, b, kur)) + '</span><span class="status-bagian">' + lbl + (statusBagian(b) ? ic('circle-check', 'sm ok-ijo') : ic('circle-alert', 'sm redup')) + '</span></button>' +
        (buka ? '<div class="sunting">' + (ED.bisaUbah ? Sunting.form(d.jenis, b, v) + (gi > -1 && J.mode === 'ai' ? '<button class="btn btn-sekunder btn-sm" data-ai="' + gi + '">' + ic('wand-sparkles', 'sm') + 'Generate ulang dengan AI</button>' : '') : '<p class="redup" style="font-size:13px;margin:0">Mode baca. Hanya pemilik dokumen yang dapat menyunting.</p>') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    if (d.kode) isi += '<div class="peringatan info" style="margin-top:14px;font-size:12.5px">' + ic('qr-code', 'sm') + '<p>Kode verifikasi <b>' + esc(d.kode) + '</b> tercetak sebagai QR pada PDF.</p></div>';
  } else if (ED.tab === 'catatan') {
    isi = (d.catatan || []).length ? d.catatan.slice().reverse().map(function (c) { return '<div class="catatan-item"><small>' + esc(c.o) + ' • ' + esc(PERAN_NAMA[c.p] || c.p) + ' • ' + esc(relatif(c.t)) + '</small>' + esc(c.teks) + '</div>'; }).join('') : '<p class="redup">Belum ada catatan.</p>';
    if (d.id) isi += '<div class="medan" style="margin-top:12px"><label>Tambah catatan</label><textarea class="input" id="catBaru" rows="3" placeholder="' + (ME.peran === 'KEPSEK' ? 'Catatan untuk guru…' : 'Tanggapan / catatan…') + '"></textarea><button class="btn btn-primer btn-sm" data-aksi="catatan">' + ic('send', 'sm') + 'Kirim</button></div>';
  } else {
    isi = (d.riwayat || []).length ? d.riwayat.slice().reverse().map(function (r) { return '<div class="riwayat-item">' + ic('history', 'sm redup') + '<div><b>' + esc(r.a) + '</b><br><small class="redup">' + esc(r.o) + ' • ' + esc(relatif(r.t)) + '</small></div></div>'; }).join('') : '<p class="redup">Belum ada riwayat.</p>';
    if (d.disahkan_oleh) isi = '<div class="peringatan info" style="margin-bottom:10px">' + ic('badge-check') + '<p>Disahkan oleh <b>' + esc(d.disahkan_oleh) + '</b> pada ' + esc(SKEMA.tglIndo(String(d.disahkan_pada).slice(0, 10))) + '.</p></div>' + isi;
  }
  p.innerHTML = tab + isi;
}
function bacaBagianTerbuka() {
  if (!ED.buka || !ED.bisaUbah) return;
  var J = SKEMA.JENIS[ED.dok.jenis], b = J.bagian.filter(function (x) { return x.id === ED.buka; })[0], box = $('[data-bag="' + ED.buka + '"] .sunting', ED.ctx.el);
  if (!b || !box || !Sunting.bolehUbah(b)) return;
  if (b.id === 'identitas') ED.dok.isi.identitas = Sunting.baca(box, b, ED.dok.isi.identitas); else ED.dok.isi.bagian[b.id] = Sunting.baca(box, b, ED.dok.isi.bagian[b.id]);
}
function tandaiUbah() { if (!ED.dirty) { ED.dirty = true; var h = $('.editor-kepala h1', ED.ctx.el); if (h && ED.dok.id && !$('#tandaUbah', ED.ctx.el)) h.insertAdjacentHTML('beforeend', '<span class="lencana l-draf" id="tandaUbah">Ada perubahan</span>'); } }
function inputEditor(e) { if (e.target.closest('.sunting')) { bacaBagianTerbuka(); tandaiUbah(); gambarPratinjauNanti(); } }
function sorot(id) { var s = $('#bag-' + id, ED.ctx.el); if (!s) return; s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.add('sorot'); setTimeout(function () { s.classList.remove('sorot'); }, 1200); }
function klikEditor(e) {
  var t;
  if ((t = e.target.closest('[data-mode]')) && t.closest('.mode-hp')) { ED.mode = t.dataset.mode; $('.editor', ED.ctx.el).dataset.mode = ED.mode; $$('.mode-hp button', ED.ctx.el).forEach(function (b) { b.classList.toggle('aktif', b === t); }); if (ED.mode === 'pratinjau') setTimeout(pasPratinjau, 30); return; }
  if ((t = e.target.closest('[data-tab]'))) { bacaBagianTerbuka(); ED.tab = t.dataset.tab; gambarPanel(); return; }
  if ((t = e.target.closest('[data-buka]'))) { bacaBagianTerbuka(); ED.buka = ED.buka === t.dataset.buka ? '' : t.dataset.buka; gambarPanel(); if (ED.buka) sorot(ED.buka); return; }
  if ((t = e.target.closest('[data-zoom]'))) { var z = (ED.zoom || parseFloat($('#a4', ED.ctx.el).style.zoom) || 1) + (+t.dataset.zoom) * 0.1; ED.zoom = Math.max(0.3, Math.min(1.6, Math.round(z * 10) / 10)); pasPratinjau(); return; }
  if ((t = e.target.closest('[data-tambah-baris]'))) { var b = SKEMA.bagian(ED.dok.jenis, ED.buka), w = $('.sunting-tabel', t.parentNode), n = $$('.baris-t', w).length; w.insertAdjacentHTML('beforeend', Sunting.barisTabel(b, {}, n).replace('data-i="' + n + '"', 'data-i="-1"')); bacaBagianTerbuka(); tandaiUbah(); gambarPratinjauNanti(); return; }
  if ((t = e.target.closest('[data-hapus-baris]'))) { t.closest('.baris-t').remove(); bacaBagianTerbuka(); tandaiUbah(); gambarPratinjauNanti(); return; }
  if ((t = e.target.closest('[data-ai]'))) return aiUlang(+t.dataset.ai, t);
  if ((t = e.target.closest('[data-aksi]'))) return aksiEditor(t.dataset.aksi, t);
  if ((t = e.target.closest('.bag')) && t.id && ED.bisaUbah) { var id = t.id.slice(4); if (ED.buka !== id) { bacaBagianTerbuka(); ED.buka = id; gambarPanel(); var it = $('[data-bag="' + id + '"]', ED.ctx.el); if (it) it.scrollIntoView({ block: 'nearest' }); } }
}
function aiUlang(gi, btn) {
  if (!BOOT.aiAktif) return UI.toast('Penyedia AI belum aktif. Hubungi Admin.', 'warn');
  bacaBagianTerbuka(); btn.dataset.sibuk = 'AI menulis…';
  return UI.sibuk(btn, function () {
    return T('ai.dok', { jenis: ED.dok.jenis, grup: gi, meta: ED.dok.isi.meta }, { batasMs: 240000 }).then(function (r) { Object.assign(ED.dok.isi.bagian, r.bagian); tandaiUbah(); gambarPanel(); gambarPratinjau(); UI.toast('Bagian disusun ulang oleh ' + r.penyedia + '.', 'ok'); });
  }).catch(UI.galat);
}
function aksiEditor(a, btn) {
  var d = ED.dok;
  bacaBagianTerbuka();
  if (a === 'simpan' || a === 'final') {
    btn.dataset.sibuk = 'Menyimpan…';
    return UI.sibuk(btn, function () {
      return T('dok.simpan', { id: d.id || '', jenis: d.jenis, meta: Object.assign({}, d.isi.meta, { judul: d.judul, kurikulum: d.kurikulum, kelas: d.kelas, mapel: d.mapel, semester: d.semester, tahun: d.tahun }), isi: d.isi, status: a === 'final' ? 'final' : 'draf', versiDiubah: d.diubah || '' }, { lengkap: true }).then(function (res) {
        var r = res.data; ED.dirty = false; UI.toast(res.message, 'ok');
        Object.assign(d, r); d.catatan = d.catatan || []; d.riwayat = (d.riwayat || []).concat([{ t: r.diubah, o: ME.nama, a: 'Disimpan (' + r.status + ')' }]);
        Data.c[Data.kunci('dok.get', { id: r.id })] = { d: Object.assign({}, d), t: Date.now(), h: 0 };
        if (Router.params[0] === 'baru') { sessionStorage.removeItem('dok_baru'); ED = null; location.replace('#/dok/' + r.id); return; }
        gambarEditor(); pasPratinjau();
      });
    }).catch(function (e) { UI.galat(e); });
  }
  if (a === 'pdf') { btn.dataset.sibuk = 'Membuat PDF…'; return UI.sibuk(btn, function () { return Cetak.pdfDokumen(d); }).catch(UI.galat); }
  if (a === 'word') return UI.sibuk(btn, function () { return Cetak.wordDokumen(d); }).catch(UI.galat);
  if (a === 'excel') return UI.sibuk(btn, function () { return Cetak.excelDokumen(d); }).catch(UI.galat);
  if (a === 'susun') return UI.konfirmasi('Susun ulang dari referensi & kalender terbaru? Perubahan manual pada bagian yang disusun sistem akan diganti.', { ok: 'Susun Ulang' }).then(function (y) {
    if (!y) return; return UI.sibuk(btn, function () { return T('dok.susun', { jenis: d.jenis, meta: d.isi.meta }).then(function (isi) { d.isi = isi; tandaiUbah(); gambarPanel(); gambarPratinjau(); UI.toast('Dokumen disusun ulang.', 'ok'); }); }).catch(UI.galat);
  });
  if (a === 'hapus') return UI.konfirmasi('Hapus dokumen <b>' + esc(d.judul) + '</b>? Tindakan ini tidak dapat dibatalkan.', { bahaya: true, ok: 'Hapus' }).then(function (y) {
    if (y) T('dok.hapus', { id: d.id }).then(function () { ED.dirty = false; UI.toast('Dokumen dihapus.', 'ok'); location.hash = '#/perangkat'; }).catch(UI.galat);
  });
  if (a === 'catatan') { var tx = $('#catBaru', ED.ctx.el).value.trim(); if (!tx) return; return UI.sibuk(btn, function () { return T('dok.catatan', { id: d.id, teks: tx }).then(function (cat) { d.catatan = cat; gambarPanel(); }); }).catch(UI.galat); }
  if (a === 'sahkan' || a === 'revisi') {
    var m = UI.modal({ judul: a === 'sahkan' ? 'Sahkan Dokumen' : 'Minta Revisi', isi: '<p>' + esc(d.judul) + '</p><div class="medan"><label>Catatan untuk guru' + (a === 'revisi' ? ' (wajib)' : ' (opsional)') + '</label><textarea class="input" id="catSah" rows="4"></textarea></div>' + (a === 'sahkan' ? '<p class="sub">Tanda tangan Kepala Sekolah akan tampil pada PDF dokumen ini.</p>' : ''),
      kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn ' + (a === 'sahkan' ? 'btn-hijau' : 'btn-merah') + '" data-ok>' + (a === 'sahkan' ? 'Sahkan' : 'Kirim Permintaan Revisi') + '</button>' });
    m.el.querySelector('[data-ok]').onclick = function (ev) {
      UI.sibuk(ev.currentTarget, function () { return T('dok.sahkan', { id: d.id, aksi: a, catatan: $('#catSah', m.el).value }, { lengkap: true }).then(function (res) { m.tutup(); UI.toast(res.message, 'ok'); Data.c = {}; ED = null; Router.tampilkan({ diam: true }); }); }).catch(UI.galat);
    };
  }
}

/* ============================== JURNAL ============================== */
function pJurnal(q) { return { bulan: q.bulan || bulanIni(), guru: q.guru || '' }; }
Router.daftar('jurnal', {
  judul: 'Jurnal Mengajar', kerangka: 'tabel',
  muat: function (q) { return [['jurnal.list', pJurnal(q || {})]]; },
  render: function (ctx) {
    var q = HST.jurnal = Object.assign({}, ctx.q), p = pJurnal(q), guru = ME.peran === 'GURU';
    return Q('jurnal.list', p).then(function (rows) {
      if (ctx.basi()) return;
      var kolom = [['tanggal', 'Tanggal', 9], ['kelas', 'Kls', 4], ['jam_ke', 'Jam', 5], ['mapel', 'Mapel', 12], ['materi', 'Materi', 16], ['kegiatan', 'Kegiatan', 16], ['hsia', 'H/S/I/A', 8], ['hasil', 'Hasil', 12], ['tindak_lanjut', 'Tindak Lanjut', 12]];
      if (!guru) kolom.splice(0, 0, ['guru_nama', 'Guru', 12]);
      var data = rows.map(function (j) { return Object.assign({}, j, { tanggal: tglPendek(j.tanggal), hsia: [j.hadir, j.sakit, j.izin, j.alpa].map(function (x) { return x || 0; }).join('/') }); });
      var html = '<div class="kepala-hal"><div><h1>Jurnal Mengajar</h1><p>' + (guru ? 'Catat pelaksanaan pembelajaran harian Anda.' : 'Pantau jurnal mengajar guru (hanya baca).') + '</p></div><div class="baris">' + (guru ? '<a class="btn btn-sekunder" href="#/buat?jenis=jurnal&bulan=' + p.bulan + '">' + ic('printer') + 'Cetak Jurnal</a><button class="btn btn-primer" data-isi>' + ic('plus') + 'Isi Jurnal</button>' : '') + '</div></div>';
      html += '<div class="alat"><input class="input" type="month" data-f="bulan" value="' + esc(p.bulan) + '" aria-label="Bulan">' + (guru ? '' : '<select class="input" data-f="guru" aria-label="Guru">' + UI.opsi((BOOT.guru || []).map(function (g) { return [g.id, g.nama]; }), p.guru, 'Semua Guru') + '</select>') +
        '<div class="cari cari-tbl" style="max-width:none">' + ic('search') + '<input data-cari placeholder="Cari materi, kegiatan…"></div>' + Cetak.tombol() + '</div>';
      html += rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + kolom.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '<th>Status TL</th>' + (guru ? '<th></th>' : '') + '</tr></thead><tbody>' + data.map(function (j) {
        return '<tr>' + kolom.map(function (k) { return '<td>' + esc(j[k[0]]) + '</td>'; }).join('') + '<td>' + (j.tindak_lanjut ? (guru ? '<button class="btn btn-ghost btn-sm" data-tl="' + esc(j.id) + '" data-s="' + (j.status_tl === 'Selesai' ? '' : '1') + '">' : '') + '<span class="lencana ' + (j.status_tl === 'Selesai' ? 'l-disahkan' : 'l-draf') + '">' + (j.status_tl || 'Terbuka') + '</span>' + (guru ? '</button>' : '') : '<span class="redup">–</span>') + '</td>' +
          (guru ? '<td class="aksi"><button class="btn-ikon" data-ubah="' + esc(j.id) + '" aria-label="Ubah">' + ic('pencil', 'sm') + '</button><button class="btn-ikon" data-hapus="' + esc(j.id) + '" aria-label="Hapus">' + ic('trash-2', 'sm') + '</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' : '<div class="kartu">' + UI.kosong('notebook-pen', 'Belum ada jurnal pada bulan ini.', guru ? '<div style="margin-top:12px"><button class="btn btn-primer" data-isi>' + ic('plus') + 'Isi Jurnal Hari Ini</button></div>' : '') + '</div>';
      ctx.el.innerHTML = html;
      var ekspor = { judul: 'Jurnal Mengajar ' + (guru ? ME.nama : '') + ' — ' + SKEMA.tglIndo(p.bulan + '-01').replace(/^1 /, ''), sub: BOOT.cfg.sekolah, kolom: kolom, baris: data };
      ctx.on('click', '[data-ekspor]', function (e, t) { Cetak.jalankan(t.dataset.ekspor, ekspor, t); });
      ctx.on('change', '[data-f]', function (e, t) { var o = {}; o[t.dataset.f] = t.value; setQ(ctx, o); });
      ctx.on('input', '[data-cari]', debounce(function (e, t) { var v = t.value.toLowerCase(); $$('tbody tr', ctx.el).forEach(function (r) { r.hidden = v && r.textContent.toLowerCase().indexOf(v) < 0; }); }, 120));
      ctx.on('click', '[data-isi]', function () { formJurnal({}); });
      ctx.on('click', '[data-ubah]', function (e, t) { formJurnal(rows.filter(function (x) { return x.id === t.dataset.ubah; })[0]); });
      ctx.on('click', '[data-hapus]', function (e, t) { UI.konfirmasi('Hapus catatan jurnal ini?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) T('jurnal.hapus', { id: t.dataset.hapus }).then(function () { UI.toast('Jurnal dihapus.', 'ok'); Router.muatUlang(); }).catch(UI.galat); }); });
      ctx.on('click', '[data-tl]', function (e, t) { T('jurnal.tl', { id: t.dataset.tl, selesai: !!t.dataset.s }, { lengkap: true }).then(function (r) { UI.toast(r.message, 'ok'); Router.muatUlang(); }).catch(UI.galat); });
      if (ctx.q.isi && guru) { ctx.nanti(function () { formJurnal({}); }); history.replaceState(null, '', '#/jurnal'); }
    });
  }
});
function formJurnal(j) {
  j = j || {}; var gm = (BOOT.guruMapel || [])[0] || {};
  var m = UI.modal({ judul: j.id ? 'Ubah Jurnal' : 'Isi Jurnal Mengajar', lebar: true, isi: '<form class="form-grid" id="fJur" novalidate>' +
    '<div class="medan"><label>Tanggal</label><input type="date" name="tanggal" value="' + esc(j.tanggal || hariIni()) + '" required></div>' +
    '<div class="medan"><label>Kelas</label><select name="kelas">' + UI.opsi(rombelOpsi(j.kelas || ME.kelas || gm.kelas), j.kelas || ME.kelas || gm.kelas) + '</select></div>' +
    '<div class="medan"><label>Jam ke-</label><input name="jam_ke" value="' + esc(j.jam_ke || '') + '" placeholder="mis. 1-2"></div>' +
    '<div class="medan"><label>Mata Pelajaran</label><select name="mapel">' + UI.opsi(mapelOpsi(j.kelas || ME.kelas), j.mapel || gm.mapel) + '</select></div>' +
    '<div class="medan penuh"><label>Materi</label><input name="materi" value="' + esc(j.materi || '') + '" required></div>' +
    '<div class="medan penuh"><label>Tujuan Pembelajaran</label><textarea name="tujuan" rows="2">' + esc(j.tujuan || '') + '</textarea></div>' +
    '<div class="medan penuh"><label>Kegiatan Pembelajaran</label><textarea name="kegiatan" rows="3">' + esc(j.kegiatan || '') + '</textarea></div>' +
    '<div class="medan penuh"><label>Kehadiran Peserta Didik</label><div class="grid g4" style="gap:10px">' + [['hadir', 'Hadir'], ['sakit', 'Sakit'], ['izin', 'Izin'], ['alpa', 'Alpa']].map(function (x) { return '<div class="medan"><label style="font-weight:500">' + x[1] + '</label><input type="number" min="0" max="60" name="' + x[0] + '" value="' + esc(j[x[0]] || (x[0] === 'hadir' ? '' : 0)) + '"></div>'; }).join('') + '</div></div>' +
    '<div class="medan penuh"><label>Hasil / Catatan Pembelajaran</label><textarea name="hasil" rows="2">' + esc(j.hasil || '') + '</textarea></div>' +
    '<div class="medan penuh"><label>Tindak Lanjut</label><textarea name="tindak_lanjut" rows="2" placeholder="mis. remedial untuk 3 siswa">' + esc(j.tindak_lanjut || '') + '</textarea></div></form>',
    kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn btn-primer" data-ok>' + ic('save') + 'Simpan Jurnal</button>' });
  var f = $('#fJur', m.el), oto = {};
  /* Isi otomatis Materi, TP, dan Kegiatan dari rencana Referensi (ATP/TP + Kalender) — hanya kolom yang kosong / masih hasil otomatis. */
  function saranJurnal() {
    if (!f.tanggal.value || !f.kelas.value || !f.mapel.value) return;
    Q('jurnal.saran', { tanggal: f.tanggal.value, kelas: f.kelas.value, mapel: f.mapel.value }).then(function (s) {
      if (!s || !m.el.isConnected) return;
      ['materi', 'tujuan', 'kegiatan'].forEach(function (k) { var el = f[k]; if (s[k] && (!el.value.trim() || el.value === oto[k])) { el.value = s[k]; oto[k] = s[k]; } });
    }).catch(function () { });
  }
  f.kelas.onchange = function () { f.mapel.innerHTML = UI.opsi(mapelOpsi(f.kelas.value), f.mapel.value); saranJurnal(); };
  f.mapel.onchange = f.tanggal.onchange = saranJurnal;
  if (!j.id) saranJurnal();
  m.el.querySelector('[data-ok]').onclick = function (ev) {
    var d = UI.dataForm(f); d.id = j.id || ''; d.status_tl = j.status_tl || '';
    UI.sibuk(ev.currentTarget, function () { return T('jurnal.simpan', { row: d }, { lengkap: true }).then(function (r) { m.tutup(); UI.toast(r.message, 'ok'); if (Router.id === 'jurnal') Router.muatUlang(); }); }).catch(function (e) { UI.galatForm(f, e); UI.galat(e); });
  };
}

/* ================== KALENDER PENDIDIKAN & MINGGU EFEKTIF (format resmi Disdik) ================== */
function pMef(q) { var c = BOOT.cfg; return { tahun: q.tahun || c.tahun, semester: q.semester || c.semester || '1', hariBelajar: q.hariBelajar || String(c.hariBelajar || 5), jpMinggu: q.jpMinggu || '' }; }
function pKaldik(q) { var c = BOOT.cfg; return { tahun: q.tahun || c.tahun, hariBelajar: q.hariBelajar || String(c.hariBelajar || 5) }; }
var NAMA_HARI = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', "JUM'AT", 'SABTU'];
/** Matriks bulan ala Kaldik resmi: baris = hari (Minggu–Sabtu), kolom = pekan. */
function matriksBulan(b) {
  var awal = b.hari[0].dow, kol = Math.ceil((awal + b.hari.length) / 7), mat = NAMA_HARI.map(function () { return new Array(kol).fill(null); });
  b.hari.forEach(function (h, i) { mat[h.dow][Math.floor((awal + i) / 7)] = h; });
  return mat;
}
function warnaHari(h) { if (h.kat === 'ahad' || h.kat === 'sabtu') return SKEMA.WARNA_AKHIR_PEKAN; var k = SKEMA.KAL[h.jenis]; return k && k.warna ? k : null; }
function htmlKaldik(d) {
  return '<div class="kaldik-grid">' + d.bulan.map(function (b) {
    var mat = matriksBulan(b);
    return '<div class="kd-bulan"><div class="kd-judul">' + esc(b.nama.toUpperCase() + ' ' + b.tahun) + '</div><table class="kd"><tbody>' + mat.map(function (baris, di) {
      return '<tr><th>' + NAMA_HARI[di] + '</th>' + baris.map(function (h) {
        if (!h) return '<td></td>'; var w = warnaHari(h);
        return '<td' + (w ? ' style="background:' + w.warna + ';color:' + w.teks + '"' : '') + ' title="' + esc(h.tgl + ' ' + b.nama + ' ' + b.tahun + (h.ket.length ? ': ' + h.ket.join('; ') : '')) + '"' + (h.ket.length && !w ? ' class="info"' : '') + '>' + h.tgl + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }).join('') + '</div>';
}
function tabelAnalisis(an, ringkas) {
  var K = SKEMA.KOLOM_ANALISIS, angka = K.slice(2);
  var baris = function (b, label, tebal) { return '<tr' + (tebal ? ' class="jumlah"' : '') + '><td>' + (tebal ? '' : b.no) + '</td><td' + (tebal ? ' colspan="1"' : '') + '>' + esc(label) + '</td>' + angka.map(function (k) { return '<td class="angka">' + (b[k[0]] || b[k[0]] === 0 ? b[k[0]] : '') + '</td>'; }).join('') + '</tr>'; };
  var no = 0, body = '';
  an.forEach(function (m, si) {
    if (!m.ok) { body += '<tr><td colspan="21" class="redup">' + esc(m.peringatan) + '</td></tr>'; return; }
    m.bulan.forEach(function (b) { no++; body += baris(Object.assign({ no: no }, b), b.nama + ' ' + b.tahun); });
    body += baris(m.total, 'JUMLAH SEMESTER ' + (si === 0 && an.length > 1 || m.semester === 1 ? 'GANJIL' : 'GENAP'), true);
  });
  if (an.length > 1 && an[0].ok && an[1].ok) { var t = {}; angka.forEach(function (k) { t[k[0]] = Math.round(((an[0].total[k[0]] || 0) + (an[1].total[k[0]] || 0)) * 10) / 10; }); body += baris(t, 'JUMLAH', true); }
  return '<div class="tbl-wrap"><table class="tbl analisis"><thead><tr><th rowspan="2">No</th><th rowspan="2">Bulan</th><th rowspan="2">Jumlah Hari</th><th colspan="8" class="grup">HARI LIBUR</th><th colspan="6" class="grup">KEGIATAN KHUSUS SEKOLAH (HETB)</th><th rowspan="2">Jumlah Hari Efektif Sekolah</th><th rowspan="2">Jumlah Hari Efektif Belajar</th><th rowspan="2">Jumlah Minggu Efektif Sekolah</th><th rowspan="2">Jumlah Minggu Efektif</th></tr>' +
    '<tr><th>Sabtu</th><th>Minggu</th><th>Umum / Nasional</th><th>Puasa / Idul Fitri</th><th>Semester</th><th>Akhir Tahun Pelajaran</th><th>Khusus</th><th>Jumlah</th><th>Awal Masuk Sekolah</th><th>MPLS</th><th>Formatif / Sumatif</th><th>Pembagian Rapor</th><th>Lain-lain</th><th>Jumlah</th></tr>' +
    (ringkas ? '' : '<tr class="nomor">' + K.map(function (k, i) { return '<th>(' + (i + 1) + ')</th>'; }).join('') + '</tr>') + '</thead><tbody>' + body + '</tbody></table></div>';
}
Router.daftar('minggu-efektif', {
  judul: 'Kalender Pendidikan & Minggu Efektif', kerangka: 'tabel',
  muat: function (q) { q = q || {}; return q.tab === 'analisis' ? [['mef.hitung', pMef(q)]] : [['mef.kaldik', pKaldik(q)]]; },
  render: function (ctx) {
    var q = HST['minggu-efektif'] = Object.assign({}, ctx.q), tab = q.tab === 'analisis' ? 'analisis' : 'kalender', c = BOOT.cfg;
    var kepala = '<div class="kepala-hal"><div><h1>Kalender Pendidikan & Minggu Efektif</h1><p>Format resmi Kalender Pendidikan Dinas Pendidikan — dihitung otomatis dari data Kalender yang diisi Admin.</p></div>' + (ME.peran === 'ADMIN' ? '<a class="btn btn-sekunder" href="#/referensi?tab=kal">' + ic('pencil') + 'Kelola / Impor Kaldik</a>' : '') + '</div>' +
      '<div class="tabs"><button data-tab="kalender" class="' + (tab === 'kalender' ? 'aktif' : '') + '">' + ic('calendar-days', 'sm') + 'Kalender Pendidikan</button><button data-tab="analisis" class="' + (tab === 'analisis' ? 'aktif' : '') + '">' + ic('table', 'sm') + 'Analisis Minggu Efektif</button></div>';
    var pasang = function () {
      ctx.on('click', '[data-tab]', function (e, t) { setQ(ctx, { tab: t.dataset.tab === 'kalender' ? '' : t.dataset.tab }); });
      ctx.on('change', '[data-f]', function (e, t) { var o = {}; o[t.dataset.f] = t.value; setQ(ctx, o); });
      ctx.on('click', '[data-sem]', function (e, t) { setQ(ctx, { semester: t.dataset.sem }); });
    };
    if (tab === 'kalender') {
      var pk = pKaldik(q);
      return Q('mef.kaldik', pk).then(function (d) {
        if (ctx.basi()) return;
        var html = kepala + '<div class="alat"><select class="input" data-f="tahun" aria-label="Tahun pelajaran">' + UI.opsi(tahunOpsi(), pk.tahun) + '</select><select class="input" data-f="hariBelajar" aria-label="Hari belajar">' + UI.opsi([['5', '5 hari/minggu'], ['6', '6 hari/minggu']], pk.hariBelajar) + '</select>' +
          (d.ok ? '<button class="btn btn-kuning btn-sm" data-cetak>' + ic('printer', 'sm') + 'Cetak PDF (format resmi)</button><button class="btn btn-sekunder btn-sm" data-xls>' + ic('file-spreadsheet', 'sm') + 'Ekspor Excel</button>' : '') + '</div>';
        if (!d.ok) { ctx.el.innerHTML = html + '<div class="peringatan">' + ic('triangle-alert') + '<p>' + esc(d.peringatan) + (ME.peran === 'ADMIN' ? ' <a href="#/referensi?tab=kal">Impor Kaldik resmi</a>' : ' Hubungi Admin.') + '</p></div>'; pasang(); return; }
        html += '<div class="kartu kaldik-kartu"><div class="kd-kepala"><b>KALENDER PENDIDIKAN</b><span>' + esc(String(c.sekolah || '').toUpperCase()) + (c.kabupaten ? ' • ' + esc(c.kabupaten.toUpperCase()) : '') + '</span><span>TAHUN PELAJARAN ' + esc(d.tahun) + '</span></div>' + htmlKaldik(d) +
          '<div class="legenda-kal" style="margin-top:14px">' + legendaKal() + '</div></div>';
        var an = d.analisis, bl = [].concat(an[0].bulan || [], an[1].bulan || []);
        html += '<div class="grid g-7-5" style="margin-top:16px"><div class="kartu"><div class="kartu-h"><h3>Rincian Kalender Pendidikan</h3><span class="sub">' + d.rincian.length + ' kegiatan</span></div><div class="tbl-wrap" style="max-height:520px"><table class="tbl"><thead><tr><th>No</th><th>Tgl, Bulan, dan Thn</th><th>Uraian Kegiatan</th><th>Kategori</th></tr></thead><tbody>' +
          d.rincian.map(function (r) { return '<tr><td>' + r.no + '</td><td style="white-space:nowrap">' + esc(r.tanggal) + '</td><td>' + esc(r.uraian) + '</td><td>' + chipKal(r.kode) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
          '<div class="kartu"><div class="kartu-h"><h3>Minggu Efektif</h3><a href="#/minggu-efektif?tab=analisis" style="font-weight:600">Analisis lengkap</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th class="angka">Hari Efektif Belajar</th><th class="angka">Minggu Efektif</th></tr></thead><tbody>' +
          bl.map(function (b) { return '<tr><td>' + esc(b.nama + ' ' + b.tahun) + '</td><td class="angka">' + b.hari + '</td><td class="angka">' + b.efektif + '</td></tr>'; }).join('') +
          [0, 1].map(function (i) { return an[i].ok ? '<tr class="jumlah"><td>Jumlah Semester ' + (i ? 'Genap' : 'Ganjil') + '</td><td class="angka">' + an[i].total.hari + '</td><td class="angka">' + an[i].total.efektif + '</td></tr>' : ''; }).join('') +
          (an[0].ok && an[1].ok ? '<tr class="jumlah"><td>TOTAL</td><td class="angka">' + (an[0].total.hari + an[1].total.hari) + '</td><td class="angka">' + Math.round((an[0].total.hari + an[1].total.hari) / d.hariBelajar * 10) / 10 + '</td></tr>' : '') + '</tbody></table></div></div></div>';
        ctx.el.innerHTML = html; pasang();
        ctx.on('click', '[data-cetak]', function (e, t) { t.dataset.sibuk = 'Membuat PDF…'; UI.sibuk(t, function () { return Cetak.pdfKaldik(d); }).catch(UI.galat); });
        ctx.on('click', '[data-xls]', function (e, t) { UI.sibuk(t, function () { return Cetak.excelKaldik(d); }).catch(UI.galat); });
      });
    }
    var p = pMef(q);
    return Q('mef.hitung', p).then(function (m) {
      if (ctx.basi()) return;
      var t = m.total;
      var html = kepala + '<div class="alat"><select class="input" data-f="tahun" aria-label="Tahun pelajaran">' + UI.opsi(tahunOpsi(), p.tahun) + '</select><div class="seg"><button data-sem="1" class="' + (p.semester === '1' ? 'aktif' : '') + '">Ganjil</button><button data-sem="2" class="' + (p.semester === '2' ? 'aktif' : '') + '">Genap</button></div>' +
        '<select class="input" data-f="hariBelajar" aria-label="Hari belajar">' + UI.opsi([['5', '5 hari/minggu'], ['6', '6 hari/minggu']], p.hariBelajar) + '</select><input class="input" type="number" min="0" max="20" data-f="jpMinggu" value="' + esc(p.jpMinggu) + '" placeholder="JP/minggu" style="width:120px" aria-label="JP per minggu">' +
        (m.ok ? Cetak.tombol() : '') + (bolehBuat() && m.ok ? '<a class="btn btn-primer btn-sm" href="#/buat?jenis=mef&semester=' + p.semester + '">' + ic('save', 'sm') + 'Simpan sebagai Dokumen</a>' : '') + '</div>';
      if (!m.ok) { ctx.el.innerHTML = html + '<div class="peringatan">' + ic('triangle-alert') + '<p>' + esc(m.peringatan) + (ME.peran === 'ADMIN' ? ' <a href="#/referensi?tab=kal">Isi Kalender Pendidikan</a>' : ' Hubungi Admin.') + '</p></div>'; pasang(); return; }
      html += '<div class="grid g4" style="margin-bottom:16px">' + [['Hari Efektif Sekolah', t.sekolah, 'calendar-days', 'var(--primer)'], ['Hari Efektif Belajar', t.hari, 'calendar-check', '#1E9E63'], ['Minggu Efektif', t.efektif, 'calendar-range', 'var(--oranye)'], ['JP Efektif', t.jp || '–', 'clock-3', 'var(--ungu)']].map(function (s) { return '<div class="kartu stat"><div><div class="lbl">' + s[0] + '</div><div class="angka">' + s[1] + '</div></div><span class="ikon" style="color:' + s[3] + ';background:var(--kartu-2)">' + ic(s[2]) + '</span></div>'; }).join('') + '</div>';
      html += '<div class="kartu"><div class="kartu-h"><div><h3>Perincian Jumlah Minggu dan Hari Efektif — ' + esc(semesterNama(p.semester)) + '</h3><p class="sub">Format Analisis Kalender Pendidikan resmi • Tahun Pelajaran ' + esc(p.tahun) + '</p></div></div>' + tabelAnalisis([m]) +
        '<ul class="sub" style="margin:12px 0 0;padding-left:18px">' + SKEMA.susunMef(m, []).aturan.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      ctx.el.innerHTML = html; pasang();
      var kolom = SKEMA.KOLOM_ANALISIS, data = SKEMA.susunMef(m, []).rincian;
      ctx.on('click', '[data-ekspor]', function (e, tb) { Cetak.jalankan(tb.dataset.ekspor, { judul: 'Analisis Minggu Efektif ' + semesterNama(p.semester) + ' ' + p.tahun, sub: BOOT.cfg.sekolah, kolom: kolom, baris: data, ukuran: 7 }, tb); });
    });
  }
});

/* ============================== LAPORAN ============================== */
function pLap(q) { var c = BOOT.cfg; return { tahun: q.tahun || c.tahun, semester: q.semester || c.semester || '1' }; }
Router.daftar('laporan', {
  judul: 'Laporan', kerangka: 'tabel',
  muat: function (q) { q = q || {}; var p = pLap(q); return q.tab === 'kelengkapan' ? [['lap.kelengkapan', p]] : [['lap.jurnal', Object.assign({ bulan: q.bulan || '' }, p)]]; },
  render: function (ctx) {
    var q = HST.laporan = Object.assign({}, ctx.q), tab = q.tab === 'kelengkapan' ? 'kelengkapan' : 'jurnal', p = pLap(q), pj = Object.assign({ bulan: q.bulan || '' }, p);
    return (tab === 'jurnal' ? Q('lap.jurnal', pj) : Q('lap.kelengkapan', p)).then(function (rows) {
      if (ctx.basi()) return;
      var html = '<div class="kepala-hal"><div><h1>Laporan</h1><p>Rekap jurnal dan kelengkapan perangkat ' + esc(semesterNama(p.semester).toLowerCase()) + ' ' + esc(p.tahun) + '.</p></div></div>';
      html += '<div class="tabs"><button data-tab="jurnal" class="' + (tab === 'jurnal' ? 'aktif' : '') + '">' + ic('notebook-pen', 'sm') + 'Rekap Jurnal per Guru</button><button data-tab="kelengkapan" class="' + (tab === 'kelengkapan' ? 'aktif' : '') + '">' + ic('table', 'sm') + 'Kelengkapan Perangkat per Kelas</button></div>';
      html += '<div class="alat"><select class="input" data-f="tahun" aria-label="Tahun">' + UI.opsi(tahunOpsi(), p.tahun) + '</select><select class="input" data-f="semester" aria-label="Semester">' + UI.opsi([['1', 'Semester Ganjil'], ['2', 'Semester Genap']], p.semester) + '</select>' +
        (tab === 'jurnal' ? '<input class="input" type="month" data-f="bulan" value="' + esc(q.bulan || '') + '" aria-label="Bulan (opsional)">' : '') + '<div class="cari cari-tbl" style="max-width:none">' + ic('search') + '<input data-cari placeholder="Cari…"></div>' + Cetak.tombol() + '</div>';
      var kolom, data;
      if (tab === 'jurnal') {
        kolom = [['guru', 'Guru', 26], ['kelas', 'Kelas', 8], ['pertemuan', 'Pertemuan Terisi', 14], ['hariTxt', 'Hari Terisi / Target', 16], ['persenTxt', 'Keterisian', 12], ['kehadiranTxt', 'Rata-rata Kehadiran Siswa', 14], ['tlTerbuka', 'Tindak Lanjut Terbuka', 10]];
        data = rows.map(function (r) { return Object.assign({}, r, { hariTxt: r.hari + ' / ' + (r.target || '–'), persenTxt: r.persenTerisi == null ? '–' : r.persenTerisi + '%', kehadiranTxt: r.kehadiran == null ? '–' : r.kehadiran + '%' }); });
        html += data.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + kolom.map(function (k, i) { return '<th' + (i > 1 ? ' class="angka"' : '') + '>' + k[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + data.map(function (r) { return '<tr>' + kolom.map(function (k, i) { return '<td' + (i > 1 ? ' class="angka"' : '') + '>' + (k[0] === 'tlTerbuka' && r.tlTerbuka ? '<span class="lencana l-draf">' + r.tlTerbuka + '</span>' : esc(r[k[0]])) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<div class="kartu">' + UI.kosong('users', 'Belum ada guru terdaftar.') + '</div>';
      } else {
        kolom = [['kelas', 'Kelas', 7], ['guru', 'Guru', 17]].concat(SKEMA.URUTAN.map(function (j) { return [j, SKEMA.JENIS[j].nama, 8]; })).concat([['persenTxt', 'Lengkap', 8]]);
        data = rows.map(function (r) { var o = { kelas: 'Kelas ' + SKEMA.romawi(r.kelas), guru: r.guru || '-', persenTxt: r.persen + '%' }; SKEMA.URUTAN.forEach(function (j) { o[j] = r.jenis[j]; }); return o; });
        html += '<div class="tbl-wrap"><table class="tbl matriks"><thead><tr>' + kolom.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + data.map(function (r) { return '<tr><td><b>' + esc(r.kelas) + '</b></td><td>' + esc(r.guru) + '</td>' + SKEMA.URUTAN.map(function (j) { return '<td class="st">' + lencanaStatus(r[j].toLowerCase()) + '</td>'; }).join('') + '<td class="angka"><b>' + r.persenTxt + '</b></td></tr>'; }).join('') + '</tbody></table></div><p class="sub" style="margin-top:10px">Status terbaik per kelas untuk tiap jenis dokumen. "Lengkap" = jenis berstatus Final/Disahkan dari 8 jenis.</p>';
      }
      ctx.el.innerHTML = html;
      var judul = tab === 'jurnal' ? 'Rekap Jurnal Mengajar per Guru' : 'Rekap Kelengkapan Perangkat per Kelas';
      ctx.on('click', '[data-tab]', function (e, t) { setQ(ctx, { tab: t.dataset.tab }); });
      ctx.on('change', '[data-f]', function (e, t) { var o = {}; o[t.dataset.f] = t.value; setQ(ctx, o); });
      ctx.on('input', '[data-cari]', debounce(function (e, t) { var v = t.value.toLowerCase(); $$('tbody tr', ctx.el).forEach(function (r) { r.hidden = v && r.textContent.toLowerCase().indexOf(v) < 0; }); }, 120));
      ctx.on('click', '[data-ekspor]', function (e, t) { var v = ($('[data-cari]', ctx.el).value || '').toLowerCase(); Cetak.jalankan(t.dataset.ekspor, { judul: judul, sub: semesterNama(p.semester) + ' • Tahun Pelajaran ' + p.tahun + (q.bulan ? ' • ' + q.bulan : ''), kolom: kolom, baris: data.filter(function (r) { return !v || JSON.stringify(r).toLowerCase().indexOf(v) > -1; }) }, t); });
    });
  }
});

/* ============================ REFERENSI (Admin) ============================ */
var REF_DEF = {
  cp: { judul: 'Capaian Pembelajaran', kolom: [['kurikulum', 'Kurikulum'], ['fase', 'Fase'], ['mapel', 'Mata Pelajaran'], ['elemen', 'Elemen'], ['cp', 'Capaian Pembelajaran']], contoh: [['Mendalam', 'B', 'Matematika', 'Bilangan', 'Peserta didik dapat …']] },
  tp: { judul: 'ATP / Tujuan Pembelajaran', kolom: [['kurikulum', 'Kurikulum'], ['fase', 'Fase'], ['kelas', 'Kelas'], ['semester', 'Semester'], ['mapel', 'Mata Pelajaran'], ['elemen', 'Elemen'], ['tp', 'Tujuan Pembelajaran'], ['materi', 'Materi'], ['urutan', 'Urutan'], ['jp', 'JP']], contoh: [['Mendalam', 'B', '4', '1', 'Matematika', 'Bilangan', 'Peserta didik mampu …', 'Pecahan', '1', '8']] },
  kal: { judul: 'Kalender Pendidikan', kolom: [['mulai', 'Tanggal Mulai'], ['selesai', 'Tanggal Selesai'], ['jenis', 'Kategori'], ['keterangan', 'Uraian Kegiatan']], contoh: [['2026-07-13', '2026-07-13', 'awal masuk', 'Hari Pertama Masuk Sekolah'], ['2026-07-13', '2026-07-17', 'mpls', 'Masa Pengenalan Lingkungan Sekolah'], ['2026-08-17', '2026-08-17', 'libur nasional', 'HUT Kemerdekaan RI']] },
  gm: { judul: 'Pembagian Guru–Mapel', kolom: [['guru_id', 'Guru'], ['kelas', 'Kelas'], ['mapel', 'Mata Pelajaran'], ['jp_minggu', 'JP/Minggu'], ['semester', 'Semester']], contoh: [] }
};
Router.daftar('referensi', {
  judul: 'Referensi CP/ATP & Kalender', kerangka: 'tabel', peran: ['ADMIN'],
  muat: function (q) { var t = (q && q.tab) || 'cp'; return [['ref.list', { tabel: t }]].concat(t === 'gm' ? [['user.list', {}]] : []); },
  render: function (ctx) {
    var tab = REF_DEF[ctx.q.tab] ? ctx.q.tab : 'cp', D = REF_DEF[tab];
    return Promise.all([Q('ref.list', { tabel: tab }), tab === 'gm' ? Q('user.list', {}) : Promise.resolve([])]).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], users = h[1], namaGuru = {}; users.forEach(function (u) { namaGuru[u.id] = u.nama; });
      var tampil = function (r, k) { if (k === 'guru_id') return namaGuru[r.guru_id] || r.guru_id; if (k === 'mulai' || k === 'selesai') return tglPendek(r[k]); if (k === 'jenis') return (SKEMA.KAL[SKEMA.jenisKal(r.jenis)] || {}).label || r.jenis; return r[k]; };
      var html = '<div class="kepala-hal"><div><h1>Referensi Resmi</h1><p>Sumber CP, ATP/TP, dan Kalender Pendidikan. CP & TP dapat disusun Penyedia AI sesuai regulasi Kemendikdasmen, lalu diperiksa Admin.</p></div></div>';
      html += '<div class="tabs">' + Object.keys(REF_DEF).map(function (k) { return '<button data-tab="' + k + '" class="' + (k === tab ? 'aktif' : '') + '">' + REF_DEF[k].judul + '</button>'; }).join('') + '</div>';
      html += '<div class="alat"><div class="cari cari-tbl" style="max-width:none">' + ic('search') + '<input data-cari placeholder="Cari ' + esc(D.judul.toLowerCase()) + '…"></div><button class="btn btn-primer btn-sm" data-tambah>' + ic('plus', 'sm') + 'Tambah</button>' +
        (tab === 'cp' || tab === 'tp' ? '<button class="btn btn-kuning btn-sm" data-ai-gen>' + ic('wand-sparkles', 'sm') + 'Generate ' + (tab === 'cp' ? 'CP' : 'ATP/TP') + ' dengan AI</button>' : '') +
        (tab === 'kal' ? '<button class="btn btn-kuning btn-sm" data-kaldik>' + ic('file-spreadsheet', 'sm') + 'Impor Kaldik Resmi (.xlsx)</button><a class="btn btn-sekunder btn-sm" href="#/minggu-efektif?tab=kalender">' + ic('calendar-days', 'sm') + 'Lihat Format Resmi</a>' : '') +
        (tab !== 'gm' ? '<button class="btn btn-sekunder btn-sm" data-impor>' + ic('upload', 'sm') + 'Impor Excel / Tempel</button><button class="btn btn-sekunder btn-sm" data-templat>' + ic('download', 'sm') + 'Templat</button>' : '') +
        (rows.length ? '<button class="btn btn-merah btn-sm" data-hapus-semua>' + ic('trash-2', 'sm') + 'Hapus Semua</button>' : '') + '</div>';
      if (tab === 'kal') html += '<div class="peringatan info" style="margin-bottom:12px">' + ic('info') + '<div><p>Kategori mengikuti legenda <b>Kalender Pendidikan resmi Dinas Pendidikan</b>. Unggah berkas Kaldik Disdik (.xlsx) dengan tombol <b>Impor Kaldik Resmi</b>; tanggal pada Rincian Kalender terbaca otomatis.</p><div class="legenda-kal" style="margin-top:8px">' + legendaKal() + '</div></div></div>';
      if (tab === 'cp' || tab === 'tp') html += '<div class="peringatan info" style="margin-bottom:12px">' + ic('shield-check') + '<p>Acuan AI: <b>Kurikulum Mendalam</b> — Keputusan Kepala BSKAP No. 046/H/KR/2025 (PABP: Kep. Kepala BKPDM No. 020/2026) & Permendikdasmen No. 13/2025; <b>Kurikulum Merdeka</b> — Keputusan Kepala BSKAP No. 032/H/KR/2024. Baris bertanda <span class="lencana l-ai">AI</span> sebaiknya dicocokkan dengan dokumen resmi.</p></div>';
      var adaSumber = tab === 'cp' || tab === 'tp';
      html += rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + D.kolom.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + (adaSumber ? '<th>Sumber</th>' : '') + '<th></th></tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + D.kolom.map(function (k) { return '<td' + (k[0] === 'cp' || k[0] === 'tp' ? ' style="min-width:280px"' : '') + '>' + (k[0] === 'jenis' ? chipKal(r.jenis) : esc(tampil(r, k[0]))) + '</td>'; }).join('') + (adaSumber ? '<td>' + (r.sumber === 'AI' ? '<span class="lencana l-ai">AI</span>' : '<span class="lencana l-belum">' + esc(r.sumber || 'Manual') + '</span>') + '</td>' : '') + '<td class="aksi"><button class="btn-ikon" data-ubah="' + esc(r.id) + '" aria-label="Ubah">' + ic('pencil', 'sm') + '</button><button class="btn-ikon" data-hapus="' + esc(r.id) + '" aria-label="Hapus">' + ic('trash-2', 'sm') + '</button></td></tr>'; }).join('') + '</tbody></table></div><p class="sub" style="margin-top:8px">' + rows.length + ' baris</p>' : '<div class="kartu">' + UI.kosong('book-marked', 'Belum ada data ' + D.judul + '.') + '</div>';
      ctx.el.innerHTML = html;
      ctx.on('click', '[data-tab]', function (e, t) { location.hash = '#/referensi?tab=' + t.dataset.tab; });
      ctx.on('input', '[data-cari]', debounce(function (e, t) { var v = t.value.toLowerCase(); $$('tbody tr', ctx.el).forEach(function (r) { r.hidden = v && r.textContent.toLowerCase().indexOf(v) < 0; }); }, 120));
      ctx.on('click', '[data-tambah]', function () { formRef(tab, {}, users); });
      ctx.on('click', '[data-ubah]', function (e, t) { formRef(tab, rows.filter(function (x) { return x.id === t.dataset.ubah; })[0], users); });
      ctx.on('click', '[data-hapus]', function (e, t) { UI.konfirmasi('Hapus baris referensi ini?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) T('ref.hapus', { tabel: tab, ids: [t.dataset.hapus] }).then(function () { UI.toast('Dihapus.', 'ok'); Router.muatUlang(); }).catch(UI.galat); }); });
      ctx.on('click', '[data-hapus-semua]', function () {
        UI.konfirmasi('Hapus <b>semua ' + rows.length + ' baris</b> pada <b>' + esc(D.judul) + '</b>?<br><br>Tindakan ini tidak dapat dibatalkan. Tab referensi lain tidak ikut terhapus.', { judul: 'Hapus Semua', bahaya: true, ok: 'Ya, Hapus Semua' }).then(function (y) {
          if (y) T('ref.hapus', { tabel: tab, semua: true }).then(function (r) { UI.toast(((r && r.n) || 0) + ' baris ' + D.judul + ' dihapus.', 'ok'); Router.muatUlang(); }).catch(UI.galat);
        });
      });
      ctx.on('click', '[data-templat]', function (e, t) { UI.sibuk(t, function () { return Cetak.excelTemplat('Templat ' + D.judul, D.kolom.map(function (k) { return k[0]; }), D.contoh); }).catch(UI.galat); });
      ctx.on('click', '[data-impor]', function () { imporRef(tab); });
      ctx.on('click', '[data-ai-gen]', function () { aiGenRef(tab); });
      ctx.on('click', '[data-kaldik]', function () { imporKaldik(); });
    });
  }
});
function formRef(tab, r, users) {
  var D = REF_DEF[tab]; r = r || {};
  var medan = D.kolom.map(function (k) {
    var v = r[k[0]] == null ? '' : r[k[0]], n = k[0];
    if (n === 'kurikulum') return '<div class="medan"><label>Kurikulum</label><select name="kurikulum">' + UI.opsi([['Mendalam', 'Kurikulum Mendalam'], ['Merdeka', 'Kurikulum Merdeka']], v || BOOT.cfg.kurikulum) + '</select></div>';
    if (n === 'fase') return '<div class="medan"><label>Fase</label><select name="fase">' + UI.opsi(['A', 'B', 'C'], v) + '</select></div>';
    if (n === 'kelas') return tab === 'tp' ? '<div class="medan"><label>Kelas / tingkat (kosong = semua kelas di fase)</label><select name="kelas">' + UI.opsi(['1', '2', '3', '4', '5', '6'], SKEMA.tingkat(v) || '', 'Semua kelas di fase') + '</select><span class="petunjuk">TP berlaku untuk semua rombel (mis. 4A, 4B, 4C).</span></div>'
      : '<div class="medan"><label>Kelas (rombel)</label><select name="kelas">' + UI.opsi(rombelOpsi(v), v) + '</select></div>';
    if (n === 'semester') return '<div class="medan"><label>Semester</label><select name="semester">' + UI.opsi([['1', '1 (Ganjil)'], ['2', '2 (Genap)']], v, 'Otomatis / keduanya') + '</select></div>';
    if (n === 'mapel') return '<div class="medan"><label>Mata Pelajaran</label><input name="mapel" list="dlMapel" value="' + esc(v) + '"><datalist id="dlMapel">' + SKEMA.MAPEL.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist></div>';
    if (n === 'jenis') return '<div class="medan"><label>Kategori</label><select name="jenis">' + UI.opsi(SKEMA.JENIS_KAL.map(function (j) { return [j, SKEMA.KAL[j].label]; }), SKEMA.jenisKal(v)) + '</select></div>';
    if (n === 'mulai' || n === 'selesai') return '<div class="medan"><label>' + k[1] + '</label><input type="date" name="' + n + '" value="' + esc(v) + '"></div>';
    if (n === 'guru_id') return '<div class="medan"><label>Guru</label><select name="guru_id">' + UI.opsi(users.filter(function (u) { return u.peran === 'GURU'; }).map(function (u) { return [u.id, u.nama + (u.kelas ? ' (Kelas ' + u.kelas + ')' : '')]; }), v) + '</select></div>';
    if (n === 'cp' || n === 'tp' || n === 'keterangan') return '<div class="medan penuh"><label>' + k[1] + '</label><textarea name="' + n + '" rows="' + (n === 'keterangan' ? 2 : 4) + '">' + esc(v) + '</textarea></div>';
    return '<div class="medan"><label>' + k[1] + '</label><input name="' + n + '" value="' + esc(v) + '"' + (n === 'jp' || n === 'urutan' || n === 'jp_minggu' ? ' type="number" min="0"' : '') + '></div>';
  }).join('');
  var m = UI.modal({ judul: (r.id ? 'Ubah ' : 'Tambah ') + D.judul, lebar: true, isi: '<form class="form-grid" id="fRef">' + medan + '</form>', kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn btn-primer" data-ok>' + ic('save') + 'Simpan</button>' });
  m.el.querySelector('[data-ok]').onclick = function (ev) {
    var d = UI.dataForm($('#fRef', m.el)); if (r.id) d.id = r.id;
    UI.sibuk(ev.currentTarget, function () { return T('ref.simpan', { tabel: tab, rows: [d] }, { lengkap: true }).then(function (res) { m.tutup(); UI.toast(res.message, 'ok'); Router.muatUlang(); }); }).catch(UI.galat);
  };
}
function chipKal(j) { var k = SKEMA.KAL[SKEMA.jenisKal(j)]; return k ? '<span class="chip-kal" style="' + (k.warna ? '--w:' + k.warna : '') + '"><i></i>' + esc(k.label) + '</span>' : esc(j); }
function legendaKal() {
  return '<span class="chip-kal" style="--w:' + SKEMA.WARNA_AKHIR_PEKAN.warna + '"><i></i>' + SKEMA.WARNA_AKHIR_PEKAN.label + '</span>' + SKEMA.JENIS_KAL.filter(function (j) { return SKEMA.KAL[j].warna; }).map(chipKal).join('');
}
/** Admin: AI menyusun draf CP atau ATP/TP → ditinjau & disunting → disimpan ke referensi. */
function aiGenRef(tab) {
  var cp = tab === 'cp', c = BOOT.cfg, draf = [], meta = {};
  if (!BOOT.aiAktif) return UI.toast('Penyedia AI belum aktif. Pasang kunci API di Pengaturan → Penyedia AI.', 'warn');
  var m = UI.modal({ judul: 'Generate ' + (cp ? 'Capaian Pembelajaran' : 'ATP / Tujuan Pembelajaran') + ' dengan AI', lebar: true,
    isi: '<form class="form-grid" id="fGen"><div class="medan"><label>Kurikulum</label><select name="kurikulum">' + UI.opsi([['Mendalam', 'Kurikulum Mendalam'], ['Merdeka', 'Kurikulum Merdeka']], c.kurikulum) + '</select></div>' +
      (cp ? '<div class="medan"><label>Fase</label><select name="fase">' + UI.opsi([['A', 'Fase A (kelas 1–2)'], ['B', 'Fase B (kelas 3–4)'], ['C', 'Fase C (kelas 5–6)']], 'A') + '</select></div>'
        : '<div class="medan"><label>Kelas (tingkat)</label><select name="kelas">' + UI.opsi(['1', '2', '3', '4', '5', '6'].map(function (k) { return [k, 'Kelas ' + SKEMA.romawi(k) + ' (Fase ' + SKEMA.fase(k) + ')']; }), '1') + '</select></div><div class="medan"><label>JP per minggu (opsional)</label><input name="jpMinggu" type="number" min="1" max="20" placeholder="target JP setahun = JP × 36"></div>') +
      '<div class="medan penuh"><label>Mata Pelajaran</label><input name="mapel" list="dlMapelGen" placeholder="Pilih / ketik"><datalist id="dlMapelGen">' + SKEMA.MAPEL.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div></form>' +
      '<div id="genHasil"></div>',
    kaki: '<button class="btn btn-sekunder" data-tutup>Tutup</button><button class="btn btn-kuning" data-gen>' + ic('wand-sparkles') + 'Generate</button><button class="btn btn-primer" data-simpan disabled>' + ic('save') + 'Simpan ke Referensi</button>' });
  var f = $('#fGen', m.el), hasil = $('#genHasil', m.el), bSimpan = m.el.querySelector('[data-simpan]');
  function gambar() {
    hasil.innerHTML = draf.length ? '<div class="baris" style="justify-content:space-between;margin:6px 0"><b>' + draf.length + (cp ? ' elemen CP' : ' TP') + ' — periksa & sunting sebelum disimpan</b><span class="lencana l-ai">Draf AI</span></div><div class="tbl-wrap" style="max-height:46vh"><table class="tbl"><thead><tr>' +
      (cp ? '<th>Elemen</th><th>Capaian Pembelajaran</th>' : '<th>Smt</th><th>Elemen</th><th>Tujuan Pembelajaran</th><th>Materi</th><th>JP</th>') + '<th></th></tr></thead><tbody>' +
      draf.map(function (r, i) { return '<tr data-i="' + i + '">' + (cp ? '<td style="min-width:150px"><input class="input" data-k="elemen" value="' + esc(r.elemen) + '"></td><td style="min-width:360px"><textarea class="input" rows="4" data-k="cp">' + esc(r.cp) + '</textarea></td>'
        : '<td><select class="input" data-k="semester">' + UI.opsi(['1', '2'], r.semester) + '</select></td><td style="min-width:130px"><input class="input" data-k="elemen" value="' + esc(r.elemen) + '"></td><td style="min-width:300px"><textarea class="input" rows="3" data-k="tp">' + esc(r.tp) + '</textarea></td><td style="min-width:140px"><input class="input" data-k="materi" value="' + esc(r.materi) + '"></td><td style="width:80px"><input class="input" type="number" min="1" data-k="jp" value="' + esc(r.jp) + '"></td>') +
        '<td><button type="button" class="btn-ikon" data-buang="' + i + '" aria-label="Hapus baris">' + ic('trash-2', 'sm') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' +
      (cp ? '' : '<p class="sub">Total ' + draf.reduce(function (a, r) { return a + (Number(r.jp) || 0); }, 0) + ' JP setahun.</p>') +
      '<label class="baris" style="font-size:14px;margin-top:8px"><input type="checkbox" id="genGanti" checked> Ganti ' + (cp ? 'CP' : 'TP') + ' yang sudah ada untuk ' + esc(meta.kurikulum) + ' • ' + esc(cp ? 'Fase ' + meta.fase : 'Kelas ' + meta.kelas) + ' • ' + esc(meta.mapel) + '</label>' : '';
    bSimpan.disabled = !draf.length;
  }
  function bacaDraf() { $$('tr[data-i]', hasil).forEach(function (tr) { var r = draf[+tr.dataset.i]; $$('[data-k]', tr).forEach(function (x) { r[x.dataset.k] = x.value; }); }); }
  hasil.addEventListener('click', function (e) { var b = e.target.closest('[data-buang]'); if (!b) return; bacaDraf(); draf.splice(+b.dataset.buang, 1); gambar(); });
  m.el.querySelector('[data-gen]').onclick = function (ev) {
    var d = UI.dataForm(f); if (!d.mapel.trim()) return UI.toast('Isi mata pelajaran.', 'warn');
    meta = d; ev.currentTarget.dataset.sibuk = 'AI menyusun…';
    UI.sibuk(ev.currentTarget, function () { return T(cp ? 'ai.cp' : 'ai.tp', d, { batasMs: 240000, lengkap: true }).then(function (r) { draf = r.data.rows; meta.fase = cp ? d.fase : SKEMA.fase(d.kelas); gambar(); UI.toast(r.message + ' (' + r.data.penyedia + ')', 'ok'); }); }).catch(UI.galat);
  };
  bSimpan.onclick = function (ev) {
    bacaDraf(); var ganti = $('#genGanti', m.el).checked, hf = cp ? { kurikulum: meta.kurikulum, fase: meta.fase, mapel: meta.mapel } : { kurikulum: meta.kurikulum, mapel: meta.mapel, kelas: meta.kelas };
    var rows = draf.map(function (r, i) { return Object.assign({}, r, { urutan: cp ? undefined : i + 1, sumber: 'AI' }); });
    UI.sibuk(ev.currentTarget, function () { return T('ref.simpan', { tabel: tab, rows: rows, hapusFilter: ganti ? hf : null }, { lengkap: true }).then(function (r) { m.tutup(); UI.toast(r.message, 'ok'); Router.muatUlang(); }); }).catch(UI.galat);
  };
}
/** Impor berkas Kaldik resmi Disdik (.xlsx): Rincian Kalender Pendidikan → kategori resmi, dicek silang dengan sheet Analisis. */
function imporKaldik() {
  var rows = [], tahun = BOOT.cfg.tahun, analisis = {}, info = '';
  var opsiJenis = SKEMA.JENIS_KAL.filter(function (j) { return j !== 'hari efektif'; }).map(function (j) { return [j, SKEMA.KAL[j].label]; });
  var m = UI.modal({ judul: 'Impor Kalender Pendidikan Resmi', lebar: true,
    isi: '<p class="sub">Unggah berkas Kaldik dari Dinas Pendidikan (format seperti <i>Kaldik_Disdik_TA_2026-2027.xlsx</i>). Tabel <b>Rincian Kalender Pendidikan</b> dibaca otomatis dan dicek silang dengan sheet <b>Analisis Kalender Pendidikan</b>. Periksa kategori dan tanggal sebelum menyimpan.</p>' +
      '<div class="unggah"><input type="file" accept=".xlsx,.xls" id="fKaldik"></div><div id="kdHasil"></div>',
    kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn btn-primer" data-ok disabled>' + ic('upload') + 'Simpan Kalender</button>' });
  var hasil = $('#kdHasil', m.el), ok = m.el.querySelector('[data-ok]');
  function barisHtml(r, i) {
    return '<tr data-i="' + i + '"' + (r.mulai ? '' : ' style="background:var(--merah-lembut)"') + '><td><input type="checkbox" data-k="pakai"' + (r.pakai ? ' checked' : '') + ' aria-label="Pakai baris"></td><td style="min-width:140px">' + esc(r.asli || '(ditambahkan)') + (r.catatan ? '<br><small style="color:var(--oranye)">' + esc(r.catatan) + '</small>' : '') + '</td>' +
      '<td><input class="input" type="date" data-k="mulai" value="' + esc(r.mulai) + '"></td><td><input class="input" type="date" data-k="selesai" value="' + esc(r.selesai) + '"></td>' +
      '<td style="min-width:200px"><select class="input" data-k="jenis">' + UI.opsi(opsiJenis, r.jenis) + '</select></td><td style="min-width:220px"><input class="input" data-k="keterangan" value="' + esc(r.keterangan) + '" placeholder="Uraian kegiatan"></td></tr>';
  }
  /** Bandingkan jumlah hari libur per bulan (hasil baris impor) dengan sheet Analisis di berkas Kaldik. */
  function cekSilang() {
    var box = $('#kdCek', m.el); if (!box) return;
    if (!Object.keys(analisis).length) { box.innerHTML = ''; return; }
    var kal = rows.filter(function (r) { return r.pakai && r.mulai; }).map(function (r) { return { mulai: r.mulai, selesai: r.selesai || r.mulai, jenis: r.jenis, keterangan: r.keterangan }; });
    var hb = BOOT.cfg.hariBelajar || 5, hitung = {}, beda = [];
    [1, 2].forEach(function (s) { var me = SKEMA.mingguEfektif(kal, { tahun: tahun, semester: s, hariBelajar: hb }); (me.bulan || []).forEach(function (b) { hitung[b.nama + ' ' + b.tahun] = b; }); });
    var label = { nasional: 'libur nasional', khusus: 'libur khusus Ramadan/Idul Fitri', semester: 'libur semester', akhir: 'libur akhir tahun pelajaran', cuti: 'libur khusus lain/cuti' };
    Object.keys(analisis).forEach(function (bl) { var a = analisis[bl], h = hitung[bl]; if (!h) return; Object.keys(label).forEach(function (k) { if (a[k] && a[k] !== h[k]) beda.push('<li><b>' + esc(bl) + '</b>: Kaldik resmi mencatat <b>' + a[k] + '</b> hari ' + label[k] + ', baris impor menghasilkan <b>' + h[k] + '</b>.</li>'); }); });
    box.innerHTML = beda.length ? '<div class="peringatan" style="margin:10px 0">' + ic('triangle-alert') + '<div><p><b>Cek silang dengan sheet Analisis: ' + beda.length + ' perbedaan.</b> Biasanya karena tanggal libur tidak tercantum di Rincian (mis. HUT RI 17 Agustus). Tambahkan baris yang kurang dengan tombol <b>Tambah baris</b>.</p><ul style="margin:6px 0 0;padding-left:18px">' + beda.join('') + '</ul></div></div>'
      : '<div class="peringatan info" style="margin:10px 0">' + ic('circle-check') + '<p>Cek silang dengan sheet Analisis: jumlah hari libur per bulan sudah cocok.</p></div>';
  }
  function gambar() {
    hasil.innerHTML = '<div class="peringatan info" style="margin:10px 0">' + ic('info') + '<p>Terbaca <b>' + rows.length + ' kegiatan</b> • Tahun Pelajaran <b>' + esc(tahun) + '</b>' + (info ? ' • ' + esc(info) : '') + '. Baris tanpa tanggal pasti (mis. "April 2027") tidak dicentang — isi tanggalnya bila ingin disimpan.</p></div><div id="kdCek"></div>' +
      '<div class="tbl-wrap" style="max-height:46vh"><table class="tbl"><thead><tr><th></th><th>Tgl (Kaldik)</th><th>Mulai</th><th>Selesai</th><th>Kategori</th><th>Uraian Kegiatan</th></tr></thead><tbody>' + rows.map(barisHtml).join('') + '</tbody></table></div>' +
      '<div class="baris" style="margin-top:10px;justify-content:space-between"><button type="button" class="btn btn-sekunder btn-sm" data-tambah-kd>' + ic('plus', 'sm') + 'Tambah baris</button><label class="baris" style="font-size:14px"><input type="checkbox" id="kdGanti" checked> Ganti seluruh kalender Tahun Pelajaran ' + esc(tahun) + ' yang sudah ada</label></div>';
    ok.disabled = !rows.length; cekSilang();
  }
  function baca() { $$('tr[data-i]', hasil).forEach(function (tr) { var r = rows[+tr.dataset.i]; $$('[data-k]', tr).forEach(function (x) { r[x.dataset.k] = x.type === 'checkbox' ? x.checked : x.value; }); if (r.mulai && !r.selesai) r.selesai = r.mulai; }); }
  hasil.addEventListener('change', function () { baca(); cekSilang(); });
  hasil.addEventListener('click', function (e) {
    if (!e.target.closest('[data-tambah-kd]')) return; baca();
    rows.push({ asli: '', mulai: '', selesai: '', catatan: '', jenis: 'libur nasional', keterangan: '', pakai: true });
    var tb = $('tbody', hasil); tb.insertAdjacentHTML('beforeend', barisHtml(rows[rows.length - 1], rows.length - 1));
    var baru = tb.lastElementChild; baru.scrollIntoView({ block: 'nearest' }); $('[data-k=mulai]', baru).focus();
  });
  $('#fKaldik', m.el).onchange = function (e) {
    var file = e.target.files[0]; if (!file) return; hasil.innerHTML = '<p class="sub">Membaca berkas…</p>';
    Cetak.bacaKaldik(file).then(function (d) {
      tahun = d.tahun || tahun; analisis = d.analisis || {}; info = d.sheet ? 'sheet "' + d.sheet + '"' : '';
      rows = d.baris.map(function (b) { var p = SKEMA.parseTglIndo(b.tanggal, tahun); return { asli: b.tanggal, mulai: p.mulai, selesai: p.selesai, catatan: p.catatan, jenis: SKEMA.tebakJenis(b.uraian, p.mulai), keterangan: b.uraian, pakai: !!p.mulai }; });
      if (!rows.length) { hasil.innerHTML = '<div class="peringatan bahaya">' + ic('circle-alert') + '<p>Tabel "Rincian Kalender Pendidikan" tidak ditemukan pada berkas ini.</p></div>'; return; }
      gambar();
    }).catch(UI.galat);
  };
  ok.onclick = function () {
    baca(); var pakai = rows.filter(function (r) { return r.pakai; }), salah = pakai.filter(function (r) { return !r.mulai; });
    if (salah.length) return UI.toast(salah.length + ' baris tercentang belum memiliki tanggal mulai.', 'warn');
    UI.sibuk(ok, function () { return T('ref.simpan', { tabel: 'kal', rows: pakai.map(function (r) { return { mulai: r.mulai, selesai: r.selesai || r.mulai, jenis: r.jenis, keterangan: r.keterangan || SKEMA.KAL[r.jenis].label }; }), hapusFilter: $('#kdGanti', m.el).checked ? { tahun: tahun } : null }, { lengkap: true })
      .then(function (r) { m.tutup(); UI.toast(r.message, 'ok'); Router.muatUlang(); }); }).catch(UI.galat);
  };
}
function normalTgl(v) { var s = String(v || '').trim(), m; if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2); return s; }
function imporRef(tab) {
  var D = REF_DEF[tab], kolom = D.kolom.map(function (k) { return k[0]; }), rows = [];
  var m = UI.modal({ judul: 'Impor ' + D.judul, lebar: true, isi: '<p class="sub">Baris pertama = judul kolom: <code>' + kolom.join(', ') + '</code>. Unggah berkas Excel/CSV atau tempel langsung dari Excel.</p>' +
    '<div class="unggah"><input type="file" accept=".xlsx,.xls,.csv" id="fImpor"></div><div class="medan"><label>…atau tempel dari Excel (Ctrl+V)</label><textarea class="input" id="tImpor" rows="6" placeholder="' + kolom.join('\t') + '"></textarea></div>' +
    '<div id="hImpor" class="sub"></div><label class="baris" style="font-size:14px"><input type="checkbox" id="gImpor"> Ganti seluruh data ' + esc(D.judul) + ' (hapus yang lama)</label>',
    kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn btn-primer" data-ok disabled>' + ic('upload') + 'Impor</button>' });
  var ok = m.el.querySelector('[data-ok]');
  function siapkan(arr) {
    rows = arr.map(function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[String(k).trim().toLowerCase().replace(/\s+/g, '_')] = typeof r[k] === 'string' ? r[k].trim() : r[k]; }); if (tab === 'kal') { o.mulai = normalTgl(o.mulai); o.selesai = normalTgl(o.selesai || o.mulai); } return o; })
      .filter(function (o) { return kolom.some(function (k) { return String(o[k] || '').trim(); }); });
    var hilang = kolom.filter(function (k) { return rows.length && !(k in rows[0]); });
    $('#hImpor', m.el).innerHTML = rows.length ? '<b>' + rows.length + ' baris</b> siap diimpor.' + (hilang.length ? ' <span style="color:var(--merah)">Kolom tidak ditemukan: ' + hilang.join(', ') + '</span>' : '') : 'Tidak ada baris terbaca.';
    ok.disabled = !rows.length;
  }
  $('#fImpor', m.el).onchange = function (e) { var f = e.target.files[0]; if (!f) return; $('#hImpor', m.el).textContent = 'Membaca berkas…'; Cetak.bacaExcel(f).then(siapkan).catch(UI.galat); };
  $('#tImpor', m.el).oninput = debounce(function (e) {
    var baris = e.target.value.split(/\r?\n/).filter(function (l) { return l.trim(); }); if (baris.length < 2) { siapkan([]); return; }
    var sep = baris[0].indexOf('\t') > -1 ? '\t' : baris[0].indexOf(';') > -1 ? ';' : ',', h = baris[0].split(sep);
    siapkan(baris.slice(1).map(function (l) { var c = l.split(sep), o = {}; h.forEach(function (k, i) { o[k] = c[i] || ''; }); return o; }));
  }, 200);
  ok.onclick = function () { UI.sibuk(ok, function () { return T('ref.simpan', { tabel: tab, rows: rows, ganti: $('#gImpor', m.el).checked }, { lengkap: true }).then(function (r) { m.tutup(); UI.toast(r.message, 'ok'); Router.muatUlang(); }); }).catch(UI.galat); };
}

/* ============================ PENGGUNA (Admin) ============================ */
Router.daftar('pengguna', {
  judul: 'Manajemen Pengguna', kerangka: 'tabel', peran: ['ADMIN'],
  muat: function () { return [['user.list', {}]]; },
  render: function (ctx) {
    return Q('user.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var html = '<div class="kepala-hal"><div><h1>Manajemen Pengguna</h1><p>' + rows.length + ' akun • Admin, Kepala Sekolah, Guru/Wali Kelas</p></div><button class="btn btn-primer" data-tambah>' + ic('plus') + 'Tambah Pengguna</button></div>';
      html += '<div class="alat"><div class="cari cari-tbl" style="max-width:none">' + ic('search') + '<input data-cari placeholder="Cari nama, username, NIP…"></div></div>';
      html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Username</th><th>NIP</th><th>Peran</th><th>Kelas</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(function (u) {
        return '<tr><td><div class="baris" style="flex-wrap:nowrap"><span class="avatar" style="width:32px;height:32px;font-size:12px">' + esc(inisial(u.nama)) + '</span><b>' + esc(u.nama) + '</b></div></td><td>' + esc(u.username) + '</td><td>' + esc(u.nip || '-') + '</td><td><span class="lencana ' + (u.peran === 'ADMIN' ? 'l-ai' : u.peran === 'KEPSEK' ? 'l-final' : 'l-belum') + '">' + PERAN_NAMA[u.peran] + '</span></td><td>' + esc(u.kelas || '-') + '</td><td>' + (u.aktif === 'Tidak' ? '<span class="lencana l-revisi">Nonaktif</span>' : '<span class="lencana l-disahkan">Aktif</span>') + '</td>' +
          '<td class="aksi"><button class="btn-ikon" data-ubah="' + esc(u.id) + '" aria-label="Ubah">' + ic('pencil', 'sm') + '</button><button class="btn-ikon" data-reset="' + esc(u.id) + '" aria-label="Reset sandi" title="Reset sandi">' + ic('key-round', 'sm') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
      ctx.el.innerHTML = html;
      ctx.on('input', '[data-cari]', debounce(function (e, t) { var v = t.value.toLowerCase(); $$('tbody tr', ctx.el).forEach(function (r) { r.hidden = v && r.textContent.toLowerCase().indexOf(v) < 0; }); }, 120));
      ctx.on('click', '[data-tambah]', function () { formUser({}); });
      ctx.on('click', '[data-ubah]', function (e, t) { formUser(rows.filter(function (u) { return u.id === t.dataset.ubah; })[0]); });
      ctx.on('click', '[data-reset]', function (e, t) { var u = rows.filter(function (x) { return x.id === t.dataset.reset; })[0]; UI.konfirmasi('Reset sandi <b>' + esc(u.nama) + '</b>? Sesi aktifnya akan berakhir.', { ok: 'Reset Sandi' }).then(function (y) { if (y) T('user.reset', { id: u.id }, { lengkap: true }).then(function (r) { tampilSandi(u.nama, u.username, r.data.sandi, r.message); }).catch(UI.galat); }); });
    });
  }
});
function tampilSandi(nama, username, sandi, pesan) { UI.modal({ judul: 'Sandi untuk ' + nama, isi: '<p>' + esc(pesan || 'Sampaikan kredensial ini kepada pengguna. Sandi hanya ditampilkan sekali.') + '</p><div class="lbl">Username</div><div class="kotak-rahasia">' + esc(username) + '</div><div class="lbl">Sandi</div><div class="kotak-rahasia">' + esc(sandi) + '</div><p class="sub">Minta pengguna mengganti sandi lewat menu Profil setelah masuk.</p>', kaki: '<button class="btn btn-primer" data-tutup>Sudah dicatat</button>' }); }
function formUser(u) {
  var m = UI.modal({ judul: u.id ? 'Ubah Pengguna' : 'Tambah Pengguna', isi: '<form class="form-grid" id="fUser">' +
    '<div class="medan penuh"><label>Nama Lengkap & Gelar</label><input name="nama" value="' + esc(u.nama || '') + '" required></div>' +
    '<div class="medan"><label>Username</label><input name="username" value="' + esc(u.username || '') + '" autocomplete="off" required></div><div class="medan"><label>NIP</label><input name="nip" value="' + esc(u.nip || '') + '" inputmode="numeric"></div>' +
    '<div class="medan"><label>Peran</label><select name="peran">' + UI.opsi([['GURU', 'Guru / Wali Kelas'], ['KEPSEK', 'Kepala Sekolah'], ['ADMIN', 'Admin']], u.peran || 'GURU') + '</select></div>' +
    '<div class="medan"><label>Kelas Diampu (rombel)</label><select name="kelas">' + UI.opsi(rombelOpsi(u.kelas), u.kelas, '-') + '</select></div>' +
    '<div class="medan"><label>Status</label><select name="aktif">' + UI.opsi([['Ya', 'Aktif'], ['Tidak', 'Nonaktif']], u.aktif || 'Ya') + '</select></div>' +
    '<div class="medan"><label>Sandi ' + (u.id ? '(kosongkan bila tidak diganti)' : '(kosong = dibuat otomatis)') + '</label><input name="sandi" type="password" autocomplete="new-password" minlength="8"></div></form>',
    kaki: '<button class="btn btn-sekunder" data-tutup>Batal</button><button class="btn btn-primer" data-ok>' + ic('save') + 'Simpan</button>' });
  var f = $('#fUser', m.el);
  m.el.querySelector('[data-ok]').onclick = function (ev) {
    var d = UI.dataForm(f); d.id = u.id || '';
    UI.sibuk(ev.currentTarget, function () { return T('user.simpan', d, { lengkap: true }).then(function (r) { m.tutup(); UI.toast(r.message, 'ok'); if (r.data.sandiAwal) tampilSandi(d.nama, d.username.toLowerCase(), r.data.sandiAwal); Router.muatUlang(); }); }).catch(function (e) { UI.galatForm(f, e); UI.galat(e); });
  };
}

/* ============================ PENGATURAN (Admin) ============================ */
var MEDAN_CFG = [['NAMA_SEKOLAH', 'Nama Sekolah'], ['NPSN', 'NPSN'], ['ALAMAT', 'Alamat', 1], ['KECAMATAN', 'Kecamatan'], ['KABUPATEN', 'Kabupaten/Kota'], ['TELEPON', 'Telepon'], ['EMAIL', 'Email'], ['KOP_1', 'Kop baris 1 (mis. PEMERINTAH KABUPATEN TANGERANG)', 1], ['KOP_2', 'Kop baris 2 (mis. DINAS PENDIDIKAN)', 1], ['KOTA_TTD', 'Kota pada tanda tangan'], ['NAMA_KEPSEK', 'Nama Kepala Sekolah'], ['NIP_KEPSEK', 'NIP Kepala Sekolah'], ['TAHUN_PELAJARAN', 'Tahun Pelajaran Aktif'], ['SEMESTER_AKTIF', 'Semester Aktif'], ['KURIKULUM_AKTIF', 'Kurikulum Aktif'], ['MENIT_JP', 'Menit per JP'], ['HARI_BELAJAR', 'Hari Belajar per Minggu']];
Router.daftar('pengaturan', {
  judul: 'Pengaturan', peran: ['ADMIN'], tanpaSegarDiam: true,
  muat: function (q) { var t = (q && q.tab) || 'sekolah'; return t === 'sekolah' ? [['cfg.get', {}]] : t === 'sistem' ? [['sis.status', {}]] : []; },
  render: function (ctx) {
    var tab = ['sekolah', 'tampilan', 'ai', 'sistem'].indexOf(ctx.q.tab) > -1 ? ctx.q.tab : 'sekolah';
    var kepala = '<div class="kepala-hal"><div><h1>Pengaturan</h1><p>Identitas sekolah, kop surat, tampilan, penyedia AI, dan sistem.</p></div></div><div class="tabs">' + [['sekolah', 'Sekolah & Kop', 'landmark'], ['tampilan', 'Wallpaper & Tampilan', 'palette'], ['ai', 'Penyedia AI', 'bot'], ['sistem', 'Sistem & Migrasi', 'database']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '">' + ic(t[2], 'sm') + t[1] + '</button>'; }).join('') + '</div><div id="isiAtur"></div>';
    var go = function () { ctx.on('click', '[data-tab]', function (e, t) { location.hash = '#/pengaturan?tab=' + t.dataset.tab; }); };
    if (tab === 'sekolah') return Q('cfg.get', {}).then(function (rows) { if (ctx.basi()) return; ctx.el.innerHTML = kepala; go(); aturSekolah(ctx, $('#isiAtur', ctx.el), rows); });
    if (tab === 'sistem') return Q('sis.status', {}).then(function (s) { if (ctx.basi()) return; ctx.el.innerHTML = kepala; go(); aturSistem(ctx, $('#isiAtur', ctx.el), s); });
    ctx.el.innerHTML = kepala; go();
    if (tab === 'tampilan') aturTampilan(ctx, $('#isiAtur', ctx.el));
    if (tab === 'ai') return muatSkrip('js/ai-setup.js').then(function () {
      if (ctx.basi()) return;
      var box = $('#isiAtur', ctx.el);
      AiSetup.pasang(box, {
        api: function (aksi, data) { return API.panggil(aksi, data, { lengkap: true }).then(function (r) { return { success: true, data: r.data, message: r.message || '' }; }, function (e) { return { success: false, message: e.message }; }); },
        toast: function (p, j) { UI.toast(p, j); }, konfirmasi: function (h, o) { return UI.konfirmasi(h, o); },
        ikon: function (n) { return ({ naik: ic('arrow-right', 'sm" style="transform:rotate(-90deg)'), turun: ic('arrow-right', 'sm" style="transform:rotate(90deg)'), uji: ic('send', 'sm'), ubah: ic('pencil', 'sm'), hapus: ic('trash-2', 'sm'), tambah: ic('plus', 'sm'), muat: ic('refresh-cw', 'sm'), tautan: ic('arrow-right', 'sm'), info: ic('info') })[n]; },
        saatBerubah: function () { API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(function (b) { BOOT.aiAktif = b.aiAktif; }).catch(function () { }); }
      });
    });
  }
});
/** Kecilkan gambar di peramban sebelum diunggah (logo ≤ 400 px PNG, wallpaper ≤ 1920 px JPEG). */
function kecilkan(file, maks, mime, mutu) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () { var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); var g = c.getContext('2d'); if (mime === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL(mime, mutu || 0.85)); };
    img.onerror = function () { gagal(new Error('Berkas bukan gambar yang valid.')); }; img.src = url;
  });
}
function kotakUnggah(jenis, judul, id, petunjuk) {
  return '<div class="medan"><label>' + judul + '</label><div class="unggah" data-unggah="' + jenis + '">' + (id ? '<img alt="" src="' + urlGambar(id, 400) + '">' : ic('image', 'lg redup')) + '<span class="sub">' + petunjuk + '</span><div class="baris"><label class="btn btn-sekunder btn-sm">' + ic('upload', 'sm') + (id ? 'Ganti' : 'Unggah') + '<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-file="' + jenis + '"></label>' + (id ? '<button class="btn btn-ghost btn-sm" data-lepas="' + jenis + '">' + ic('trash-2', 'sm') + 'Hapus</button>' : '') + '</div></div></div>';
}
var KUNCI_UNGGAH = { logoKiri: 'LOGO_KIRI_ID', logoKanan: 'LOGO_KANAN_ID', ttd: 'TTD_KEPSEK_ID', wallpaper: 'WALLPAPER_ID' };
function pasangUnggah(el) {
  el.addEventListener('change', function (e) {
    var i = e.target.closest('[data-file]'); if (!i || !i.files[0]) return; var j = i.dataset.file, box = i.closest('.unggah');
    box.insertAdjacentHTML('beforeend', '<span class="putar"></span>');
    kecilkan(i.files[0], j === 'wallpaper' ? 1920 : 500, j === 'wallpaper' ? 'image/jpeg' : 'image/png', 0.82).then(function (du) { return T('cfg.upload', { jenis: j, dataUrl: du }, { lengkap: true }); })
      .then(function (r) { UI.toast(r.message, 'ok'); BOOT.cfg = r.data.cfg; Sesi.terapkanBoot(BOOT); Data.c = {}; Router.tampilkan({ diam: true }); }).catch(function (er) { UI.galat(er); var p = $('.putar', box); if (p) p.remove(); });
  });
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lepas]'); if (!b) return; var o = {}; o[KUNCI_UNGGAH[b.dataset.lepas]] = '';
    T('cfg.simpan', { nilai: o }, { lengkap: true }).then(function (r) { BOOT.cfg = r.data; Sesi.terapkanBoot(BOOT); UI.toast('Gambar dilepas.', 'ok'); Router.tampilkan({ diam: true }); }).catch(UI.galat);
  });
}
function aturSekolah(ctx, el, rows) {
  var v = {}; rows.forEach(function (r) { v[r.id] = r.nilai; });
  var input = function (k) {
    if (k[0] === 'SEMESTER_AKTIF') return '<select name="' + k[0] + '">' + UI.opsi([['1', '1 (Ganjil)'], ['2', '2 (Genap)']], v[k[0]]) + '</select>';
    if (k[0] === 'KURIKULUM_AKTIF') return '<select name="' + k[0] + '">' + UI.opsi([['Mendalam', 'Kurikulum Mendalam'], ['Merdeka', 'Kurikulum Merdeka']], v[k[0]]) + '</select>';
    if (k[0] === 'HARI_BELAJAR') return '<select name="' + k[0] + '">' + UI.opsi([['5', '5 hari'], ['6', '6 hari']], v[k[0]]) + '</select>';
    return '<input name="' + k[0] + '" value="' + esc(v[k[0]] || '') + '"' + (k[0] === 'MENIT_JP' ? ' type="number" min="20" max="60"' : '') + (k[0] === 'TAHUN_PELAJARAN' ? ' placeholder="2026/2027" pattern="\\d{4}/\\d{4}"' : '') + '>';
  };
  el.innerHTML = '<div class="grid g-7-5"><div class="kartu"><div class="kartu-h"><h3>Identitas Sekolah & Kop Surat</h3></div><form class="form-grid" id="fCfg">' + MEDAN_CFG.map(function (k) { return '<div class="medan' + (k[2] ? ' penuh' : '') + '"><label>' + k[1] + '</label>' + input(k) + '</div>'; }).join('') + '</form><div class="wiz-kaki" style="justify-content:flex-end"><button class="btn btn-primer" data-simpan>' + ic('save') + 'Simpan Pengaturan</button></div></div>' +
    '<div class="tumpuk"><div class="kartu"><div class="kartu-h"><h3>Logo Kop & Tanda Tangan</h3></div><div class="grid g2">' + kotakUnggah('logoKiri', 'Logo kiri', v.LOGO_KIRI_ID, 'PNG transparan, persegi') + kotakUnggah('logoKanan', 'Logo kanan', v.LOGO_KANAN_ID, 'mis. Tut Wuri Handayani') + '</div><div style="margin-top:14px">' + kotakUnggah('ttd', 'Tanda tangan Kepala Sekolah', v.TTD_KEPSEK_ID ? 'ada' : '', 'Hanya muncul pada PDF dokumen yang sudah disahkan. Disimpan privat di Drive.') + '</div></div>' +
    '<div class="kartu"><div class="kartu-h"><h3>Pratinjau Kop</h3></div><div style="background:#fff;border-radius:8px;padding:10px;overflow:auto"><div class="a4" style="width:auto;min-height:0;padding:10px;box-shadow:none">' + Render.kop(BOOT.cfg, { logoKiri: urlGambar(BOOT.cfg.logoKiri, 300), logoKanan: urlGambar(BOOT.cfg.logoKanan, 300) }) + '</div></div></div></div></div>';
  var ttdBox = $('[data-unggah=ttd]', el); if (ttdBox && v.TTD_KEPSEK_ID) { var im = ttdBox.querySelector('img'); if (im) im.replaceWith(Object.assign(document.createElement('span'), { className: 'lencana l-disahkan', textContent: 'Tanda tangan tersimpan' })); }
  pasangUnggah(el);
  $('[data-simpan]', el).onclick = function (e) {
    var d = UI.dataForm($('#fCfg', el));
    UI.sibuk(e.currentTarget, function () { return T('cfg.simpan', { nilai: d }, { lengkap: true }).then(function (r) { BOOT.cfg = r.data; Sesi.terapkanBoot(BOOT); UI.toast(r.message, 'ok'); }); }).catch(UI.galat);
  };
}
function aturTampilan(ctx, el) {
  var c = BOOT.cfg;
  el.innerHTML = '<div class="grid g2"><div class="kartu"><div class="kartu-h"><div><h3>Wallpaper Halaman Login</h3><p class="sub">Hanya tampil di halaman login (dashboard masuk), tidak tampil di dalam aplikasi dan tidak ikut tercetak.</p></div></div>' + kotakUnggah('wallpaper', 'Gambar latar', c.wallpaper, 'JPG/PNG, otomatis dikecilkan ke 1920 px') +
    '<div class="medan" style="margin-top:16px"><label>Opacity: <b id="opTeks">' + c.opacity + '%</b></label><input type="range" min="0" max="100" step="1" value="' + c.opacity + '" id="opRange" aria-label="Opacity wallpaper"></div><button class="btn btn-primer" data-simpan>' + ic('save') + 'Simpan Opacity</button></div>' +
    '<div class="kartu"><div class="kartu-h"><h3>Pratinjau Langsung</h3></div><div class="pratinjau-wall login"><div class="w" id="pwW" style="background-image:url(\'' + urlGambar(c.wallpaper, 1000) + '\');opacity:' + c.opacity / 100 + '"></div><div class="isi"><span class="hero"></span><span class="kartu-login"></span></div></div><p class="sub" style="margin-top:8px">Pratinjau halaman login.</p>' +
    '<p class="sub" style="margin-top:12px">Saran: 15–35% agar teks tetap mudah dibaca. Mode gelap/terang dipilih tiap pengguna lewat tombol bulan/matahari di bilah atas.</p></div></div>';
  pasangUnggah(el);
  var r = $('#opRange', el);
  r.oninput = function () { $('#opTeks', el).textContent = r.value + '%'; $('#pwW', el).style.opacity = r.value / 100; };
  $('[data-simpan]', el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('cfg.simpan', { nilai: { WALLPAPER_OPACITY: r.value } }, { lengkap: true }).then(function (x) { BOOT.cfg = x.data; Sesi.terapkanBoot(BOOT); UI.toast('Opacity wallpaper disimpan.', 'ok'); }); }).catch(UI.galat); };
}
function aturSistem(ctx, el, s) {
  var nama = { CONFIG: 'Pengaturan', USERS: 'Pengguna', REF_CP: 'Referensi CP', REF_ATP_TP: 'Referensi TP', REF_KALENDER: 'Kalender', GURU_MAPEL: 'Guru–Mapel', DOKUMEN: 'Dokumen', JURNAL: 'Jurnal', LOG_AI: 'Log AI', LOG: 'Log Aktivitas' };
  el.innerHTML = '<div class="grid g2"><div class="kartu"><div class="kartu-h"><div><h3>Status Database</h3><p class="sub">Versi aplikasi ' + esc(s.versi) + ' • waktu server terakhir ' + API.lastMs + ' ms</p></div><a class="btn btn-sekunder btn-sm" target="_blank" rel="noopener" href="' + esc(s.spreadsheet) + '">' + ic('table', 'sm') + 'Buka Spreadsheet</a></div>' +
    '<div class="tbl-wrap"><table class="tbl"><tbody>' + Object.keys(s.tabel).map(function (k) { return '<tr><td>' + esc(nama[k] || k) + ' <span class="redup">(' + k + ')</span></td><td class="angka"><b>' + s.tabel[k] + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="peringatan info" style="margin-top:14px">' + ic('info') + '<p>Data di-cache agar cepat. Bila Anda mengedit Google Sheets secara langsung, tekan tombol ini agar perubahan langsung terbaca (tanpa itu ≤ 1 jam).</p></div><button class="btn btn-sekunder" style="margin-top:10px" data-segar>' + ic('refresh-cw') + 'Segarkan Data dari Sheets</button></div>' +
    '<div class="kartu"><div class="kartu-h"><div><h3>Migrasi dari Versi Lama</h3><p class="sub">Spreadsheet lama hanya dibaca. Aman diulang (delta-sync).</p></div></div><div class="medan"><label>ID atau URL spreadsheet lama</label><input class="input" id="mgSumber" placeholder="https://docs.google.com/spreadsheets/d/…"></div>' +
    '<div class="baris" style="margin:10px 0">' + ['REF_CP', 'REF_ATP_TP', 'REF_KALENDER', 'GURU_MAPEL', 'USERS', 'JURNAL'].map(function (t) { return '<label class="baris" style="gap:6px;font-size:13.5px"><input type="checkbox" value="' + t + '" checked data-mg> ' + (nama[t] || t) + '</label>'; }).join('') + '</div>' +
    '<div class="baris"><button class="btn btn-sekunder" data-mg-pindai>' + ic('search') + 'Pindai (dry-run)</button><button class="btn btn-primer" data-mg-jalan>' + ic('upload') + 'Jalankan Migrasi</button></div><div id="mgHasil" style="margin-top:12px"></div></div></div>' +
    '<div class="kartu" style="margin-top:16px"><div class="kartu-h"><h3>Log AI Terbaru</h3></div>' + (s.logAi.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Penyedia</th><th>Model</th><th>Status</th><th class="angka">Durasi</th><th>Bagian</th></tr></thead><tbody>' + s.logAi.map(function (l) { return '<tr><td>' + esc(String(l.waktu).replace('T', ' ')) + '</td><td>' + esc(l.pengguna) + '</td><td>' + esc(l.penyedia) + '</td><td>' + esc(l.model) + '</td><td><span class="lencana ' + (l.status === 'Berhasil' ? 'l-disahkan' : 'l-revisi') + '" title="' + esc(l.pesan) + '">' + esc(l.status) + '</span></td><td class="angka">' + (Number(l.durasi) / 1000).toFixed(1) + ' dtk</td><td>' + esc(l.jenis) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="redup">Belum ada pemanggilan AI.</p>') + '</div>';
  $('[data-segar]', el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('sis.segarkan', {}, { lengkap: true }).then(function (r) { Data.hapusSemua(); UI.toast(r.message, 'ok'); }); }).catch(UI.galat); };
  var mg = function (aksi, btn) {
    var tabel = $$('[data-mg]:checked', el).map(function (x) { return x.value; }), sumber = $('#mgSumber', el).value.trim(); if (!sumber) return UI.toast('Isi ID/URL spreadsheet lama.', 'warn');
    UI.sibuk(btn, function () { return T(aksi, { sumber: sumber, tabel: tabel }, { lengkap: true, batasMs: 300000 }).then(function (r) { $('#mgHasil', el).innerHTML = '<p><b>' + esc(r.message) + '</b></p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tabel</th><th class="angka">Tambah</th><th class="angka">Ubah</th><th class="angka">Lewati</th></tr></thead><tbody>' + Object.keys(r.data).map(function (t) { var x = r.data[t]; return '<tr><td>' + esc(nama[t] || t) + '</td>' + (x.status ? '<td colspan="3">' + esc(x.status) + '</td>' : '<td class="angka">' + x.tambah + '</td><td class="angka">' + x.ubah + '</td><td class="angka">' + x.lewati + '</td>') + '</tr>'; }).join('') + '</tbody></table></div>'; }); }).catch(UI.galat);
  };
  $('[data-mg-pindai]', el).onclick = function (e) { mg('migrasi.pindai', e.currentTarget); };
  $('[data-mg-jalan]', el).onclick = function (e) { var b = e.currentTarget; UI.konfirmasi('Jalankan migrasi sekarang? Spreadsheet lama tidak diubah; baris yang sudah ada tidak digandakan.', { ok: 'Jalankan' }).then(function (y) { if (y) mg('migrasi.jalankan', b); }); };
}

/* ============================== PROFIL ============================== */
Router.daftar('profil', {
  judul: 'Profil', tanpaSegarDiam: true,
  render: function (ctx) {
    var c = BOOT.cfg;
    ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Profil</h1><p>Akun, keamanan, dan aplikasi.</p></div></div><div class="grid g2"><div class="tumpuk"><div class="kartu"><div class="baris" style="gap:16px"><span class="avatar" style="width:64px;height:64px;font-size:22px">' + esc(inisial(ME.nama)) + '</span><div><h2>' + esc(ME.nama) + '</h2><p class="sub">' + esc(PERAN_NAMA[ME.peran]) + (ME.kelas ? ' • Kelas ' + SKEMA.romawi(ME.kelas) : '') + (ME.nip ? ' • NIP ' + esc(ME.nip) : '') + '</p><p class="sub">Username: ' + esc(ME.username) + '</p></div></div></div>' +
      '<div class="kartu"><div class="kartu-h"><h3>Aplikasi</h3></div><div class="tumpuk" style="gap:10px"><button class="btn btn-sekunder btn-blok" id="btnTema2">' + ic('moon') + 'Ganti Mode Gelap / Terang</button>' + (PWA.terpasang() ? '<span class="lencana l-disahkan">' + ic('check', 'sm') + 'Aplikasi sudah terpasang</span>' : '<button class="btn btn-primer btn-blok" id="btnPasang">' + ic('smartphone') + 'Pasang Aplikasi di HP</button>') +
      '<button class="btn btn-merah btn-blok" id="btnKeluar">' + ic('log-out') + 'Keluar</button></div><p class="sub" style="margin-top:12px">' + esc(c.sekolah) + ' • SI-PERAK AI v' + VERSI + '</p></div></div>' +
      '<div class="kartu"><div class="kartu-h"><h3>Ganti Kata Sandi</h3></div>' + (ME.id === 'darurat' ? '<p class="redup">Akses darurat tidak dapat mengganti sandi di sini.</p>' : '<form class="tumpuk" id="fSandi" style="gap:12px"><div class="medan"><label>Sandi lama</label><input type="password" name="lama" autocomplete="current-password"></div><div class="medan"><label>Sandi baru (min. 8 karakter)</label><input type="password" name="baru" autocomplete="new-password" minlength="8"></div><div class="medan"><label>Ulangi sandi baru</label><input type="password" name="ulang" autocomplete="new-password"></div><button class="btn btn-primer" type="submit">' + ic('lock') + 'Simpan Sandi Baru</button></form>') + '</div></div>';
    $('#btnTema2', ctx.el).onclick = function () { Tema.ganti(); };
    $('#btnKeluar', ctx.el).onclick = function () { UI.konfirmasi('Keluar dari SI-PERAK AI?', { ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); };
    var bp = $('#btnPasang', ctx.el); if (bp) bp.onclick = PWA.instal;
    var f = $('#fSandi', ctx.el);
    if (f) f.onsubmit = function (e) {
      e.preventDefault(); var d = UI.dataForm(f);
      if (d.baru !== d.ulang) { UI.galatForm(f, { fields: { ulang: 'Tidak sama' } }); return; }
      UI.sibuk(f.querySelector('button'), function () { return T('auth.sandi', { lama: d.lama, baru: d.baru }, { lengkap: true }).then(function (r) { Sesi.simpan(r.data.token, ME); f.reset(); UI.toast(r.message, 'ok'); }); }).catch(function (er) { UI.galatForm(f, er); UI.galat(er); });
    };
  }
});

/* ============================ VERIFIKASI (publik) ============================ */
Router.daftar('v', {
  judul: 'Verifikasi Dokumen', publik: true,
  render: function (ctx) {
    var kode = decodeURIComponent(ctx.params[0] || '');
    return Q('dok.verifikasi', { kode: kode }).then(function (v) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="kartu verif-kartu"><div style="text-align:center;margin-bottom:16px"><span class="logo-bulat" style="margin:0 auto 10px;' + (v.valid ? '' : 'background:var(--merah)') + '">' + ic(v.valid ? 'shield-check' : 'circle-x') + '</span><h2>' + (v.valid ? 'Dokumen Terdaftar' : 'Dokumen Tidak Ditemukan') + '</h2><p class="sub">Kode: <b>' + esc(kode) + '</b></p></div>' +
        (v.valid ? '<table class="tbl"><tbody>' + [['Sekolah', v.sekolah], ['Jenis', v.jenis], ['Judul', v.judul], ['Guru', v.guru], ['Kelas', v.kelas], ['Mata Pelajaran', v.mapel], ['Tahun Pelajaran', v.tahun], ['Status', lencanaStatus(v.status)], ['Disahkan', v.disahkan_pada ? SKEMA.tglIndo(String(v.disahkan_pada).slice(0, 10)) + ' oleh ' + esc(v.disahkan_oleh) : '-']].map(function (r) { return '<tr><td class="redup">' + r[0] + '</td><td><b>' + (r[0] === 'Status' || r[0] === 'Disahkan' ? r[1] : esc(r[1])) + '</b></td></tr>'; }).join('') + '</tbody></table>' : '<p style="text-align:center">' + esc(v.pesan) + '</p>') +
        '<p class="sub" style="text-align:center;margin-top:16px">Diverifikasi oleh SI-PERAK AI (DEEPAJAR SD)</p></div>';
    });
  }
});
