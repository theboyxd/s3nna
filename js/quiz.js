// Diagnóstico rápido (substitui formulário): 4 perguntas, uma por vez; no fim, o resumo e o botão que abre o
// WhatsApp comercial com as 4 respostas. Sem número de WhatsApp definido, o botão fica desligado com aviso.
import { waLink } from './contato.js';
import { mission, journeySummary, doneCount } from './journey.js';

const LABEL = { segmento: 'Segmento', gargalo: 'Gargalo', formato: 'Formato', volume: 'Volume' };

export function initQuiz() {
  const root = document.querySelector('[data-quiz]');
  if (!root) return;
  const qs = [...root.querySelectorAll('.quiz-q')];
  const step = root.querySelector('[data-quiz-step]');
  const bar = root.querySelector('[data-quiz-bar]');
  const end = root.querySelector('[data-quiz-end]');
  const sum = root.querySelector('[data-quiz-sum]');
  const wa = root.querySelector('[data-quiz-wa]');
  const note = end.querySelector('[data-contact-note]');
  const back = root.querySelector('[data-quiz-back]');
  const restart = root.querySelector('[data-quiz-restart]');
  const answers = {};
  let at = 0;
  root.classList.add('on');

  function show(i) {
    at = i;
    qs.forEach((q, k) => { q.hidden = k !== i; });
    end.hidden = i < qs.length;
    back.hidden = i === 0;
    const shown = Math.min(i + 1, qs.length);
    step.textContent = i < qs.length ? `Pergunta ${shown} de ${qs.length}` : 'Pronto';
    bar.style.width = `${(Math.min(i, qs.length) / qs.length) * 100 || 25}%`;
    if (i >= qs.length) { bar.style.width = '100%'; finish(); }
  }

  function finish() {
    sum.textContent = '';
    qs.forEach((q) => {
      const key = q.dataset.q;
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = LABEL[key] || key;
      dd.textContent = answers[key] || '';
      row.append(dt, dd);
      sum.append(row);
    });
    mission('diagnostico');
    const text = ['Olá, S3nna Hub! Fiz o diagnóstico rápido no site:',
      ...qs.map((q) => `• ${LABEL[q.dataset.q]}: ${answers[q.dataset.q]}`),
      ...(doneCount() ? [`• Jornada no site: ${journeySummary()}`] : [])].join('\n');
    const href = waLink(text);
    if (href) {
      wa.href = href; wa.target = '_blank'; wa.rel = 'noopener';
      wa.removeAttribute('aria-disabled');
      if (note) note.hidden = true;
    } else {
      wa.setAttribute('aria-disabled', 'true');
      wa.href = '#diagnostico';
      if (note) note.hidden = false;
    }
    const h = end.querySelector('.quiz-end-h');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  qs.forEach((q, i) => {
    q.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        q.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        answers[q.dataset.q] = b.textContent.trim();
        setTimeout(() => show(i + 1), 180);
      });
    });
  });
  back.addEventListener('click', () => show(Math.max(0, at - 1)));
  restart.addEventListener('click', () => { qs.forEach((q) => q.querySelectorAll('button').forEach((x) => x.removeAttribute('aria-pressed'))); show(0); });
  wa.addEventListener('click', (e) => { if (wa.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  show(0);
}
