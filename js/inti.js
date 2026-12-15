/* =====================================================================
   inti.js — mesin aplikasi SI-PERAK AI (pola gas-scale-turbo2)
   API (POST text/plain, ulang otomatis untuk baca) · Data (SWR + dedupe + epoch + batch + prefetch)
   · Sesi (login 1 panggilan, F5 tanpa menunggu) · Router instan · UI (toast, modal) · Tema · PWA
   ===================================================================== */
var CFG = window.CONFIG || {};
var VERSI = '1.2.0';
/* ------------------------------ util ------------------------------ */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ic(n, c) { return '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function debounce(fn, ms) { var t, a, s; var f = function () { a = arguments; s = this; clearTimeout(t); t = setTimeout(function () { t = null; fn.apply(s, a); }, ms); }; f.flush = function () { if (t) { clearTimeout(t); t = null; fn.apply(s, a || []); } }; return f; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var BULAN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tglPendek(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + ' ' + BULAN_S[+m[2] - 1] + ' ' + m[1] : (s || ''); }
function relatif(s) {
  var t = Date.parse(String(s || '').replace(' ', 'T')); if (isNaN(t)) return s || '';
  var d = (Date.now() - t) / 1000; if (d < 60) return 'baru saja'; if (d < 3600) return Math.floor(d / 60) + ' menit lalu'; if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
  if (d < 172800) return 'kemarin'; if (d < 604800) return Math.floor(d / 86400) + ' hari lalu'; return tglPendek(s);
}
function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function salam() { var j = new Date().getHours(); return j < 11 ? 'Selamat Pagi' : j < 15 ? 'Selamat Siang' : j < 18 ? 'Selamat Sore' : 'Selamat Malam'; }
function inisial(n) { return String(n || '?').replace(/^(Ibu|Bapak|Bu|Pak|Hj\.|H\.|Drs\.|Dr\.)\s+/i, '').split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toUpperCase(); }
function muatSkrip(src) {
  muatSkrip.c = muatSkrip.c || {};
  return muatSkrip.c[src] = muatSkrip.c[src] || new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src + '?v=' + VERSI; s.onload = ok; s.onerror = function () { delete muatSkrip.c[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
}
function lencanaStatus(st, revisi) {
  if (revisi) return '<span class="lencana l-revisi">Perlu Revisi</span>';
  return '<span class="lencana l-' + (st || 'belum') + '">' + ({ draf: 'Draf', final: 'Final', disahkan: 'Disahkan' }[st] || 'Belum') + '</span>';
}
function ikonJenis(j, ukuran) { var J = SKEMA.JENIS[j] || { ikon: 'file-text', warna: '#2F6BFF' }; return '<span class="ikon" style="background:' + J.warna + '22;color:' + J.warna + (ukuran ? ';width:' + ukuran + 'px;height:' + ukuran + 'px' : '') + '">' + ic(J.ikon) + '</span>'; }

/* ------------------------------ API ------------------------------ */
var BACA = {};
/* Aksi yang tidak mengubah data (tetapi tidak boleh diulang otomatis karena memanggil AI) — tidak mengosongkan cache. */
var TANPA_UBAH = { 'ai.dok': 1, 'ai.materi': 1 };
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('publik.info dok.verifikasi auth.boot dash.data dok.list dok.get dok.susun ref.list mef.hitung jurnal.list lap.jurnal lap.kelengkapan user.list cfg.get aset.kop aset.ttd sis.status ai.list ai.katalog mef.kaldik jurnal.saran');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields || res.data);
      }
      if (!BACA[action] && !TANPA_UBAH[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
      .then(function (res) {
        self.putus = false; Jaringan.tandai(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Jaringan.tandai(false);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
      });
  },
  hangatkan: function (l) { try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};
var Jaringan = { tandai: function (ok) { var el = $('#offline'); if (el) el.hidden = ok; } };

/* ------------------------------ Data (SWR) ------------------------------ */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) {
            var r = hasil[i] || {};
            if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
          });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { if (k.indexOf('aset.kop|') === 0) return; c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('dok.get|') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); } catch (e) { } }
};
window.addEventListener('pagehide', function () { try { Data.simpanSesi.flush && Data.simpanSesi.flush(); } catch (e) { } });
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ------------------------------ Bilah progres ------------------------------ */
var Muat = { n: 0, t: null,
  mulai: function () { var el = $('#progres'); this.n++; if (!el) return; el.classList.add('jalan'); el.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { el.style.width = '75%'; }, 400); },
  selesai: function () { var el = $('#progres'); this.n = Math.max(0, this.n - 1); if (!el || this.n) return; el.style.width = '100%'; setTimeout(function () { if (!Muat.n) { el.classList.remove('jalan'); el.style.width = '0'; } }, 250); } };

