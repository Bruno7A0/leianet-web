/* La aldea en 3D real (three.js r128). Geometría y luz salen de Blender (carpeta arte-navidad); acá viven la cámara,
   los border collies, los árboles, las luces, el cielo y el trineo.
   El mouse gira la cámara (también arrastrar); bajar por la página la hace recorrer la plaza. Si algo falla queda la imagen fija. */
window.NVEscena = async function (mundo, base) {
  var T = window.THREE, root = document.documentElement, celu = innerWidth < 760 || matchMedia('(pointer:coarse)').matches;
  var R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  var c = R.domElement; c.id = 'nv-gl';
  var calidad = Math.min(devicePixelRatio || 1, celu ? 1.4 : 1.6), pelo = celu ? 9 : 16;

  // Abierta con doble clic (file://) el navegador no deja leer archivos: los datos llegan dentro de local.js
  function dir(n) { return (window.NVLocal || {})[n.split('?')[0]] || base + n; }
  function gltf(n) { return fetch(dir(n)).then(function (r) { if (!r.ok) throw Error(n); return r.arrayBuffer(); }); }
  function abrir(b) { return new Promise(function (ok, no) { var L = new T.GLTFLoader(); L.setMeshoptDecoder(window.MeshoptDecoder); L.parse(b, '', function (g) { var m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (o) { if (o.isMesh) m[o.parent.name || o.name] = o; }); ok(m); }, no); }); }
  function textura(n) {
    return new T.TextureLoader().loadAsync(dir(n)).then(function (t) { t.encoding = T.sRGBEncoding; t.flipY = false; t.anisotropy = celu ? 2 : 6; return t; });
  }
  await window.MeshoptDecoder.ready;
  var suf = celu ? '-celu.webp' : '.webp';
  var q = await Promise.all([gltf('aldea.glb').then(abrir), Promise.all([gltf('arboles.glb').then(abrir), gltf('montes.glb').then(abrir)]).then(function (a) { return Object.assign(a[0], a[1]); }), gltf('perro.glb?v=7'), fetch(dir('aldea.json')).then(function (r) { return r.json(); }), textura('pueblo' + suf), textura('suelo' + suf), textura('rama.webp'), textura('luna.webp')]);
  var ald = q[0], arb = q[1], D = q[3];

  var E = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .1, 900), NIEBLA = new T.Color(.028, .055, .135), DENS = .0092;
  E.fog = new T.FogExp2(NIEBLA, DENS);
  var LUNA = new T.Vector3().fromArray(D.luna).normalize(), tiempo = { value: 0 }, alto = { value: 1 };
  function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var rz = azar(41);

  // Esfera de referencia para sombrear adornos, gorros y trineo: luna arriba a la izquierda, plaza cálida abajo
  function esfera(brillo) {
    var mc = document.createElement('canvas'); mc.width = mc.height = 128; var x = mc.getContext('2d'), g;
    function mancha(cx, cy, r, a, b) { g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    x.fillStyle = '#555'; x.fillRect(0, 0, 128, 128); mancha(52, 48, 78, 'rgba(225,225,235,1)', 'rgba(60,60,70,0)'); mancha(80, 104, 40, 'rgba(255,200,130,.55)', 'rgba(255,190,110,0)');
    if (brillo) { mancha(44, 36, 13, '#fff', 'rgba(255,255,255,0)'); mancha(84, 40, 5, '#fff', 'rgba(255,255,255,0)'); }
    var t = new T.CanvasTexture(mc); t.encoding = T.sRGBEncoding; return t;
  }
  var mate = esfera(false), tela = function (r, g, b) { return new T.MeshMatcapMaterial({ matcap: mate, color: new T.Color(r, g, b) }); };

  // ---------- Suelo y pueblo ----------
  var mPueblo = new T.MeshBasicMaterial({ map: q[4], side: T.DoubleSide });
  var mSuelo = new T.MeshBasicMaterial({ map: q[5] });
  mSuelo.onBeforeCompile = function (s) { // grano fino y destellos de nieve: la textura sola se ve lisa de cerca
    s.uniforms.uT = tiempo;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW;void main() {vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vW;uniform float uT;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}void main() {')
      .replace('#include <fog_fragment>', 'float dd=distance(cameraPosition,vW),ce=exp(-dd*.10);vec2 g=vW.xz;gl_FragColor.rgb*=1.+ce*((nn(g*9.)+nn(g*23.)*.7+nn(g*61.)*.5)*.15-.165);' +
        'vec2 ch=floor(g*46.);float br=hh(ch);vec3 vv=normalize(cameraPosition-vW);gl_FragColor.rgb+=step(.9945,br)*pow(.5+.5*sin(br*900.+vv.x*70.+vv.z*70.),14.)*exp(-dd*.11)*vec3(.75,.85,1.);\n#include <fog_fragment>');
  };
  var regalos = [];
  Object.keys(ald).forEach(function (n) {
    var o = ald[n]; o.material = n === 'suelo' ? mSuelo : mPueblo; o.updateMatrixWorld(true);
    var g = new T.Group(); E.add(g); o.matrixWorld.decompose(o.position, o.quaternion, o.scale); g.add(o);
    if (/^regalo/.test(n)) { var i = +n.slice(-1) - 1, p = D.regalos[i]; g.position.fromArray(p); o.position.sub(g.position); regalos[i] = { g: g, y: p[1], t: -9 }; }
  });

  // ---------- Árboles ----------
  var mHoja = new T.MeshBasicMaterial({ map: q[6], vertexColors: true, side: T.DoubleSide, alphaTest: .42, color: new T.Color(.84, .88, .92) });
  mHoja.onBeforeCompile = function (s) { // la mitad de las puntas se mece apenas
    s.uniforms.uT = tiempo; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <project_vertex>', 'transformed.xz+=sin(uT*.9+position.y*1.7+position.x*2.)*.004*length(position.xz);\n#include <project_vertex>');
  };
  function geo(o) { var g = o.geometry; if (!g.lista) { g = o.geometry = g.clone(); aplicar(g, o.matrixWorld); g.lista = true; } return g; }
  function aplicar(g, m) { // las posiciones vienen comprimidas en enteros: se pasan a decimales antes de escalar
    var a = g.attributes.position, f = new Float32Array(a.count * 3), v = new T.Vector3(), k = a.normalized ? 1 / 65535 : 1;
    for (var i = 0; i < a.count; i++) { v.set(a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k).applyMatrix4(m); f[i * 3] = v.x; f[i * 3 + 1] = v.y; f[i * 3 + 2] = v.z; }
    g.setAttribute('position', new T.BufferAttribute(f, 3));
  }
  var O = new T.Object3D();
  function bosque(nombre, lista) {
    var m = new T.InstancedMesh(geo(arb[nombre]), mHoja, lista.length), col = new T.Color();
    lista.forEach(function (p, i) { O.position.set(p[0], p[1], p[2]); O.rotation.set(0, p[3], 0); O.scale.setScalar(p[4]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); var b = .8 + rz() * .35; m.setColorAt(i, col.setRGB(b, b, b * 1.03)); });
    m.frustumCulled = false; E.add(m);
  }
  var cerca = D.pinos.filter(function (p) { return Math.hypot(p[0], p[2]) < 42; }), lejos = D.pinos.filter(function (p) { return Math.hypot(p[0], p[2]) >= 42; });
  bosque('pino0', cerca.filter(function (p) { return !p[5]; })); bosque('pino1', cerca.filter(function (p) { return p[5]; }));
  var montes = new T.Mesh(geo(arb.montes), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }));
  montes.material.onBeforeCompile = function (s) { // bruma azul que se junta en el valle
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW;void main() {vW=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vW;void main() {').replace('#include <fog_fragment>', 'float d=length(vW.xz);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.215,.33,.56),clamp(smoothstep(50.,330.,d)*.62*exp(-max(vW.y-6.,0.)*.018),0.,1.));');
  };
  E.add(montes);
  // el bosque sigue ladera arriba: árboles simples apoyados en la montaña
  var ray = new T.Raycaster(), abajo = new T.Vector3(0, -1, 0), extra = [];
  (function () { // altura por interpolación en la grilla polar de la montaña
    var a = montes.geometry.attributes.position, por = {}; for (var i = 0; i < a.count; i++) { var x = a.getX(i), z = a.getZ(i), k = Math.round(Math.hypot(x, z) / 6) + '_' + Math.round(Math.atan2(z, x) * 60); por[k] = a.getY(i); }
    for (i = 0; i < (celu ? 900 : 2200); i++) { var r = 60 + Math.pow(rz(), 1.3) * 130, g = rz() * 6.283 - 3.1416, h = por[Math.round(r / 6) + '_' + Math.round(g * 60)]; if (h !== undefined && h < 46) extra.push([Math.cos(g) * r, h - 1.2, Math.sin(g) * r, rz() * 6, 1.1 + rz() * 1.1]); }
  })();
  bosque('lejos', lejos.concat(extra));

  var gran = new T.Group(); E.add(gran); gran.position.y = -.1;
  gran.add(new T.Mesh(geo(arb.gran), mHoja));
  (function adornos() {
    var tx = esfera(true);
    var m = new T.InstancedMesh(new T.SphereGeometry(1, 18, 12), new T.MeshMatcapMaterial({ matcap: tx }), D.arbolBolas.length), col = [new T.Color(.95, .035, .05), new T.Color(1, .60, .16), new T.Color(.92, .93, 1)];
    D.arbolBolas.forEach(function (b, i) { O.position.set(b[0], b[1], b[2]); O.rotation.set(0, 0, 0); O.scale.setScalar(b[4]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, col[b[3]]); });
    gran.add(m);
    var s = new T.Shape(); for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .21 : .48; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    var es = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelThickness: .07, bevelSize: .05, bevelSegments: 1 }), new T.MeshMatcapMaterial({ matcap: tx, color: new T.Color(1.5, .95, .28) })); es.position.y = 7.45; gran.add(es); gran.estrella = es;
  })();

  // ---------- Luces: puntos con halo que titilan ----------
  var TONOS = [[1, .60, .22], [1, .13, .08], [.18, .85, .28], [.22, .45, 1]];
  (function () {
    var L = D.luces.concat(D.arbolLuces.map(function (l) { return [l[0], l[1] - .1, l[2], l[3], l[4] * .82]; }), [[0, 7.42, 0, 0, .55]]), n = L.length, p = new Float32Array(n * 3), k = new Float32Array(n * 4), f = new Float32Array(n);
    L.forEach(function (l, i) { p.set([l[0], l[1], l[2]], i * 3); k.set(TONOS[l[3]].concat(l[4]), i * 4); f[i] = rz(); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(k, 4)); g.setAttribute('f', new T.BufferAttribute(f, 1));
    var pts = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: tiempo, alto: alto },
      vertexShader: 'attribute vec4 k;attribute float f;uniform float uT,alto;varying vec3 c;varying float nit;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z,t=k.a<.2?.72+.28*sin(uT*(1.1+f*2.2)+f*40.):1.;float px=min(k.a*7.*alto*1.2/d,alto*.075);c=k.rgb*t*exp(-d*.012)*min(1.,px/3.);nit=k.a;gl_PointSize=max(px,3.);m.z+=.12;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 c;varying float nit;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float nuc=smoothstep(.30,.14,d),ha=pow(1.-d,2.6);vec3 v=c*ha*(nit>.2?.42:.50)+(nit>.2?vec3(0.):mix(c,vec3(1.),.42)*nuc*.95);gl_FragColor=vec4(pow(v,vec3(.75)),1.);}'
    })); pts.frustumCulled = false; E.add(pts);
  })();

  // ---------- Humo de las chimeneas ----------
  (function () {
    var N = 9, n = D.humo.length * N, p = new Float32Array(n * 3), f = new Float32Array(n), i = 0;
    D.humo.forEach(function (h) { for (var j = 0; j < N; j++, i++) { p.set(h, i * 3); f[i] = (j + rz() * .6) / N; } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('f', new T.BufferAttribute(f, 1));
    var s = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: tiempo, alto: alto },
      vertexShader: 'attribute float f;uniform float uT,alto;varying float a;void main(){float t=fract(f+uT*.055);vec3 p=position+vec3(t*t*2.6+sin(t*6.+f*9.)*.22,t*4.2,sin(f*20.+t*4.)*.35);vec4 m=viewMatrix*vec4(p,1.);a=smoothstep(0.,.12,t)*(1.-t)*.20;gl_PointSize=(.45+t*2.1)*alto*1.3/-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.62,.70,.86,a*smoothstep(1.,0.,d));}'
    })); s.frustumCulled = false; E.add(s);
  })();

  // ---------- Cielo ----------
  var cielo = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { uT: tiempo, L: { value: LUNA } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: 'varying vec3 d;uniform float uT;uniform vec3 L;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.17,.27,.50),vec3(.030,.055,.15),smoothstep(0.,.42,y));c=mix(c,vec3(.008,.014,.05),smoothstep(.35,1.,y));float m=max(dot(v,L),0.);c+=vec3(.30,.36,.46)*pow(m,60.)*.55+vec3(.12,.17,.28)*pow(m,9.)*.5;' +
      'vec2 s=vec2(atan(v.z,v.x),asin(v.y))*vec2(1.,1.15);for(int k=0;k<2;k++){vec2 g=s*(k==0?95.:52.),i=floor(g);float r=h(i+float(k)*7.);vec2 o=fract(g)-.5-(vec2(h(i+3.),h(i+5.))-.5)*.7;float t=.6+.4*sin(uT*(1.+r*3.)+r*90.);c+=step(.86,r)*smoothstep(k==0?.10:.085,0.,length(o))*t*(k==0?.55:1.)*vec3(.85,.92,1.)*smoothstep(.03,.25,y);}' +
      // aurora tenue, solo del lado contrario a la luna
      'float ax=atan(v.z,v.x),lado=smoothstep(.2,-.7,dot(normalize(v.xz),normalize(L.xz)));float b=.23+.05*sin(ax*3.+uT*.05)+.05*(n(vec2(ax*4.,uT*.04))-.5),q=y-b;float cu=smoothstep(-.012,.02,q)*exp(-q*9.)*(.35+.65*n(vec2(ax*46.+n(vec2(ax*9.,uT*.1))*3.,uT*.2)));c+=mix(vec3(.05,.55,.36),vec3(.20,.14,.50),clamp(q*4.,0.,1.))*cu*lado*.42;' +
      'gl_FragColor=vec4(pow(c,vec3(.95)),1.);}'
  })); cielo.renderOrder = -2; cielo.frustumCulled = false; E.add(cielo);
  var luna = new T.Mesh(new T.PlaneGeometry(46, 46), new T.MeshBasicMaterial({ map: q[7], transparent: true, fog: false, depthWrite: false, color: new T.Color(1.25, 1.2, 1.1) })); luna.position.copy(LUNA).multiplyScalar(640); luna.lookAt(0, 0, 0); luna.renderOrder = -1; E.add(luna);

  // ---------- Border collies ----------
  function u(v) { return { value: v }; }
  var luzPerros = { luna: u(LUNA), lunaC: u(new T.Color(.50, .66, 1.02)), cieloC: u(new T.Color(.13, .19, .36)), cal: u(new T.Vector3(0, 2.4, 0)), calC: u(new T.Color(3.2, 1.75, .72)), niebla: u(NIEBLA), nd: u(DENS) };
  var nuevo = window.NVPerros(T, q[2], luzPerros), sombraT = (function () { var k = document.createElement('canvas'); k.width = k.height = 64; var x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(8,14,38,.85)'); g.addColorStop(.45, 'rgba(8,14,38,.5)'); g.addColorStop(1, 'rgba(8,14,38,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(k); })();
  var mSombra = new T.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // altura del suelo sin rayos: la grilla del suelo es regular en su parámetro
  var piso = (function () {
    var g = geo(Object.assign(ald.suelo, { matrixWorld: ald.suelo.matrixWorld })), a = g.attributes.position, m = {}; ald.suelo.position.set(0, 0, 0); ald.suelo.quaternion.identity(); ald.suelo.scale.set(1, 1, 1);
    for (var i = 0; i < a.count; i++) { var x = a.getX(i), z = a.getZ(i); if (x * x + z * z < 260) { var k = Math.round(x * 2) + '_' + Math.round(z * 2), w = m[k] || (m[k] = [0, 0]); w[0] += a.getY(i); w[1]++; } }
    function en(i, j) { var w = m[i + '_' + j]; return w ? w[0] / w[1] : 0; }
    return function (x, z) { x *= 2; z *= 2; var i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; return (en(i, j) * (1 - fx) + en(i + 1, j) * fx) * (1 - fz) + (en(i, j + 1) * (1 - fx) + en(i + 1, j + 1) * fx) * fz; };
  })();
  function cuernos() {
    var g = new T.Group(), m = tela(.42, .22, .10), rojo = tela(.80, .025, .045);
    [1, -1].forEach(function (l) {
      [[[0, -.02, .040], [-.005, .06, .070], [-.03, .13, .085], [-.02, .19, .125]], [[-.006, .065, .072], [.03, .10, .085], [.045, .14, .09]], [[-.028, .125, .084], [-.065, .15, .10], [-.08, .185, .10]]].forEach(function (c, i) {
        g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(c.map(function (p) { return new T.Vector3(p[0], p[1], p[2] * l); })), 10, i ? .009 : .012, 7), m)); var f = c[c.length - 1], e = new T.Mesh(new T.SphereGeometry(i ? .010 : .013, 8, 6), m); e.position.set(f[0], f[1], f[2] * l); g.add(e);
      });
    });
    var v = new T.Mesh(new T.TorusGeometry(.066, .010, 8, 22), rojo); v.rotation.x = Math.PI / 2; g.add(v); return g;
  }
  function puntas(r) { // las dos puntas de la bufanda, a franjas y con flecos
    var g = new T.Group(), a = tela.apply(null, r[1]), b = tela.apply(null, r[2]);
    [[0, .17, 0], [.022, .12, .05]].forEach(function (q) { for (var i = 0; i < 5; i++) { var t = new T.Mesh(new T.BoxGeometry(.016, q[1] / 5, .046), i % 2 ? b : a); t.position.set(q[0] * .5 + i * .002, -q[1] / 5 * (i + .2), -q[2]); g.add(t); } for (var k = -2; k < 3; k++) { var f = new T.Mesh(new T.BoxGeometry(.006, .024, .005), b); f.position.set(q[0] * .5 + .009, -q[1] - .004, -q[2] + k * .010); g.add(f); } });
    return g;
  }
  function gorro(color) {
    var g = new T.Group(), rojo = color === 'verde' ? tela(.04, .42, .10) : tela(.80, .025, .045), blanco = tela(1, 1.02, 1.1);
    var pts = [[0, 0, 0, .066], [0, .045, 0, .056], [-.012, .085, .004, .040], [-.040, .108, .012, .026], [-.072, .102, .020, .015]], c0 = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
    var t = new T.TubeGeometry(c0, 14, 1, 14), a = t.attributes.position, v = new T.Vector3(); for (var i = 0; i < a.count; i++) { var s = Math.floor(i / 15) / 14, o = c0.getPointAt(s), j = Math.min(3, Math.floor(s * 4)), r = T.MathUtils.lerp(pts[j][3], pts[j + 1][3], s * 4 - j); v.fromBufferAttribute(a, i).sub(o).multiplyScalar(r).add(o); a.setXYZ(i, v.x, v.y, v.z); } t.computeVertexNormals();
    var b = new T.Mesh(new T.TorusGeometry(.066, .020, 9, 20), blanco); b.rotation.x = Math.PI / 2; var p = new T.Mesh(new T.SphereGeometry(.026, 12, 9), blanco); p.position.set(-.080, .094, .022); g.add(new T.Mesh(t, rojo), b, p); return g;
  }
  var perros = [];
  async function perro(o) {
    o.s *= 1.22; var p = await nuevo(); p.g = new T.Group(); p.g.add(p.obj); p.g.scale.setScalar(o.s); E.add(p.g); Object.assign(p, { x: 0, z: 0, rumbo: 0, v: 0, bajo: 0, cola: [], ahora: null }, o);
    var s = p.sombra = new T.Mesh(new T.PlaneGeometry(1, 1), mSombra); s.rotation.x = -Math.PI / 2; s.position.y = .035; p.g.add(s);
    if (o.ropa) { var un = p.malla.material.uniforms; un.ropa.value = o.ropa[0]; ['hiloA', 'hiloB', 'hiloC'].forEach(function (h, i) { un[h].value.setRGB.apply(un[h].value, o.ropa[i + 1]); }); }
    p.obj.updateMatrixWorld(true);
    function colgar(hueso, x, y, z, giro, e, m) { m.position.set(x, y, z); m.rotation.z = giro; m.scale.setScalar(e); p.obj.add(m); m.updateMatrixWorld(true); p.obj.getObjectByName(hueso).attach(m); } // se acomoda en reposo y después sigue al hueso
    if (o.gorro) colgar('cabeza', .415, .745, 0, .16, 1.08, o.gorro === 'reno' ? cuernos() : gorro(o.gorro));
    if (o.ropa && o.ropa[0] === 2) colgar('pecho', .352, .455, .045, .10, 1, puntas(o.ropa));
    // boca y cabeza se mueven con cada nota del coro, girando sobre el eje que cruza la cabeza de lado a lado
    ['boca', 'cabeza'].forEach(function (n) { var h = p.obj.getObjectByName(n); p[n] = { h: h, base: h.quaternion.clone(), eje: new T.Vector3(0, 0, -1).applyQuaternion(h.getWorldQuaternion(new T.Quaternion()).invert()) }; });
    p.hacer(p.cola[0] ? p.cola[0].a : 'quieta'); p.paso(rz() * 3, 5, pelo); perros.push(p); return p;
  }
  var RO = [.55, .012, .028], VE = [.012, .20, .065], CR = [.80, .74, .62], AZ = [.020, .060, .26], OR = [.75, .40, .05];
  // [prenda, hilo base, hilo de las guardas, hilo de los rombos]
  var BUZO = { rojo: [1, RO, CR, VE], verde: [1, VE, CR, RO], azul: [1, AZ, CR, RO], crema: [1, CR, RO, VE] }, BUFANDA = { roja: [2, RO, CR, CR], verde: [2, VE, OR, OR] };
  var duermen = [{ ropa: BUZO.verde }, {}, { gorro: 'rojo' }];
  await Promise.all(D.duermen.map(function (d, i) { return perro(Object.assign({ s: [1.02, .94, .98][i], x: d[0], z: d[2], rumbo: d[3], cola: [{ a: 'dormir', t: [38, 14, 60][i] }] }, duermen[i])); }).concat([
    { s: 1.06, x: 2.2, z: 6.5, rumbo: -1.2, gorro: 'rojo', cola: [{ a: 'sentada', t: 3 }, { a: 'ladrar', t: 3 }] }, // Leia
    { s: .97, x: -3.6, z: 5.6, rumbo: .3, ropa: BUZO.rojo }, { s: .92, x: 6.4, z: 3.4, rumbo: 2.6, gorro: 'reno' },
    { s: .99, x: -5.4, z: 3.6, rumbo: -.6, ropa: BUFANDA.roja, cola: [{ a: 'olfatear', t: 3 }] }, { s: 1.02, x: 4.3, z: 6.2, rumbo: -2.6, ropa: BUZO.azul, gorro: 'rojo', cola: [{ a: 'sentada', t: 5 }] }
  ].concat(celu ? [] : [
    { s: 1.03, x: -1.2, z: 7, rumbo: 2.4, cola: [{ a: 'rascarse', t: 5 }] }, { s: .95, x: 5.2, z: 8.4, rumbo: -2.4, ropa: BUZO.crema, cola: [{ a: 'echada', t: 7 }] },
    { s: .9, x: 6.8, z: -3.4, rumbo: 1, gorro: 'verde' }, { s: 1.01, x: -6.6, z: -2.2, rumbo: -1, ropa: BUFANDA.verde, gorro: 'reno' },
    { s: .96, x: -7.6, z: 5.4, rumbo: 0, ropa: BUZO.rojo, gorro: 'reno' }, { s: 1.04, x: .5, z: -6.4, rumbo: 2 }, { s: .93, x: -2.8, z: 8.6, rumbo: -1, ropa: BUZO.verde, gorro: 'verde' }
  ]).map(perro)));

  // Cada perro tiene una cola de acciones; cuando se vacía, planear() le inventa lo próximo
  var TAU = Math.PI * 2, ECHADO = { dormir: 1, echada: 1, rodar: 1, sentada: .55, atenta: .55, mimos: .55, pata: .55, contesta: .55, aullar: .55, rascarse: .55 }, ARBOL = 5.1, guau = new Audio(base + '../ladrido.mp3'); guau.preload = 'none';
  function dif(a, b) { var d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }
  function hacia(p, q) { return Math.atan2(p.z - q.z, q.x - p.x); }
  function lejosDe(x, z, yo, min) { return perros.every(function (q) { return q === yo || Math.hypot(q.x - x, q.z - z) > min; }); }
  function lugar(p) { // casi siempre delante de la cámara, para que haya algo que mirar
    var frente = Math.atan2(cam.position.z, cam.position.x), x, z;
    for (var i = 0; i < 24; i++) {
      var f = rz() < .75, a = f ? frente + (rz() - .5) * 2.2 : rz() * TAU, d = 5.5 + rz() * (f ? 1.7 : 3.9); // más cerca de la cámara quedan cortadas
      x = Math.cos(a) * d; z = Math.sin(a) * d;
      if (Math.hypot(x - p.x, z - p.z) > 2.6 && lejosDe(x, z, p, 1.9) && D.duermen.every(function (c) { return Math.hypot(c[0] - x, c[2] - z) > 1.5; })) break;
    }
    return { x: x, z: z };
  }
  var MARCHA = { acechar: [.36, .42], caminar: [.62, .72], trotar: [1.75, 1.75], galopar: [3.1, 3.1] }; // velocidad del ciclo y la que se busca
  function ir(q, modo) { return { a: 'ir', x: q.x, z: q.z, modo: modo || 'caminar', t: 25 }; }
  function planear(p) {
    var k = rz(), l = lugar(p), camara_ = { a: 'mirar', a_: cam.position, t: 4 };
    if (k < .13) return [ir(l), camara_, { a: 'sentada', t: 5 + rz() * 6 }].concat(rz() < .5 ? [{ a: 'contesta', t: 3 }] : []);
    if (k < .23) return [ir(l), { a: 'olfatear', t: 3 + 3 * Math.round(rz()) }, { a: 'quieta', t: 1 + rz() * 2 }];
    if (k < .32) return [ir(l, 'trotar'), camara_, { a: 'ladrar', t: rz() < .5 ? 1.5 : 3 }];
    if (k < .40) return [ir(l), { a: 'echada', t: 8 + rz() * 8 }, { a: 'sacudirse', t: 1.5 }];
    if (k < .49) return [ir(l), { a: 'echada', t: 1 }, { a: 'rodar', t: 6 }, { a: 'echada', t: 1 }, { a: 'sacudirse', t: 1.5 }];
    if (k < .56) return [ir(l), { a: 'rascarse', t: 5 }, { a: 'sentada', t: 3 }];
    if (k < .61) return [ir(l), { a: 'aullar', t: 6 }, { a: 'sentada', t: 3 }];
    if (k < .66) return [ir(l), { a: 'colita', t: 3.2 }, { a: 'ladrar', t: 1.5 }];
    if (k < .74) return [ir(l, 'galopar'), ir(lugar(p), 'galopar'), ir(lugar(p), 'trotar'), { a: 'echada', t: 6 }];
    if (k < .80) {
      var cama = D.duermen.filter(function (c) { return lejosDe(c[0], c[2], p, 1.4); })[0];
      if (cama) return [ir({ x: cama[0], z: cama[2] }), { a: 'echada', t: 4 }, { a: 'dormir', t: 22 + rz() * 25 }, { a: 'echada', t: 3 }, { a: 'sacudirse', t: 1.5 }];
    }
    var amigo = perros.filter(function (q) { return q !== p && q !== atendida && q.ahora && q.ahora.a === 'ir'; })[0];
    if (!amigo) return [ir(l, rz() < .5 ? 'trotar' : 'caminar')];
    // juego: se encuentran, reverencia, y salen corriendo una atrás de la otra
    var g = hacia(amigo, p), cerca = { x: amigo.x + Math.cos(g) * 1.75, z: amigo.z - Math.sin(g) * 1.75 }, m = Math.hypot(cerca.x, cerca.z); if (m < 5.4) { cerca.x *= 5.4 / m; cerca.z *= 5.4 / m; }
    var f1 = lugar(p), f2 = lugar(amigo);
    amigo.cola = [{ a: 'mirar', a_: p, t: 2 }, { a: 'quieta', t: 16, hasta: function () { return p.ahora && p.ahora.a !== 'ir'; } }, { a: 'mirar', a_: p, t: 2 }, { a: 'jugar', t: 4 }, ir(f1, 'galopar'), ir(f2, 'galopar'), { a: 'ladrar', t: 1.5 }]; amigo.ahora = null;
    return [ir(cerca, rz() < .5 ? 'acechar' : 'trotar'), { a: 'mirar', a_: amigo, t: 2 }, { a: 'jugar', t: 4 }, { a: 'ladrar', t: 1.5 }, ir(f1, 'galopar'), ir(f2, 'galopar')];
  }
  function siguiente(p) {
    if (!p.cola.length) p.cola = planear(p);
    var n = p.cola[0], va = n.a === 'ir' || n.a === 'mirar' || n.a === 'colita' || n.a === 'puesto';
    if (va && ECHADO[p.clip]) n = { a: 'quieta', t: .9 }; else p.cola.shift(); // primero se para, después camina
    n = p.ahora = Object.assign({ ya: 0 }, n); p.eco = 0; if (n.al) n.al();
    if (n.a !== 'ir' && n.a !== 'mirar' && n.a !== 'colita' && n.a !== 'puesto') poner(p, n.a === 'cantar' ? 'atenta' : n.a);
    if (n.a === 'ladrar' || n.a === 'aullar') perros.forEach(function (q) { // a veces otras le contestan
      if (q === p || q === atendida || !q.ahora || Math.hypot(q.x - p.x, q.z - p.z) > 7 || rz() > (n.a === 'aullar' ? .6 : .35)) return;
      var sentada = ECHADO[q.clip] === .55, c = n.a === 'aullar' && sentada ? { a: 'aullar', t: 3 } : { a: sentada ? 'contesta' : 'ladrar', t: 1.5 };
      if (q.ahora.a === 'quieta' || q.ahora.a === 'sentada' || q.ahora.a === 'echada') { q.cola.unshift(c); q.ahora.t = Math.min(q.ahora.t, q.ahora.ya + .9); }
    });
  }
  function poner(p, clip) { if (p.clip !== clip) { p.hacer(clip, !!ECHADO[clip] !== !!ECHADO[p.clip] || /dormir|rodar/.test(clip + p.clip) ? .9 : .35); p.clip = clip; } }
  function ladrido(p) { // suena si la persona la tocó o si tiene la música prendida
    var m = document.getElementById('nv-music'); if (!p.tocada && !(m && m.getAttribute('aria-pressed') === 'true')) return;
    var a = guau.cloneNode(); a.volume = Math.min(.8, 3.2 / cam.position.distanceTo(p.g.position)); a.play().catch(function () {});
  }
  function mover(p, dt) {
    if (!p.ahora) siguiente(p);
    var n = p.ahora, vel = 0, listo; n.ya += dt; listo = n.ya >= n.t || (n.hasta && n.hasta());
    if (n.a === 'mirar') {
      var g = dif(hacia(p, n.a_), p.rumbo); if (Math.abs(g) < .12) listo = true; else { p.rumbo += Math.sign(g) * Math.min(Math.abs(g), (p === atendida ? 3.4 : 1.7) * dt); poner(p, 'caminar'); p.acc.caminar.timeScale = .9; }
    } else if (n.a === 'puesto') { // último pasito hasta su lugar exacto en la fila
      var gp = dif(hacia(p, cam.position), p.rumbo), qx = n.x - p.x, qz = n.z - p.z, ql = Math.hypot(qx, qz), av = Math.min(ql, 1.1 * dt); if (ql > .001) { p.x += qx / ql * av; p.z += qz / ql * av; }
      p.rumbo += Math.sign(gp) * Math.min(Math.abs(gp), 3 * dt); poner(p, 'caminar'); p.acc.caminar.timeScale = 1; listo = listo || ql < .02 && Math.abs(gp) < .06;
    } else if (n.a === 'colita') { // se persigue la cola
      p.rumbo += 4.6 * dt; vel = .35; poner(p, 'trotar'); p.acc.trotar.timeScale = .9;
    } else if (n.a === 'ir') {
      var falta = Math.hypot(n.x - p.x, n.z - p.z), mx_ = n.x - p.x, mz_ = n.z - p.z;
      var agachada = n.modo === 'acechar' && falta < 2.6; // se agacha recién al final
      n.freno = n.ya > .8 && p.v < .3 ? (n.freno || 0) + dt : 0; if (falta < .3 || n.freno > .8 || (falta < 1.2 && n.ya > 9)) listo = true; // otra le tapa el lugar: se queda ahí
      var k = Math.max(0, Math.min(1, -(p.x * mx_ + p.z * mz_) / (falta * falta || 1)));
      if (Math.hypot(p.x + mx_ * k, p.z + mz_ * k) < ARBOL && Math.hypot(n.x, n.z) > ARBOL - .6 && k > 0) { // el árbol está en el medio: lo rodea
        var an = Math.atan2(p.z, p.x), an2 = an + Math.sign(dif(Math.atan2(n.z, n.x), an) || 1) * .55; mx_ = Math.cos(an2) * 6.3 - p.x; mz_ = Math.sin(an2) * 6.3 - p.z;
      }
      var l = Math.hypot(mx_, mz_) || 1; mx_ /= l; mz_ /= l;
      perros.forEach(function (q) { // esquiva a las demás por el costado
        var dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (q === p || d > 2.1 || d < .01 || (coro && falta < 2.4)) return;
        var e = (2.1 - d) / 1.1, lado = mx_ * dz - mz_ * dx > 0 ? 1 : -1; mx_ += dx / d * e * .7 - mz_ * lado * e * .8; mz_ += dz / d * e * .7 + mx_ * lado * e * .8;
      });
      var v = dif(Math.atan2(-mz_, mx_), p.rumbo); p.rumbo += Math.sign(v) * Math.min(Math.abs(v), ({ galopar: 3.2, trotar: 2.6 }[n.modo] || 1.8) * dt);
      vel = (agachada ? .42 : falta < .9 || n.modo === 'acechar' ? .72 : falta < 2 && n.modo === 'galopar' ? 1.75 : MARCHA[n.modo][1]) * Math.max(.3, Math.cos(v));
    }
    p.v += (vel - p.v) * Math.min(1, dt * 4);
    if (n.a === 'ir') {
      var paso = agachada ? 'acechar' : p.v > (p.clip === 'galopar' ? 2 : 2.4) ? 'galopar' : p.v > (/trotar|galopar/.test(p.clip) ? .95 : 1.15) ? 'trotar' : 'caminar';
      poner(p, paso); p.acc[paso].timeScale = Math.max(.45, p.v / MARCHA[paso][0]);
    }
    if (p.v > .01) {
      p.x += Math.cos(p.rumbo) * p.v * p.s * dt; p.z -= Math.sin(p.rumbo) * p.v * p.s * dt;
      perros.forEach(function (q) { var dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (q !== p && !coro && d < 1.05 && d > .01) { var e = (1.05 - d) * Math.min(1, dt * 6); p.x += dx / d * e; p.z += dz / d * e; } });
      var ra = Math.hypot(p.x, p.z), rb = Math.min(10.8, Math.max(4.55, ra)); p.x *= rb / ra; p.z *= rb / ra;
    }
    if (n.a === 'ladrar' || n.a === 'contesta') { var golpes = Math.floor((n.ya + 1.23) / 1.5) + Math.floor((n.ya + .81) / 1.5); if (golpes > p.eco && n.ya < n.t) { p.eco = golpes; ladrido(p); } }
    if (listo) { if (n.a === 'contesta') p.tocada = false; p.ahora = null; }
    p.bajo += ((ECHADO[p.clip] || 0) - p.bajo) * Math.min(1, dt * 3);
    var cx = Math.cos(p.rumbo) * .28, cz = -Math.sin(p.rumbo) * .28, y1 = piso(p.x + cx, p.z + cz), y0 = piso(p.x - cx, p.z - cz), y = (y0 + y1) / 2;
    D.duermen.forEach(function (c) { var d = Math.hypot(c[0] - p.x, c[2] - p.z); if (d < 1) y = Math.max(y, c[1] - Math.max(0, d - .6) * .1); }); // el alto de la manta
    p.g.position.set(p.x, y, p.z); p.g.rotation.set(0, p.rumbo, Math.atan2(y1 - y0, .56), 'YZX'); p.sombra.scale.set(1.28, .62 + p.bajo * .5, 1);
    V.set(p.x, y + .5, p.z).project(cam); p.g.visible = V.z < 1 && Math.abs(V.x) < 1.5 && Math.abs(V.y) < 1.7; // las que no se ven no gastan placa
    p.boca.h.quaternion.copy(p.boca.base); p.cabeza.h.quaternion.copy(p.cabeza.base); // three no reescribe un hueso cuyo valor no cambió
    p.paso(dt, Math.hypot(p.x - cam.position.x, p.z - cam.position.z), pelo);
    p.boca.base.copy(p.boca.h.quaternion); p.cabeza.base.copy(p.cabeza.h.quaternion);
    if (coro && n.a === 'cantar') {
      var voz = p.voz && coro.t < p.voz.t + p.voz.d + .12 ? Math.min(1, (coro.t - p.voz.t) / .035) * Math.min(1, Math.max(0, (p.voz.t + p.voz.d + .12 - coro.t) / .12)) : 0, vaiven = coro.son ? Math.sin((coro.t - coro.son.ini) / coro.son.pulso * Math.PI) : 0;
      p.boca.h.quaternion.multiply(Q.setFromAxisAngle(p.boca.eje, .55 * voz)); p.cabeza.h.quaternion.multiply(Q.setFromAxisAngle(p.cabeza.eje, -.30 * voz));
      p.g.rotation.x += vaiven * .055; p.g.position.y += voz * .035;
    }
  }
  // Pasar el mouse por una perra (o tocarla): se sienta, te mira y aparece "Acariciar"
  var atendida = null, soltarla = 0, encima = null, desde = 0, mimo = 0;
  var bMimo = document.createElement('button'); bMimo.id = 'nv-acariciar'; bMimo.type = 'button'; bMimo.textContent = 'Acariciar'; bMimo.hidden = true; document.body.appendChild(bMimo);
  var CORAZON = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" fill="#ff5a78"/></svg>';
  var mano = document.createElement('div'); mano.id = 'nv-mano'; mano.hidden = true; mano.setAttribute('aria-hidden', 'true'); document.body.appendChild(mano);
  mano.innerHTML = '<svg viewBox="0 0 48 40"><path d="M4 21c0-4 4-5 7-3l5 3V8a3.200 3.200 0 0 1 6.400 0V5.500a3.200 3.200 0 0 1 6.400 0V8a3.200 3.200 0 0 1 6.400 0v3.500a3 3 0 0 1 6 0V24c0 8-6 13-13.500 13C18 37 14 33 11 29z" fill="#ffe0c2" stroke="#7a4a2c" stroke-width="2" stroke-linejoin="round"/><path d="M12 34l24 0v6H12z" fill="#c8102e"/></svg>' + Array(6).join('<i>' + CORAZON + '</i>');
  function bajo(x, y) {
    var mejor = null, md = 1e9;
    perros.forEach(function (p) {
      if (!p.g.visible) return; V.set(p.x, p.g.position.y + .42 * p.s, p.z); var lejos_ = cam.position.distanceTo(V); V.project(cam);
      var d = Math.hypot((V.x * .5 + .5) * W - x, (.5 - V.y * .5) * H - y), r = .62 * H / (2 * Math.tan(cam.fov * Math.PI / 360) * lejos_); if (d < Math.max(celu ? 34 : 20, r) && d < md) { md = d; mejor = p; }
    });
    return mejor;
  }
  function atender(p, seg) {
    if (coro) return;
    soltarla = seg ? tiempo.value + seg : Infinity; if (atendida === p) return;
    atendida = p; mimo = 0; p.ahora = null;
    var sentada = ECHADO[p.clip] === .55 && Math.abs(dif(hacia(p, cam.position), p.rumbo)) < .5;
    p.cola = (sentada ? [] : p.clip === 'dormir' ? [{ a: 'echada', t: .7 }, { a: 'mirar', a_: cam.position, t: 3 }] : [{ a: 'mirar', a_: cam.position, t: 3 }]).concat([quedarse(p)]);
  }
  function quedarse(p) { return { a: 'atenta', t: 1e9, hasta: function () { return atendida !== p; } }; }
  function acariciar() {
    var p = atendida; if (!p || p.clip !== 'atenta') return;
    p.tocada = true; p.ahora = null; soltarla = Math.max(soltarla === Infinity ? 0 : soltarla, tiempo.value + 9);
    p.cola = [{ a: 'contesta', t: 1.5 }, { a: 'mimos', t: 4.5, al: function () { mimo = tiempo.value; } }].concat(rz() < .5 ? [{ a: 'pata', t: 2.5 }] : [], [quedarse(p)]);
  }
  bMimo.addEventListener('click', acariciar);
  bMimo.addEventListener('focus', function () { soltarla = Infinity; }); bMimo.addEventListener('blur', function () { soltarla = tiempo.value + 1; });
  addEventListener('pointermove', function (e) {
    if (pausa || e.pointerType !== 'mouse' || e.buttons) return;
    if (e.target === bMimo) { soltarla = Infinity; return; }
    var p = e.target.closest && e.target.closest(LIBRE) ? null : bajo(e.clientX, e.clientY);
    if (p !== encima) { encima = p; desde = tiempo.value; }
    root.classList.toggle('nv-sobre', !!p); if (!p && atendida && soltarla === Infinity) soltarla = tiempo.value + 1.2;
  }, { passive: true });
  addEventListener('click', function (e) {
    if (pausa || e.target.closest(LIBRE) || movido > 8) return; var p = bajo(e.clientX, e.clientY); if (!p) return;
    if (p === atendida && p.clip === 'atenta') acariciar(); else atender(p, 7);
  });
  // ---------- Coro: tocar la estrella los pone en fila a cantar ----------
  var coro = null, Q = new T.Quaternion(), bEstrella = document.createElement('button');
  bEstrella.id = 'nv-estrella'; bEstrella.type = 'button'; bEstrella.setAttribute('aria-label', 'Que canten los perros'); document.body.appendChild(bEstrella);
  bEstrella.addEventListener('click', function () { if (coro) callar(); else cantar(); });
  function cantar() {
    var AC = window.AudioContext || window.webkitAudioContext, yo = coro = { ctx: null, son: null, t: 0, volver: !paseo, desde: tiempo.value };
    try { yo.ctx = new AC(); yo.ctx.resume(); } catch (e) {} // hay que abrirlo dentro del clic
    yo.audio = yo.ctx ? gltf('../ladrido.mp3').then(function (b) { return yo.ctx.decodeAudioData(b); }).catch(function () { return null; }) : Promise.resolve(null);
    yo.audio.then(function (b) { yo.ladrido = b; yo.cargado = true; });
    var m = document.getElementById('nv-music'); if (m && m.getAttribute('aria-pressed') === 'true') { yo.musica = m; m.click(); }
    atendida = encima = null; if (!paseo) recorrer(true); dist = 1; alza = 0; vGiro = 0;
    root.classList.add('nv-coro');
    // la fila va delante del árbol, mirando a la cámara; si la pantalla es angosta se arman varias
    var a = giro0 + giro + scrollGiro, fx = Math.cos(a), fz = Math.sin(a), lx = -fz, lz = fx, vert = W / H < .9, r = vert ? 12.4 : 11.2, tg = Math.tan((vert ? 60 : 57) * Math.PI / 360) * W / H, quedan = perros.slice(), fila = 0;
    while (quedan.length) {
      var h = 5.15 + fila * 1.25, ancho = 1.84 * tg * (r - h - .3), sep = Math.min(.80, Math.max(.58, ancho / quedan.length)), caben = Math.max(2, Math.floor(ancho / sep + .01)), tanda = quedan.splice(0, Math.min(caben, quedan.length));
      tanda.sort(function (p, q) { return p.x * lx + p.z * lz - q.x * lx - q.z * lz; }).forEach(function (p, i) {
        var o = (i - (tanda.length - 1) / 2) * sep, l = { x: fx * h + lx * o, z: fz * h + lz * o };
        p.ahora = null; p.tocada = false; p.voz = null; p.lugar = i; p.cola = [Object.assign(ir(l, 'galopar'), { t: 7 }), { // si otra le tapa el paso, a los 7 s va derecho
           a: 'puesto', x: l.x, z: l.z, t: 5 }, { a: 'cantar', t: 1e9, hasta: function () { return coro !== yo; } }];
      }); fila++;
    }
  }
  function callar() {
    var c0 = coro; if (!c0) return; coro = null; root.classList.remove('nv-coro'); if (c0.ctx) c0.ctx.close();
    perros.forEach(function (p) { p.voz = null; p.ahora = null; p.cola = [{ a: rz() < .5 ? 'sentada' : 'sacudirse', t: 1.5 }]; });
    if (c0.musica) c0.musica.click(); if (c0.volver && paseo) recorrer(false);
  }
  function dirigir() {
    V.set(0, 7.45, 0).project(cam); var ex = (V.x * .5 + .5) * W, ey = (.5 - V.y * .5) * H, tam = Math.max(48, H * .085);
    bEstrella.hidden = pausa || ey < -10 || (!paseo && scrollY > H * (celu ? 3 : .8)); bEstrella.style.cssText = 'left:' + (ex - tam / 2) + 'px;top:' + (ey - tam / 2) + 'px;width:' + tam + 'px;height:' + tam + 'px';
    gran.estrella.scale.setScalar(1 + (coro && coro.son ? .22 * Math.pow(1 - ((coro.t - coro.son.ini) / coro.son.pulso % 1 + 1) % 1, 2) : bEstrella.matches(':hover') ? .18 : 0));
    if (!coro) return;
    if (!coro.son) {
      var listos = perros.every(function (p) { return p.ahora && p.ahora.a === 'cantar'; });
      if (!coro.cargado || !(listos || tiempo.value - coro.desde > 11)) return;
      coro.reloj = coro.ctx && coro.ctx.state === 'running' ? function (x) { return x.currentTime; } : function () { return performance.now() / 1000; };
      coro.son = window.NVCoro(coro.ctx, coro.ladrido, coro.reloj(coro.ctx) + .25); coro.i = 0;
    }
    coro.t = coro.reloj(coro.ctx); var N = coro.son.notas;
    for (; coro.i < N.length && N[coro.i].t <= coro.t; coro.i++) { var n = N[coro.i]; perros.forEach(function (p) { if (n.todos || p.lugar % 5 === n.grado) p.voz = n; }); }
    if (coro.t > coro.son.fin) callar();
  }
  function mimar() { // el botón y la mano siguen a la cabeza
    if (encima && tiempo.value - desde > .14) atender(encima);
    if (atendida && tiempo.value > soltarla) { atendida = null; }
    var p = atendida, ver = p && p.g.visible && !pausa; bMimo.hidden = !(ver && p.clip === 'atenta'); mano.hidden = !(ver && p.clip === 'mimos'); if (!ver) return;
    V.set(p.x + Math.cos(p.rumbo) * .22 * p.s, p.g.position.y + .80 * p.s, p.z - Math.sin(p.rumbo) * .22 * p.s).project(cam);
    var x = (V.x * .5 + .5) * W, y = (.5 - V.y * .5) * H; bMimo.style.left = mano.style.left = Math.max(106, Math.min(W - 106, x)) + 'px'; bMimo.style.top = Math.max(60, y - 14) + 'px'; mano.style.top = y + 'px';
  }

  // ---------- Trineo volando con cuatro Leias ----------
  var trineo = new T.Group(); E.add(trineo);
  (function () {
    var rojo = tela(.85, .035, .055), oro = tela(.85, .50, .12), bl = tela(1, 1.02, 1.1), piel = tela(1, .58, .40), bolsa = tela(.22, .11, .05);
    var s = new T.Shape(); s.moveTo(-1.15, .35); s.bezierCurveTo(-1.5, 1.0, -1.35, 1.6, -.95, 1.55); s.bezierCurveTo(-.7, 1.1, -.4, .95, .1, .95); s.bezierCurveTo(.5, .95, .7, 1.2, 1.05, 1.25); s.bezierCurveTo(1.25, .9, 1.0, .4, .6, .32); s.lineTo(-1.15, .35);
    var cj = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .9, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }), rojo); cj.position.z = -.45; trineo.add(cj);
    [-.42, .42].forEach(function (z) { trineo.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1.35, .02], [-.4, 0], [.8, 0], [1.35, .16], [1.5, .5], [1.3, .62]].map(function (p) { return new T.Vector3(p[0], p[1], z); })), 24, .035, 6), oro)); [-.7, .5].forEach(function (x) { var b = new T.Mesh(new T.CylinderGeometry(.025, .025, .36), oro); b.position.set(x, .18, z); trineo.add(b); }); });
    function esf(m, x, y, z, a, b, c0) { var e = new T.Mesh(new T.SphereGeometry(1, 18, 12), m); e.position.set(x, y, z); e.scale.set(a, b, c0); trineo.add(e); return e; }
    esf(bolsa, -.75, 1.5, 0, .5, .58, .42); esf(bolsa, -.70, 2.02, 0, .2, .16, .2); esf(rojo, .12, 1.32, 0, .36, .46, .38); esf(bl, .16, 1.12, 0, .385, .07, .40); esf(piel, .2, 1.92, 0, .17, .19, .17); esf(bl, .28, 1.78, 0, .16, .2, .17); esf(rojo, .42, 1.42, .3, .28, .1, .1); esf(rojo, .42, 1.42, -.3, .28, .1, .1);
    var gr = gorro(); gr.scale.setScalar(2.7); gr.position.set(.18, 2.04, 0); trineo.add(gr);
    [-.3, .3].forEach(function (z) { trineo.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.6, 1.42, z), new T.Vector3(1.7, .82, z), new T.Vector3(5.1, .86, z)]), 16, .014, 4), oro)); });
  })();
  var tiro = await Promise.all([0, 1, 2, 3].map(async function (i) { var p = await nuevo(); p.obj.scale.setScalar(1.35); p.obj.position.set(2.7 + (i >> 1) * 1.75, .22, i % 2 ? .42 : -.42); trineo.add(p.obj); p.hacer('trotar'); p.paso(i * .31, 60, 5); return p; }));
  trineo.scale.setScalar(1.5);

  // ---------- Cámara ----------
  var giro0 = 1.52, giro = 0, vGiro = 0, alza = 0, dist = 1, scrollGiro = 0, mx = 0, my = 0, smx = 0, smy = 0, paseo = false, mezcla = 0, W, H, avance = { x: 0, z: 0 };
  function medir() { W = innerWidth; H = innerHeight; R.setPixelRatio(calidad); R.setSize(W, H, false); alto.value = H * calidad; cam.aspect = W / H; }
  medir(); addEventListener('resize', medir);
  var LIBRE = 'a,button,input,select,textarea,label,summary,p,h1,h2,h3,li,code,pre,canvas:not(#nv-gl),iframe,dialog,[role=button],.card,.status-card,.quick-nav,header,footer,.nv-modal,#nv-saludo';
  var dedos = new Map(), pinza = 0, movido = 0;
  addEventListener('pointerdown', function (e) {
    if (e.button || (!paseo && e.target.closest(LIBRE)) || (paseo && e.target.closest('button,a'))) return;
    dedos.set(e.pointerId, [e.clientX, e.clientY]); root.classList.add('nv-girando'); vGiro = 0; movido = 0;
  });
  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' && !e.target.closest?.('.nv-regalo')) { mx = e.clientX / W - .5; my = e.clientY / H - .5; } // sobre un regalo se queda quieta, así no se escapa del clic
    var d = dedos.get(e.pointerId); if (!d) return;
    var dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; movido += Math.abs(dx) + Math.abs(dy);
    if (dedos.size > 1) { var p = Array.from(dedos.values()), l = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); if (pinza) dist = Math.min(1.12, Math.max(.55, dist * pinza / l)); pinza = l; return; }
    vGiro = dx * (celu ? .0062 : .0042); giro += vGiro; if (paseo || e.pointerType === 'mouse') alza = Math.min(1, Math.max(-.28, alza + dy * .0032));
  }, { passive: true });
  root.addEventListener('mouseleave', function () { mx = my = 0; });
  function soltar(e) { dedos.delete(e.pointerId); pinza = 0; if (!dedos.size) root.classList.remove('nv-girando'); }
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  addEventListener('wheel', function (e) { if (paseo) { e.preventDefault(); dist = Math.min(1.12, Math.max(.55, dist * (1 + e.deltaY * .0008))); } }, { passive: false });
  addEventListener('keydown', function (e) {
    if (!paseo) return; var k = e.key;
    if (k === 'Escape') recorrer(false); else if (k === 'ArrowLeft') vGiro = .03; else if (k === 'ArrowRight') vGiro = -.03; else if (k === 'ArrowUp') dist = Math.max(.55, dist * .94); else if (k === 'ArrowDown') dist = Math.min(1.12, dist * 1.06); else return;
    e.preventDefault();
  });
  function recorrer(si) {
    if (!si && coro) { coro.volver = false; paseo = false; callar(); }
    paseo = si; root.classList.toggle('nv-paseo', si); if (!si) { dist = 1; alza = 0; }
    document.dispatchEvent(new CustomEvent('nv-paseo', { detail: si }));
  }

  var hero = document.querySelector('.nv-scene'), botones = hero ? Array.from(hero.querySelectorAll('.nv-regalo')) : [], V = new T.Vector3();
  botones.forEach(function (b, i) { b.addEventListener('click', function () { regalos[i].t = tiempo.value; }); });
  var mira = new T.Vector3();
  function camara(dt) {
    var alto_ = Math.max(1, document.documentElement.scrollHeight - H), meta = paseo ? scrollGiro : Math.min(1, scrollY / alto_) * 5.2;
    scrollGiro += (meta - scrollGiro) * Math.min(1, dt * 3); mezcla += ((paseo ? 1 : 0) - mezcla) * Math.min(1, dt * 3.2);
    if (!dedos.size) { giro += vGiro; vGiro *= Math.pow(.04, dt); if (!paseo) alza *= Math.pow(.5, dt); }
    var fuerza = paseo ? .35 : 1 - .75 * Math.min(1, scrollY / H); // manda arriba de todo; al leer apenas acompaña
    if (coro) { smx *= Math.pow(.05, dt); smy *= Math.pow(.05, dt); } else if (!atendida) { smx += (mx * fuerza - smx) * Math.min(1, dt * 3); smy += (my * fuerza - smy) * Math.min(1, dt * 3); } // con una perra atendida la cámara espera
    var vert = W / H < .9, a = giro0 + giro + scrollGiro + smx * 2.5 + Math.sin(tiempo.value * .07) * .035, r = ((vert ? 12.4 : 11.2) + (1 - mezcla) * 1.5) * dist, h = 3.05 + alza * 6 + smy * 2.6 + mezcla * .25;
    var bajo = Math.min(1, scrollY / (H * 1.5)) * (1 - mezcla); h += bajo * 1.1;
    var x = Math.cos(a) * r, z = Math.sin(a) * r; cam.position.set(x, Math.max(h, piso(x, z) + .6), z);
    mira.set(Math.sin(a) * smx * 1.6, 2.15 - (1 - Math.min(1, dist)) * 2 - alza * 1.1 - smy * 1.5, -Math.cos(a) * smx * 1.6); cam.lookAt(mira); cam.fov = vert ? 60 : 57;
    // en la portada el árbol se corre a la derecha para dejarle lugar al título
    var fx = vert ? 0 : (1 - mezcla) * (hero ? -.205 : 0), fy = vert ? (1 - mezcla) * -.06 : (1 - mezcla) * (hero ? -.058 : 0);
    cam.setViewOffset(W, H, fx * W, fy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  function ponerRegalos() {
    var ver = scrollY < H * 1.1 || paseo, ca = Math.atan2(cam.position.z, cam.position.x);
    if (!hero) return; var caja = hero.getBoundingClientRect();
    regalos.forEach(function (g, i) {
      var b = botones[i], p = D.regalos[i], da = Math.abs(Math.atan2(Math.sin(Math.atan2(p[2], p[0]) - ca), Math.cos(Math.atan2(p[2], p[0]) - ca)));
      if (!ver || da > 1.5) { b.style.visibility = 'hidden'; return; }
      V.set(p[0], p[1] + .3, p[2]).project(cam); var tam = .92 * H / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(g.g.position));
      b.style.cssText = 'left:' + ((V.x * .5 + .5) * W - caja.left - tam / 2) + 'px;top:' + ((.5 - V.y * .5) * H - caja.top - tam / 2) + 'px;width:' + tam + 'px;height:' + tam + 'px';
    });
  }

  function volar(t) {
    var f = (t * .021 + .52) % 1, a = f * 6.2832 + 2.2, r = 46, y = 20 + Math.sin(a * 2) * 3.2;
    trineo.position.set(Math.cos(a) * r, y, Math.sin(a) * r); trineo.rotation.set(0, -a - Math.PI / 2, Math.sin(t * .9) * .05 + .04, 'YZX');
  }

  mundo.querySelector('.nv-aldea').after(c);
  var antes = 0, lento = 0, trabado = 0, pausa = false, cuadros = 0, t0 = 0, vivo = true;
  function apagar() { // vuelve a la imagen fija
    vivo = false; callar(); bEstrella.remove(); bMimo.remove(); mano.remove(); if (paseo) recorrer(false); c.remove(); root.classList.remove('nv-3d'); dispatchEvent(new Event('resize'));
    document.querySelectorAll('#nv-recorrer,.nv-btn-aldea').forEach(function (b) { b.remove(); });
  }
  c.addEventListener('webglcontextlost', apagar);
  addEventListener('perftier:change', function (e) { // el rayo del menú la apaga y la vuelve a prender
    if (!vivo || e.detail.reason !== 'manual') return; callar();
    pausa = e.detail.tier !== 'full'; if (pausa && paseo) recorrer(false);
    c.style.display = pausa ? 'none' : ''; bMimo.hidden = mano.hidden = bEstrella.hidden = true; atendida = encima = null; root.classList.toggle('nv-3d', !pausa); dispatchEvent(new Event('resize'));
  });
  function dibujar(dt) {
    tiempo.value += dt; camara(dt); perros.forEach(function (p) { mover(p, dt); }); dirigir(); mimar(); volar(tiempo.value); tiro.forEach(function (p) { p.paso(dt * 1.2, 60, 5); });
    gran.estrella.rotation.y = tiempo.value * .35;
    regalos.forEach(function (g) { var s = tiempo.value - g.t, k = s < 1.1 ? Math.exp(-s * 2.6) : 0; g.g.position.y = g.y + Math.abs(Math.sin(s * 8)) * k * .9; g.g.rotation.y = k * Math.sin(s * 9) * .5; g.g.scale.set(1 + k * .10 * Math.cos(s * 16), 1 - k * .16 * Math.cos(s * 16), 1 + k * .10 * Math.cos(s * 16)); });
    ponerRegalos(); R.render(E, cam);
  }
  dibujar(.016); root.classList.add('nv-3d'); medir();
  requestAnimationFrame(function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); if (pausa) return;
    var dt = (t - antes) / 1000; if (!paseo && scrollY > H && dt < .030) return; // detrás del contenido alcanzan 30 fps
    antes = t; if (dt > .25) { t0 = 0; if (dt < 3 && ++trabado > 8) return apagar(); dt = .016; } else trabado = 0; dibujar(dt);
    // si la placa no llega, primero baja la resolución y el pelo
    if (scrollY <= H) { if (!t0) { t0 = t; cuadros = 0; } cuadros++; if (t - t0 > 2500) { var fps = cuadros * 1000 / (t - t0); t0 = 0; if (fps < 38 && calidad > .6) { calidad *= .8; pelo = Math.max(6, pelo - 3); medir(); } else if (fps < 14 && ++lento > 2) apagar(); } } else t0 = 0;
  });
  return { recorrer: recorrer, girar: function (g, a, d) { giro = g; alza = a || 0; dist = d || 1; vGiro = 0; }, perros: perros, avanzar: dibujar, coro: function () { return coro; }, atendida: function () { return perros.indexOf(atendida); }, pantalla: function (i) { var p = perros[i]; V.set(p.x, p.g.position.y + .42 * p.s, p.z).project(cam); return [(V.x * .5 + .5) * W, (.5 - V.y * .5) * H]; }, estado: function () { return { giro: +giro.toFixed(2), calidad: calidad, pelo: pelo, tri: R.info.render.triangles, llamadas: R.info.render.calls }; } };
};
