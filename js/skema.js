/* =====================================================================
   SKEMA — definisi bersama 8 dokumen SI-PERAK AI (DEEPAJAR SD)
   Berkas yang SAMA dipakai di server (backend/Skema.gs) dan peramban (frontend/js/skema.js).
   Isi: istilah kurikulum, struktur bagian tiap dokumen, perhitungan Minggu Efektif,
   penyusun ATP/PROTA/PROSEM/Jurnal yang deterministik (data hanya dari referensi Admin).
   ===================================================================== */
var SKEMA = (function () {
  'use strict';

  var KURIKULUM = {
    Mendalam: {
      nama: 'Kurikulum Mendalam', singkat: 'Mendalam',
      pendekatan: 'Pendekatan Pembelajaran Mendalam (Deep Learning)',
      rpp: 'RENCANA PEMBELAJARAN MENDALAM (RPM)',
      profil: 'Dimensi Profil Lulusan',
      daftarProfil: ['Keimanan dan Ketakwaan terhadap Tuhan YME', 'Kewargaan', 'Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi'],
      prinsip: 'Berkesadaran, Bermakna, Menggembirakan',
      tahap: ['Kegiatan Awal', 'Memahami', 'Mengaplikasi', 'Merefleksi', 'Kegiatan Penutup'],
      catatanAi: 'Gunakan kerangka Pembelajaran Mendalam: prinsip berkesadaran (mindful), bermakna (meaningful), menggembirakan (joyful); pengalaman belajar memahami, mengaplikasi, merefleksi; sebut Dimensi Profil Lulusan yang relevan.'
    },
    Merdeka: {
      nama: 'Kurikulum Merdeka', singkat: 'Merdeka',
      pendekatan: 'Pembelajaran Berdiferensiasi Kurikulum Merdeka',
      rpp: 'RENCANA PELAKSANAAN PEMBELAJARAN (RPP)',
      profil: 'Profil Pelajar Pancasila',
      daftarProfil: ['Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia', 'Berkebinekaan Global', 'Bergotong Royong', 'Mandiri', 'Bernalar Kritis', 'Kreatif'],
      prinsip: 'Berpusat pada peserta didik, berdiferensiasi',
      tahap: ['Pendahuluan', 'Kegiatan Inti', 'Penutup'],
      catatanAi: 'Gunakan istilah Kurikulum Merdeka: Capaian Pembelajaran, Tujuan Pembelajaran, Profil Pelajar Pancasila, pembelajaran berdiferensiasi, asesmen diagnostik/formatif/sumatif.'
    }
  };

  var MAPEL = ['Pendidikan Agama Islam dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika',
    'Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'Seni Rupa', 'Seni Musik', 'Seni Tari', 'Seni Teater',
    'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', 'Bahasa Inggris', 'Koding dan Kecerdasan Artifisial', 'Muatan Lokal'];

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var JENIS_KAL = ['libur', 'cuti bersama', 'kegiatan sekolah', 'ujian', 'hari efektif'];
  var TIDAK_EFEKTIF = { 'libur': 1, 'cuti bersama': 1, 'kegiatan sekolah': 1, 'ujian': 1 };

  function fase(kelas) { var k = Number(kelas) || 0; return k <= 2 ? 'A' : k <= 4 ? 'B' : 'C'; }
  function romawi(n) { return ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][Number(n)] || String(n || ''); }
  function kur(k) { return KURIKULUM[k] || KURIKULUM.Merdeka; }

  /* Identitas standar (sumber: auto) — kunci yang sama di semua dokumen */
  var ID_DASAR = [
    ['sekolah', 'Satuan Pendidikan'], ['mapel', 'Mata Pelajaran'], ['kelas', 'Kelas / Fase'], ['semester', 'Semester'],
    ['tahun', 'Tahun Pelajaran'], ['kurikulum', 'Kurikulum'], ['guru', 'Nama Guru']
  ];

  /* ---------- Struktur 8 dokumen ----------
     tipe bagian: kv | teks | daftar | tabel | jadwal
     sumber: auto (sistem) | ref (referensi Admin) | ai (Generate AI) | susun (dihitung sistem) | guru (diisi guru) */
  var JENIS = {
    rpp: {
      nama: 'RPP', ikon: 'file-text', warna: '#2F6BFF', orientasi: 'p', mode: 'ai',
      input: ['kelas', 'mapel', 'semester', 'materi', 'alokasi', 'tp'],
      judul: function (k) { return kur(k).rpp; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['materi', 'Materi Pokok'], ['alokasi', 'Alokasi Waktu']] },
        { id: 'cp', judul: 'Capaian Pembelajaran', tipe: 'teks', sumber: 'ref' },
        { id: 'tujuan', judul: 'Tujuan Pembelajaran', tipe: 'daftar', sumber: 'ref' },
        { id: 'pendekatan', judul: 'Metode, Model, Media, dan Sumber Belajar', tipe: 'kv', sumber: 'ai', kunci: [['model', 'Model Pembelajaran'], ['metode', 'Metode'], ['media', 'Media dan Alat'], ['sumber', 'Sumber Belajar']],
          petunjuk: 'Pilih model dan metode yang cocok untuk SD, media yang mudah didapat di sekolah, dan sumber belajar (buku siswa/guru Kemendikdasmen, lingkungan sekitar).' },
        { id: 'profil', judul: 'Profil', tipe: 'daftar', sumber: 'ai', petunjuk: 'Sebut 2–4 dimensi profil yang dikembangkan beserta wujud perilakunya dalam pembelajaran ini (satu kalimat per butir).' },
        { id: 'langkah', judul: 'Langkah Pembelajaran', tipe: 'tabel', sumber: 'ai', kolom: [['tahap', 'Tahap', 22], ['kegiatan', 'Kegiatan Pembelajaran', 60], ['waktu', 'Waktu', 18]],
          petunjuk: 'Susun langkah lengkap dan operasional per tahap. Kegiatan ditulis sebagai beberapa kalimat berurutan (guru dan peserta didik). Kolom waktu dalam menit, total sesuai alokasi waktu.' },
        { id: 'asesmen', judul: 'Asesmen', tipe: 'tabel', sumber: 'ai', kolom: [['jenis', 'Jenis', 22], ['teknik', 'Teknik', 28], ['instrumen', 'Instrumen / Contoh', 50]],
          petunjuk: 'Minimal asesmen diagnostik, formatif, dan sumatif dengan teknik dan contoh instrumen singkat.' },
        { id: 'refleksi_guru', judul: 'Refleksi Guru', tipe: 'daftar', sumber: 'ai', petunjuk: '4–5 pertanyaan refleksi untuk guru.' },
        { id: 'refleksi_siswa', judul: 'Refleksi Peserta Didik', tipe: 'daftar', sumber: 'ai', petunjuk: '4–5 pertanyaan refleksi sederhana untuk peserta didik SD.' }
      ],
      grup: [['pendekatan', 'profil'], ['langkah'], ['asesmen', 'refleksi_guru', 'refleksi_siswa']]
    },
    modul: {
      nama: 'Modul Ajar', ikon: 'book-open', warna: '#7A5CFF', orientasi: 'p', mode: 'ai',
      input: ['kelas', 'mapel', 'semester', 'materi', 'alokasi', 'tp'],
      judul: function () { return 'MODUL AJAR'; },
      bagian: [
        { id: 'identitas', judul: 'Informasi Umum', tipe: 'kv', sumber: 'auto', tambah: [['fase', 'Fase'], ['materi', 'Topik / Materi'], ['alokasi', 'Alokasi Waktu']] },
        { id: 'kompetensi_awal', judul: 'Kompetensi Awal', tipe: 'teks', sumber: 'ai', petunjuk: 'Kemampuan prasyarat yang perlu dimiliki peserta didik (1 paragraf).' },
        { id: 'profil', judul: 'Profil', tipe: 'daftar', sumber: 'ai', petunjuk: 'Dimensi profil yang dikembangkan beserta wujudnya dalam kegiatan.' },
        { id: 'sarana', judul: 'Sarana dan Prasarana', tipe: 'daftar', sumber: 'ai', petunjuk: 'Media, alat, dan bahan yang mudah didapat di SD.' },
        { id: 'target', judul: 'Target Peserta Didik dan Model Pembelajaran', tipe: 'kv', sumber: 'ai', kunci: [['target', 'Target Peserta Didik'], ['model', 'Model Pembelajaran'], ['moda', 'Moda Pembelajaran']], petunjuk: 'Target peserta didik reguler/kesulitan/berbakat; model yang dipakai; moda tatap muka.' },
        { id: 'cp', judul: 'Capaian Pembelajaran', tipe: 'teks', sumber: 'ref' },
        { id: 'tujuan', judul: 'Tujuan Pembelajaran', tipe: 'daftar', sumber: 'ref' },
        { id: 'pemahaman', judul: 'Pemahaman Bermakna', tipe: 'teks', sumber: 'ai', petunjuk: 'Manfaat materi dalam kehidupan sehari-hari peserta didik (1 paragraf).' },
        { id: 'pemantik', judul: 'Pertanyaan Pemantik', tipe: 'daftar', sumber: 'ai', petunjuk: '3–4 pertanyaan pemantik yang dekat dengan pengalaman anak SD.' },
        { id: 'langkah', judul: 'Kegiatan Pembelajaran', tipe: 'tabel', sumber: 'ai', kolom: [['tahap', 'Tahap', 22], ['kegiatan', 'Kegiatan Pembelajaran', 60], ['waktu', 'Waktu', 18]],
          petunjuk: 'Langkah rinci per tahap, berdiferensiasi bila relevan. Kolom waktu dalam menit, total sesuai alokasi.' },
        { id: 'asesmen', judul: 'Asesmen', tipe: 'kv', sumber: 'ai', kunci: [['diagnostik', 'Asesmen Diagnostik'], ['formatif', 'Asesmen Formatif'], ['sumatif', 'Asesmen Sumatif']], petunjuk: 'Untuk tiap asesmen tulis teknik dan contoh instrumen singkat.' },
        { id: 'pengayaan', judul: 'Pengayaan dan Remedial', tipe: 'kv', sumber: 'ai', kunci: [['pengayaan', 'Pengayaan'], ['remedial', 'Remedial']], petunjuk: 'Kegiatan pengayaan dan remedial yang konkret.' },
        { id: 'lkpd', judul: 'Lembar Kerja Peserta Didik (LKPD)', tipe: 'teks', sumber: 'ai', petunjuk: 'LKPD lengkap: judul, petunjuk kerja, dan 4–6 soal/tugas bernomor. Gunakan baris baru antar butir.' },
        { id: 'bacaan', judul: 'Bahan Bacaan Guru dan Peserta Didik', tipe: 'teks', sumber: 'ai', petunjuk: 'Ringkasan materi untuk dibaca (2–3 paragraf, bahasa anak SD).' },
        { id: 'glosarium', judul: 'Glosarium', tipe: 'tabel', sumber: 'ai', kolom: [['istilah', 'Istilah', 30], ['arti', 'Arti', 70]], petunjuk: '4–6 istilah penting.' },
        { id: 'pustaka', judul: 'Daftar Pustaka', tipe: 'daftar', sumber: 'ai', petunjuk: 'Sumber rujukan umum (buku teks Kemendikdasmen untuk mapel dan kelas ini). Jangan mengarang ISBN.' }
      ],
      grup: [['kompetensi_awal', 'profil', 'sarana', 'target'], ['pemahaman', 'pemantik', 'langkah'], ['asesmen', 'pengayaan'], ['lkpd', 'bacaan', 'glosarium', 'pustaka']]
    },
    silabus: {
      nama: 'Silabus', ikon: 'list-checks', warna: '#22B573', orientasi: 'l', mode: 'ai',
      input: ['kelas', 'mapel', 'semester'],
      judul: function () { return 'SILABUS'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto' },
        { id: 'cp', judul: 'Capaian Pembelajaran', tipe: 'tabel', sumber: 'ref', kolom: [['elemen', 'Elemen', 25], ['cp', 'Capaian Pembelajaran', 75]] },
        { id: 'silabus', judul: 'Rincian Silabus', tipe: 'tabel', sumber: 'ai', baris: 'tp',
          kolom: [['materi', 'Materi Pokok', 14], ['tp', 'Tujuan Pembelajaran', 20], ['kegiatan', 'Kegiatan Pembelajaran', 22], ['jp', 'Alokasi (JP)', 7], ['metode', 'Metode', 10], ['penilaian', 'Teknik & Instrumen Penilaian', 15], ['sumber', 'Sumber Belajar', 12]],
          petunjuk: 'Untuk SETIAP tujuan pembelajaran yang diberikan (urutan sama), isi kegiatan pembelajaran ringkas, metode, teknik & instrumen penilaian, dan sumber belajar.' }
      ],
      grup: [['silabus']]
    },
    atp: {
      nama: 'ATP', ikon: 'git-fork', warna: '#FFB800', orientasi: 'p', mode: 'susun',
      input: ['kelas', 'mapel'],
      judul: function () { return 'ALUR TUJUAN PEMBELAJARAN (ATP)'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['fase', 'Fase']] },
        { id: 'cp', judul: 'Elemen dan Capaian Pembelajaran', tipe: 'tabel', sumber: 'ref', kolom: [['elemen', 'Elemen', 25], ['cp', 'Capaian Pembelajaran', 75]] },
        { id: 'atp', judul: 'Alur Tujuan Pembelajaran', tipe: 'tabel', sumber: 'ref',
          kolom: [['no', 'No', 6], ['elemen', 'Elemen', 16], ['tp', 'Tujuan Pembelajaran', 40], ['materi', 'Materi', 22], ['kelas', 'Kelas', 7], ['jp', 'JP', 9]] }
      ]
    },
    prota: {
      nama: 'PROTA', ikon: 'calendar-range', warna: '#FF7A2F', orientasi: 'l', mode: 'susun',
      input: ['kelas', 'mapel', 'jpMinggu'],
      judul: function () { return 'PROGRAM TAHUNAN (PROTA)'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['jpMinggu', 'JP per Minggu']] },
        { id: 'prota', judul: 'Program Tahunan', tipe: 'tabel', sumber: 'susun',
          kolom: [['semester', 'Smt', 6], ['no', 'No', 5], ['tp', 'Tujuan Pembelajaran', 39], ['materi', 'Materi', 22], ['jp', 'JP', 7], ['minggu', 'Minggu', 8], ['ket', 'Keterangan', 13]] },
        { id: 'rekap', judul: 'Rekap Alokasi Waktu', tipe: 'tabel', sumber: 'susun',
          kolom: [['semester', 'Semester', 20], ['mingguEfektif', 'Minggu Efektif', 20], ['jpTersedia', 'JP Tersedia', 20], ['jpTerpakai', 'JP Terpakai', 20], ['status', 'Status', 20]] }
      ]
    },
    prosem: {
      nama: 'PROSEM', ikon: 'calendar-days', warna: '#0B57D0', orientasi: 'l', mode: 'susun',
      input: ['kelas', 'mapel', 'semester', 'jpMinggu'],
      judul: function () { return 'PROGRAM SEMESTER (PROSEM)'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['jpMinggu', 'JP per Minggu']] },
        { id: 'prosem', judul: 'Jadwal Pelaksanaan', tipe: 'jadwal', sumber: 'susun' },
        { id: 'catatan', judul: 'Catatan', tipe: 'daftar', sumber: 'susun' }
      ]
    },
    mef: {
      nama: 'Minggu Efektif', ikon: 'calendar-check', warna: '#22B573', orientasi: 'l', mode: 'susun',
      input: ['kelas', 'mapel', 'semester', 'hariBelajar', 'jpMinggu'],
      judul: function () { return 'ANALISIS MINGGU EFEKTIF'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['hariBelajar', 'Hari Belajar per Minggu']] },
        { id: 'rincian', judul: 'Rincian per Bulan', tipe: 'tabel', sumber: 'susun',
          kolom: [['no', 'No', 5], ['bulan', 'Bulan', 14], ['minggu', 'Jml Minggu', 9], ['tidak', 'Minggu Tidak Efektif', 11], ['efektif', 'Minggu Efektif', 10], ['hari', 'Hari Efektif', 9], ['ket', 'Keterangan Kegiatan', 42]] },
        { id: 'rekap', judul: 'Rekap Semester', tipe: 'kv', sumber: 'susun', kunci: [['minggu', 'Jumlah minggu'], ['tidak', 'Minggu tidak efektif'], ['efektif', 'Minggu efektif'], ['hari', 'Hari efektif'], ['jp', 'Jam pelajaran efektif']] },
        { id: 'aturan', judul: 'Dasar Perhitungan', tipe: 'daftar', sumber: 'susun' }
      ]
    },
    jurnal: {
      nama: 'Jurnal Mengajar', ikon: 'notebook-pen', warna: '#7A5CFF', orientasi: 'l', mode: 'susun',
      input: ['kelas', 'mapel', 'semester', 'bulan'],
      judul: function () { return 'JURNAL MENGAJAR GURU'; },
      bagian: [
        { id: 'identitas', judul: 'Identitas', tipe: 'kv', sumber: 'auto', tambah: [['bulan', 'Bulan']] },
        { id: 'jurnal', judul: 'Catatan Pelaksanaan Pembelajaran', tipe: 'tabel', sumber: 'susun',
          kolom: [['tanggal', 'Tanggal', 9], ['kelas', 'Kls', 4], ['jam', 'Jam', 5], ['mapel', 'Mapel', 10], ['materi', 'Materi / Tujuan', 18], ['kegiatan', 'Kegiatan', 16], ['hadir', 'H/S/I/A', 8], ['hasil', 'Hasil', 12], ['tl', 'Tindak Lanjut', 12], ['paraf', 'Paraf Kepsek', 6]] }
      ]
    }
  };
  var URUTAN = ['rpp', 'modul', 'silabus', 'atp', 'prota', 'prosem', 'mef', 'jurnal'];

  /* ---------------------- Tanggal (UTC, tanpa zona) ---------------------- */
  function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  function iso(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  var HARI = 86400000;
  function rentangSemester(tahun, smt) {
    var y = String(tahun || '').match(/(\d{4})\D+(\d{4})/); if (!y) return null;
    return Number(smt) === 2 ? { mulai: Date.UTC(+y[2], 0, 1), selesai: Date.UTC(+y[2], 5, 30) } : { mulai: Date.UTC(+y[1], 6, 1), selesai: Date.UTC(+y[1], 11, 31) };
  }
  function tglIndo(s) { var t = tgl(s); if (isNaN(t)) return s || ''; var d = new Date(t); return d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }

  /**
   * Analisis Minggu Efektif — hanya dari REF_KALENDER (tidak ada tanggal libur bawaan).
   * Aturan: minggu milik bulan tempat hari Seninnya jatuh; hari belajar Senin–Jumat (5) atau Senin–Sabtu (6);
   * minggu efektif bila hari efektifnya ≥ 3. Entri "hari efektif" (bila ada) membatasi awal/akhir masa belajar.
   */
  function mingguEfektif(kalender, o) {
    o = o || {}; var hb = Number(o.hariBelajar) === 6 ? 6 : 5, r = rentangSemester(o.tahun, o.semester);
    var hasil = { ok: false, peringatan: '', bulan: [], total: { minggu: 0, tidak: 0, efektif: 0, hari: 0, jp: 0 }, hariBelajar: hb };
    if (!r) { hasil.peringatan = 'Tahun pelajaran tidak valid (contoh: 2025/2026).'; return hasil; }
    var kal = (kalender || []).filter(function (k) { return !isNaN(tgl(k.mulai)); }).map(function (k) {
      var a = tgl(k.mulai), b = tgl(k.selesai || k.mulai); return { a: a, b: isNaN(b) ? a : b, jenis: String(k.jenis || '').toLowerCase().trim(), ket: k.keterangan || '' };
    }).filter(function (k) { return k.b >= r.mulai && k.a <= r.selesai; });
    if (!kal.length) { hasil.peringatan = 'Kalender pendidikan semester ini belum diisi Admin. Analisis Minggu Efektif tidak dihitung.'; return hasil; }
    var batas = kal.filter(function (k) { return k.jenis === 'hari efektif'; });
    var awal = batas.length ? Math.min.apply(null, batas.map(function (k) { return k.a; })) : r.mulai;
    var akhir = batas.length ? Math.max.apply(null, batas.map(function (k) { return k.b; })) : r.selesai;
    var libur = kal.filter(function (k) { return TIDAK_EFEKTIF[k.jenis]; });
    function tidakEfektif(t) { for (var i = 0; i < libur.length; i++) if (t >= libur[i].a && t <= libur[i].b) return libur[i]; return null; }
    var peta = {};
    // Senin pertama pada/ sebelum awal semester
    var senin = r.mulai - ((new Date(r.mulai).getUTCDay() + 6) % 7) * HARI;
    for (var s = senin; s <= r.selesai; s += 7 * HARI) {
      var dS = new Date(s), kunci = dS.getUTCFullYear() * 12 + dS.getUTCMonth();
      if (s < r.mulai) kunci = new Date(r.mulai).getUTCFullYear() * 12 + new Date(r.mulai).getUTCMonth();
      var ef = 0, ket = [];
      for (var h = 0; h < hb; h++) {
        var t = s + h * HARI; if (t < r.mulai || t > r.selesai) continue;
        if (t < awal || t > akhir) { ket.push('Di luar masa belajar'); continue; }
        var l = tidakEfektif(t); if (l) { ket.push(l.ket || l.jenis); continue; }
        ef++;
      }
      var b = peta[kunci] = peta[kunci] || { kunci: kunci, pekan: [], hari: 0, ket: {} };
      b.pekan.push({ mulai: iso(s), hari: ef, efektif: ef >= 3 });
      b.hari += ef; ket.forEach(function (k) { b.ket[k] = 1; });
    }
    Object.keys(peta).map(Number).sort(function (a, c) { return a - c; }).forEach(function (k) {
      var b = peta[k], ef = b.pekan.filter(function (p) { return p.efektif; }).length;
      hasil.bulan.push({ nama: BULAN[k % 12], tahun: Math.floor(k / 12), minggu: b.pekan.length, efektif: ef, tidak: b.pekan.length - ef, hari: b.hari, pekan: b.pekan,
        ket: Object.keys(b.ket).filter(function (x) { return x !== 'Di luar masa belajar'; }).join('; ') || (b.ket['Di luar masa belajar'] ? 'Di luar masa belajar' : '') });
    });
    hasil.bulan.forEach(function (b) { hasil.total.minggu += b.minggu; hasil.total.tidak += b.tidak; hasil.total.efektif += b.efektif; hasil.total.hari += b.hari; });
    hasil.total.jp = hasil.total.efektif * (Number(o.jpMinggu) || 0);
    hasil.ok = true; return hasil;
  }

  /* ---------------------- Penyusun deterministik ---------------------- */
  function cocokTp(tp, o) {
    var kls = String(tp.kelas || '').trim();
    return tp.kurikulum === o.kurikulum && tp.mapel === o.mapel && (kls ? kls === String(o.kelas) : tp.fase === fase(o.kelas));
  }
  function urutTp(a) { return a.slice().sort(function (x, y) { return (Number(x.urutan) || 999) - (Number(y.urutan) || 999); }); }
  /** Bagi TP ke semester: kolom semester bila diisi; bila kosong, separuh pertama → semester 1. */
  function tpSemester(tpRows, smt) {
    var semua = urutTp(tpRows), adaKolom = semua.some(function (t) { return String(t.semester || '').trim(); });
    if (adaKolom) return semua.filter(function (t) { return String(t.semester).trim() === String(smt); });
    var tengah = Math.ceil(semua.length / 2);
    return Number(smt) === 2 ? semua.slice(tengah) : semua.slice(0, tengah);
  }

  function susunAtp(cpRows, tpRows) {
    return {
      cp: cpRows.map(function (c) { return { elemen: c.elemen, cp: c.cp }; }),
      atp: urutTp(tpRows).map(function (t, i) { return { no: i + 1, elemen: t.elemen, tp: t.tp, materi: t.materi, kelas: t.kelas || '', jp: t.jp }; })
    };
  }
  function susunProta(tpRows, mef1, mef2, jpMinggu) {
    var jpm = Number(jpMinggu) || 0, baris = [], rekap = [];
    [1, 2].forEach(function (s) {
      var tp = tpSemester(tpRows, s), mef = s === 1 ? mef1 : mef2, pakai = 0;
      tp.forEach(function (t, i) { var jp = Number(t.jp) || 0; pakai += jp; baris.push({ semester: s, no: i + 1, tp: t.tp, materi: t.materi, jp: jp, minggu: jpm ? Math.ceil(jp / jpm) : '', ket: '' }); });
      var me = mef && mef.ok ? mef.total.efektif : null, ada = me != null && jpm ? me * jpm : null;
      rekap.push({ semester: s === 1 ? 'Semester 1 (Ganjil)' : 'Semester 2 (Genap)', mingguEfektif: me == null ? 'Kalender belum diisi' : me, jpTersedia: ada == null ? '-' : ada, jpTerpakai: pakai,
        status: ada == null ? 'Belum dapat dicek' : pakai > ada ? 'Melebihi ' + (pakai - ada) + ' JP' : 'Sesuai (sisa ' + (ada - pakai) + ' JP)' });
    });
    return { prota: baris, rekap: rekap };
  }
  /** PROSEM: TP ditempatkan berurutan pada minggu efektif, sesuai kebutuhan minggu = ceil(JP / JP per minggu). */
  function susunProsem(tpRows, mef, jpMinggu) {
    var jpm = Number(jpMinggu) || 0, catatan = [];
    if (!mef || !mef.ok) return { prosem: { bulan: [], baris: [] }, catatan: [(mef && mef.peringatan) || 'Kalender pendidikan belum diisi Admin.'] };
    var slot = []; mef.bulan.forEach(function (b, bi) { b.pekan.forEach(function (p, pi) { if (p.efektif) slot.push([bi, pi]); }); });
    var pos = 0, baris = urutTp(tpRows).map(function (t, i) {
      var jp = Number(t.jp) || 0, butuh = jpm ? Math.max(1, Math.ceil(jp / jpm)) : 1, sel = mef.bulan.map(function (b) { return b.pekan.map(function () { return 0; }); });
      for (var k = 0; k < butuh && pos < slot.length; k++, pos++) sel[slot[pos][0]][slot[pos][1]] = 1;
      return { no: i + 1, tp: t.tp, materi: t.materi, jp: jp, sel: sel };
    });
    var perlu = baris.reduce(function (a, b) { return a + (jpm ? Math.max(1, Math.ceil(b.jp / jpm)) : 1); }, 0);
    if (!jpm) catatan.push('JP per minggu belum diisi; tiap tujuan dialokasikan 1 minggu.');
    if (perlu > slot.length) catatan.push('Kebutuhan ' + perlu + ' minggu melebihi ' + slot.length + ' minggu efektif. Kurangi alokasi atau gabungkan tujuan.');
    else catatan.push('Terpakai ' + perlu + ' dari ' + slot.length + ' minggu efektif; sisa ' + (slot.length - perlu) + ' minggu untuk asesmen sumatif/cadangan.');
    catatan.push('Kolom abu-abu = minggu tidak efektif menurut kalender pendidikan.');
    return { prosem: { bulan: mef.bulan.map(function (b) { return { nama: b.nama, tahun: b.tahun, efektif: b.pekan.map(function (p) { return p.efektif; }) }; }), baris: baris }, catatan: catatan };
  }
  function susunMef(mef) {
    if (!mef.ok) return { rincian: [], rekap: {}, aturan: [mef.peringatan] };
    return {
      rincian: mef.bulan.map(function (b, i) { return { no: i + 1, bulan: b.nama + ' ' + b.tahun, minggu: b.minggu, tidak: b.tidak, efektif: b.efektif, hari: b.hari, ket: b.ket || '-' }; }),
      rekap: { minggu: mef.total.minggu, tidak: mef.total.tidak, efektif: mef.total.efektif, hari: mef.total.hari, jp: mef.total.jp ? mef.total.jp + ' JP' : '-' },
      aturan: ['Tanggal libur, cuti bersama, ujian, dan kegiatan sekolah diambil dari Kalender Pendidikan yang diisi Admin.',
        'Hari belajar: Senin–' + (mef.hariBelajar === 6 ? 'Sabtu' : 'Jumat') + '. Minggu dihitung pada bulan tempat hari Seninnya jatuh.',
        'Minggu dihitung efektif bila memiliki minimal 3 hari belajar efektif.']
    };
  }
  function susunJurnal(rows) {
    return { jurnal: rows.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : (Number(a.jam_ke) || 0) - (Number(b.jam_ke) || 0); }).map(function (j) {
      return { tanggal: tglIndo(j.tanggal), kelas: j.kelas, jam: j.jam_ke, mapel: j.mapel, materi: [j.materi, j.tujuan].filter(String).join(' — '), kegiatan: j.kegiatan,
        hadir: [j.hadir, j.sakit, j.izin, j.alpa].map(function (x) { return Number(x) || 0; }).join('/'), hasil: j.hasil, tl: j.tindak_lanjut, paraf: '' };
    }) };
  }

  /** Bangun objek identitas (sumber: auto). */
  function identitas(jenis, m, cfg) {
    var d = JENIS[jenis], o = {}, k = kur(m.kurikulum);
    var nilai = { sekolah: cfg.NAMA_SEKOLAH || '', mapel: m.mapel || '', kelas: (m.kelas ? romawi(m.kelas) + ' (' + m.kelas + ') / Fase ' + fase(m.kelas) : ''),
      semester: m.semester ? (Number(m.semester) === 2 ? '2 (Genap)' : '1 (Ganjil)') : (jenis === 'prota' || jenis === 'atp' ? '1 dan 2' : ''),
      tahun: m.tahun || cfg.TAHUN_PELAJARAN || '', kurikulum: k.nama, guru: m.guru || '', fase: m.kelas ? 'Fase ' + fase(m.kelas) : '',
      materi: m.materi || '', alokasi: m.alokasi ? m.alokasi + ' JP' + (m.menitJp ? ' (' + m.alokasi + ' × ' + m.menitJp + ' menit)' : '') : '',
      jpMinggu: m.jpMinggu ? m.jpMinggu + ' JP' : '', hariBelajar: (Number(m.hariBelajar) === 6 ? 6 : 5) + ' hari', bulan: m.bulan ? BULAN[Number(String(m.bulan).slice(5, 7)) - 1] + ' ' + String(m.bulan).slice(0, 4) : 'Semua' };
    ID_DASAR.concat(d.bagian[0].tambah || []).forEach(function (p) { if (jenis === 'mef' && p[0] === 'mapel' && !m.mapel) return; o[p[0]] = nilai[p[0]]; });
    return o;
  }
  function labelIdentitas(jenis) { var o = {}; ID_DASAR.concat(JENIS[jenis].bagian[0].tambah || []).forEach(function (p) { o[p[0]] = p[1]; }); return o; }

  /** Bentuk JSON yang diminta dari AI untuk satu bagian. */
  function bentukAi(b) {
    if (b.tipe === 'teks') return '"teks"';
    if (b.tipe === 'daftar') return '["butir", "butir"]';
    if (b.tipe === 'kv') return '{' + b.kunci.map(function (k) { return '"' + k[0] + '": "teks"'; }).join(', ') + '}';
    if (b.tipe === 'tabel') return '[{' + b.kolom.map(function (k) { return '"' + k[0] + '": "teks"'; }).join(', ') + '}]';
    return '"teks"';
  }
  function bagian(jenis, id) { var d = JENIS[jenis]; for (var i = 0; i < d.bagian.length; i++) if (d.bagian[i].id === id) return d.bagian[i]; return null; }

  return {
    KURIKULUM: KURIKULUM, MAPEL: MAPEL, BULAN: BULAN, JENIS: JENIS, URUTAN: URUTAN, JENIS_KAL: JENIS_KAL,
    fase: fase, romawi: romawi, kur: kur, tgl: tgl, iso: iso, tglIndo: tglIndo, rentangSemester: rentangSemester,
    mingguEfektif: mingguEfektif, cocokTp: cocokTp, urutTp: urutTp, tpSemester: tpSemester,
    susunAtp: susunAtp, susunProta: susunProta, susunProsem: susunProsem, susunMef: susunMef, susunJurnal: susunJurnal,
    identitas: identitas, labelIdentitas: labelIdentitas, bentukAi: bentukAi, bagian: bagian
  };
})();
if (typeof module !== 'undefined') module.exports = SKEMA;
