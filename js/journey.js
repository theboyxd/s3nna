// Jornada S3nna: a própria página é gamificada (a "prova útil" do documento de alinhamento). Ler, perguntar, jogar e
// fazer o diagnóstico viram missões com pontos, níveis, avisos e confete. O progresso fica só neste navegador
// (localStorage, protegido com try/catch) e vai junto no resumo do diagnóstico para o WhatsApp.
import { burst } from './confetti.js';

export const MISSIONS = [
  { id: 'apps', t: 'Conferiu os apps no ar', pts: 80, href: '#inicio', sec: 'inicio' },
  { id: 'problema', t: 'Entendeu o problema', pts: 40, href: '#problema', sec: 'problema' },
  { id: 'frentes', t: 'Conheceu as 2 frentes', pts: 60, href: '#frentes', sec: 'frentes' },
  { id: 'processo', t: 'Viu os 4 passos', pts: 60, href: '#como-funciona', sec: 'como-funciona' },
  { id: 'segmento', t: 'Escolheu um segmento', pts: 40, href: '#segmentos', sec: 'segmentos' },
  { id: 'agente', t: 'Perguntou ao agente de IA', pts: 80, href: '#atendimento-ia', sec: 'atendimento-ia' },
  { id: 'roleta', t: 'Girou a roleta', pts: 100, href: '#gamificacao', sec: 'gamificacao' },
  { id: 'raspadinha', t: 'Raspou a raspadinha', pts: 80, href: '#gamificacao', sec: 'gamificacao' },
  { id: 'cashback', t: 'Completou o cashback', pts: 80, href: '#gamificacao', sec: 'gamificacao' },
  { id: 'cases', t: 'Viu os 3 cases', pts: 60, href: '#cases', sec: 'cases' },
  { id: 'diagnostico', t: 'Fez o diagnóstico', pts: 150, href: '#diagnostico', sec: 'diagnostico' },
];
const LEVELS = [[0, 'Bronze'], [200, 'Prata'], [450, 'Ouro'], [700, 'Diamante']];
const KEY = 's3nna-jornada';
const TOTAL = MISSIONS.reduce((a, m) => a + m.pts, 0);

let done = new Set();
let shownPts = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const load = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (e) { /* sem armazenamento: segue em memória */ } };
export const points = () => MISSIONS.filter((m) => done.has(m.id)).reduce((a, m) => a + m.pts, 0);
export const doneCount = () => done.size;
export const isDone = (id) => done.has(id);
const levelOf = (p) => LEVELS.reduce((cur, l) => (p >= l[0] ? l : cur), LEVELS[0]);
export function journeySummary() {
  const p = points();
  return `${p} pts · nível ${levelOf(p)[1]} · ${done.size} de ${MISSIONS.length} missões`;
}

export function mission(id) {
  document.dispatchEvent(new CustomEvent('s3:mission', { detail: id }));
}

