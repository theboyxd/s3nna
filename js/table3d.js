// Case 02: o prato do cardápio 3D em cima de uma mesa de madeira, com luz quente de restaurante.
// three.js r160 (importmap no index.html), carregado só quando o case chega perto da tela.
// Modelos: "Burger" (Keith Ito) e "Beer Bottle" (gelmi.com.br), CC BY 4.0, os mesmos do cardápio de demonstração.
// A madeira da mesa e o potinho de molho são desenhados aqui, sem foto de banco de imagens.
const DISH = 'models/burger-tabua.glb';
const BOTTLE = 'models/cerveja.glb';
const DRACO = 'vendor/draco/';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { return false; }
}

// sorteio com semente: a mesa sai sempre igual, e o pôster bate com a cena
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Nogueira em tábuas: 1 ladrilho = 0,8 m x 0,8 m, cinco tábuas, veio contínuo nas bordas (repete sem emenda).
function woodCanvases(size) {
  const W = size, H = size, PLANKS = 5, PH = H / PLANKS;
  const rnd = rng(1911);
  const tones = [[86, 60, 42], [78, 54, 38], [91, 64, 45], [82, 57, 40], [88, 61, 43]];
  const planks = tones.map((tone) => ({
    tone,
    f: [1, 2, 3].map(() => 1 + Math.floor(rnd() * 3)),
    a: [PH * (0.04 + rnd() * 0.07), PH * (0.015 + rnd() * 0.03), PH * (0.006 + rnd() * 0.012)],
    p: [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28],
    d: 0.5 + rnd() * 0.35,
    knot: rnd() < 0.35 ? { x: rnd() * W, y: PH * (0.3 + rnd() * 0.4), r: PH * (0.06 + rnd() * 0.05) } : null,
  }));
  const rowNoise = new Float32Array(H);
  for (let y = 0, v = 0; y < H; y++) { v += (rnd() - 0.5) * 0.18; v *= 0.93; rowNoise[y] = v; }
  const color = document.createElement('canvas');
  const bump = document.createElement('canvas');
  color.width = bump.width = W; color.height = bump.height = H;
  const cImg = color.getContext('2d').createImageData(W, H);
  const bImg = bump.getContext('2d').createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const k = Math.min(PLANKS - 1, Math.floor(y / PH));
    const P = planks[k];
    const py = y - k * PH;
    const edge = Math.min(py, PH - py);
    for (let x = 0; x < W; x++) {
      const u = (x / W) * Math.PI * 2;
      let warp = P.a[0] * Math.sin(u * P.f[0] + P.p[0]) + P.a[1] * Math.sin(u * P.f[1] + P.p[1]) + P.a[2] * Math.sin(u * P.f[2] * 3 + P.p[2]);
      if (P.knot) {
        const dx = x - P.knot.x, dy = py - P.knot.y;
        const d = Math.hypot(dx * 0.35, dy);
        warp += (P.knot.r * P.knot.r * 1.6) / (d + P.knot.r) * Math.sign(dy || 1) * 0.6;
      }
      const ring = 0.5 + 0.5 * Math.sin((py + warp) * P.d * 6.28 / 6);
      const fine = 0.5 + 0.5 * Math.sin((py + warp * 1.3) * P.d * 6.28 * 0.9 + rowNoise[y] * 9);
      let v = 0.8 + 0.12 * Math.pow(ring, 4) + 0.07 * fine + rowNoise[y] * 0.45 + (rnd() - 0.5) * 0.06;
      let b = 0.55 + 0.3 * ring + 0.15 * fine;
      if (edge < 2.2) { v *= 0.38; b = 0.05; } else if (edge < 5) { v *= 0.8; b *= 0.7; }
      const i = (y * W + x) * 4;
      cImg.data[i] = Math.min(255, P.tone[0] * v * 1.18);
      cImg.data[i + 1] = Math.min(255, P.tone[1] * v * 1.15);
      cImg.data[i + 2] = Math.min(255, P.tone[2] * v * 1.1);
      cImg.data[i + 3] = 255;
      const g = Math.max(0, Math.min(255, b * 255));
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = g;
      bImg.data[i + 3] = 255;
    }
  }
  color.getContext('2d').putImageData(cImg, 0, 0);
  bump.getContext('2d').putImageData(bImg, 0, 0);
  return { color, bump };
}

export function initTable3D(reduced) {
  const root = document.querySelector('[data-table3d]');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  if (!hasWebGL() || navigator.connection?.saveData) { canvas.hidden = true; return; }
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    boot(root, canvas, reduced).catch((e) => {
      console.warn('[s3nna] prato 3D indisponível, fica a imagem parada:', e?.message || e);
      canvas.hidden = true;
    });
  };
  if (!('IntersectionObserver' in window)) { start(); return; }
  const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '500px 0px' });
  io.observe(root);
}

