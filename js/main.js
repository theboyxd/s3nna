// s3nna · entrada dos scripts. Cada parte roda isolada: se uma falhar, o resto da página continua.
import { initNav } from './topnav.js';
import { initTour } from './tour.js';
import { initSegments, initArcade } from './segments.js';
import { initJourney } from './journey.js';
import { initScratch } from './scratch.js';
import { initCashback } from './cashback.js';
import { initApps } from './apps.js';
import { initRoulette } from './roulette.js';
import { initQuiz } from './quiz.js';
import { initRobot } from './robot.js';
import { initChat } from './chat.js';
import { initSpider } from './spider.js';
import { initStack } from './stack.js';
import { initTable3D } from './table3d.js';


const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function safe(name, fn) {
  try { fn(); } catch (e) { console.error(`[s3nna] ${name}:`, e); }
}

function initReveal() {
  const els = [...document.querySelectorAll('[data-in]')];
  if (reduced || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const count = new Map();
  els.forEach((el) => {
    const scope = el.closest('.hero-copy, .sec-head, .leaks4, .svc2, .how, .roles, .duo, .robot-copy, .gm-copy, .models, .final, section') || document.body;
    const i = count.get(scope) || 0;
    el.style.setProperty('--d', `${Math.min(i, 6) * 80}ms`);
    count.set(scope, i + 1);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  els.forEach((el) => io.observe(el));
  // nada fica escondido por muito tempo (página impressa, aba em segundo plano, elemento enorme)
  const sweep = () => els.forEach((el) => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight * 1.1) el.classList.add('in'); });
  setTimeout(sweep, 2200);
  addEventListener('scroll', () => requestAnimationFrame(sweep), { passive: true });
}


// Números que contam até o valor quando aparecem (o ganho do case 01).
function initCountUp() {
  const els = [...document.querySelectorAll('[data-count]')];
  if (reduced || !els.length || !('IntersectionObserver' in window)) return;
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    const el = en.target, to = Number(el.dataset.count), t0 = performance.now(), dur = 1100;
    if (!to) return;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

// Botão flutuante "Fale com o agente": aparece depois da abertura e some quando a conversa ou o contato estão na tela.
function initAsk() {
  const ask = document.querySelector('[data-ask]');
  if (!ask) return;
  const watch = ['inicio', 'atendimento-ia', 'diagnostico'].map((id) => document.getElementById(id)).filter(Boolean);
  if (!('IntersectionObserver' in window) || !watch.length) return;
  const seen = new Set();
  ask.classList.add('away');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) seen.add(en.target.id); else seen.delete(en.target.id); });
    ask.classList.toggle('away', seen.size > 0);
  }, { threshold: 0.12 });
  watch.forEach((el) => io.observe(el));
}

safe('jornada', initJourney);
safe('entrada', initReveal);
safe('navegação', () => initNav());
safe('tour', () => initTour());
safe('atalho do agente', initAsk);
safe('segmentos', initSegments);
safe('arcade', initArcade);
safe('roleta', () => initRoulette(reduced));
safe('raspadinha', () => initScratch(reduced));
safe('cashback', () => initCashback(reduced));
safe('apps no ar', () => initApps(reduced));
safe('diagnóstico', initQuiz);
safe('robô', () => initRobot(reduced));
safe('conversa', () => initChat(reduced));
safe('aranha', () => initSpider(reduced));
safe('cases em pilha', () => initStack(reduced));
safe('prato 3D', () => initTable3D(reduced));
safe('contagem', initCountUp);
