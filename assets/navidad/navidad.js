/* Tema Navidad 2026 — "Nochebuena en la aldea nevada". Solo decora: no toca lógica ni datos.
   Desactivar: quitar este script y navidad.css de los HTML.
   Probar el evento del 25: agregar ?navidad=2026-12-24T23:59:45 a cualquier URL (corre el reloj de la visita). */
(function () {
  var root = document.documentElement;
  var BASE = document.currentScript.src.replace(/[^/]*$/, '');
  var desfase = (Date.parse(new URLSearchParams(location.search).get('navidad')) - Date.now()) || 0;
  function ahora() { return new Date(Date.now() + desfase); }
  function esNavidad(d) { return d.getMonth() === 11 && d.getDate() === 25; }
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

  // Favicon: Leia con gorro
  document.querySelectorAll('link[rel~="icon"]').forEach(function (l) { l.href = BASE + 'favicon.png'; l.type = 'image/png'; l.removeAttribute('sizes'); });

  function guardado(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Mundo de fondo: primero la imagen (aldea.webp) y encima, cuando termina de cargar, la aldea 3D de escena.js
  function world(sombra) {
    var w = el('div'); w.id = 'nv-world'; w.setAttribute('aria-hidden', 'true'); if (!sombra) w.className = 'nv-portada';
    var celu = innerWidth / innerHeight < .9;
    w.innerHTML = '<img class="nv-aldea" alt="" src="' + BASE + (celu ? 'aldea-celu.webp' : 'aldea.webp') + '"><div class="nv-velo"></div>';
    document.body.insertBefore(w, document.body.firstChild);
    var velo = w.querySelector('.nv-velo'), ticking = false, tramo = celu && !sombra ? 2600 : 900; // en el celu la aldea se ve recién debajo del panel de estado
    function alScroll() {
      ticking = false;
      var y = Math.min(scrollY, tramo);
      w.style.setProperty('--portada', Math.max(0, 1 - scrollY / 600));
      velo.style.opacity = sombra + y / tramo * (.78 - sombra); // al leer más abajo, y en las herramientas, el fondo se apaga
      if (!root.classList.contains('nv-3d')) ubicar(celu);
    }
    addEventListener('resize', alScroll);
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(alScroll); } }, { passive: true });
    alScroll();
    if (!reduce && !(navigator.deviceMemory <= 2 && !navigator.brave) && !(navigator.connection && navigator.connection.saveData)) {
      var cargar = function () {
        var V = BASE + '../vendor/';
        (location.protocol === 'file:' ? [BASE + 'local.js'] : []).concat([V + 'three.r128.min.js', V + 'GLTFLoader.r128.js', V + 'meshopt_decoder.js', BASE + 'perros.js?v=10', BASE + 'coro.js?v=11', BASE + 'escena.js?v=11']).reduce(function (p, src) {
          return p.then(function () { return new Promise(function (ok, no) { var sc = el('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); });
        }, Promise.resolve()).then(function () { return window.NVEscena(w, BASE); }).then(paseo).catch(function (e) { console.warn('Aldea 3D no disponible, queda la imagen:', e); });
      };
      // El detector del sitio mide fps al entrar: si la aldea carga en ese momento, marca "PC lenta" a una PC buena.
      // Por eso se lo espera, y su veredicto automático no la apaga: escena.js mide y baja la calidad por su cuenta.
      var tope = Date.now() + 6000, esperar = function () {
        if (guardado('leianet-perf') === 'low') { // la carga recién si prende el rayo
          addEventListener('perftier:change', function f(e) { if (e.detail.tier === 'full') { removeEventListener('perftier:change', f); cargar(); } }); return;
        }
        if (guardado('leianet-perf') || guardado('leianet-perf-auto') || Date.now() > tope) cargar(); else setTimeout(esperar, 200); };
      if (document.readyState === 'complete') esperar(); else addEventListener('load', esperar);
    }
    return w;
  }

  // "Recorrer la aldea": saca la página del medio y deja la cámara libre
  function paseo(escena) {
    window.NVAldea = escena;
    var OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5c5 0 8.5 4 10 7-1.5 3-5 7-10 7s-8.5-4-10-7c1.5-3 5-7 10-7z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    var b = el('button', '', OJO + '<span>Recorrer la aldea</span>'); b.type = 'button'; b.id = 'nv-recorrer'; b.setAttribute('aria-label', b.title = 'Recorrer la aldea');
    document.getElementById('nv-controles').appendChild(b);
    var barra = el('div', '', '<p>' + (matchMedia('(pointer:coarse)').matches ? 'Deslizá para girar y pellizcá para acercarte' : 'Arrastrá para girar y usá la rueda para acercarte') + '</p><button type="button">Volver al sitio</button>'); barra.id = 'nv-paseo'; barra.hidden = true;
    document.body.appendChild(barra);
    function entrar() { escena.recorrer(true); }
    b.addEventListener('click', entrar); barra.querySelector('button').addEventListener('click', function () { escena.recorrer(false); });
    document.addEventListener('nv-paseo', function (e) {
      barra.hidden = !e.detail; (e.detail ? barra.querySelector('button') : b).focus({ preventScroll: true });
      Array.from(document.body.children).forEach(function (h) { if (h !== barra && h.id !== 'nv-world' && h.id !== 'nv-fuegos' && h.id !== 'nv-controles' && h.id !== 'nv-acariciar' && h.id !== 'nv-estrella' && h.tagName !== 'SCRIPT') h.inert = e.detail; });
    });
    var cta = document.querySelector('.hero-cta');
    if (cta && !document.querySelector('.code404')) { var c = el('button', 'btn nv-btn-aldea', OJO + 'Recorrer la aldea'); c.type = 'button'; c.addEventListener('click', entrar); cta.appendChild(c); }
  }

  function garland() { var g = el('div', 'nv-garland'); g.setAttribute('aria-hidden', 'true'); return g; }

  function countdown() {
    var c = el('div', 'nv-countdown'); c.setAttribute('role', 'timer'); c.setAttribute('aria-label', 'Cuenta regresiva a Navidad');
    function tag(v, l) { return '<span class="nv-tag">' + v + '<small>' + l + '</small></span>'; }
    function tick() {
      var now = ahora(), y = now.getFullYear(), titulo = '<span>Faltan para Navidad</span>';
      if (esNavidad(now)) { c.innerHTML = '<span class="nv-cd-t nv-cd-fiesta">¡Feliz Navidad!</span>'; return; }
      if ((now.getMonth() === 11 && now.getDate() > 25) || (now.getMonth() === 0 && now.getDate() < 7)) { c.innerHTML = '<span class="nv-cd-t nv-cd-fiesta">¡Felices fiestas!</span>'; return; }
      if (now.getMonth() === 11 && now.getDate() === 24) titulo = 'Es Nochebuena: falta muy poco';
      var s = Math.ceil((new Date(y, 11, 25) - now) / 1000);
      c.innerHTML = '<span class="nv-cd-t">' + titulo + '</span>' +
        tag(Math.floor(s / 86400), 'días') + tag(Math.floor(s % 86400 / 3600), 'horas') + tag(Math.floor(s % 3600 / 60), 'min') + tag(s % 60, 'seg');
    }
    tick(); setInterval(tick, 1000);
    return c;
  }

  // Los regalos están dibujados en la escena; estos botones se apoyan encima. Con la aldea 3D los ubica escena.js cuadro a cuadro
  function arbol() {
    return '<div class="nv-scene">' + [1, 2, 3, 4].map(function (i) { return '<button type="button" class="nv-regalo" aria-label="Abrir el regalo ' + i + '"></button>'; }).join('') + '<p class="nv-sorpresa" role="status"></p></div>';
  }
  // Lugar de cada regalo en la imagen fija: [izquierda, arriba, ancho] como fracción de aldea.webp y aldea-celu.webp
  var EN_FOTO = [[[0.556,0.685,0.04],[0.567,0.704,0.045],[0.726,0.721,0.049],[0.772,0.703,0.045]], [[0.053,0.667,0.122],[0.093,0.681,0.133],[0.562,0.694,0.144],[0.699,0.68,0.134]]];
  function ubicar(celu) {
    var esc = document.querySelector('.nv-scene'); if (!esc) return;
    var pw = celu ? 760 : 2240, ph = celu ? 1500 : 1260, k = Math.max(innerWidth / pw, innerHeight / ph), c = esc.getBoundingClientRect();
    esc.querySelectorAll('.nv-regalo').forEach(function (b, i) {
      var f = EN_FOTO[celu ? 1 : 0][i], t = f[2] * pw * k;
      b.style.cssText = 'left:' + (innerWidth / 2 + (f[0] - .5) * pw * k - c.left) + 'px;top:' + (innerHeight / 2 + (f[1] - .5) * ph * k - c.top) + 'px;width:' + t + 'px;height:' + t + 'px';
    });
  }
  // Cada regalo trae algo distinto del sitio
  var SORPRESAS = [['juegos-gratis.html', 'juegos gratis para reclamar hoy'], ['leiakombat.html', 'una pelea en LeiaKombat'], ['fondos.html', 'un fondo de pantalla nuevo'], ['futbol.html', 'un partido de Fútbol 3D'], ['steam-descuentos.html', 'las ofertas de Steam'], ['skin-editor.html', 'una skin de Minecraft a tu gusto'], ['juegos.html', 'una carrera con Leia'], ['canirun.html', 'saber qué juegos corre tu PC']];
  function regalos(escena) {
    var bolsa = SORPRESAS.slice().sort(function () { return Math.random() - .5; }), nota = escena.querySelector('.nv-sorpresa');
    escena.addEventListener('click', function (e) {
      var b = e.target.closest('.nv-regalo'); if (!b) return;
      var s = bolsa.shift(); bolsa.push(s);
      nota.innerHTML = 'Leia te trajo <a href="' + s[0] + '">' + s[1] + '</a>';
      nota.classList.remove('ver'); void nota.offsetWidth; nota.classList.add('ver');
      if (reduce) return;
      b.animate([{ transform: 'none' }, { transform: 'scale(1.12,.8)' }, { transform: 'translateY(-16px) rotate(-5deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      for (var i = 0; i < 26; i++) {
        var p = el('i', 'nv-papel'), a = -Math.PI * (.15 + Math.random() * .7), d = 70 + Math.random() * 130;
        p.style.cssText = 'left:' + (b.offsetLeft + b.offsetWidth / 2) + 'px;top:' + b.offsetTop + 'px;background:' + ['#ff4d63', '#ffd27a', '#74e39a', '#8fbcff', '#fff'][i % 5];
        escena.appendChild(p);
        p.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) rotate(200deg)', opacity: 1, offset: .45, easing: 'ease-in' }, { transform: 'translate(' + Math.cos(a) * d * 1.3 + 'px,' + (Math.sin(a) * d + 170) + 'px) rotate(620deg)', opacity: 0 }], { duration: 1200 + Math.random() * 700, easing: 'cubic-bezier(.1,.8,.4,1)' }).onfinish = function () { this.remove(); }.bind(p);
      }
    });
  }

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

  // Logos: versión nevada + gorro encima (el gorro sobresale de la caja del logo, por eso va aparte)
  function logos() {
    document.querySelectorAll('img[src*="favicon"]').forEach(function (img) { img.src = BASE + 'favicon.png'; });
    var kombat = document.querySelector('.logo-kombat');
    if (kombat) { var k = el('span', 'nv-logo nv-kombat'); kombat.replaceWith(k); k.append(kombat, el('i', 'nv-gorro')); }
    document.querySelectorAll('img[src*="logo_leianetwork"],img[src*="logo.17d64591"]').forEach(function (img) {
      img.src = BASE + 'logo.webp';
      var caja = el('span', 'nv-logo');
      img.replaceWith(caja); caja.append(img, el('i', 'nv-gorro'));
    });
  }

  function ready() {
    var juego = !!document.querySelector('canvas#c'); // fútbol 3D y LeiaKombat: solo logos, guirnalda y música
    root.classList.toggle('nv-juego', juego);
    var inicio = document.querySelector('.hero-cta') && !document.querySelector('.code404');
    var mundo = juego ? null : world(inicio ? 0 : .58);
    logos();
    if (inicio) TXT.forEach(function (p) { var e = document.querySelector(p[0]); if (e) e.innerHTML = p[1]; });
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
    var hero = document.querySelector('section.hero');
    if (hero) {
      var cta = hero.querySelector('.hero-cta');
      if (cta) cta.parentNode.insertBefore(countdown(), cta.nextSibling); else hero.appendChild(countdown());
      if (inicio) { hero.insertAdjacentHTML('beforeend', arbol()); regalos(hero.lastElementChild); dispatchEvent(new Event('resize')); }
    } else if (header && !c404 && !juego) {
      var rib = el('div', 'nv-ribbon'); rib.appendChild(countdown());
      header.insertAdjacentElement('afterend', rib);
    }
    var footer = document.querySelector('footer');
    if (footer) footer.appendChild(el('p', 'nv-footer-msg', 'Felices fiestas y un gran 2027 de parte de LeiaNET'));

    music();
    if (!reduce && mundo) snow(mundo);
    if (!juego) evento();
  }

  // El 25 (hora local de la visita) carga evento.js. Si la página está abierta en Nochebuena, lo precarga y espera las 00:00.
  function evento() {
    var pedido;
    (function mirar() {
      var d = ahora(), falta = new Date(d.getFullYear(), 11, 25) - d, hoy = esNavidad(d);
      if (!pedido && (hoy || (falta > 0 && falta < 120000))) {
        pedido = true;
        window.NVNavidad = { base: BASE, ahora: ahora, reduce: reduce, sonido: sonido, el: el, falta: falta };
        var s = el('script'); s.src = BASE + 'evento.js'; document.head.appendChild(s);
      }
      if (!pedido) setTimeout(mirar, 30000);
    })();
  }

  // Villancicos de dominio público sintetizados como caja de música. Arranca apagada.
  var sonido = { ctx: null, bus: null, encender: null };
  function music() {
    var caja = el('div'); caja.id = 'nv-controles';
    var b = el('button', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Música navideña</span>');
    b.id = 'nv-music'; b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', b.title = 'Música navideña');
    caja.appendChild(b); document.body.appendChild(caja);
    // minúscula = octava alta, H = fa#, L = si grave; el número es la duración en pulsos
    var N = { L: 493.88, C: 523.25, D: 587.33, E: 659.25, F: 698.46, H: 739.99, G: 783.99, A: 880, B: 987.77, c: 1046.5, d: 1174.66, e: 1318.51, f: 1396.91 };
    var TEMAS = [
      [.3, 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4'],
      [.46, 'G1.5 A.5 G1 E3 G1.5 A.5 G1 E3 d2 d1 B3 c2 c1 G3 A2 A1 c1.5 B.5 A1 G1.5 A.5 G1 E3 A2 A1 c1.5 B.5 A1 G1.5 A.5 G1 E3 d2 d1 f1.5 d.5 B1 c3 e3 c1 G1 E1 G1.5 F.5 D1 C6'],
      [.34, 'G1.5 F.5 E1 D1 C1 D1 E1 C1 D.5 E.5 F.5 D.5 E1.5 D.5 C1 L1 C2 G1.5 F.5 E1 D1 C1 D1 E1 C1 D.5 E.5 F.5 D.5 E1.5 D.5 C1 L1 C2 D1.5 E.5 F1 D1 E1.5 F.5 G1 D1 E.5 H.5 G1 A.5 B.5 c1 B1 A1 G2 G1.5 F.5 E1 D1 C1 D1 E1 C1 A.5 A.5 A.5 A.5 G1.5 F.5 E1 D1 C2']
    ], cual = 0, timer;
    function nota(f, t, d, vol) {
      [[1, 1], [2, .35], [4.1, .12]].forEach(function (p) {
        var o = sonido.ctx.createOscillator(), g = sonido.ctx.createGain();
        o.frequency.value = f * p[0]; o.connect(g); g.connect(sonido.bus);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * p[1], t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + (d + .7) / Math.sqrt(p[0]));
        o.start(t); o.stop(t + d + .8);
      });
    }
    function tocar() {
      var tema = TEMAS[cual++ % TEMAS.length], t = sonido.ctx.currentTime + .08, t0 = t;
      tema[1].split(' ').forEach(function (n) {
        var f = N[n[0]], pulsos = parseFloat(n.slice(1)), d = pulsos * tema[0];
        nota(f, t, d, .1); if (pulsos >= 2) nota(f / 2, t, d, .05);
        t += d;
      });
      timer = setTimeout(tocar, (t - t0) * 1000 + 1400);
    }
    function poner(on) {
      if (on === (b.getAttribute('aria-pressed') === 'true')) return;
      b.setAttribute('aria-pressed', on);
      if (on) {
        var ctx = sonido.ctx = sonido.ctx || new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume();
        var bus = sonido.bus = ctx.createGain(), eco = ctx.createDelay(1), vuelta = ctx.createGain();
        eco.delayTime.value = .27; vuelta.gain.value = .22;
        bus.connect(ctx.destination); bus.connect(eco); eco.connect(vuelta); vuelta.connect(eco); vuelta.connect(ctx.destination);
        tocar();
      } else { clearTimeout(timer); sonido.bus.disconnect(); sonido.bus = null; }
    }
    sonido.encender = function () { poner(true); };
    b.addEventListener('click', function () { poner(b.getAttribute('aria-pressed') !== 'true'); });
  }

  // Nieve en tres profundidades, detrás del contenido: ráfagas de viento, giro con el mouse y pausa con pestaña oculta
  function snow(mundo) {
    var c = el('canvas'); c.id = 'nv-snow'; mundo.appendChild(c);
    var x = c.getContext('2d'), W, H, dpr = Math.min(devicePixelRatio || 1, 1.5), flakes = [], viento = 0, mouse = 0, prev = 0;
    function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    addEventListener('pointermove', function (e) { mouse = (e.clientX / W - .5) * 1.2; }, { passive: true });
    var suave = document.createElement('canvas'); suave.width = suave.height = 32;
    var g = suave.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(240,246,255,.75)'); gr.addColorStop(1, 'rgba(220,232,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    var cristal = document.createElement('canvas'); cristal.width = cristal.height = 48;
    g = cristal.getContext('2d'); g.translate(24, 24); g.strokeStyle = '#eef4ff'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (var k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -20); g.moveTo(0, -11); g.lineTo(6, -17); g.moveTo(0, -11); g.lineTo(-6, -17); g.stroke(); g.rotate(Math.PI / 3); }
    var n = root.classList.contains('low-perf') ? 45 : W < 700 ? 80 : 190;
    for (var i = 0; i < n; i++) { var z = Math.pow(Math.random(), 1.8); flakes.push({ x: Math.random() * W, y: Math.random() * H, z: z, r: 1.4 + z * 5, v: 22 + z * 70, s: Math.random() * 6.28, g: i % 16 === 0 }); }
    requestAnimationFrame(function frame(t) {
      requestAnimationFrame(frame);
      var dt = Math.min((t - prev) / 1000, .05); prev = t;
      viento += ((Math.sin(t / 7000) * .6 + Math.sin(t / 2300) * .25 + mouse) - viento) * dt;
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < n; i++) {
        var f = flakes[i]; f.s += dt * .9; f.y += f.v * dt; f.x += (Math.sin(f.s) * 14 + viento * 60 * (.3 + f.z)) * dt;
        if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; }
        if (f.x > W + 12) f.x = -12; else if (f.x < -12) f.x = W + 12;
        x.globalAlpha = .35 + f.z * .6;
        if (f.g) { var q = 11 + f.z * 9; x.save(); x.translate(f.x, f.y); x.rotate(f.s * .5); x.drawImage(cristal, -q / 2, -q / 2, q, q); x.restore(); }
        else x.drawImage(suave, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