export function initJourney() {
  const root = document.querySelector('[data-journey]');
  if (!root) return;
  const toggle = root.querySelector('[data-jr-toggle]');
  const panel = root.querySelector('#jr-panel');
  const ptsEl = root.querySelector('[data-jr-pts]');
  const lvlEl = root.querySelector('[data-jr-level]');
  const ring = root.querySelector('[data-jr-ring]');
  const list = root.querySelector('[data-jr-list]');
  const count = root.querySelector('[data-jr-count]');
  const toasts = root.querySelector('[data-jr-toasts]');
  const reset = root.querySelector('[data-jr-reset]');
  done = load();
  shownPts = points();

  // lista de missões no painel
  list.innerHTML = MISSIONS.map((m) => `<li data-m="${m.id}"><a href="${m.href}"><i aria-hidden="true"></i><span>${m.t}</span><b>+${m.pts}</b></a></li>`).join('');
  list.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });

  function paint(animated) {
    const p = points();
    const [, name] = levelOf(p);
    lvlEl.textContent = `Nível ${name}`;
    count.textContent = `${done.size} de ${MISSIONS.length} missões`;
    const C = 2 * Math.PI * 15;
    ring.style.strokeDasharray = `${C}`;
    ring.style.strokeDashoffset = `${C * (1 - p / TOTAL)}`;
    list.querySelectorAll('li').forEach((li) => li.classList.toggle('ok', done.has(li.dataset.m)));
    // o selo de cada seção ganha um visto quando a missão dela é cumprida
    MISSIONS.forEach((m) => {
      const chip = document.querySelector(`#${m.sec} .chip`);
      const secDone = MISSIONS.filter((x) => x.sec === m.sec).every((x) => done.has(x.id));
      if (chip) chip.classList.toggle('done', secDone);
    });
    if (!animated || reduced) { shownPts = p; ptsEl.textContent = String(p); return; }
    const from = shownPts, t0 = performance.now(), dur = 700;
    shownPts = p;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      ptsEl.textContent = String(Math.round(from + (p - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function toast(text, big) {
    const t = document.createElement('p');
    t.className = `jr-toast${big ? ' big' : ''}`;
    t.innerHTML = text;
    toasts.append(t);
    setTimeout(() => t.classList.add('out'), big ? 3200 : 2400);
    setTimeout(() => t.remove(), big ? 3700 : 2900);
  }

  function setOpen(v) {
    if (v) root.classList.add('show');
    panel.hidden = !v;
    toggle.setAttribute('aria-expanded', String(v));
  }
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-journey]')) { e.preventDefault(); setOpen(true); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !e.target.closest('[data-journey]') && !e.target.closest('[data-open-journey]')) setOpen(false); });
  reset.addEventListener('click', () => { done = new Set(); save(); paint(true); document.dispatchEvent(new CustomEvent('s3:journey')); });

  document.addEventListener('s3:mission', (e) => {
    const m = MISSIONS.find((x) => x.id === e.detail);
    if (!m || done.has(m.id)) return;
    const before = levelOf(points());
    done.add(m.id);
    save();
    root.classList.add('show');
    paint(true);
    toggle.classList.remove('pop'); void toggle.offsetWidth; toggle.classList.add('pop');
    const after = levelOf(points());
    toast(`<b>+${m.pts} pts</b> ${m.t} <small>· +1 giro na roleta</small>`);
    if (after[1] !== before[1]) {
      setTimeout(() => {
        toast(`<b>Nível ${after[1]} desbloqueado!</b> ${points()} pts`, true);
        const r = toggle.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 110);
      }, 450);
    }
    if (done.size === MISSIONS.length) setTimeout(() => { toast('<b>Jornada completa!</b> Você viu tudo o que a S3nna faz.', true); burst(innerWidth / 2, innerHeight * 0.4, 160, 1.4); }, 900);
    document.dispatchEvent(new CustomEvent('s3:journey'));
  });

  // missões de leitura: a seção precisa aparecer bem na tela por um instante
  if ('IntersectionObserver' in window) {
    const reading = { problema: 'problema', frentes: 'frentes' };
    const timers = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const id = reading[en.target.id];
        if (!id) return;
        if (en.isIntersecting) timers.set(id, setTimeout(() => mission(id), 1200));
        else clearTimeout(timers.get(id));
      });
    }, { threshold: 0.2 });
    Object.keys(reading).forEach((sid) => { const el = document.getElementById(sid); if (el) io.observe(el); });
  }
  root.hidden = false;
  paint(false);
  // o selo de pontos aparece depois da abertura (no topo ele disputaria a atenção com o título e os botões)
  const onScroll = () => requestAnimationFrame(showIfPast);
  function showIfPast() {
    if (scrollY < innerHeight * 0.6 && !done.size) return;
    root.classList.add('show');
    removeEventListener('scroll', onScroll);
  }
  addEventListener('scroll', onScroll, { passive: true });
  showIfPast();
}
