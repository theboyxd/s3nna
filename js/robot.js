// CRM com IA: robô 3D do Spline que acompanha o cursor, com a luz que segue o mouse
// (referência: "Spline Scene", serafimcloud; a cena é a mesma do componente).
const RUNTIME = 'https://unpkg.com/@splinetool/runtime@1.9.56/build/runtime.js';
const SCENE = 'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { return false; }
}

export function initRobot(reduced) {
  const card = document.querySelector('[data-robot]');
  if (!card) return;
  const stage = card.querySelector('[data-robot-stage]');
  const canvas = stage.querySelector('canvas');
  const spot = card.querySelector('.spot');
  const status = card.querySelector('[data-robot-status]');

  // luz que segue o ponteiro (no original é uma mola do framer-motion; aqui uma interpolação simples)
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    spot.style.transform = `translate(${x - 110}px, ${y - 110}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if (!x && !y) { x = tx; y = ty; }
    if (!raf && !reduced) raf = requestAnimationFrame(step);
  });

  if (reduced || !hasWebGL() || navigator.connection?.saveData) return;
  let started = false;
  const load = async () => {
    if (started) return;
    started = true;
    try {
      const { Application } = await import(RUNTIME);
      const app = new Application(canvas);
      await app.load(SCENE);
      stage.classList.add('ready');
    } catch (e) {
      console.warn('[s3nna] robô 3D indisponível, fica a imagem parada:', e?.message || e);
      if (status) status.title = 'Robô 3D indisponível agora';
    }
  };
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '600px 0px' });
  io.observe(stage);
}