async function boot(root, canvas, reduced) {
  const THREE = await import('three');
  const [{ GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/environments/RoomEnvironment.js'),
  ]);
  const small = Math.min(innerWidth, innerHeight) < 700;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const night = new THREE.Color('#120d09');
  scene.background = night;
  scene.fog = new THREE.Fog(night, 0.75, 1.9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  // mesa
  const wood = woodCanvases(small ? 768 : 1024);
  const map = new THREE.CanvasTexture(wood.color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(wood.bump);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.5, 2.5);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  const tableMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.6, roughness: 0.62, metalness: 0, envMapIntensity: 0.28 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 2.0), tableMat);
  table.position.y = -0.02;
  table.receiveShadow = true;
  scene.add(table);

  // potinho de molho (cerâmica branca + molho)
  const bowlProfile = [[0, 0], [0.026, 0], [0.03, 0.004], [0.034, 0.026], [0.031, 0.027], [0.028, 0.006], [0, 0.006]].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 40), new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.25, envMapIntensity: 0.6, side: THREE.DoubleSide }));
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.0285, 36), new THREE.MeshStandardMaterial({ color: '#8f1d10', roughness: 0.22, envMapIntensity: 0.8 }));
  sauce.rotation.x = -Math.PI / 2;
  sauce.position.y = 0.019;
  const ramekin = new THREE.Group();
  ramekin.add(bowl, sauce);
  ramekin.position.set(-0.19, 0, 0.07);
  bowl.castShadow = true;
  bowl.receiveShadow = sauce.receiveShadow = true;
  scene.add(ramekin);

  // luz: um foco quente sobre a mesa, céu fraco e um contorno frio por trás
  const key = new THREE.SpotLight('#ffd3a0', 5.2, 0, 0.4, 1, 2);
  key.position.set(0.42, 1.0, 0.5);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.camera.near = 0.4;
  key.shadow.camera.far = 2.4;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#f4dcc0', '#1c120b', 0.22));
  const rim = new THREE.DirectionalLight('#c3d3ff', 0.55);
  rim.position.set(-0.7, 0.6, -0.9);
  scene.add(rim);

  // modelos
  const draco = new DRACOLoader().setDecoderPath(DRACO).setDecoderConfig({ type: 'wasm' });
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const [dishG, bottleG] = await Promise.all([loader.loadAsync(DISH), loader.loadAsync(BOTTLE).catch(() => null)]);
  const place = (obj, { width, height }, envI) => {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const k = width ? width / Math.max(size.x, size.z) : height / size.y;
    const g = new THREE.Group();
    obj.position.set(-center.x, -box.min.y, -center.z);
    g.add(obj);
    g.scale.setScalar(k);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m && 'envMapIntensity' in m) m.envMapIntensity = envI; });
    });
    return g;
  };
  const dish = place(dishG.scene, { width: 0.28 }, 0.5);
  dish.rotation.y = -0.18;
  scene.add(dish);
  if (bottleG) {
    // vidro de verdade: o miolo do modelo vem opaco (parece plástico); aqui ele vira vidro escuro e a cerveja fica âmbar
    bottleG.scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      if (m.name === 'VIDRO_DENTRO') { m.transparent = true; m.opacity = 0.22; m.roughness = 0.08; m.depthWrite = false; }
      if (m.name === 'VIDRO_FORA') { m.roughness = 0.05; m.opacity = 0.32; }
      if (m.name === 'LIQUIDO') { m.color.setRGB(0.62, 0.36, 0.06); m.opacity = 0.82; m.roughness = 0.25; }
      if (m.name === 'TAMPA') { m.color.setRGB(0.55, 0.45, 0.25); m.metalness = 0.85; m.roughness = 0.3; }
    });
    const bottle = place(bottleG.scene, { height: 0.235 }, 1.6);
    bottle.position.set(-0.2, 0, -0.2);
    scene.add(bottle);
  }
  draco.dispose();

  // câmera em volta do prato
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.05, 8);
  const target = new THREE.Vector3(0, 0.05, -0.02);
  const HOME = 0.32, SWAY = 0.5, DIST = 0.8, EL = 0.5;
  let az = HOME, el = EL, home = HOME, phase = 0, drag = null, last = 0;
  const placeCam = () => {
    camera.position.set(
      target.x + DIST * Math.cos(el) * Math.sin(az),
      target.y + DIST * Math.sin(el),
      target.z + DIST * Math.cos(el) * Math.cos(az),
    );
    camera.lookAt(target);
  };

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // cartão largo: o prato vai para a direita (o texto fica à esquerda); cartão em pé: abre o ângulo e sobe o prato
    camera.fov = 30 * Math.max(1, 0.9 / camera.aspect);
    if (camera.aspect > 1.3) camera.setViewOffset(w, h, -w * 0.15, 0, w, h);
    else if (camera.aspect < 0.95) camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); draw(); }).observe(root);

  function draw() { placeCam(); renderer.render(scene, camera); }

  // arrastar para girar (na horizontal; na vertical a página continua rolando)
  const touched = () => root.classList.add('touched');
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, az };
    canvas.setPointerCapture?.(e.pointerId);
    root.classList.add('grab');
    touched();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    az = drag.az - (e.clientX - drag.x) * 0.009;
    if (reduced) draw();
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    root.classList.remove('grab');
    home = az - SWAY * Math.sin(phase);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    touched();
    az += e.key === 'ArrowLeft' ? 0.18 : -0.18;
    home = az - SWAY * Math.sin(phase);
    if (reduced) draw();
  });

  renderer.compile(scene, camera);
  draw();
  root.classList.add('ready');

  if (reduced) return;
  let visible = true, raf = 0;
  const loop = (now) => {
    raf = 0;
    if (!visible || document.hidden) { last = 0; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (!drag) {
      phase += dt * 0.24;
      az = home + SWAY * Math.sin(phase);
      el = EL + 0.035 * Math.sin(phase * 0.7);
    }
    draw();
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }, { threshold: 0.02 }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); });
  raf = requestAnimationFrame(loop);
}
