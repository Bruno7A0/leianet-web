/* Border collies de la aldea: malla con esqueleto (perro.glb) y pelo por capas en el shader.
   color.a guarda el largo del pelo; 0 = ojos y trufa. */
window.NVPerros = function (THREE, buffer, luz) {
  var CAPAS = 16, LARGO = .10;
  // Buzo tejido o bufanda pintados sobre la malla: >0 adentro, en metros hasta el borde. ropa: 0 nada, 1 buzo, 2 bufanda
  var PRENDA = [
    'uniform float ropa;varying vec3 vR;',
    'float prenda(vec3 p){float cu=(p.x-.25)*.66+(p.y-.47)*.75;if(ropa<.5||p.x>.42)return -1.;',
    ' if(ropa>1.5)return p.y>.40?min(cu+.004,.094-cu):-1.;',
    ' return min(min(.070-cu,p.x+.120),p.y-.200);}'
  ].join('\n');
  var VS = [
    PRENDA,
    'attribute vec4 color;attribute float capa;uniform float esc;uniform vec3 corre;varying vec3 vN,vP;varying vec4 vC;varying float vH;',
    '#include <skinning_pars_vertex>',
    'void main(){',
    ' vC=color;vH=capa;vR=position*esc+corre;',
    ' float cu=(vR.x-.25)*.66+(vR.y-.47)*.75,largo=color.a*(ropa>1.5&&vR.x<.42&&vR.y>.38?mix(1.,.22,smoothstep(.19,.11,cu)*smoothstep(-.05,.0,cu)):1.);', // la bufanda aplasta el pelo de alrededor
    ' vec3 peinado=normalize(normal+vec3(-1.05,-.38,0.)*smoothstep(.04,.4,color.a));', // el pelo cae hacia la cola
    ' vec3 transformed=position+peinado*(largo*' + LARGO.toFixed(2) + '*capa/esc);',
    ' transformed+=normal*(smoothstep(-.004,.012,prenda(vR))*(ropa>1.5?.034:.013)/esc);',
    ' vec3 objectNormal=normal;',
    ' #include <skinbase_vertex>',
    ' #include <skinnormal_vertex>',
    ' #include <skinning_vertex>',
    ' vec4 w=modelMatrix*vec4(transformed,1.);w.y-=color.a*.030*capa*capa;',
    ' vN=normalize(mat3(modelMatrix)*objectNormal);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
  ].join('\n');
  var FS = [
    PRENDA,
    'uniform vec3 luna,lunaC,cieloC,calC,cal,niebla;uniform float nd;uniform vec3 hiloA,hiloB,hiloC;varying vec3 vN,vP;varying vec4 vC;varying float vH;',
    'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
    // guardas: zigzag, línea y rombos; elásticos en cuello, cintura y puños
    'vec3 tejido(vec3 p,float b){bool manga=p.y<.30;vec2 t=ropa>1.5?vec2(atan(p.z,p.y-.55+(p.x-.32)*.9)*.085,(p.x-.25)*.66+(p.y-.47)*.75):manga?vec2(atan(p.z-sign(p.z)*.078,p.x-.19)*.040,p.y):vec2(atan(p.z,p.y-.43)*.115,p.x);',
    ' vec2 g=t/.0135,e=floor(g);float f=mod(e.y,16.),k=abs(mod(e.x,8.)-4.);vec3 h=hiloA;',
    ' if(ropa>1.5)h=mod(floor(t.x/.030),2.)<.5?hiloA:hiloB;',
    ' else if(b<.026)h=hiloB*(.72+.28*step(.45,fract(t.x/.0135)));',
    ' else if(f<1.||f==7.)h=hiloB;else if(f>1.&&f<7.&&abs(k-(f-2.))<.6)h=hiloB;else if(f>8.&&k+abs(f-12.)<2.6)h=hiloC;',
    ' vec2 m=fract(t/.0068);float lejos=clamp(length(fwidth(t/.0068))*.8-.2,0.,1.);return h*mix(.66+.42*sin((m.y+abs(m.x-.5)*1.1)*6.283),.80,lejos);}',
    'void main(){',
    ' float b=prenda(vR);bool ves=b>0.;if(ves&&vH>0.)discard;vec4 vD=ves?vec4(tejido(vR,b),.05):vC;',
    ' vec3 q=vR*vec3(150.,190.,190.),c=floor(q);float lej=clamp(length(fwidth(q))*.75-.35,0.,1.),r=mix(h3(c),.6,lej),d=mix(length(fract(q)-.5),.42,lej),pelado=1.-step(.012,vD.a);', // de lejos el mechón mide menos que un píxel: se promedia
    ' float corta=min(.30+.70*r-vH,(.66*(1.-.72*vH)-d)*1.2),cub=vH>0.?clamp(corta/max(fwidth(corta),.02)+.5,0.,1.):1.;',
    ' if(cub<.08||(vH>0.&&(pelado>.5||vD.a<.06)))discard;',
    ' vec3 N=normalize(vN),V=normalize(cameraPosition-vP),aC=cal-vP;float dC=length(aC);aC/=dC;',
    ' float mechon=mix(1.,mix(.72,1.18,r),smoothstep(.03,.2,vD.a))*mix(mix(.95,.46,smoothstep(.04,.25,vD.a)),1.08,vH*(1.-pelado)+pelado);',
    ' float suelo=mix(.55,1.,smoothstep(-.3,.6,N.y));',
    ' vec3 L=cieloC*suelo+lunaC*pow(clamp(dot(N,luna)*.62+.38,0.,1.),1.4)+calC*clamp(dot(N,aC)*.6+.4,0.,1.)/(1.+dC*dC*.045);',
    ' float borde=pow(1.-clamp(dot(N,V),0.,1.),3.);vec3 col=vD.rgb*L*mechon+borde*(cieloC*.10+lunaC*.03)*(1.-pelado)*(.4+vH);',
    ' vec3 H=normalize(luna+V),H2=normalize(aC+V);col+=pelado*(pow(max(dot(N,H),0.),70.)*lunaC*1.6+pow(max(dot(N,H2),0.),50.)*calC*.5);',
    ' col+=(1.-pelado)*pow(max(dot(N,H),0.),9.)*lunaC*.030*vH;',
    ' float f=1.-exp(-pow(length(cameraPosition-vP)*nd,2.));gl_FragColor=vec4(mix(col,niebla,f),cub);',
    ' gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(.4545));',
    '}'].join('\n');
  function nuevo() {
    return new Promise(function (ok, no) {
      var L = new THREE.GLTFLoader(); L.setMeshoptDecoder(window.MeshoptDecoder);
      L.parse(buffer, '', function (g) {
        var malla; g.scene.traverse(function (o) { if (o.isSkinnedMesh) malla = o; });
        var b = malla.geometry, geo = new THREE.InstancedBufferGeometry(), capas = new Float32Array(CAPAS);
        for (var i = 0; i < CAPAS; i++) capas[i] = i / (CAPAS - 1);
        geo.setIndex(b.index); for (var k in b.attributes) geo.setAttribute(k, b.attributes[k]);
        geo.setAttribute('capa', new THREE.InstancedBufferAttribute(capas, 1));
        malla.geometry = geo; malla.frustumCulled = false; // la caja en reposo no sirve para una malla animada
        // la malla viene comprimida: el hueso en reposo dice cómo volver a metros
        g.scene.updateMatrixWorld(true); var met = new THREE.Matrix4().multiplyMatrices(malla.skeleton.bones[0].matrixWorld, malla.skeleton.boneInverses[0]);
        malla.material = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, skinning: true, alphaToCoverage: true, uniforms: Object.assign({ esc: { value: new THREE.Vector3().setFromMatrixColumn(met, 0).length() }, corre: { value: new THREE.Vector3().setFromMatrixPosition(met) }, ropa: { value: 0 }, hiloA: { value: new THREE.Color() }, hiloB: { value: new THREE.Color() }, hiloC: { value: new THREE.Color() } }, luz) });
        var mezcla = new THREE.AnimationMixer(g.scene), acc = {}, actual;
        g.animations.forEach(function (a) { acc[a.name] = mezcla.clipAction(a); });
        ok({
          obj: g.scene, malla: malla, acc: acc,
          hacer: function (n, t) { if (actual === n) return; var a = acc[n]; a.reset().play(); if (actual) acc[actual].crossFadeTo(a, t || .5, false); actual = n; },
          // capas de menos cuando está lejos: nadie nota el pelo y la placa lo agradece
          paso: function (dt, dist, max) { mezcla.update(dt); var n = Math.round(Math.max(5, Math.min(max, 1.15 * max - dist * .9))); for (var i = 0; i < n; i++) if (geo.instanceCount !== n) capas[i] = i / (n - 1); if (geo.instanceCount !== n) { geo.instanceCount = n; geo.attributes.capa.needsUpdate = true; } }
        });
      }, no);
    });
  }
  return nuevo;
};
