// Abas acessíveis (setas, Home e End), usadas nas aplicações por segmento e no arcade da gamificação.
// Sem JavaScript, os painéis aparecem um embaixo do outro.
import { mission, isDone } from './journey.js';

function tabs(root, onPick) {
  const list = [...root.querySelectorAll('[role="tab"]')];
  const panels = list.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  if (!list.length || panels.some((p) => !p)) return null;
  root.classList.add('on');
  function select(i, focus, byUser) {
    list.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    if (focus) list[i].focus();
    if (byUser && onPick) onPick(i);
  }
  list.forEach((t, i) => {
    t.addEventListener('click', () => select(i, false, true));
    t.addEventListener('keydown', (e) => {
      const last = list.length - 1;
      const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next, true, true);
    });
  });
  select(0, false, false);
  return list;
}

export function initSegments() {
  const root = document.querySelector('[data-seg]');
  if (root) tabs(root, () => mission('segmento'));
}

// Arcade: roleta, raspadinha e cashback em abas; a aba ganha um visto quando o jogo dela vira missão cumprida.
export function initArcade() {
  const root = document.querySelector('[data-arcade]');
  if (!root) return;
  const list = tabs(root);
  if (!list) return;
  const mark = () => list.forEach((t) => t.classList.toggle('done', isDone(t.dataset.mDone)));
  document.addEventListener('s3:journey', mark);
  mark();
}
