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
      regulasi: 'Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025 tentang Capaian Pembelajaran pada PAUD, Jenjang Pendidikan Dasar, dan Menengah (berlaku 16 Juli 2025; untuk Pendidikan Agama dan Budi Pekerti mengikuti perubahan Keputusan Kepala BKPDM Nomor 020 Tahun 2026), struktur kurikulum Permendikdasmen Nomor 13 Tahun 2025, dan Panduan Pembelajaran dan Asesmen dengan Pendekatan Pembelajaran Mendalam',
      sebutan: 'murid',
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
      regulasi: 'Keputusan Kepala BSKAP Kemendikbudristek Nomor 032/H/KR/2024 tentang Capaian Pembelajaran pada Kurikulum Merdeka, struktur kurikulum Permendikbudristek Nomor 12 Tahun 2024 sebagaimana diubah Permendikdasmen Nomor 13 Tahun 2025, dan Panduan Pembelajaran dan Asesmen Kurikulum Merdeka',
      sebutan: 'peserta didik',
      catatanAi: 'Gunakan istilah Kurikulum Merdeka: Capaian Pembelajaran, Tujuan Pembelajaran, Profil Pelajar Pancasila, pembelajaran berdiferensiasi, asesmen diagnostik/formatif/sumatif.'
    }
  };

  var MAPEL = ['Pendidikan Agama Islam dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika',
    'Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'Seni Rupa', 'Seni Musik', 'Seni Tari', 'Seni Teater',
    'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', 'Bahasa Inggris', 'Koding dan Kecerdasan Artifisial', 'Muatan Lokal'];

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  /* Kategori Kalender Pendidikan mengikuti format resmi Disdik (legenda kalender + kolom Analisis Kalender Pendidikan).
     kat: kolom analisis · kelompok: libur (hari libur) | hetb (hari efektif tanpa belajar) | info | batas */
  var KAL = {
    'libur nasional': { label: 'Libur Nasional', kat: 'nasional', kelompok: 'libur', warna: '#C00000', teks: '#fff' },
    'libur khusus': { label: 'Libur khusus (awal Ramadan & Idul Fitri)', kat: 'khusus', kelompok: 'libur', warna: '#A5A5A5', teks: '#111' },
    'libur semester': { label: 'Libur Semester', kat: 'semester', kelompok: 'libur', warna: '#DA9EA8', teks: '#111' },
    'libur akhir tahun': { label: 'Libur Akhir Tahun Pelajaran', kat: 'akhir', kelompok: 'libur', warna: '#E6B8C0', teks: '#111' },
    'cuti bersama': { label: 'Cuti Bersama / Libur Daerah', kat: 'cuti', kelompok: 'libur', warna: '#D9D2E9', teks: '#111' },
    'awal masuk': { label: 'Hari Pertama Masuk Sekolah', kat: 'awal', kelompok: 'hetb', warna: '#00B0F0', teks: '#111' },
    'mpls': { label: 'MPLS', kat: 'mpls', kelompok: 'hetb', warna: '#4A86E8', teks: '#fff' },
    'penilaian': { label: 'Penilaian Formatif/Sumatif', kat: 'penilaian', kelompok: 'hetb', warna: '#FFC000', teks: '#111' },
    'pembagian rapor': { label: 'Penandatanganan / Pembagian Rapor', kat: 'rapor', kelompok: 'hetb', warna: '#B4A7D6', teks: '#111' },
    'tka': { label: 'Perkiraan TKA', kat: 'lain', kelompok: 'hetb', warna: '#92D050', teks: '#111' },
    'kegiatan sekolah': { label: 'Kegiatan Khusus Sekolah (lain-lain)', kat: 'lain', kelompok: 'hetb', warna: '#F9CB9C', teks: '#111' },
    'peringatan': { label: 'Hari Peringatan (tetap masuk)', kat: '', kelompok: 'info', warna: '', teks: '' },
    'hari efektif': { label: 'Batas Masa Belajar Semester', kat: '', kelompok: 'batas', warna: '', teks: '' }
  };
  var ALIAS_KAL = { 'libur': 'libur nasional', 'ujian': 'penilaian', 'libur umum': 'libur nasional', 'hari pertama masuk sekolah': 'awal masuk', 'rapor': 'pembagian rapor', 'raport': 'pembagian rapor', 'libur semester ganjil': 'libur semester', 'libur akhir semester': 'libur semester' };
  var JENIS_KAL = Object.keys(KAL);
  var WARNA_AKHIR_PEKAN = { warna: '#FF0000', teks: '#fff', label: 'Libur Sabtu–Minggu' };
  function jenisKal(j) { j = String(j || '').toLowerCase().trim(); return KAL[j] ? j : (ALIAS_KAL[j] || j); }

  /* Kelas: tingkat 1–6 + rombel paralel (1A, 1B, 1C, …). Data lama tanpa rombel ('4') tetap dikenali. */
  var ROMBEL = []; [1, 2, 3, 4, 5, 6].forEach(function (k) { ['A', 'B', 'C'].forEach(function (r) { ROMBEL.push(k + r); }); });
  function tingkat(kelas) {   // '4', '4A', 'Kelas 4', 'IV A' → 4
    var t = String(kelas || ''), d = t.match(/\d+/); if (d) return parseInt(d[0], 10) || 0;
    var r = t.trim().toUpperCase().replace(/^KELAS\s+/, '').match(/^(VI|IV|V|III|II|I)\b/);
    return r ? { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 }[r[1]] : 0;
  }
  function rombel(kelas) { var m = String(kelas || '').match(/^\s*\d+\s*([A-Za-z]+)/); return m ? m[1].toUpperCase() : ''; }
  function fase(kelas) { var k = tingkat(kelas); return k <= 2 ? 'A' : k <= 4 ? 'B' : 'C'; }
  function romawi(n) { var r = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][tingkat(n)]; return r ? r + (rombel(n) ? ' ' + rombel(n) : '') : String(n || ''); }
  function kur(k) { return KURIKULUM[k] || KURIKULUM.Merdeka; }

  /* Identitas standar (sumber: auto) — kunci yang sama di semua dokumen */
  /** Kolom resmi "Analisis Kalender Pendidikan" (Disdik): hari libur, kegiatan khusus sekolah (HETB), hari & minggu efektif. */
  var KOLOM_ANALISIS = [['no', 'No', 3], ['bulan', 'Bulan', 7.5], ['jumlahHari', 'Jml Hari', 4.5], ['sabtu', 'Sabtu', 4.5], ['ahad', 'Minggu', 4.5], ['nasional', 'Umum / Nasional', 5], ['khusus', 'Puasa / Idul Fitri', 5],
    ['semester', 'Semester', 4.5], ['akhir', 'Akhir Tahun Pel.', 5], ['cuti', 'Khusus', 4.5], ['libur', 'Jml Libur', 4.5], ['awal', 'Awal Masuk', 4.5], ['mpls', 'MPLS', 4.5], ['penilaian', 'Formatif / Sumatif', 5],
    ['rapor', 'Bagi Rapor', 4.5], ['lain', 'Lain-lain', 4.5], ['hetb', 'Jml HETB', 4.5], ['sekolah', 'Hari Efektif Sekolah', 5], ['hari', 'Hari Efektif Belajar', 5], ['mingguSekolah', 'Minggu Efektif Sekolah', 5], ['efektif', 'Minggu Efektif', 5]];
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
        { id: 'rincian', judul: 'Perincian Jumlah Minggu dan Hari Efektif', tipe: 'tabel', sumber: 'susun', kolom: KOLOM_ANALISIS },
        { id: 'rekap', judul: 'Rekap Semester', tipe: 'kv', sumber: 'susun', kunci: [['hari', 'Jumlah hari efektif belajar'], ['sekolah', 'Jumlah hari efektif sekolah'], ['efektif', 'Jumlah minggu efektif'], ['jp', 'Jam pelajaran efektif']] },
        { id: 'kegiatan', judul: 'Rincian Kegiatan Kalender Pendidikan', tipe: 'tabel', sumber: 'susun', kolom: [['no', 'No', 6], ['tanggal', 'Tanggal, Bulan, dan Tahun', 28], ['uraian', 'Uraian Kegiatan', 46], ['jenis', 'Kategori', 20]] },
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

  function bulat1(x) { return Math.round(x * 10) / 10; }
  /** Normalisasi entri kalender (tanggal UTC, jenis resmi). */
  function siapkanKal(kalender) {
    return (kalender || []).filter(function (k) { return !isNaN(tgl(k.mulai)); }).map(function (k) {
      var a = tgl(k.mulai), b = tgl(k.selesai || k.mulai); return { a: a, b: isNaN(b) || b < a ? a : b, jenis: jenisKal(k.jenis), ket: k.keterangan || '', mulai: k.mulai, selesai: k.selesai || k.mulai };
    });
  }
  var PRIORITAS = ['libur nasional', 'libur khusus', 'libur semester', 'libur akhir tahun', 'cuti bersama', 'awal masuk', 'mpls', 'penilaian', 'pembagian rapor', 'tka', 'kegiatan sekolah'];
  /**
   * Kategori satu hari (satu kategori per hari, tanpa hitung ganda):
   * Sabtu/Minggu → libur (urutan prioritas) → di luar masa belajar → kegiatan khusus sekolah (HETB) → efektif belajar.
   */
  function kategoriHari(t, kal, hb, batas) {
    var dow = new Date(t).getUTCDay(), ket = [];
    kal.forEach(function (k) { if (t >= k.a && t <= k.b && k.jenis !== 'hari efektif') ket.push(k.ket || (KAL[k.jenis] || {}).label || k.jenis); });
    if (dow === 0) return { kat: 'ahad', jenis: 'akhir pekan', ket: ket };
    if (dow === 6 && hb === 5) return { kat: 'sabtu', jenis: 'akhir pekan', ket: ket };
    for (var i = 0; i < PRIORITAS.length; i++) {
      var j = PRIORITAS[i];
      for (var x = 0; x < kal.length; x++) if (kal[x].jenis === j && t >= kal[x].a && t <= kal[x].b) {
        if (KAL[j].kelompok === 'libur' || !batas || (t >= batas.a && t <= batas.b)) return { kat: KAL[j].kat, jenis: j, ket: ket };
      }
    }
    if (batas && (t < batas.a || t > batas.b)) return { kat: 'cuti', jenis: 'luar', ket: ket.length ? ket : ['Di luar masa belajar'] };
    return { kat: 'efektif', jenis: '', ket: ket };
  }
  function batasMasa(kal, mulai, selesai) {
    var bt = kal.filter(function (k) { return k.jenis === 'hari efektif' && k.b >= mulai && k.a <= selesai; });
    return bt.length ? { a: Math.min.apply(null, bt.map(function (k) { return k.a; })), b: Math.max.apply(null, bt.map(function (k) { return k.b; })) } : null;
  }
  /**
   * Analisis Minggu Efektif — format resmi "Analisis Kalender Pendidikan" (Disdik), hanya dari REF_KALENDER.
   * Jumlah Hari Efektif Sekolah = Jumlah Hari − Hari Libur; Hari Efektif Belajar = Hari Efektif Sekolah − Kegiatan Khusus (HETB);
   * Minggu Efektif = Hari Efektif Belajar ÷ hari belajar per minggu (5 atau 6).
   */
  function mingguEfektif(kalender, o) {
    o = o || {}; var hb = Number(o.hariBelajar) === 6 ? 6 : 5, r = rentangSemester(o.tahun, o.semester);
    var KOSONG = function () { return { jumlahHari: 0, sabtu: 0, ahad: 0, nasional: 0, khusus: 0, semester: 0, akhir: 0, cuti: 0, libur: 0, awal: 0, mpls: 0, penilaian: 0, rapor: 0, lain: 0, hetb: 0, sekolah: 0, hari: 0, mingguSekolah: 0, efektif: 0, minggu: 0, tidak: 0 }; };
    var hasil = { ok: false, peringatan: '', bulan: [], total: KOSONG(), hariBelajar: hb, semester: Number(o.semester) === 2 ? 2 : 1 };
    hasil.total.jp = 0;
    if (!r) { hasil.peringatan = 'Tahun pelajaran tidak valid (contoh: 2025/2026).'; return hasil; }
    var kal = siapkanKal(kalender).filter(function (k) { return k.b >= r.mulai && k.a <= r.selesai; });
    if (!kal.length) { hasil.peringatan = 'Kalender pendidikan semester ini belum diisi Admin. Analisis Minggu Efektif tidak dihitung.'; return hasil; }
    var batas = batasMasa(kal, r.mulai, r.selesai), peta = {}, urut = [];
    for (var t = r.mulai; t <= r.selesai; t += HARI) {
      var d = new Date(t), kb = d.getUTCFullYear() * 12 + d.getUTCMonth();
      if (!peta[kb]) { peta[kb] = KOSONG(); peta[kb].kunci = kb; peta[kb].ketMap = {}; urut.push(kb); }
      var b = peta[kb], k = kategoriHari(t, kal, hb, batas); b.jumlahHari++;
      if (k.kat !== 'efektif') b[k.kat]++;
      k.ket.forEach(function (x) { if (k.kat !== 'ahad' && k.kat !== 'sabtu') b.ketMap[x] = 1; });
    }
    // pekan (Senin) untuk penjadwalan PROSEM: efektif bila ≥ 3 hari belajar
    var senin = r.mulai - ((new Date(r.mulai).getUTCDay() + 6) % 7) * HARI;
    for (var s2 = senin; s2 <= r.selesai; s2 += 7 * HARI) {
      var kb2 = s2 < r.mulai ? urut[0] : new Date(s2).getUTCFullYear() * 12 + new Date(s2).getUTCMonth(), ef = 0;
      for (var h = 0; h < hb; h++) { var th = s2 + h * HARI; if (th >= r.mulai && th <= r.selesai && kategoriHari(th, kal, hb, batas).kat === 'efektif') ef++; }
      var bb = peta[kb2]; if (!bb) continue; (bb.pekan = bb.pekan || []).push({ mulai: iso(s2), hari: ef, efektif: ef >= 3 });
    }
    urut.forEach(function (kb) {
      var b = peta[kb];
      b.libur = b.sabtu + b.ahad + b.nasional + b.khusus + b.semester + b.akhir + b.cuti;
      b.hetb = b.awal + b.mpls + b.penilaian + b.rapor + b.lain;
      b.sekolah = b.jumlahHari - b.libur; b.hari = b.sekolah - b.hetb;
      b.mingguSekolah = bulat1(b.sekolah / hb); b.efektif = bulat1(b.hari / hb);
      b.pekan = b.pekan || []; b.minggu = b.pekan.length; b.tidak = Math.max(0, bulat1(b.minggu - b.efektif));
      b.nama = BULAN[kb % 12]; b.tahun = Math.floor(kb / 12); b.ket = Object.keys(b.ketMap).join('; '); delete b.ketMap; delete b.kunci;
      hasil.bulan.push(b);
      Object.keys(hasil.total).forEach(function (x) { if (typeof b[x] === 'number' && x !== 'efektif' && x !== 'mingguSekolah' && x !== 'tidak') hasil.total[x] += b[x]; });
    });
    hasil.total.mingguSekolah = bulat1(hasil.total.sekolah / hb); hasil.total.efektif = bulat1(hasil.total.hari / hb);
    hasil.total.tidak = Math.max(0, bulat1(hasil.total.minggu - hasil.total.efektif));
    hasil.total.jp = Math.floor(hasil.total.hari * (Number(o.jpMinggu) || 0) / hb);
    hasil.ok = true; return hasil;
  }

  /** Teks tanggal ala Kaldik: "13 - 17 Juli 2026", "22 Desember 2026 - 4 Januari 2027". */
  function teksRentang(mulai, selesai) {
    var a = tgl(mulai), b = tgl(selesai || mulai); if (isNaN(a)) return mulai || ''; if (isNaN(b) || b === a) return tglIndo(mulai);
    var da = new Date(a), db = new Date(b);
    if (da.getUTCFullYear() !== db.getUTCFullYear()) return tglIndo(mulai) + ' - ' + tglIndo(selesai);
    if (da.getUTCMonth() !== db.getUTCMonth()) return da.getUTCDate() + ' ' + BULAN[da.getUTCMonth()] + ' - ' + tglIndo(selesai);
    return da.getUTCDate() + ' - ' + tglIndo(selesai);
  }
  /**
   * Kalender Pendidikan format resmi satu tahun pelajaran: 12 bulan (Juli–Juni), tiap hari berkategori,
   * Rincian Kalender Pendidikan, dan Analisis Kalender Pendidikan dua semester.
   */
  function kaldik(kalender, o) {
    o = o || {}; var hb = Number(o.hariBelajar) === 6 ? 6 : 5, y = String(o.tahun || '').match(/(\d{4})\D+(\d{4})/);
    if (!y) return { ok: false, peringatan: 'Tahun pelajaran tidak valid.' };
    var mulai = Date.UTC(+y[1], 6, 1), selesai = Date.UTC(+y[2], 5, 30), kal = siapkanKal(kalender).filter(function (k) { return k.b >= mulai && k.a <= selesai; });
    var b1 = batasMasa(kal, mulai, Date.UTC(+y[1], 11, 31)), b2 = batasMasa(kal, Date.UTC(+y[2], 0, 1), selesai), bulan = [];
    for (var m = 0; m < 12; m++) {
      var th = m < 6 ? +y[1] : +y[2], bl = (m + 6) % 12, hari = [], n = new Date(Date.UTC(th, bl + 1, 0)).getUTCDate();
      for (var d = 1; d <= n; d++) {
        var t = Date.UTC(th, bl, d), k = kategoriHari(t, kal, hb, m < 6 ? b1 : b2);
        hari.push({ tgl: d, dow: new Date(t).getUTCDay(), jenis: k.jenis, kat: k.kat, ket: k.ket });
      }
      bulan.push({ nama: BULAN[bl], tahun: th, hari: hari });
    }
    var rincian = kal.filter(function (k) { return k.jenis !== 'hari efektif'; }).sort(function (a, b) { return a.a - b.a || a.b - b.b; })
      .map(function (k, i) { return { no: i + 1, tanggal: teksRentang(k.mulai, k.selesai), uraian: k.ket || (KAL[k.jenis] || {}).label || k.jenis, jenis: (KAL[k.jenis] || {}).label || k.jenis, kode: k.jenis }; });
    return { ok: kal.length > 0, peringatan: kal.length ? '' : 'Kalender pendidikan tahun pelajaran ini belum diisi Admin.', tahun: y[1] + '/' + y[2], hariBelajar: hb, bulan: bulan, rincian: rincian,
      analisis: [mingguEfektif(kalender, { tahun: o.tahun, semester: 1, hariBelajar: hb }), mingguEfektif(kalender, { tahun: o.tahun, semester: 2, hariBelajar: hb })] };
  }

  /* ---------------------- Impor Kaldik resmi (teks bebas) ---------------------- */
  var BLN_ALIAS = { jan: 0, januari: 0, feb: 1, februari: 1, febuari: 1, pebruari: 1, mar: 2, maret: 2, apr: 3, april: 3, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6, agu: 7, agt: 7, agus: 7, agustus: 7, sep: 8, sept: 8, september: 8, okt: 9, oktober: 9, nov: 10, nop: 10, november: 10, nopember: 10, des: 11, desember: 11 };
  /**
   * "24 Juni -11 Juli 2026", "13 - 17 Juli 2026", "22 Des 2026 - 4 Jan 2027", "8-10 Febuari 2027", "6  Juni 2027".
   * Tahun yang tidak cocok dengan tahun pelajaran (mis. salah ketik 2025) disesuaikan: Juli–Desember → tahun pertama, Januari–Juni → tahun kedua.
   */
  function parseTglIndo(teks, tahunTP) {
    var s = String(teks || '').toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim(), y = String(tahunTP || '').match(/(\d{4})\D+(\d{4})/), catatan = '';
    s = s.replace(/(\d{4})/g, ' #$1 ');
    var bag = s.split('-').map(function (x) { return x.trim(); }).filter(String), titik = [];
    bag.forEach(function (x) { var hari = (x.match(/(^|\s)(\d{1,2})(?=\s|$)/) || [])[2], bln = null, th = (x.match(/#(\d{4})/) || [])[1]; x.replace(/[a-z]+/g, function (w) { if (BLN_ALIAS[w] !== undefined && bln === null) bln = BLN_ALIAS[w]; return w; }); titik.push({ d: hari ? +hari : null, m: bln, y: th ? +th : null }); });
    if (!titik.length || titik.every(function (p) { return p.d === null; })) return { mulai: '', selesai: '', catatan: 'Tanggal tidak spesifik — isi manual.' };
    for (var i = titik.length - 2; i >= 0; i--) { if (titik[i].m === null) titik[i].m = titik[i + 1].m; if (titik[i].y === null) titik[i].y = titik[i + 1].y; }
    var a = titik[0], b = titik[titik.length - 1];
    if (a.m === null || a.d === null) return { mulai: '', selesai: '', catatan: 'Tanggal tidak terbaca — isi manual.' };
    function sesuaikan(p) {                                                   // tahun di luar tahun pelajaran (salah ketik) → disesuaikan menurut bulan
      if (!y || !p.y) { if (y && !p.y) p.y = p.m >= 6 ? +y[1] : +y[2]; return; }
      if (p.y !== +y[1] && p.y !== +y[2]) { var harus = p.m >= 6 ? +y[1] : +y[2]; catatan = 'Tahun disesuaikan dengan tahun pelajaran (' + p.y + ' → ' + harus + ').'; p.y = harus; }
    }
    sesuaikan(a); if (b.d === null) b = a; else if (b !== a) sesuaikan(b);
    var ia = iso(Date.UTC(a.y, a.m, a.d)), ib = iso(Date.UTC(b.y, b.m, b.d));
    if (ib < ia) ib = ia;
    return { mulai: ia, selesai: ib, catatan: catatan };
  }
  /** Tebak kategori resmi dari uraian kegiatan Kaldik. */
  function tebakJenis(uraian, mulai) {
    var u = String(uraian || '').toLowerCase(), bl = Number(String(mulai || '').slice(5, 7));
    if (/libur akhir semester genap|libur akhir tahun|kenaikan kelas/.test(u)) return 'libur akhir tahun';
    if (/libur (akhir )?semester|libur semester/.test(u)) return 'libur semester';
    if (/libur khusus|awal rama|ramadhan|ramadan|idul ?fitri|lebaran/.test(u) && /libur|perkiraan libur/.test(u)) return 'libur khusus';
    if (/cuti bersama|libur daerah/.test(u)) return 'cuti bersama';
    if (/sumpah pemuda|hari pahlawan|pendidikan nasional|hari jadi|hari guru|hari anak|kesaktian|hari ibu|hari kartini|hari batik|hari santri/.test(u)) return 'peringatan';
    if (/hari pertama|awal masuk|awal tahun (ajaran|pelajaran)/.test(u)) return 'awal masuk';
    if (/\bmpls\b|pengenalan lingkungan/.test(u)) return 'mpls';
    if (/\btka\b|tes kemampuan akademik|asesmen nasional|\banbk\b/.test(u)) return 'tka';
    if (/\b(sumatif|formatif|penilaian|asesmen|ujian|pts|pas|pat|sts|sas)\b/.test(u)) return 'penilaian';
    if (/\b(rapor|raport)\b/.test(u)) return 'pembagian rapor';
    if (/\b(spmb|ppdb|class ?meeting|porseni|kegiatan)\b/.test(u)) return 'kegiatan sekolah';
    if (/idul|natal|tahun baru|isra|mi.?raj|imlek|nyepi|jumat agung|wafat|paskah|waisak|kenaikan|buruh|pancasila|maulid|kemerdekaan|hijri|muharram|hari raya/.test(u)) return 'libur nasional';
    return bl ? 'kegiatan sekolah' : 'kegiatan sekolah';
  }

  /* ---------------------- Penyusun deterministik ---------------------- */
  /** Pencocokan referensi yang toleran: huruf besar/kecil, spasi & tanda baca, "Kurikulum …", "Fase …", "Kelas …". */
  function normTeks(x) { return String(x == null ? '' : x).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function samaKur(a, b) { var f = function (x) { return normTeks(x).replace(/^kurikulum /, ''); }; return f(a) === f(b); }
  function samaFase(a, b) { var f = function (x) { return normTeks(x).replace(/^fase /, ''); }; return f(a) === f(b); }
  function cocokCp(c, o) { return samaKur(c.kurikulum, o.kurikulum) && normTeks(c.mapel) === normTeks(o.mapel) && samaFase(c.fase, fase(o.kelas)); }
  function cocokTp(tp, o) {
    var kls = String(tp.kelas || '').trim();
    return samaKur(tp.kurikulum, o.kurikulum) && normTeks(tp.mapel) === normTeks(o.mapel) && (kls ? tingkat(kls) === tingkat(o.kelas) : samaFase(tp.fase, fase(o.kelas)));
  }
  /** TP otomatis bila guru tidak memilih: TP semester ini yang sesuai Materi Pokok; bila tak ada yang sesuai, semua TP semester ini. */
  function tpOtomatis(tpRows, smt, materi) {
    var sem = tpSemester(tpRows, smt); if (!sem.length) sem = urutTp(tpRows);
    var buang = { dan: 1, atau: 1, yang: 1, dengan: 1, untuk: 1, pada: 1, dalam: 1, serta: 1, dari: 1, materi: 1, peserta: 1, didik: 1, murid: 1 };
    var kata = normTeks(materi).split(' ').filter(function (w) { return w.length > 2 && !buang[w]; });
    if (!kata.length) return sem;
    function pilih(rows) {
      var skor = rows.map(function (t) { var h = ' ' + normTeks([t.materi, t.tp, t.elemen].join(' ')) + ' '; return kata.filter(function (w) { return h.indexOf(w) > -1; }).length; });
      var maks = Math.max.apply(null, [0].concat(skor)); if (!maks) return [];
      return rows.filter(function (t, i) { return skor[i] >= Math.max(1, Math.ceil(maks / 2)); });
    }
    var cocok = pilih(sem); if (!cocok.length) cocok = pilih(urutTp(tpRows));
    return cocok.length ? cocok : sem;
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
      var me = mef && mef.ok ? mef.total.efektif : null, ada = me != null && jpm ? Math.floor(mef.total.hari * jpm / (mef.hariBelajar || 5)) : null;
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
  function susunMef(mef, kalender) {
    if (!mef.ok) return { rincian: [], rekap: {}, kegiatan: [], aturan: [mef.peringatan] };
    var rows = mef.bulan.map(function (b, i) { var o = { no: i + 1, bulan: b.nama + ' ' + b.tahun }; KOLOM_ANALISIS.slice(2).forEach(function (k) { o[k[0]] = b[k[0]]; }); return o; });
    var jml = { no: '', bulan: 'JUMLAH SEMESTER ' + (mef.semester === 2 ? 'GENAP' : 'GANJIL') }; KOLOM_ANALISIS.slice(2).forEach(function (k) { jml[k[0]] = mef.total[k[0]]; });
    var r = mef.bulan.length ? { a: Date.UTC(mef.bulan[0].tahun, BULAN.indexOf(mef.bulan[0].nama), 1), b: Date.UTC(mef.bulan[mef.bulan.length - 1].tahun, BULAN.indexOf(mef.bulan[mef.bulan.length - 1].nama) + 1, 0) } : null;
    var keg = r ? siapkanKal(kalender).filter(function (k) { return k.jenis !== 'hari efektif' && k.b >= r.a && k.a <= r.b; }).sort(function (x, y) { return x.a - y.a; })
      .map(function (k, i) { return { no: i + 1, tanggal: teksRentang(k.mulai, k.selesai), uraian: k.ket || (KAL[k.jenis] || {}).label || k.jenis, jenis: (KAL[k.jenis] || {}).label || k.jenis }; }) : [];
    return {
      rincian: rows.concat([jml]),
      rekap: { hari: mef.total.hari + ' hari', sekolah: mef.total.sekolah + ' hari', efektif: mef.total.efektif + ' minggu', jp: mef.total.jp ? mef.total.jp + ' JP' : '-' },
      kegiatan: keg,
      aturan: ['Format mengikuti Analisis Kalender Pendidikan resmi Dinas Pendidikan; tanggal diambil dari Kalender Pendidikan yang diisi Admin.',
        'Hari Efektif Sekolah = Jumlah Hari − Hari Libur (Sabtu' + (mef.hariBelajar === 6 ? ' tidak libur' : '') + ', Minggu, libur nasional, libur khusus, libur semester, akhir tahun pelajaran, cuti bersama).',
        'Hari Efektif Belajar = Hari Efektif Sekolah − Kegiatan Khusus Sekolah (awal masuk, MPLS, formatif/sumatif, pembagian rapor, lain-lain).',
        'Minggu Efektif = Hari Efektif Belajar ÷ ' + mef.hariBelajar + ' hari belajar per minggu. Satu hari dihitung satu kategori (tanpa hitung ganda).']
    };
  }
  /**
   * Rencana jurnal per minggu efektif dari Referensi: TP dialokasikan berurutan ke minggu efektif (sama seperti PROSEM),
   * minggu sisa = asesmen sumatif/remedial/pengayaan. Hasil: [{ mulai, selesai, tp, materi, jp, sisa }]
   */
  function rencanaJurnal(tpRows, mef, jpMinggu) {
    if (!mef || !mef.ok) return [];
    var jpm = Number(jpMinggu) || 0, hb = mef.hariBelajar === 6 ? 6 : 5, minggu = [];
    mef.bulan.forEach(function (b) { b.pekan.forEach(function (p) { if (p.efektif) minggu.push(p.mulai); }); });
    var tp = urutTp(tpRows), out = [], pos = 0;
    var akhir = function (m) { var d = new Date(tgl(m) + (hb - 1) * 864e5); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
    tp.forEach(function (t) {
      var jp = Number(t.jp) || 0, butuh = jpm ? Math.max(1, Math.ceil(jp / jpm)) : 1;
      for (var k = 0; k < butuh && pos < minggu.length; k++, pos++) out.push({ mulai: minggu[pos], selesai: akhir(minggu[pos]), tp: t.tp, materi: t.materi || '', jp: jpm || jp, ke: k + 1, dari: butuh });
    });
    for (; pos < minggu.length; pos++) out.push({ mulai: minggu[pos], selesai: akhir(minggu[pos]), tp: '', materi: tp.length ? 'Asesmen sumatif / remedial / pengayaan' : '', jp: jpm, sisa: true });
    return out;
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
    var nilai = { sekolah: cfg.NAMA_SEKOLAH || '', mapel: m.mapel || '', kelas: (m.kelas ? romawi(m.kelas) + ' / Fase ' + fase(m.kelas) : ''),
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
    KURIKULUM: KURIKULUM, MAPEL: MAPEL, BULAN: BULAN, JENIS: JENIS, URUTAN: URUTAN, JENIS_KAL: JENIS_KAL, KAL: KAL, WARNA_AKHIR_PEKAN: WARNA_AKHIR_PEKAN, KOLOM_ANALISIS: KOLOM_ANALISIS, ROMBEL: ROMBEL,
    jenisKal: jenisKal, tingkat: tingkat, rombel: rombel, kaldik: kaldik, teksRentang: teksRentang, parseTglIndo: parseTglIndo, tebakJenis: tebakJenis, kategoriHari: kategoriHari,
    fase: fase, romawi: romawi, kur: kur, tgl: tgl, iso: iso, tglIndo: tglIndo, rentangSemester: rentangSemester,
    mingguEfektif: mingguEfektif, cocokTp: cocokTp, cocokCp: cocokCp, rencanaJurnal: rencanaJurnal, tpOtomatis: tpOtomatis, normTeks: normTeks, urutTp: urutTp, tpSemester: tpSemester,
    susunAtp: susunAtp, susunProta: susunProta, susunProsem: susunProsem, susunMef: susunMef, susunJurnal: susunJurnal,
    identitas: identitas, labelIdentitas: labelIdentitas, bentukAi: bentukAi, bagian: bagian
  };
})();
if (typeof module !== 'undefined') module.exports = SKEMA;
