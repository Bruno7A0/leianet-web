/* Tema Navidad 2026 — "Nochebuena en la aldea nevada". Solo decora: no toca lógica ni datos.
   Desactivar: quitar este script y navidad.css de los HTML. */
(function () {
  var root = document.documentElement;
  root.classList.add('navidad');
  // Durante las fiestas solo vale este tema: se quitan los otros modos sin borrar la preferencia guardada
  var OTROS = ['aero', 'retrowave', 'matrix', 'win95', 'gameboy', 'brutal', 'darkfantasy', 'pixel'];
  function sinOtros() { OTROS.forEach(function (c) { if (root.classList.contains(c)) root.classList.remove(c); }); }
  sinOtros(); new MutationObserver(sinOtros).observe(root, { attributes: true, attributeFilter: ['class'] });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var STAR = '<path d="M12 1l3 7 7 .6-5.4 4.7 1.7 7.2L12 16.8 5.7 20.5l1.7-7.2L2 8.6 9 8z" fill="#f2c14e"/>';
  var ICON = {
    gift: '<svg class="nv-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 9h20M12 9v12M12 9C9 3 5 5 7 8M12 9c3-6 7-4 5-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    tree: '<svg class="nv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l5 7h-3l5 7h-4l4 5H5l4-5H5l5-7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    letter: '<svg class="nv-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  };
  var HOLLY = '<svg class="nv-holly" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 17C12 9 4 10 3 6c4 1 5-2 8-1 1 3 4 2 5 12z" fill="#1f6b3a" stroke="#0f4426"/><path d="M16 17c4-8 12-7 13-11-4 1-5-2-8-1-1 3-4 2-5 12z" fill="#2a8a4c" stroke="#0f4426"/><circle cx="13" cy="20" r="3.2" fill="#e23a52"/><circle cx="19" cy="20" r="3.2" fill="#b3132b"/><circle cx="16" cy="24" r="3.2" fill="#e23a52"/></svg>';
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  // Loader breve (no bloquea clics)
  var loader = el('div', '', '<svg viewBox="0 0 24 24" aria-hidden="true">' + STAR + '</svg>');
  loader.id = 'nv-loader'; root.appendChild(loader);
  function hideLoader() { loader.classList.add('out'); setTimeout(function () { loader.remove(); }, 700); }
  reduce ? hideLoader() : setTimeout(hideLoader, 550);

  // Favicon
  var fav = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="' + NS + '" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#081230"/><path d="M16 4l9 13h-4l6 9H5l6-9H7z" fill="#2a8a4c"/><rect x="14" y="26" width="4" height="4" fill="#7a4a1e"/><circle cx="16" cy="5" r="2.6" fill="#f2c14e"/><circle cx="12" cy="18" r="1.8" fill="#e23a52"/><circle cx="20" cy="22" r="1.8" fill="#f2c14e"/><circle cx="18" cy="14" r="1.5" fill="#e23a52"/></svg>');
  document.querySelectorAll('link[rel~="icon"]').forEach(function (l) { l.href = fav; l.type = 'image/svg+xml'; l.removeAttribute('sizes'); });

  // ---------- Generadores SVG ----------
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function pine(x, base, h, fill) {
    var w = h * .42, s = '';
    for (var i = 0; i < 3; i++) {
      var top = base - h + i * h * .26, bot = base - h * .1 - (2 - i) * h * .22, ww = w * (.55 + i * .22);
      s += 'M' + x + ' ' + top + 'L' + (x + ww) + ' ' + bot + 'L' + (x - ww) + ' ' + bot + 'Z';
    }
    return '<path d="' + s + '" fill="' + fill + '"/>';
  }
  function world() {
    var w = el('div'); w.id = 'nv-world'; w.setAttribute('aria-hidden', 'true');
    var r = rnd(7), stars = '';
    for (var i = 0; i < 40; i++) stars += '<i class="nv-twinkle" style="left:' + (r() * 100).toFixed(1) + '%;top:' + (r() * 45).toFixed(1) + '%;animation-delay:' + (r() * 3).toFixed(2) + 's;opacity:' + (.4 + r() * .6).toFixed(2) + '"></i>';
    // montañas lejanas con nieve
    var far = '<svg class="nv-l-far" viewBox="0 0 1440 400" preserveAspectRatio="none"><path d="M0 260L120 170 210 230 340 110 470 220 600 140 720 230 860 90 1000 210 1120 150 1260 230 1360 160 1440 200V400H0z" fill="#1d3570"/><path d="M340 110l-40 38 22-6 18 14 18-16 22 6zM860 90l-44 42 24-6 20 14 18-16 26 8zM600 140l-30 30 16-4 14 10 14-12 16 4z" fill="#dfe9ff" opacity=".85"/></svg>';
    // bosque medio
    var mid = '<svg class="nv-l-mid" viewBox="0 0 1440 300" preserveAspectRatio="none"><path d="M0 220Q360 170 720 210T1440 200V300H0z" fill="#132a5c"/>';
    for (var x = -10; x < 1460; x += 26 + r() * 30) mid += pine(x, 230 + r() * 20, 70 + r() * 70, '#0c2147');
    mid += '</svg>';
    // aldea cercana con ventanas encendidas
    var near = '<svg class="nv-l-near" viewBox="0 0 1440 200" preserveAspectRatio="none">';
    var houses = [[90, 1], [300, .8], [980, 1.1], [1230, .9]], hs = '';
    houses.forEach(function (h) {
      var x = h[0], k = h[1], hw = 90 * k, hh = 56 * k, y = 150 - hh;
      hs += '<rect x="' + x + '" y="' + y + '" width="' + hw + '" height="' + hh + '" fill="#0a1736"/>' +
        '<path d="M' + (x - 10) + ' ' + y + 'L' + (x + hw / 2) + ' ' + (y - 40 * k) + 'L' + (x + hw + 10) + ' ' + y + 'Z" fill="#0a1736"/>' +
        '<path d="M' + (x - 12) + ' ' + (y + 2) + 'L' + (x + hw / 2) + ' ' + (y - 42 * k) + 'L' + (x + hw + 12) + ' ' + (y + 2) + 'L' + (x + hw + 4) + ' ' + (y + 2) + 'L' + (x + hw / 2) + ' ' + (y - 32 * k) + 'L' + (x - 4) + ' ' + (y + 2) + 'Z" fill="#eaf1ff"/>' +
        '<rect class="nv-win" x="' + (x + 14 * k) + '" y="' + (y + 14 * k) + '" width="' + 18 * k + '" height="' + 16 * k + '" fill="#ffd98a"/>' +
        '<rect class="nv-win" x="' + (x + hw - 32 * k) + '" y="' + (y + 14 * k) + '" width="' + 18 * k + '" height="' + 16 * k + '" fill="#ffc861"/>' +
        '<rect x="' + (x + hw / 2 - 9 * k) + '" y="' + (150 - 26 * k) + '" width="' + 18 * k + '" height="' + 26 * k + '" fill="#6e0a19"/>';
    });
    near += hs;
    for (var t = 0; t < 1440; t += 60 + r() * 90) if (!houses.some(function (h) { return t > h[0] - 50 && t < h[0] + 140; })) near += pine(t, 160, 60 + r() * 50, '#06142e');
    near += '<path d="M0 150Q200 128 420 146T860 140 1440 146V200H0z" fill="#eaf1ff"/><path d="M0 170Q300 156 640 168T1440 164V200H0z" fill="#ffffff"/></svg>';
    var sleigh = '<svg class="nv-sleigh" viewBox="0 0 300 70"><g fill="#0a1430" opacity=".9">' +
      [0, 46, 92].map(function (d) { return '<path transform="translate(' + d + ' 0)" d="M8 38c6-6 18-8 26-4l4-10 3 2-3 9 6 3 4-12 3 2-4 12c3 3 3 8 0 11l4 10h-4l-4-8-14 0-4 8h-4l3-9c-6-2-12-6-16-11z"/>'; }).join('') +
      '<path d="M190 30h60l20-12 4 4-14 24h-74c-8 0-10-8-6-12z"/><path d="M180 52h96" stroke="#0a1430" stroke-width="3"/><path d="M40 40L190 36" stroke="#0a1430" stroke-width="1.5"/></g></svg>';
    w.innerHTML = '<div class="nv-aurora"></div>' + stars + '<div class="nv-moon"></div>' + sleigh + far + mid + near;
    document.body.insertBefore(w, document.body.firstChild);
    if (!reduce) {
      var layers = [[w.querySelector('.nv-l-far'), .04], [w.querySelector('.nv-l-mid'), .08], [w.querySelector('.nv-l-near'), .14]], ticking = false;
      addEventListener('scroll', function () {
        if (ticking) return; ticking = true;
        requestAnimationFrame(function () {
          var y = Math.min(scrollY, 1200);
          layers.forEach(function (l) { l[0].style.transform = 'translateY(' + (y * l[1]).toFixed(1) + 'px)'; });
          ticking = false;
        });
      }, { passive: true });
    }
  }

  function garland() {
    var cols = ['#e23a52', '#f2c14e', '#5fd47e', '#7fb4ff'], s = '<svg viewBox="0 0 1000 30" preserveAspectRatio="none">', d = 'M0 4', bulbs = '';
    for (var i = 0; i < 10; i++) d += ' Q' + (i * 100 + 50) + ' 24 ' + (i * 100 + 100) + ' 4';
    s += '<path d="' + d + '" fill="none" stroke="#0f4426" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    s += '<path d="' + d + '" fill="none" stroke="#2a8a4c" stroke-width="3" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>';
    s += '</svg>';
    var g = el('div', 'nv-garland', s);
    g.setAttribute('aria-hidden', 'true');
    // bombitas como HTML para que no se deformen con preserveAspectRatio
    for (var j = 0; j < 30; j++) {
      var t = (j + .5) / 30, seg = t * 10 % 1, y = 4 + 20 * 2 * seg * (1 - seg) * .9, c = cols[j % 4];
      bulbs += '<svg class="nv-bulb" style="position:absolute;left:calc(' + (t * 100).toFixed(2) + '% - 5px);top:' + (y + 2).toFixed(1) + 'px;width:10px;height:15px;color:' + c + '" viewBox="0 0 10 15"><rect x="3" y="0" width="4" height="4" fill="#3a3f4a"/><path d="M5 3C1 5 1 11 5 15 9 11 9 5 5 3z" fill="' + c + '"/></svg>';
    }
    g.insertAdjacentHTML('beforeend', bulbs);
    return g;
  }

  function countdown() {
    var c = el('div', 'nv-countdown'); c.setAttribute('role', 'timer'); c.setAttribute('aria-label', 'Cuenta regresiva a Navidad');
    function tag(v, l) { return '<span class="nv-tag">' + v + '<small>' + l + '</small></span>'; }
    function tick() {
      var now = new Date(), y = now.getFullYear();
      if (now.getMonth() === 11 && now.getDate() === 25) { c.innerHTML = '<span class="nv-cd-t">¡Feliz Navidad!</span>'; return; }
      var t = new Date(y, 11, 25); if (now > t) t = new Date(y + 1, 11, 25);
      var s = Math.floor((t - now) / 1000);
      c.innerHTML = '<span class="nv-cd-t">Faltan para Navidad</span>' +
        tag(Math.floor(s / 86400), 'días') + tag(Math.floor(s % 86400 / 3600), 'horas') + tag(Math.floor(s % 3600 / 60), 'min') + tag(s % 60, 'seg');
    }
    tick(); setInterval(tick, 1000);
    return c;
  }

  var SCENE = '<svg class="nv-scene" viewBox="0 0 520 260" role="img" aria-label="Escena navideña: árbol iluminado, cabaña con chimenea, muñeco de nieve y regalos">' +
    '<defs><radialGradient id="nvg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse cx="260" cy="240" rx="260" ry="26" fill="#eaf1ff"/><ellipse cx="160" cy="150" rx="120" ry="110" fill="url(#nvg)"/>' +
    // cabaña
    '<rect x="330" y="140" width="130" height="95" fill="#6e0a19"/><path d="M330 150h130M330 170h130M330 190h130M330 210h130" stroke="#5a0814" stroke-width="2"/>' +
    '<rect x="420" y="88" width="18" height="40" fill="#5a3412"/><circle class="nv-smoke" cx="429" cy="80" r="8" fill="#cfe0ff" opacity=".5"/><circle class="nv-smoke" cx="433" cy="66" r="10" fill="#cfe0ff" opacity=".4" style="animation-delay:2.5s"/>' +
    '<path d="M318 145l77-58 77 58z" fill="#3b0711"/><path d="M314 146l81-62 81 62-8 3-73-55-73 55z" fill="#f6f9ff"/>' +
    '<rect x="345" y="165" width="30" height="26" fill="#ffd98a"/><rect x="415" y="165" width="30" height="26" fill="#ffc861"/><path d="M360 165v26M345 178h30M430 165v26M415 178h30" stroke="#6e0a19" stroke-width="3"/>' +
    '<rect x="381" y="190" width="28" height="45" rx="2" fill="#f2c14e"/><circle cx="395" cy="182" r="9" fill="none" stroke="#1f6b3a" stroke-width="5"/><circle cx="395" cy="174" r="2.5" fill="#e23a52"/>' +
    // árbol
    '<path d="M160 22l52 72h-24l42 60h-30l50 76H70l50-76H90l42-60h-24z" fill="#1f6b3a"/><path d="M160 22l52 72h-24l42 60h-30l50 76h-90z" fill="#175a30"/>' +
    '<path d="M118 92q42 22 84 0M100 152q60 26 120 0M84 222q76 22 152 0" stroke="#f2c14e" stroke-width="2.5" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/>' +
    '<rect x="148" y="230" width="24" height="14" fill="#5a3412"/>' +
    '<g transform="translate(148 4)"><path d="M12 1l3 7 7 .6-5.4 4.7 1.7 7.2L12 16.8 5.7 20.5l1.7-7.2L2 8.6 9 8z" fill="#f2c14e"/></g>' +
    '<g><circle class="nv-tl" cx="140" cy="70" r="5" fill="#e23a52"/><circle class="nv-tl" cx="180" cy="80" r="5" fill="#7fb4ff"/><circle class="nv-tl" cx="130" cy="125" r="5" fill="#f2c14e"/><circle class="nv-tl" cx="190" cy="135" r="5" fill="#e23a52"/><circle class="nv-tl" cx="160" cy="110" r="4" fill="#5fd47e"/><circle class="nv-tl" cx="110" cy="190" r="5" fill="#7fb4ff"/><circle class="nv-tl" cx="210" cy="200" r="5" fill="#f2c14e"/><circle class="nv-tl" cx="160" cy="175" r="5" fill="#e23a52"/><circle class="nv-tl" cx="135" cy="210" r="4" fill="#5fd47e"/><circle class="nv-tl" cx="185" cy="160" r="4" fill="#f2c14e"/></g>' +
    // regalos
    '<rect x="44" y="208" width="40" height="32" fill="#b3132b"/><rect x="60" y="208" width="8" height="32" fill="#f2c14e"/><path d="M64 208c-10-12-20-4-12 0zM64 208c10-12 20-4 12 0z" fill="#f2c14e"/>' +
    '<rect x="222" y="216" width="34" height="24" fill="#f6f9ff"/><rect x="235" y="216" width="8" height="24" fill="#e23a52"/><rect x="258" y="224" width="26" height="16" fill="#1f6b3a"/><rect x="268" y="224" width="6" height="16" fill="#f2c14e"/>' +
    // muñeco de nieve
    '<circle cx="490" cy="222" r="20" fill="#fff"/><circle cx="490" cy="190" r="14" fill="#fff"/><path d="M478 180h24v-3h-4v-12h-16v12h-4z" fill="#0a1430"/><path d="M490 192l10 2-10 2z" fill="#f28c28"/><circle cx="485" cy="187" r="1.6" fill="#0a1430"/><circle cx="495" cy="187" r="1.6" fill="#0a1430"/><path d="M476 202q14 8 28 0l2 6q-16 6-32 0z" fill="#b3132b"/></svg>';

  // Textos festivos (títulos y CTA; datos y nombres intactos)
  var TXT = [
    ['.hero .eyebrow', '<span class="dot"></span> Edición de Navidad, gratis para gamers y devs'],
    ['.hero h1', 'Esta Navidad, los clásicos<br class="br-d"> vuelven a brillar.'],
    ['.hero .lead', 'Regalos de todo el año, sin moño ni costo: utilidades gratis para gamers y devs, para usar desde el navegador.'],
    ['.hero-cta .btn.primary', ICON.gift + 'Abrir los regalos'],
    ['.hero-cta .btn:not(.primary)', ICON.tree + 'Ver servidores'],
    ['#sug-enviar', ICON.letter + 'Enviar mi carta']
  ];
  var H2 = { 'Novedades': 'Novedades de la temporada', 'Sugerencias': 'Tu carta de sugerencias', '¿Necesitás algo?': '¿Necesitás algo estas fiestas?', 'Preguntas frecuentes': 'Preguntas frecuentes junto al fuego' };

  function ready() {
    world();
    TXT.forEach(function (p) { var e = document.querySelector(p[0]); if (e) e.innerHTML = p[1]; });
    document.querySelectorAll('h2').forEach(function (h) {
      if (h.children.length === 0 && H2[h.textContent.trim()]) h.textContent = H2[h.textContent.trim()];
      h.insertAdjacentHTML('afterbegin', HOLLY);
    });
    var c404 = document.querySelector('.code404');
    if (c404) {
      c404.innerHTML = '4<svg class="nv-404tree" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2l12 16h-6l10 14h-7l9 12H2l9-12H4l10-14H8z" fill="#2a8a4c"/><circle cx="20" cy="4" r="3" fill="#f2c14e"/><circle cx="15" cy="24" r="2.4" fill="#e23a52"/><circle cx="25" cy="34" r="2.4" fill="#f2c14e"/></svg>4';
      var h1 = document.querySelector('h1'); if (h1) h1.innerHTML = 'Esta página se perdió <span>en la nevada</span>';
      var lead = document.querySelector('.lead'); if (lead) lead.textContent = 'No la encontramos ni debajo del árbol. Puede que el enlace esté roto o que la página se haya mudado de chimenea.';
    }

    var header = document.querySelector('header');
    if (header) {
      if (getComputedStyle(header).position === 'static') header.style.position = 'relative';
      header.appendChild(garland());
          }
    var hero = document.querySelector('.hero');
    if (hero) {
      var cta = hero.querySelector('.hero-cta');
      if (cta) cta.parentNode.insertBefore(countdown(), cta.nextSibling); else hero.appendChild(countdown());
      hero.insertAdjacentHTML('beforeend', SCENE);
    } else if (header && !c404) {
      var rib = el('div', 'nv-ribbon'); rib.appendChild(countdown());
      header.insertAdjacentElement('afterend', rib);
    }
    var footer = document.querySelector('footer');
    if (footer) footer.appendChild(el('p', 'nv-footer-msg', 'Felices fiestas y un gran 2027 de parte de LeiaNET'));

    music();
    if (!reduce) snow();
  }

  // Música: Jingle Bells (dominio público) sintetizada con WebAudio. Arranca apagada.
  function music() {
    var b = el('button', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Música navideña</span>');
    b.id = 'nv-music'; b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Activar música navideña');
    document.body.appendChild(b);
    var ctx, timer, N = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
    var song = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ');
    function play() {
      var t = ctx.currentTime + .05, beat = .32;
      song.forEach(function (n) {
        var f = N[n[0]], d = parseFloat(n.slice(1)) * beat, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d * .95);
        o.start(t); o.stop(t + d); t += d;
      });
      return (t - ctx.currentTime) * 1000;
    }
    function loop() { timer = setTimeout(loop, play() + 600); }
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Apagar música navideña' : 'Activar música navideña');
      if (on) { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); loop(); }
      else { clearTimeout(timer); ctx.suspend(); }
    });
  }

  // Nieve en canvas: no bloquea clics, pausa con pestaña oculta, menos copos en celular
  function snow() {
    var c = el('canvas'); c.id = 'nv-snow'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    var x = c.getContext('2d'), W, H, dpr = Math.min(devicePixelRatio || 1, 2), flakes = [];
    function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var n = W < 700 ? 55 : 140;
    for (var i = 0; i < n; i++) { var z = Math.random(); flakes.push({ x: Math.random() * W, y: Math.random() * H, r: .7 + z * 2.6, v: .3 + z * 1.1, a: .35 + z * .6, s: Math.random() * 6.28 }); }
    (function frame() {
      if (!document.hidden) {
        x.clearRect(0, 0, W, H);
        for (var i = 0; i < n; i++) {
          var f = flakes[i]; f.y += f.v; f.s += .012; f.x += Math.sin(f.s) * .45;
          if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
          x.globalAlpha = f.a; x.fillStyle = '#fff'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.28); x.fill();
        }
      }
      requestAnimationFrame(frame);
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
