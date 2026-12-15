/* mulai.js — pemasangan event kerangka & login, lalu App.mulai() */
(function () {
  var f = $('#fLogin'), galat = $('#loginGalat');
  $$('[data-peran]', f).forEach(function (b) { b.onclick = function () { $$('[data-peran]', f).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#inUser').placeholder = b.dataset.peran === 'Guru' ? 'Masukkan NIP atau username' : 'Username ' + b.dataset.peran; $('#inUser').focus(); }; });
  $('#lihatSandi').onclick = function () { var i = $('#inSandi'); i.type = i.type === 'password' ? 'text' : 'password'; this.innerHTML = ic(i.type === 'password' ? 'eye' : 'eye-off'); };
  f.onsubmit = function (e) {
    e.preventDefault(); galat.hidden = true;
    var u = $('#inUser').value.trim(), s = $('#inSandi').value;
    if (!u || !s) { galat.hidden = false; galat.innerHTML = ic('circle-alert') + '<p>Username dan kata sandi wajib diisi.</p>'; return; }
    UI.sibuk(f.querySelector('[type=submit]'), function () {
      return Sesi.masuk(u, s).then(function () { $('#inSandi').value = ''; App.layarShell(); if (!location.hash || location.hash === '#/') location.hash = '#/beranda'; Router.tampilkan(); App.setelahMasuk(); });
    }).catch(function (er) { galat.hidden = false; galat.innerHTML = ic('circle-alert') + '<p>' + esc(er.message) + '</p>'; });
  };
  $('#btnMenu').onclick = function () { document.body.classList.add('menu-buka'); };
  $('#lapisMenu').onclick = function () { document.body.classList.remove('menu-buka'); };
  $('#btnTema').onclick = function () { Tema.ganti(); };
  $('#btnKeluar').onclick = function () { UI.konfirmasi('Keluar dari SI-PERAK AI?', { ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); };
  $('#btnNotif').onclick = function (e) { e.preventDefault(); location.hash = ME && ME.peran === 'KEPSEK' ? '#/perangkat?status=final' : '#/perangkat?status=revisi'; };
  var drop = $('#dropProfil'), bp = $('#btnProfil');
  function tutupDrop() { drop.hidden = true; bp.setAttribute('aria-expanded', 'false'); }
  bp.onclick = function (e) { e.stopPropagation(); drop.hidden = !drop.hidden; bp.setAttribute('aria-expanded', String(!drop.hidden)); };
  document.addEventListener('click', function (e) { if (!drop.hidden && !e.target.closest('.profil-menu')) tutupDrop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drop.hidden) { tutupDrop(); bp.focus(); } });
  window.addEventListener('hashchange', tutupDrop);
  drop.onclick = function (e) {
    var b = e.target.closest('[data-drop]'); if (!b) return; tutupDrop();
    if (b.dataset.drop === 'tema') Tema.ganti();
    if (b.dataset.drop === 'pasang') PWA.instal();
    if (b.dataset.drop === 'keluar') UI.konfirmasi('Keluar dari SI-PERAK AI?', { ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); });
  };
  $('#cariGlobal').onkeydown = function (e) { if (e.key === 'Enter' && this.value.trim()) { location.hash = '#/perangkat?q=' + encodeURIComponent(this.value.trim()); this.blur(); } };
  App.mulai();
})();
