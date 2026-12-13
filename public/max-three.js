/* Pioneer Loop MAX — real Three.js hero: iridescent physical torus-knot Loop,
   shader particle galaxy, orbiting gold π coins, scroll-driven camera + colour morph.
   Three.js r187 vendored from ~/workspace/tools/three. */
import * as THREE from './vendor/three.module.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.getElementById('hero');
if (hero && !reduced) {
  const canvas = document.createElement('canvas');
  canvas.id = 'threeHero';
  hero.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth<700?1.1:1.3));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xfff6ec, 0.028);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
  camera.position.set(0, 0.4, 11.5);

  /* studio-ish lighting without HDR */
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 7, 6); scene.add(key);
  const coralLight = new THREE.PointLight(0xff4d3d, 90, 30); coralLight.position.set(-6, 3, 4); scene.add(coralLight);
  const tealLight = new THREE.PointLight(0x00c9a7, 80, 30); tealLight.position.set(6, -3, 4); scene.add(tealLight);
  const violetLight = new THREE.PointLight(0x8b5cf6, 90, 30); violetLight.position.set(0, 5, -4); scene.add(violetLight);

  const group = new THREE.Group();
  scene.add(group);

  /* THE LOOP — iridescent physical torus knot */
  const knotMat = new THREE.MeshPhysicalMaterial({
    color: 0xff8a5c, metalness: 0.35, roughness: 0.12,
    clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: 1, iridescenceIOR: 1.6,
    sheen: 1, sheenColor: new THREE.Color(0xec4899),
  });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.55, 0.46, 220, 36, 2, 3), knotMat);
  group.add(knot);

  /* wireframe ghost shell */
  const shell = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.72, 0.52, 110, 16, 2, 3),
    new THREE.MeshBasicMaterial({ color: 0x7c3aed, wireframe: true, transparent: true, opacity: 0.10 })
  );
  group.add(shell);

  /* orbiting rings */
  const rings = [];
  [[2.9, 0xffb300, 0.9], [3.35, 0x00a58f, -0.6], [3.8, 0xec4899, 0.35]].forEach(([r, c, tilt]) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.016, 10, 220),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = tilt; ring.rotation.y = tilt * 0.7;
    group.add(ring); rings.push(ring);
  });

  /* gold π coins — instanced cylinders orbiting the loop */
  const COINS = 42;
  const coinMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.055, 36),
    new THREE.MeshPhysicalMaterial({ color: 0xffc233, metalness: 0.55, roughness: 0.28, clearcoat: 0.6, emissive: 0x9a5b00, emissiveIntensity: 0.38 }),
    COINS
  );
  group.add(coinMesh);
  const coinData = Array.from({ length: COINS }, (_, i) => ({
    angle: (i / COINS) * Math.PI * 2,
    radius: 2.75 + Math.sin(i * 2.7) * 0.55,
    speed: 0.22 + (i % 5) * 0.035,
    bob: Math.random() * Math.PI * 2,
    tilt: Math.random() * Math.PI,
  }));

  /* shader particle galaxy */
  const P = innerWidth<700?1200:2100;
  const pos = new Float32Array(P * 3), col = new Float32Array(P * 3), seed = new Float32Array(P);
  const palette = [0xff4d3d, 0xffb300, 0x00a58f, 0x0284c7, 0x7c3aed, 0xec4899].map(c => new THREE.Color(c));
  for (let i = 0; i < P; i++) {
    const t = Math.random() * Math.PI * 2;
    const r = 2.2 + Math.pow(Math.random(), 0.6) * 3.4;
    pos[i * 3] = Math.cos(t) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 2.6 + Math.sin(t * 3) * 0.35;
    pos[i * 3 + 2] = Math.sin(t) * r * 0.72;
    const c = palette[i % palette.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seed[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(devicePixelRatio, 1.5) } },
    vertexShader: `
      attribute float aSeed; varying vec3 vColor; varying float vTw;
      uniform float uTime; uniform float uPixelRatio;
      void main(){
        vColor = color;
        vec3 p = position;
        float ang = uTime * (0.03 + aSeed * 0.05);
        float ca = cos(ang), sa = sin(ang);
        p.xz = mat2(ca, -sa, sa, ca) * p.xz;
        p.y += sin(uTime * 0.9 + aSeed * 40.0) * 0.14;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vTw = 0.55 + 0.45 * sin(uTime * (1.4 + aSeed * 2.4) + aSeed * 80.0);
        gl_PointSize = (2.2 + aSeed * 4.6) * uPixelRatio * (7.0 / -mv.z) * vTw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vTw;
      void main(){
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float a = smoothstep(0.5, 0.02, d) * vTw;
        gl_FragColor = vec4(vColor, a * 0.9);
      }`,
    vertexColors: true,
  });
  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  /* floating glass shards */
  const shards = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13 + Math.random() * 0.17),
      new THREE.MeshPhysicalMaterial({
        color: palette[i % palette.length], metalness: 0.2, roughness: 0.05,
        iridescence: 0.8, transparent: true, opacity: 0.92,
      })
    );
    const a = (i / 14) * Math.PI * 2;
    m.position.set(Math.cos(a) * 3.5, Math.sin(i * 1.7) * 1.7, Math.sin(a) * 2.2);
    m.userData = { a, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.7 };
    group.add(m); shards.push(m);
  }

  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w > 1020;
    group.position.x = wide ? 3.05 : 0.9;
    group.position.y = wide ? 0.35 : 2.35;
    const s = wide ? 0.56 : 0.33;
    group.scale.setScalar(s);
  }
  resize();
  addEventListener('resize', resize);

  const dummy = new THREE.Object3D();
  const cCoral = new THREE.Color(0xff7a4d), cTeal = new THREE.Color(0x12c2a5),
        cViolet = new THREE.Color(0x9a63ff), tmpC = new THREE.Color();
  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(hero);

  renderer.setAnimationLoop(() => {
    if (!visible || document.body.classList.contains('minfx')) { clock.getDelta(); return; }
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    const k = 1 - Math.exp(-dt * 3.2);
    mx += (tx - mx) * k; my += (ty - my) * k;
    const hp = Math.min(1, scrollY / Math.max(1, innerHeight));

    knot.rotation.y = t * 0.28 + mx * 0.7 + hp * 2.6;
    knot.rotation.x = 0.45 + Math.sin(t * 0.4) * 0.16 + my * 0.45 + hp * 0.9;
    const breathe = 1 + Math.sin(t * 1.5) * 0.035;
    knot.scale.setScalar(breathe);
    shell.rotation.copy(knot.rotation);
    shell.rotation.z = t * 0.07;
    shell.scale.setScalar(1 + Math.sin(t * 1.5 + 1) * 0.03);

    /* colour morph coral -> teal -> violet with scroll */
    if (hp < 0.5) tmpC.copy(cCoral).lerp(cTeal, hp * 2);
    else tmpC.copy(cTeal).lerp(cViolet, (hp - 0.5) * 2);
    knotMat.color.copy(tmpC);
    knotMat.iridescence = 0.75 + Math.sin(t * 0.8) * 0.25;

    rings.forEach((r, i) => {
      r.rotation.z = t * (0.14 + i * 0.07) * (i % 2 ? -1 : 1);
      r.rotation.x = (i===0?0.9:i===1?-0.6:0.35) + Math.sin(t*(0.24+i*0.11))*0.35;
    });

    coinData.forEach((c, i) => {
      const a = c.angle + t * c.speed;
      dummy.position.set(
        Math.cos(a) * c.radius,
        Math.sin(t * 1.3 + c.bob) * 0.55 + Math.sin(a * 3) * 0.3,
        Math.sin(a) * c.radius * 0.72
      );
      dummy.rotation.set(Math.PI / 2 + Math.sin(t * 2 + c.tilt) * 0.7, t * 1.6 + c.tilt, 0);
      dummy.updateMatrix();
      coinMesh.setMatrixAt(i, dummy.matrix);
    });
    coinMesh.instanceMatrix.needsUpdate = true;

    shards.forEach(m => {
      m.rotation.x = t * m.userData.sp;
      m.rotation.y = t * m.userData.sp * 0.8;
      m.position.y += Math.sin(t * 1.6 + m.userData.ph) * 0.0022;
    });

    pMat.uniforms.uTime.value = t;
    points.rotation.y = t * 0.045;

    coralLight.position.x = Math.cos(t * 0.6) * 6.5;
    tealLight.position.x = Math.sin(t * 0.5) * 6.5;
    violetLight.position.y = 3 + Math.sin(t * 0.7) * 3;

    camera.position.x = mx * 0.9;
    camera.position.y = 0.4 - my * 0.6 + hp * 1.6;
    camera.position.z = 11.5 - hp * 2.6;
    camera.lookAt(group.position.x * 0.55, 0.2, 0);
    group.rotation.y = mx * 0.22;
    group.rotation.x = my * 0.12;

    renderer.render(scene, camera);
  });
  window.__threeReady = true;
}
