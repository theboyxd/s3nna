// Como trabalhamos: tour no ritmo da RunPod. O passo que cruza o meio da tela acende, a linha de progresso cresce e o
// painel ao lado troca de cartão e de papéis (o que a agência faz e o que a software house faz naquele passo).
// No tablet e no celular o painel some e cada passo mostra os próprios papéis (só CSS).
import { mission } from './journey.js';

export function initTour() {
  const root = document.querySelector('[data-tour]');
  if (!root) return;
  const list = root.querySelector('.tour-list');
  const steps = [...root.querySelectorAll('.tour-step')];
  const cards = [...root.querySelectorAll('.tour-card')];
  const live = root.querySelector('.tour-roles-live');
  const liveA = root.querySelector('[data-tour-a]');
  const liveS = root.querySelector('[data-tour-s]');
  const textOf = (step, cls) => {
    const p = step.querySelector(`.tour-roles .${cls}`);
    if (!p) return '';
    const b = p.querySelector('b');
    return p.textContent.replace(b ? b.textContent : '', '').trim();
  };
  let current = -1;
  let swapTimer = 0;
  function set(i) {
    if (i === current || i < 0 || i >= steps.length) return;
    current = i;
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    cards.forEach((c, k) => c.classList.toggle('is-on', k === i));
    list.style.setProperty('--prog', String((i + 1) / steps.length));
    if (i === steps.length - 1) mission('processo');
    if (live && liveA && liveS) {
      live.classList.add('swap');
      clearTimeout(swapTimer);
      swapTimer = setTimeout(() => {
        liveA.textContent = textOf(steps[i], 'is-a');
        liveS.textContent = textOf(steps[i], 'is-s');
        live.classList.remove('swap');
      }, 200);
    }
  }
  set(0);
  if (!('IntersectionObserver' in window)) return;
  // uma faixa fina no meio da tela decide qual passo está ativo
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) set(steps.indexOf(en.target)); });
  }, { rootMargin: '-46% 0px -50% 0px', threshold: 0 });
  steps.forEach((s) => io.observe(s));
  // clicar num passo também ativa (teclado e mouse)
  steps.forEach((s, k) => s.addEventListener('click', () => set(k)));
}
