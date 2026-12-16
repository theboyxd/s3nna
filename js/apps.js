// Apps no ar: o botão 3D no mapa da abertura (e o atalho do menu do celular) abre esta janela com tudo o que já está
// funcionando. Cada app aberto ganha um visto, guardado só neste navegador; "Começar de novo" zera para o próximo
// cliente. Com todos conferidos, vira missão da jornada. Sem <dialog>, o botão segue o link para os cases.
import { mission } from './journey.js';

const KEY = 's3nna-apps';
const load = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); } };

export function initApps(reduced) {
  const dlg = document.querySelector('[data-apps]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const apps = [...dlg.querySelectorAll('[data-app]')];
  const count = dlg.querySelector('[data-apps-count]');
  const bar = dlg.querySelector('[data-apps-bar]');
  const done = dlg.querySelector('[data-apps-done]');
  let seen = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) { /* sem armazenamento: segue em memória */ } };

  function paint() {
    const n = apps.filter((a) => seen.has(a.dataset.app)).length;
    apps.forEach((a) => {
      const on = seen.has(a.dataset.app);
      a.classList.toggle('ok', on);
      a.querySelector('[data-app-st]').textContent = on ? ', conferido' : ', não conferido';
    });
    count.textContent = `${n} de ${apps.length} conferidos`;
    bar.style.transform = `scaleX(${n / apps.length})`;
    done.hidden = n < apps.length;
  }

  function open(e) {
    if (e) e.preventDefault();
    if (dlg.open) return;
    dlg.showModal();
    document.documentElement.classList.add('apps-open');
  }
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => document.documentElement.classList.remove('apps-open'));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-apps]')) open(e); });
  // toque fora da janela fecha
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.querySelector('[data-apps-close]').addEventListener('click', close);

  apps.forEach((a) => a.addEventListener('click', (e) => {
    const id = a.dataset.app;
    if (!seen.has(id)) {
      seen.add(id);
      save();
      paint();
      a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop');
      if (apps.every((x) => seen.has(x.dataset.app))) mission('apps');
    }
    const href = a.getAttribute('href');
    if (href.startsWith('#')) {
      e.preventDefault();
      close();
      const target = document.querySelector(href);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 40);
    }
  }));
  dlg.querySelector('[data-apps-go]').addEventListener('click', close);
  dlg.querySelector('[data-apps-reset]').addEventListener('click', () => { seen = new Set(); save(); paint(); });
  paint();
}
