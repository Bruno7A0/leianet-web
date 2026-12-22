/* Coro de ladridos: Jingle Bells (J. Pierpont, 1857, dominio público) con el ladrido afinado y acompañamiento propio.
   Programa toda la canción en el contexto de audio y devuelve cuándo canta cada nota, para mover las bocas. */
window.NVCoro = function (ctx, ladrido, t0) {
  var P = 60 / 126, LA = 440, NOTA_LADRIDO = 551; // Hz del ladrido.mp3 sin tocar
  var GRADO = { C: 0, D: 2, E: 4, F: 5, G: 7 }, ABAJO = { C: -5, D: -1, E: 0, F: 2, G: 4 };
  var MELODIA = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4';
  var ACORDES = 'C C C C F C D G C C C C F C G C', TRIADA = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14], D: [2, 6, 9] };
  function hz(st) { return LA * Math.pow(2, st / 12); }
  var sal = ctx.createDynamicsCompressor(), vol = ctx.createGain(); sal.threshold.value = -14; sal.ratio.value = 5; vol.gain.value = .66; sal.connect(vol); vol.connect(ctx.destination);
  var eco = ctx.createDelay(1), ecoG = ctx.createGain(); eco.delayTime.value = P * .75; ecoG.gain.value = .20; eco.connect(ecoG); ecoG.connect(eco); ecoG.connect(sal);
  var ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), rd = ruido.getChannelData(0); for (var i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;

  function guau(t, st, g, pan, corre) {
    if (!ladrido) return;
    var s = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = ladrido; s.playbackRate.value = hz(st) / NOTA_LADRIDO * (1 + corre * .006); v.gain.value = g; p.pan.value = pan;
    s.connect(v); v.connect(p); p.connect(sal); p.connect(eco); s.start(t + Math.abs(corre) * .010);
  }
  function tono(tipo, f, t, d, g, corte) {
    var o = ctx.createOscillator(), v = ctx.createGain(), q = ctx.createBiquadFilter(); o.type = tipo; o.frequency.value = f; q.type = 'lowpass'; q.frequency.value = corte;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.setValueAtTime(g, t + d * .6); v.gain.linearRampToValueAtTime(0, t + d); o.connect(q); q.connect(v); v.connect(sal); o.start(t); o.stop(t + d + .02);
  }
  function campana(f, t, g) { [[1, 1], [2.76, .35], [5.4, .12]].forEach(function (a) { var o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f * a[0]; v.gain.setValueAtTime(g * a[1], t); v.gain.exponentialRampToValueAtTime(.0001, t + 1.1 / a[0]); o.connect(v); v.connect(sal); v.connect(eco); o.start(t); o.stop(t + 1.2); }); }
  function golpe(t, d, g, tipo, f) { var s = ctx.createBufferSource(), v = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = ruido; q.type = tipo; q.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(v); v.connect(sal); s.start(t, Math.random() * .5, d + .02); }
  function bombo(t) { var o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .11); v.gain.setValueAtTime(.55, t); v.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(v); v.connect(sal); o.start(t); o.stop(t + .26); }

  // un compás de entrada y dieciséis de tema
  var ini = t0 + 4 * P, notas = [], b = 0;
  for (i = 0; i < 4; i++) { golpe(t0 + i * P, .06, .25, 'highpass', 5000); if (i > 1) golpe(t0 + i * P, .16, .3, 'bandpass', 1600); }
  ACORDES.split(' ').forEach(function (a, c) {
    var t = ini + c * 4 * P, tr = TRIADA[a], ultimo = c === 15;
    tr.forEach(function (st) { [-1, 1].forEach(function (de) { tono('sawtooth', hz(st - 12) * (1 + de * .0035), t, 4 * P, .030, 1500); }); });
    for (var k = 0; k < 8; k++) {
      if (!ultimo || k < 1) tono('square', hz(tr[0] - 24) * (k % 4 === 3 ? 2 : 1), t + k * P / 2, P * .42, .10, 620);
      if (!ultimo) golpe(t + k * P / 2, k % 2 ? .09 : .04, k % 2 ? .12 : .07, 'highpass', 7500);
    }
    if (!ultimo) for (k = 0; k < 4; k++) { bombo(t + k * P); if (k % 2) golpe(t + k * P, .17, .34, 'bandpass', 1700); }
  });
  MELODIA.split(' ').forEach(function (n) {
    var g = n[0], d = parseFloat(n.slice(1)), t = ini + b * P, st = GRADO[g], dos = b >= 32;
    guau(t, st, .85, -.15, 0); guau(t, st, .50, .45, 1); if (dos) { guau(t, ABAJO[g], .42, -.55, -1); guau(t, st, .35, .75, -1.4); }
    campana(hz(st + 12), t, .055); notas.push({ t: t, d: Math.min(d * P * .8, .34), grado: 'CDEFG'.indexOf(g), todos: d >= 2 || dos && b % 4 === 0 }); b += d;
  });
  var fin = ini + 64 * P; // remate: guau, guau, ¡guau!
  [[-3, .30], [-2, .30], [0, .9]].forEach(function (r, j) { var t = fin + r[0] * P * .5 - P; [0, 4, 7].forEach(function (st, q) { guau(t, st + (j === 2 ? 0 : -5), .5, q * .6 - .6, q - 1); }); notas.push({ t: t, d: r[1], grado: -1, todos: true }); });
  bombo(fin - P); golpe(fin - P, 1.2, .25, 'highpass', 5000);
  return { notas: notas, pulso: P, ini: ini, fin: fin + .6 };
};
