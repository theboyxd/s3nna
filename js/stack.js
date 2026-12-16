// Cases em pilha. Mesma lógica da seção "One AI Automation platform" (21st.dev) que o dono mandou, reescrita sem React:
// os três cartões ficam presos no meio da tela; no começo da rolagem a pilha se abre um pouco, depois o cartão de cima
// sobe e sai e o de baixo vem para a frente, até sobrar o último. Sem JavaScript ou com movimento reduzido, os cartões
// aparecem um embaixo do outro (só CSS).
import { mission } from './journey.js';

const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => n * n * (3 - 2 * n);

export function initStack(reduced) {
  const wrap = document.querySelector('[data-stack]');
  if (!wrap) return;
  if (reduced) {
    const last = wrap.querySelector('.stack')?.lastElementChild;
    if (last && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { mission('cases'); io.disconnect(); } }, { threshold: 0.4 });
      io.observe(last);
    }
    return;
  }
  const holder = wrap.querySelector('.stack-sticky');
  const stack = wrap.querySelector('.stack');
  const cards = [...stack.children];
  const dots = [...wrap.querySelectorAll('.stack-dots li')];
  const n = cards.length;
  if (n < 2) return;
  wrap.classList.add('on');
  cards.forEach((c, i) => { c.style.zIndex = String(n - i); });

  let height = innerHeight, width = innerWidth, frame = 0, stickyTop = 0, distance = 1, top = -1;
  const topH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 100;

  function render() {
    const progress = clamp((stickyTop - wrap.getBoundingClientRect().top) / distance);
    const spread = progress < 0.1 ? smooth(progress / 0.1) : 1;
    const position = clamp((progress - 0.1) / 0.9) * (n - 1);
    const segment = Math.min(n - 2, Math.floor(position));
    const t = smooth(clamp(position - segment));
    const out = stack.offsetHeight + stickyTop + 120;
    cards.forEach((card, i) => {
      const depth = i - segment - t;
      const exit = smooth(clamp(-depth));
      const y = Math.max(0, depth) * (16 + 20 * spread) - exit * out;
      const scale = 1 + spread * 0.02 - Math.max(-0.6, depth) * (0.035 + 0.015 * spread);
      card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      const media = card.querySelector('.sc-media');
      if (media) media.style.opacity = (1 - clamp((exit - 0.85) / 0.15)).toFixed(3);
    });
    const now = Math.min(n - 1, Math.round(segment + t));
    if (now !== top) {
      top = now;
      cards.forEach((c, i) => c.classList.toggle('is-top', i === now));
      dots.forEach((d, i) => d.classList.toggle('on', i === now));
      if (now === n - 1) mission('cases');
    }
  }

  function measure() {
    const th = topH();
    const free = innerHeight - th - holder.offsetHeight;
    stickyTop = Math.round(th + Math.max(12, free / 2));
    wrap.style.setProperty('--stack-top', `${stickyTop}px`);
    wrap.style.height = `${(n - 1) * 1.35 * height + holder.offsetHeight}px`;
    distance = Math.max(1, wrap.offsetHeight - holder.offsetHeight);
    render();
  }

  // posição da página em que o cartão i está na frente (para os links #case-...)
  function scrollFor(i) {
    const wrapTop = wrap.getBoundingClientRect().top + scrollY;
    const p = i === 0 ? 0 : 0.1 + 0.9 * (i / (n - 1));
    return wrapTop - stickyTop + p * distance + (i === 0 ? 0 : 2);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const i = cards.findIndex((c) => `#${c.id}` === a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault();
    history.pushState(null, '', a.getAttribute('href'));
    scrollTo({ top: scrollFor(i), behavior: 'smooth' });
  });

  addEventListener('scroll', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); }, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth !== width || Math.abs(innerHeight - height) >= 160) { height = innerHeight; width = innerWidth; }
    measure();
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(holder);
  measure();
  const fromHash = cards.findIndex((c) => `#${c.id}` === location.hash);
  if (fromHash > -1) setTimeout(() => scrollTo({ top: scrollFor(fromHash), behavior: 'instant' }), 60);
}