/* ------------------------------ UI ------------------------------ */
var UI = {
  toast: function (pesan, jenis) {
    var w = $('#toasts'), t = document.createElement('div'); t.className = 'toast ' + (jenis || '');
    t.innerHTML = ic(jenis === 'bad' ? 'circle-alert' : jenis === 'warn' ? 'triangle-alert' : jenis === 'ok' ? 'circle-check' : 'info') + '<div>' + esc(pesan) + '</div>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, jenis === 'bad' ? 6000 : 3500);
  },
  galat: function (e) { UI.toast((e && e.message) || 'Terjadi kesalahan.', 'bad'); },
  modal: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'lapis';
    lapis.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="modal-h"><h3>' + esc(o.judul) + '</h3><button class="btn-ikon" data-tutup aria-label="Tutup">' + ic('x') + '</button></div><div class="modal-b">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-k">' + o.kaki + '</div>' : '') + '</div>';
    document.body.appendChild(lapis);
    var tutup = function () { lapis.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc_);
    lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) tutup(); });
    var f = lapis.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 50);
    return { el: lapis, tutup: tutup };
  },
  konfirmasi: function (html, o) {
    o = o || {};
    return new Promise(function (ok) {
      var m = UI.modal({ judul: o.judul || 'Konfirmasi', isi: '<div style="font-size:14.5px">' + html + '</div>', kaki: '<button class="btn btn-sekunder" data-t>Batal</button><button class="btn ' + (o.bahaya ? 'btn-merah' : 'btn-primer') + '" data-y>' + esc(o.ok || 'Ya') + '</button>', saatTutup: function () { ok(false); } });
      m.el.querySelector('[data-t]').onclick = function () { m.tutup(); };
      m.el.querySelector('[data-y]').onclick = function () { o2(); };
      function o2() { var t = m.el; t.remove(); ok(true); }
    });
  },
  sibuk: function (btn, fn) {
    if (!btn) return fn(); var h = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span>' + (btn.dataset.sibuk || 'Memproses…');
    return Promise.resolve().then(fn).finally(function () { btn.disabled = false; btn.innerHTML = h; });
  },
  galatForm: function (form, e) {
    $$('.medan.galat', form).forEach(function (m) { m.classList.remove('galat'); var p = m.querySelector('.pesan-galat'); if (p) p.remove(); });
    if (e && e.fields) Object.keys(e.fields).forEach(function (k) { var i = form.querySelector('[name="' + k + '"]'); var m = i && i.closest('.medan'); if (m) { m.classList.add('galat'); m.insertAdjacentHTML('beforeend', '<span class="pesan-galat">' + esc(e.fields[k]) + '</span>'); } });
  },
  dataForm: function (form) { var o = {}; $$('[name]', form).forEach(function (i) { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value; }); return o; },
  kosong: function (ikon, teks, tombol) { return '<div class="kosong">' + ic(ikon || 'files') + '<div>' + esc(teks) + '</div>' + (tombol || '') + '</div>'; },
  kerangka: function (jenis) {
    if (jenis === 'tabel') return '<div class="kerangka" style="height:44px;margin-bottom:12px"></div>' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="kerangka" style="height:48px;margin-bottom:8px"></div>'; }).join('');
    return '<div class="kerangka" style="height:180px;border-radius:24px;margin-bottom:16px"></div><div class="grid g4">' + [1, 2, 3, 4].map(function () { return '<div class="kerangka" style="height:110px"></div>'; }).join('') + '</div>';
  },
  opsi: function (daftar, pilih, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + daftar.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (String(v) === String(pilih) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
};

/* ------------------------------ Tema & wallpaper ------------------------------ */
var Tema = {
  pasang: function () { var t = localStorage.getItem('tema') || 'gelap'; document.documentElement.dataset.tema = t; var m = $('meta[name=theme-color]'); if (m) m.content = t === 'gelap' ? '#061436' : '#F3F7FF'; },
  ganti: function () { localStorage.setItem('tema', document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap'); this.pasang(); this.ikon(); },
  ikon: function () { var b = $('#btnTema'); if (b) b.innerHTML = ic(document.documentElement.dataset.tema === 'gelap' ? 'sun' : 'moon'); }
};
function urlGambar(id, lebar) { return id ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (lebar || 1920) : ''; }
/** Wallpaper (opacity diatur Admin) HANYA tampil di halaman login. */
function pasangWallpaper(cfg) {
  var w = $('#wallpaper'); if (!w) return;
  var ada = !!(cfg && cfg.wallpaper); document.body.classList.toggle('ada-wall', ada);
  if (ada) { w.style.backgroundImage = 'url("' + urlGambar(cfg.wallpaper) + '")'; w.style.opacity = Math.max(0, Math.min(100, cfg.opacity)) / 100; }
  else { w.style.backgroundImage = ''; w.style.opacity = 0; }
}

/* ------------------------------ Sesi ------------------------------ */
var BOOT = null, ME = null;
var Sesi = {
  uid: 'anon',
  muat: function () { try { var o = JSON.parse(localStorage.getItem('sesi') || 'null'); if (o && o.token) { API.token = o.token; this.uid = o.uid; return true; } } catch (e) { } return false; },
  simpan: function (token, me) { API.token = token; this.uid = me.id; localStorage.setItem('sesi', JSON.stringify({ token: token, uid: me.id })); },
  simpanToken: function (t) { try { var o = JSON.parse(localStorage.getItem('sesi') || '{}'); o.token = t; localStorage.setItem('sesi', JSON.stringify(o)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(localStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b) {
    BOOT = b; ME = b.me; try { localStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    Shell.gambar();
  },
  hapus: function () { try { localStorage.removeItem('boot_' + this.uid); localStorage.removeItem('sesi'); sessionStorage.clear(); } catch (e) { } Data.hapusSemua(); API.token = ''; BOOT = null; ME = null; HST = {}; },
  berakhir: function (pesan) { if (!API.token) return; this.hapus(); UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'warn'); App.layarLogin(); },
  keluar: function () { this.hapus(); location.hash = '#/beranda'; App.layarLogin(); },
  masuk: function (u, sandi) {
    Data.hapusSemua();
    var muat = (Halaman.beranda.muat || function () { return []; })({});
    return T('auth.login', { username: u, sandi: sandi }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      (res.sesudah || []).forEach(function (r, i) { var q = i === 0 ? ['auth.boot', {}] : muat[i - 1]; if (r && r.ok) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      if (!boot || !boot.ok) return Q('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); });
      Sesi.terapkanBoot(boot.data);
    });
  }
};
var HST = {};   // state filter/tab per halaman

/* ------------------------------ Shell ------------------------------ */
var MENU = {
  beranda: ['Beranda', 'house'], perangkat: ['Perangkat Pembelajaran', 'book-open'], jurnal: ['Jurnal Mengajar', 'notebook-pen'],
  'minggu-efektif': ['Kalender & Minggu Efektif', 'calendar-check'], laporan: ['Laporan', 'chart-column'], referensi: ['Referensi CP/ATP & Kalender', 'book-marked'],
  pengguna: ['Manajemen Pengguna', 'users'], pengaturan: ['Pengaturan', 'settings'], profil: ['Profil', 'user']
};
var PERAN_NAMA = { ADMIN: 'Admin', KEPSEK: 'Kepala Sekolah', GURU: 'Guru' };
var Shell = {
  gambar: function () {
    if (!BOOT) return;
    var c = BOOT.cfg, menu = BOOT.menu.filter(function (m) { return m !== 'profil'; }), b = BOOT.badge || {};
    $('#sideNav').innerHTML = menu.map(function (m) { return '<a class="nav-item" href="#/' + m + '" data-menu="' + m + '">' + ic(MENU[m][1]) + '<span>' + MENU[m][0] + '</span>' + (b[m] ? '<span class="jumlah">' + b[m] + '</span>' : '') + '</a>'; }).join('');
    var kur = SKEMA.kur(c.kurikulum);
    $('#kurKartu').innerHTML = '<div class="lbl">' + ic('badge-check', 'sm') + 'Kurikulum Aktif</div><b>' + esc(kur.nama) + '</b><small>Tahun Pelajaran ' + esc(c.tahun) + ' • Semester ' + (c.semester === '2' ? 'Genap' : 'Ganjil') + '</small>';
    $('#chipKur').textContent = 'Kurikulum Aktif: ' + kur.singkat;
    $('#avatar').textContent = inisial(ME.nama); $('#avatar2').textContent = inisial(ME.nama);
    $('#namaTop').textContent = ME.nama; $('#peranTop').textContent = PERAN_NAMA[ME.peran] + (ME.kelas ? ' Kelas ' + SKEMA.romawi(ME.kelas) : '');
    var bawah = ME.peran === 'ADMIN' ? ['beranda', 'perangkat', 'laporan', 'pengaturan'] : ['beranda', 'perangkat', 'jurnal', 'laporan', 'profil'];
    $('#bottomNav').innerHTML = bawah.map(function (m) { return '<a href="#/' + m + '" data-menu="' + m + '">' + ic(MENU[m][1]) + '<span>' + (m === 'perangkat' ? 'Perangkat' : m === 'pengaturan' ? 'Atur' : m === 'minggu-efektif' ? 'Kaldik' : MENU[m][0].split(' ')[0]) + '</span>' + (b[m] ? '<span class="jumlah">' + b[m] + '</span>' : '') + '</a>'; }).join('');
    var nb = $('#notifTitik'), tot = b.perangkat || 0; nb.hidden = !tot; nb.textContent = tot;
    var pb = $('[data-drop=pasang]'); if (pb) pb.hidden = PWA.terpasang();
    Tema.ikon(); this.aktif(Router.id);
  },
  aktif: function (id) {
    var peta = { buat: 'perangkat', dok: 'perangkat' }, m = peta[id] || id;
    $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === m); });
  },
  judul: function (t) { $('#judulTop').textContent = t; document.title = t + ' · SI-PERAK AI'; }
};

/* ------------------------------ Router ------------------------------ */
var Halaman = {};
var Router = {
  seq: 0, id: '', q: {}, params: [], kini: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function () {
    var h = (location.hash || '#/beranda').slice(2), qi = h.indexOf('?'), jalur = qi > -1 ? h.slice(0, qi) : h, qs = qi > -1 ? h.slice(qi + 1) : '', q = {};
    qs.split('&').forEach(function (p) { if (!p) return; var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
    var seg = jalur.split('/').filter(Boolean); return { id: seg[0] || 'beranda', params: seg.slice(1), q: q };
  },
  bolehKe: function (id) {
    var d = Halaman[id]; if (!d) return false; if (d.publik) return true; if (!BOOT) return false;
    if (d.peran) return d.peran.indexOf(ME.peran) > -1;
    return BOOT.menu.indexOf(id) > -1 || ['profil'].indexOf(id) > -1;
  },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var u = this.urai(), d = Halaman[u.id];
    if (!d) { location.replace('#/beranda'); return; }
    if (d.publik) App.layarPublik(); else { document.body.classList.remove('publik'); if (!BOOT) return App.layarLogin(); App.layarShell(); }
    if (!this.bolehKe(u.id)) { location.replace('#/beranda'); return; }
    if (this.kini && this.kini.def.tinggalkan && !opsi.diam) { var izin = this.kini.def.tinggalkan(this.kini); if (izin === false) return; }
    var seq = ++this.seq, self = this, wadah = $('#isi'), el = document.createElement('div');
    el.className = 'isi-hal'; this.id = u.id; this.q = u.q; this.params = u.params;
    var ctx = { el: el, q: u.q, params: u.params, seq: seq, def: d, basi: function () { return seq !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      nanti: function (fn) { ctx._nanti.push(fn); }, _nanti: [] };
    this.kini = ctx; Shell.aktif(u.id); Shell.judul(typeof d.judul === 'function' ? d.judul(ctx) : d.judul); document.body.classList.remove('menu-buka');
    var tampilKerangka = !opsi.diam && setTimeout(function () { if (!ctx.basi() && !el.parentNode && !opsi.diam) { wadah.innerHTML = '<div class="isi-hal">' + UI.kerangka(d.kerangka) + '</div>'; } }, 90);
    var gulir = opsi.diam ? window.scrollY : 0;
    return Promise.resolve().then(function () { return d.render(ctx); }).then(function () {
      clearTimeout(tampilKerangka); if (ctx.basi()) return;
      if (opsi.diam) el.classList.remove('isi-hal');
      wadah.innerHTML = ''; wadah.appendChild(el); window.scrollTo(0, gulir);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }, function (e) {
      clearTimeout(tampilKerangka); if (ctx.basi()) return; console.error(e);
      wadah.innerHTML = '<div class="isi-hal"><div class="kartu">' + UI.kosong('wifi-off', e.message || 'Gagal memuat halaman.', '<div style="margin-top:12px"><button class="btn btn-primer" onclick="Router.tampilkan()">' + ic('refresh-cw') + 'Coba lagi</button></div>') + '</div></div>';
    });
  },
  segarkanDiam: debounce(function () { var k = Router.kini; if (!k || k.def.tanpaSegarDiam || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) return; Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { var i = $('#isi > div'); if (i) i.classList.add('memuat-ulang'); return this.tampilkan({ diam: true }); },
  ke: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; }
};
window.addEventListener('hashchange', function () { Router.tampilkan(); });
// Prefetch niat: kursor/jari mendekati tautan menu → ambil data halaman lebih dulu
(function () {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !BOOT) return;
      var u = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[u];
      if (!d || !d.muat || Date.now() - (niat[u] || 0) < 30000) return; niat[u] = Date.now(); Data.prefetch(d.muat(HST[u] || {}), true);
    }, { passive: true });
  });
})();

/* ------------------------------ Aplikasi ------------------------------ */
var App = {
  mulai: function () {
    Tema.pasang();
    if (!CFG.GAS_API_URL || /XXXX/.test(CFG.GAS_API_URL)) { $('#splash').innerHTML = '<div class="kartu" style="max-width:520px;margin:16px">' + '<h2>Konfigurasi belum lengkap</h2><p class="sub">Isi <b>GAS_API_URL</b> di berkas <code>js/config.js</code> dengan URL Web App Apps Script (berakhiran /exec), lalu muat ulang.</p></div>'; return; }
    API.hangatkan('buka');
    var u = Router.urai();
    if (Halaman[u.id] && Halaman[u.id].publik) { $('#splash').hidden = true; return Router.tampilkan(); }
    if (Sesi.muat()) {
      var lama = Sesi.bootTersimpan();
      if (lama) {                                                  // F5: tampil tanpa menunggu server
        Sesi.terapkanBoot(lama); Data.pulihkanSesi(); this.layarShell(); Router.tampilkan();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(BOOT)) { Sesi.terapkanBoot(b); Router.segarkanDiam(); } }).catch(function (e) { if (e.code === 'AUTH_REQUIRED') Sesi.berakhir(e.message); });
        App.setelahMasuk(); return;
      }
      return Q('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); App.layarShell(); Router.tampilkan(); App.setelahMasuk(); }, function () { App.layarLogin(); });
    }
    this.layarLogin();
  },
  layarShell: function () { pasangWallpaper(null); $('#splash').hidden = true; $('#login').hidden = true; $('#shell').hidden = false; },
  layarPublik: function () { pasangWallpaper(null); $('#splash').hidden = true; $('#login').hidden = true; $('#shell').hidden = false; document.body.classList.add('publik'); },
  layarLogin: function () {
    $('#splash').hidden = true; $('#shell').hidden = true; var L = $('#login'); L.hidden = false;
    API.hangatkan('login');
    Q('publik.info', {}).then(function (i) {
      $('#loginSekolah').textContent = i.sekolah || 'SD Negeri Pondok Kelor';
      if (i.logoKiri) $('#loginLogo').innerHTML = '<img alt="" src="' + urlGambar(i.logoKiri, 200) + '">';
      $('#loginKur').textContent = SKEMA.kur(i.kurikulum).nama; pasangWallpaper(i);
    }).catch(function () { });
    setTimeout(function () { var u = $('#inUser'); if (u) u.focus(); }, 50);
  },
  setelahMasuk: function () {
    if (!BOOT) return;
    var menu = BOOT.menu.slice(0, 5);
    Data.prefetch(menu.reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat(HST[m] || {})) : a; }, []));
    if (!App._poll) App._poll = setInterval(function () { if (document.visibilityState === 'visible' && BOOT) API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b.badge) !== hashData(BOOT.badge) || hashData(b.cfg) !== hashData(BOOT.cfg)) Sesi.terapkanBoot(b); }).catch(function () { }); }, 180000);
  }
};

/* ------------------------------ PWA ------------------------------ */
var PWA = { prompt: null,
  pasang: function () {
    if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; $$('[data-pasang-app]').forEach(function (b) { b.hidden = false; }); });
    window.addEventListener('appinstalled', function () { PWA.prompt = null; UI.toast('SI-PERAK AI terpasang di perangkat Anda.', 'ok'); });
  },
  terpasang: function () { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; },
  instal: function () {
    if (PWA.prompt) { PWA.prompt.prompt(); PWA.prompt.userChoice.finally(function () { PWA.prompt = null; }); return; }
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    UI.modal({ judul: 'Pasang Aplikasi di HP', isi: ios ? '<p>Di Safari: ketuk tombol <b>Bagikan</b> lalu pilih <b>Tambah ke Layar Utama</b>.</p>' : '<p>Di Chrome: ketuk menu <b>⋮</b> lalu pilih <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p><p class="sub">Bila menu tidak muncul, pastikan situs dibuka lewat HTTPS (GitHub Pages).</p>' });
  }
};
PWA.pasang();
