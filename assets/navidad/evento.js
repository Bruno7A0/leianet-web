/* Evento del 25 de diciembre: cuenta final, fuegos artificiales y saludo.
   Lo carga navidad.js solo ese día (o en los dos minutos previos). Con movimiento reducido queda solo el saludo. */
(function () {
  var NV = window.NVNavidad, el = NV.el, root = document.documentElement;
  var ORO = '#ffd36b', COLORES = ['#ff4d63', '#ffd36b', '#5ff0a0', '#7fb8ff', '#ff9be0', '#f4f7ff'];
  function azar(a, b) { return a + Math.random() * (b - a); }
  function uno(l) { return l[Math.floor(Math.random() * l.length)]; }

  // ---------- Motor ----------
  var lienzo, x, W, H, dpr, chispas = [], cohetes = [], corriendo = false, previo = 0, brillos = {};
  var MAX = root.classList.contains('low-perf') ? 900 : innerWidth < 700 ? 2200 : 3800;

  function preparar() {
    if (lienzo) return;
    lienzo = el('canvas'); lienzo.id = 'nv-fuegos'; lienzo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lienzo); x = lienzo.getContext('2d');
    function medir() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; lienzo.width = W * dpr; lienzo.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    medir(); addEventListener('resize', medir);
  }
  function brillo(color) {
    if (brillos[color]) return brillos[color];
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32;
    var r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, '#fff'); r.addColorStop(.18, color); r.addColorStop(.4, color + '66'); r.addColorStop(1, color + '00');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    return brillos[color] = c;
  }
  // Luz de dron: punto nítido que se dibuja sin sumar, para que quieta no se queme a blanco
  var focos = {};
  function foco(color) {
    if (focos[color]) return focos[color];
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32;
    var r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, color); r.addColorStop(.5, color); r.addColorStop(.62, color + '55'); r.addColorStop(1, color + '00');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    return focos[color] = c;
  }
  function chispa(px, py, vx, vy, color, vida, o) {
    if (chispas.length >= MAX) return;
    chispas.push(Object.assign({ x: px, y: py, vx: vx, vy: vy, c: brillo(color), v: vida, t: 0, r: 3.4, g: 70, f: 1.5 }, o));
  }

  // Contornos en coordenadas -1..1
  function contorno(n, fn) { var a = []; for (var i = 0; i < n; i++) a.push(fn(i / n * Math.PI * 2, i / n)); return a; }
  var FORMAS = {
    corazon: function () { return contorno(80, function (a) { return [Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }); },
    estrella: function () { return contorno(90, function (a, u) { var k = u * 10, i = Math.floor(k), t = k - i; function p(j) { var r = j % 2 ? .42 : 1, b = j * Math.PI / 5 - Math.PI / 2; return [Math.cos(b) * r, Math.sin(b) * r]; } var p1 = p(i), p2 = p(i + 1); return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]; }); },
    huella: function () {
      var a = [];
      [[0, .38, .52, .42], [-.72, -.12, .2, .27], [-.27, -.6, .21, .29], [.27, -.6, .21, .29], [.72, -.12, .2, .27]].forEach(function (e, i) {
        [1, .55].forEach(function (k) { var n = Math.round((i ? 16 : 34) * k); a = a.concat(contorno(n, function (t) { return [e[0] + Math.cos(t) * e[2] * k, e[1] + Math.sin(t) * e[3] * k]; })); });
      });
      return a;
    }
  };

  function explotar(px, py, tipo) {
    var c = uno(COLORES), c2 = uno(COLORES), i, a, v, R = Math.min(W, H) * azar(.3, .42);
    if (FORMAS[tipo]) {
      var col = tipo === 'corazon' ? '#ff4d63' : tipo === 'estrella' ? ORO : '#f4f7ff';
      FORMAS[tipo]().forEach(function (p) { chispa(px, py, p[0] * R * 1.15, p[1] * R * 1.15, col, azar(1.9, 2.3), { f: 2.2, g: 22 }); });
    } else if (tipo === 'sauce') {
      for (i = 0; i < 130; i++) { a = azar(0, 6.283); v = Math.sqrt(Math.random()) * R * 1.25; chispa(px, py, Math.cos(a) * v, Math.sin(a) * v, ORO, azar(2.2, 3.4), { f: 1.3, g: 85, r: 2.8, b: 1 }); }
    } else if (tipo === 'anillo') {
      var giro = azar(-.5, .5), ap = azar(.3, .6);
      for (i = 0; i < 70; i++) { a = i / 70 * 6.283; var ex = Math.cos(a) * R * 1.5, ey = Math.sin(a) * R * 1.5 * ap; chispa(px, py, ex * Math.cos(giro) - ey * Math.sin(giro), ex * Math.sin(giro) + ey * Math.cos(giro), c, 1.7, {}); }
      for (i = 0; i < 60; i++) { a = azar(0, 6.283); v = azar(.1, .75) * R; chispa(px, py, Math.cos(a) * v, Math.sin(a) * v, c2, azar(1.1, 1.6), {}); }
    } else { // peonía de dos colores
      for (i = 0; i < 150; i++) { a = azar(0, 6.283); v = Math.sqrt(Math.random()) * R * 1.5; chispa(px, py, Math.cos(a) * v, Math.sin(a) * v, v > R ? c : c2, azar(1.3, 2.1), { b: i % 3 === 0 }); }
    }
    chispa(px, py, 0, 0, c, .35, { r: 46, g: 0 });
    trueno(); iluminar(px, py, FORMAS[tipo] ? '#ffd9a0' : c);
  }
  // El estallido tiñe la aldea; como mucho dos veces por segundo para no parpadear
  var luz, ultimaLuz = 0;
  function iluminar(px, py, color) {
    var t = performance.now(), mundo = document.getElementById('nv-world');
    if (!mundo || !mundo.animate || t - ultimaLuz < 550) return; ultimaLuz = t;
    if (!luz) { luz = el('div', 'nv-destello'); mundo.appendChild(luz); }
    luz.style.background = 'radial-gradient(70% 90% at ' + (px / W * 100).toFixed(0) + '% ' + (py / H * 100).toFixed(0) + '%,' + color + ',transparent)';
    luz.animate([{ opacity: 0 }, { opacity: .26, offset: .12 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' });
  }
  function lanzar(px, py, tipo) {
    cohetes.push({ x0: px + azar(-60, 60), x1: px, y1: py, t: 0, d: azar(.75, 1.05), tipo: tipo || uno(['peonia', 'peonia', 'sauce', 'anillo', 'corazon', 'estrella', 'huella']) });
    andar();
  }
  // ---------- Drones: puntos [x, y, color] que viajan a su lugar, y si ya hay una figura en el cielo se transforman en la nueva ----------
  function formar(pts, segundos) {
    var libres = chispas.filter(function (p) { return p.mx !== undefined; });
    if (libres.length) { cohetes = []; chispas = libres; }
    pts = pts.slice().sort(function () { return Math.random() - .5; }).slice(0, MAX - 100);
    pts.forEach(function (p, i) {
      var o = { mx: p[0], my: p[1], c: foco(p[2]), t: 0, v: segundos + azar(1.2, 2.4), r: p[3], b: Math.random() < .1, f: 2.2, g: 60 };
      if (libres[i]) { o.vx = azar(-60, 60); o.vy = azar(-60, 60); Object.assign(libres[i], o); return; }
      var a = azar(0, 6.283), v = azar(60, 420);
      if (chispas.length < MAX) chispas.push(Object.assign({ x: W / 2 + azar(-W * .3, W * .3), y: H + azar(0, 60), vx: Math.cos(a) * v, vy: -Math.abs(Math.sin(a) * v) }, o));
    });
    libres.slice(pts.length).forEach(function (p) { p.t = p.v - 1.4; });
    andar();
  }
  // Recorre los píxeles visibles de un lienzo y arma los puntos, centrados en (W/2, cy) con el ancho pedido
  function puntos(c, ancho, cy, paso, color) {
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = ancho / c.width, a = [];
    for (var py = 0; py < c.height; py += paso) for (var px = 0; px < c.width; px += paso) {
      var i = (py * c.width + px) * 4, col = d[i + 3] > 130 && color(d[i], d[i + 1], d[i + 2], px, py);
      if (col) a.push([W / 2 + (px - c.width / 2) * k, cy + (py - c.height / 2) * k, col, paso * k * .42]);
    }
    return a;
  }
  function escribir(texto, cy, segundos) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), lineas = W < 700 ? texto.split(' ') : [texto], fuente = 'px Cinzel, Georgia, serif', pt = 170;
    do { g.font = '700 ' + (--pt) + fuente; } while (lineas.some(function (l) { return g.measureText(l).width > 880; }));
    c.width = 900; c.height = Math.ceil(pt * 1.3 * lineas.length); // cambiar el tamaño reinicia el contexto
    g.font = '700 ' + pt + fuente; g.textAlign = 'center'; g.textBaseline = 'middle';
    lineas.forEach(function (l, i) { g.fillText(l, 450, pt * (.65 + i * 1.3)); });
    formar(puntos(c, Math.min(W * .92, 1150), cy, MAX < 1000 ? 9 : lineas.length > 1 ? 8 : 5, function () { return Math.random() < .82 ? ORO : '#f4f7ff'; }), segundos);
  }
  var retrato = new Image(); retrato.src = NV.base + 'leia-gorro.png';
  function retratar(cy, segundos) {
    if (!retrato.naturalWidth) return;
    var c = document.createElement('canvas'); c.width = c.height = 300; c.getContext('2d').drawImage(retrato, 0, 0, 300, 300);
    formar(puntos(c, Math.min(W * .86, H * .66), cy, MAX < 1000 ? 8 : MAX < 3000 ? 5 : 4, function (r, v, a, px, py) {
      var ojo = Math.min(Math.hypot(px - 122, py - 143), Math.hypot(px - 170, py - 143));
      if (ojo < 6) return '#ffc14d';
      if (ojo < 12 || Math.hypot((px - 151) / 1.35, py - 178) < 9) return '';
      if (r > 190 && v > 175) return '#eef3ff';
      if (r > 150 && v > 85) return '#ff9ab4';
      if (r > 110 && v < 80) return '#ff3049';
      return '#2c4aa8'; // el pelo negro no se ve con luz: va en azul profundo
    }), segundos);
  }

  function andar() { if (!corriendo) { corriendo = true; previo = performance.now(); requestAnimationFrame(cuadro); } }
  function cuadro(ahora) {
    var dt = Math.min(Math.max(ahora - previo, 0) / 1000, .04), i, n; previo = ahora;
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(.0009, dt)) + ')'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    for (i = cohetes.length; i--;) {
      var k = cohetes[i]; k.t += dt / k.d;
      var e = 1 - Math.pow(1 - Math.min(k.t, 1), 2.2), cx = k.x0 + (k.x1 - k.x0) * e, cy = H + 10 + (k.y1 - H - 10) * e;
      x.globalAlpha = 1; x.drawImage(brillo(ORO), cx - 6, cy - 6, 12, 12);
      if (Math.random() < .6) chispa(cx, cy, azar(-14, 14), azar(20, 70), ORO, .5, { r: 2 });
      if (k.t >= 1) { cohetes.splice(i, 1); explotar(k.x1, k.y1, k.tipo); }
    }
    for (i = 0, n = 0; i < chispas.length; i++) {
      var p = chispas[i]; p.t += dt;
      if (p.t >= p.v) continue;
      chispas[n++] = p;
      var u = p.t / p.v;
      if (p.mx !== undefined && p.v - p.t > 1.5) { // viaja o queda en su letra
        var q = Math.min(p.t * 1.6, 1); p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt;
        p.x += p.vx * dt * (1 - q) + (p.mx - p.x) * q * Math.min(7 * dt, 1); p.y += p.vy * dt * (1 - q) + (p.my - p.y) * q * Math.min(7 * dt, 1);
        u = 0;
      } else {
        var roce = Math.exp(-p.f * dt); p.vx *= roce; p.vy = p.vy * roce + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.mx !== undefined) u = 1 - (p.v - p.t) / 1.5;
      }
      x.globalCompositeOperation = p.mx === undefined ? 'lighter' : 'source-over';
      x.globalAlpha = (1 - u * u) * (p.b ? azar(.35, 1) : 1);
      var r = p.r * (1 - u * .45) * 1.7; x.drawImage(p.c, p.x - r, p.y - r, r * 2, r * 2);
    }
    chispas.length = n; x.globalAlpha = 1;
    if (n || cohetes.length) requestAnimationFrame(cuadro);
    else { corriendo = false; x.globalCompositeOperation = 'source-over'; setTimeout(function () { if (!corriendo) x.clearRect(0, 0, W, H); }, 60); }
  }

  // Explosión sorda + chisporroteo; solo si la visita prendió la música
  var ruido;
  function trueno() {
    var s = NV.sonido; if (!s.bus) return;
    var ctx = s.ctx, t = ctx.currentTime + .06;
    if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = ruido.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    [[azar(170, 320), .3, .7, 0], [3800, .03, .9, .25]].forEach(function (c, i) {
      var b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      b.buffer = ruido; f.type = i ? 'highpass' : 'lowpass'; f.frequency.value = c[0];
      g.gain.setValueAtTime(c[1], t + c[3]); g.gain.exponentialRampToValueAtTime(.0001, t + c[3] + c[2]);
      b.connect(f); f.connect(g); g.connect(s.bus); b.start(t + c[3]); b.stop(t + c[3] + c[2]);
    });
  }

  // ---------- Función ----------
  var pasos = [], suelto, boton, enShow = false;
  var FRENO = 'nv-sin-fuegos'; // respeta "Detener" en toda la sesión
  function guardado(st, k) { try { return st.getItem(k); } catch (e) { return null; } }
  function guardar(st, k, v) { try { st.setItem(k, v); } catch (e) { } }

  function rotular() {
    boton.lastChild.textContent = enShow ? 'Detener fuegos' : 'Ver los fuegos';
    boton.setAttribute('aria-label', boton.title = boton.lastChild.textContent);
  }
  function show() {
    preparar(); parar(); enShow = true; rotular(); root.classList.add('nv-fiesta'); lienzo.classList.remove('fondo');
    guardar(sessionStorage, FRENO, '');
    function en(s, fn) { pasos.push(setTimeout(function () { if (!document.hidden) fn(); }, s * 1000)); }
    function tiro(s, fx, fy, tipo) { en(s, function () { lanzar(W * fx, H * fy, tipo); }); }
    tiro(0, .5, .28, 'peonia'); tiro(1.2, .22, .34, 'anillo'); tiro(1.7, .78, .34, 'anillo');
    tiro(3.2, .5, .32, 'huella'); tiro(5, .25, .26, 'sauce'); tiro(5.5, .75, .26, 'sauce');
    tiro(7.6, .5, .3, 'corazon'); tiro(9.2, .2, .3, 'estrella'); tiro(9.7, .8, .3, 'estrella');
    for (var i = 0; i < 9; i++) tiro(11.5 + i * .55, .12 + i * .095, i % 2 ? .22 : .38);
    tiro(17.6, .3, .32, 'huella'); tiro(18, .7, .32, 'huella');
    for (i = 0; i < 10; i++) tiro(20 + i * .4, azar(.12, .88), azar(.16, .42), i % 3 ? 'peonia' : 'sauce');
    en(24.5, function () { lienzo.classList.add('telon'); });
    en(26, function () { retratar(H * .42, 6.5); });
    en(27.5, function () { lanzar(W * .1, H * .3, 'sauce'); lanzar(W * .9, H * .3, 'sauce'); });
    en(32.5, function () { escribir('¡Feliz Navidad!', H * .36, 6.5); });
    en(35, function () { lanzar(W * .15, H * .62, 'corazon'); lanzar(W * .85, H * .62, 'huella'); });
    en(41, function () { lienzo.classList.remove('telon'); });
    en(42, function () { enShow = false; rotular(); ambiente(); });
  }
  // Después del show: un fuego cada tanto, detrás del contenido para no molestar la lectura
  function ambiente() {
    preparar(); lienzo.classList.add('fondo'); root.classList.add('nv-fiesta');
    clearTimeout(suelto);
    suelto = setTimeout(function sigue() {
      if (!document.hidden) lanzar(W * azar(.1, .9), H * azar(.14, .4));
      suelto = setTimeout(sigue, azar(3500, 8000));
    }, 1200);
  }
  function parar() { pasos.forEach(clearTimeout); pasos = []; clearTimeout(suelto); cohetes = []; enShow = false; if (lienzo) lienzo.classList.remove('telon'); }

  function saludar() {
    var d = el('dialog', '', '<div class="nv-carta"><img src="' + NV.base + 'leia-gorro.png" width="150" height="150" alt="Leia con gorro de Papá Noel"><h2 id="nv-saludo-t">¡Feliz Navidad!</h2><p>Leia y todo LeiaNET te desean una noche hermosa, buenas partidas y mucha gente querida cerca.</p><div class="nv-acciones">' +
      (NV.reduce ? '<button type="button" class="nv-si">¡Felices fiestas!</button>' : '<button type="button" class="nv-si" data-ver="1">Ver los fuegos con música</button><button type="button" data-ver="0">Sin sonido</button>') + '</div></div>');
    d.id = 'nv-saludo'; d.setAttribute('aria-labelledby', 'nv-saludo-t');
    document.body.appendChild(d);
    var ver = false;
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ver) ver = true;
      if (b.dataset.ver === '1') NV.sonido.encender();
      d.close();
    });
    d.addEventListener('close', function () { d.remove(); if (ver) show(); else if (!NV.reduce) ambiente(); });
    d.showModal();
  }

  function fiesta(enVivo) {
    var clave = 'nv-saludo-' + NV.ahora().getFullYear(), h1 = !document.querySelector('.code404') && document.querySelector('.hero-cta') && document.querySelector('.hero h1');
    if (h1) h1.innerHTML = '¡Feliz Navidad<br class="br-d"> de parte de Leia!';
    if (!NV.reduce) {
      boton = el('button', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9V3M12 21v-6M9 12H3M21 12h-6M9.900 9.900L5.600 5.600M18.400 18.400l-4.300-4.300M14.100 9.900l4.300-4.300M5.600 18.400l4.300-4.300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span></span>');
      boton.type = 'button'; rotular();
      boton.addEventListener('click', function () {
        if (enShow) { parar(); chispas = []; rotular(); root.classList.remove('nv-fiesta'); guardar(sessionStorage, FRENO, '1'); }
        else show();
      });
      document.getElementById('nv-controles').appendChild(boton);
      // Tocar el fondo tira un fuego ahí mismo
      document.addEventListener('click', function (e) {
        if (e.target.closest('a,button,input,textarea,select,label,summary,dialog,[role],[tabindex],.card,canvas') || String(getSelection())) return;
        preparar(); lanzar(e.clientX, e.clientY);
      });
    }
    if (enVivo && !NV.reduce) { guardar(localStorage, clave, '1'); show(); }
    else if (!guardado(localStorage, clave)) { guardar(localStorage, clave, '1'); saludar(); }
    else if (!NV.reduce && !guardado(sessionStorage, FRENO)) ambiente();
  }

  // Si la página ya estaba abierta en Nochebuena: últimos diez segundos en grande y a medianoche, show
  function esperar() {
    var caja, ultimo;
    var reloj = setInterval(function () {
      var d = NV.ahora(), falta = Math.ceil((new Date(d.getFullYear(), 11, 25) - d) / 1000);
      if (d.getDate() === 25) { clearInterval(reloj); if (caja) caja.remove(); fiesta(true); return; }
      if (falta > 10 || falta === ultimo || NV.reduce) return;
      ultimo = falta;
      if (!caja) { caja = el('div'); caja.id = 'nv-diez'; caja.setAttribute('aria-hidden', 'true'); document.body.appendChild(caja); }
      caja.innerHTML = '<b>' + falta + '</b><span>para Navidad</span>';
    }, 100);
  }

  if (NV.falta > 0) esperar(); else fiesta(false);
})();
