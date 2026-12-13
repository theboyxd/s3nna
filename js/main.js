// s3nna · entrada dos scripts. Cada parte roda isolada: se uma falhar, o resto da página continua.
import { initNav } from './glassnav.js';
import { initLeaks } from './leaks.js';
import { initBento } from './bento.js';
import { initPull } from './pull.js';
import { initRobot } from './robot.js';
import { initSpider } from './spider.js';
import { initStories } from './stories.js';

// Contatos da s3nna: o dono ainda vai passar. Preencha e os botões do fim da página passam a funcionar.
const CONTACT = {
  whatsapp: '',   // ex.: '5551999999999'
  email: '',      // ex.: 'contato@s3nna.com.br'
  instagram: '',  // ex.: 's3nna'
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function safe(name, fn) {
  try { fn(); } catch (e) { console.error(`[s3nna] ${name}:`, e); }
}

function initReveal() {
  const els = [...document.querySelectorAll('[data-in]')];
  if (reduced || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const count = new Map();
  els.forEach((el) => {
    const scope = el.closest('.head, .bento, .facts, .steps, .duo, .robot-copy, section') || document.body;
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

function initContact() {
  const href = {
    whatsapp: CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Olá, s3nna! Quero entender onde o meu negócio está perdendo cliente.')}`,
    email: CONTACT.email && `mailto:${CONTACT.email}?subject=${encodeURIComponent('Quero falar com a s3nna')}`,
    instagram: CONTACT.instagram && `https://instagram.com/${CONTACT.instagram.replace(/^@/, '')}`,
  };
  let missing = 0;
  document.querySelectorAll('[data-contact-link]').forEach((a) => {
    const h = href[a.dataset.contactLink];
    if (h) {
      a.href = h;
      if (!h.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener'; }
    } else {
      missing += 1;
      a.setAttribute('aria-disabled', 'true');
      a.addEventListener('click', (e) => e.preventDefault());
    }
  });
  const note = document.querySelector('[data-contact-note]');
  if (note && !missing) note.hidden = true;
}

safe('entrada', initReveal);
safe('contato', initContact);
safe('navegação', () => initNav());
safe('vazamentos', () => initLeaks(reduced));
safe('bento', () => initBento(reduced));
safe('puxar', () => initPull(reduced));
safe('robô', () => initRobot(reduced));
safe('aranha', () => initSpider(reduced));
safe('cartões', () => initStories());
