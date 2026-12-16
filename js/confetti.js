// Confete leve em canvas (cores da marca). Uma camada só para a página inteira; o laço para quando não há partículas.
const COLORS = ['#5b63e6', '#7178ee', '#a9aef8', '#c7cafa', '#ffffff', '#10b981'];
let canvas, ctx, parts = [], raf = 0, dpr = 1;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function setup() {
  if (canvas) return;
  canvas = document.querySelector('[data-confetti]');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
  }
  ctx = canvas.getContext('2d');
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  };
  size();
  addEventListener('resize', size);
}

function loop(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => now - p.t0 < p.life);
  for (const p of parts) {
    const dt = 1 / 60;
    p.vx *= 0.985; p.vy = p.vy * 0.985 + 900 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.r += p.vr * dt;
    const a = 1 - (now - p.t0) / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.fillStyle = p.c;
    if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.s * 0.45, 0, Math.PI * 2); ctx.fill(); }
    else ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : 0;
  if (!raf) { ctx.clearRect(0, 0, innerWidth, innerHeight); canvas.classList.remove('on'); }
}

// x, y em coordenadas da janela; amount = quantas partículas
export function burst(x, y, amount = 90, spread = 1) {
  if (reduced) return;
  setup();
  const now = performance.now();
  for (let i = 0; i < amount; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25 * spread;
    const sp = 280 + Math.random() * 520;
    parts.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
      s: 6 + Math.random() * 7, c: COLORS[(Math.random() * COLORS.length) | 0],
      round: Math.random() < 0.3, t0: now, life: 1300 + Math.random() * 900,
    });
  }
  canvas.classList.add('on');
  if (!raf) raf = requestAnimationFrame(loop);
}

export function burstFrom(el, amount, spread) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, amount, spread);
}
