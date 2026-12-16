// Raspadinha (o QR Code premiado da sacola ou do balcão): uma película de verdade em canvas, raspada com o dedo ou o
// mouse. Com cerca de 45% raspado, o prêmio aparece com confete. "Revelar sem raspar" serve para teclado e leitor de
// tela. É demonstração: prêmios e códigos são exemplos (a página diz isso).
import { burstFrom } from './confetti.js';
import { mission } from './journey.js';

const PRIZES = [
  { t: '15% na próxima compra', use: 'o cliente volta para usar o desconto.' },
  { t: 'Entrega grátis', use: 'o próximo pedido sai sem taxa e vem direto para você.' },
  { t: 'Sobremesa por conta da casa', use: 'um mimo barato que o cliente lembra e comenta.' },
  { t: 'Cashback em dobro', use: 'o saldo cresce mais rápido e puxa a próxima compra.' },
  { t: 'Brinde surpresa', use: 'o cliente passa no balcão para buscar e compra mais.' },
];
const codeOf = (t) => `S3-${t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '').slice(0, 9).toUpperCase()}`;
const BRUSH = 22;
const GOAL = 0.45;

export function initScratch(reduced) {
  const root = document.querySelector('[data-scratch]');
  if (!root) return;
  const card = root.querySelector('.sx-card');
  const box = root.querySelector('.sx-prize');
  const canvas = card.querySelector('canvas');
  const prizeEl = root.querySelector('[data-sx-prize]');
  const codeEl = root.querySelector('[data-sx-code]');
  const out = root.querySelector('[data-sx-out]');
  const revealBtn = root.querySelector('[data-sx-reveal]');
  const againBtn = root.querySelector('[data-sx-again]');
  const intro = out.textContent;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let w = 0, h = 0, revealed = false, last = null, moves = 0, pick = -1, prize = PRIZES[0], down = false;

  function choose() {
    pick = (pick + 1 + Math.floor(Math.random() * (PRIZES.length - 1))) % PRIZES.length;
    prize = PRIZES[pick];
    prizeEl.textContent = prize.t;
    codeEl.textContent = codeOf(prize.t);
  }

  // película prateada com brilho índigo e o convite para raspar
  function paint() {
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w = r.width; h = r.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d9dbf3'); g.addColorStop(0.3, '#a7abdc'); g.addColorStop(0.55, '#e4e5f7'); g.addColorStop(0.8, '#9da2d6'); g.addColorStop(1, '#c4c7ec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // textura: listras diagonais finas e pequenas estrelas
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#5b63e6';
    ctx.lineWidth = 1;
    for (let x = -h; x < w; x += 9) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % w, y = (i * 53) % h, s = 1 + (i % 3);
      ctx.fillRect(x, y, s, s);
    }
    // selo no centro
    ctx.fillStyle = 'rgba(43, 46, 120, .9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(Math.min(30, w / 12))}px Inter, system-ui, sans-serif`;
    ctx.fillText('RASPE AQUI', w / 2, h / 2 - 8);
    ctx.font = `600 ${Math.round(Math.min(15, w / 26))}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(43, 46, 120, .7)';
    ctx.fillText('e descubra o seu prêmio', w / 2, h / 2 + 20);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = BRUSH * 2;
  }

  function at(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function scrape(p) {
    ctx.beginPath();
    if (last) { ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    else { ctx.arc(p.x, p.y, BRUSH, 0, Math.PI * 2); ctx.fill(); }
    last = p;
    if (++moves % 6 === 0) check();
  }
  function cleared() {
    const { width: cw, height: ch } = canvas;
    const data = ctx.getImageData(0, 0, cw, ch).data;
    let clear = 0, total = 0;
    const stepPx = Math.max(6, Math.round(cw / 60));
    for (let y = stepPx / 2; y < ch; y += stepPx) {
      for (let x = stepPx / 2; x < cw; x += stepPx) {
        total++;
        if (data[((y | 0) * cw + (x | 0)) * 4 + 3] < 60) clear++;
      }
    }
    return total ? clear / total : 0;
  }
  function check() { if (!revealed && cleared() >= GOAL) reveal(); }

  function reveal() {
    if (revealed) return;
    revealed = true;
    card.classList.add('done');
    box.removeAttribute('aria-hidden');
    out.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = `Você ganhou: ${prize.t}.`;
    out.append(b, ` No seu negócio, ${prize.use}`);
    revealBtn.hidden = true;
    againBtn.hidden = false;
    burstFrom(card, 110, 1.1);
    if (navigator.vibrate) { try { navigator.vibrate(24); } catch (e) { /* sem vibração */ } }
    mission('raspadinha');
  }

  function reset() {
    revealed = false; last = null; moves = 0;
    card.classList.remove('done');
    box.setAttribute('aria-hidden', 'true');
    choose();
    paint();
    out.textContent = intro;
    revealBtn.hidden = false;
    againBtn.hidden = true;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (revealed) return;
    down = true; last = null;
    canvas.setPointerCapture?.(e.pointerId);
    scrape(at(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (down && !revealed) scrape(at(e)); });
  const up = () => { if (!down) return; down = false; last = null; check(); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  revealBtn.addEventListener('click', () => {
    if (reduced) { reveal(); return; }
    // raspa sozinha em zigue-zague, rápido, e revela
    let k = 0;
    const rows = 6;
    const run = () => {
      if (revealed) return;
      const y = ((k % rows) + 0.5) * (h / rows);
      ctx.beginPath(); ctx.moveTo(k % 2 ? w : 0, y); ctx.lineTo(k % 2 ? 0 : w, y + h / rows / 2); ctx.stroke();
      k++;
      if (k < rows) setTimeout(run, 70); else reveal();
    };
    run();
  });
  againBtn.addEventListener('click', reset);

  box.setAttribute('aria-hidden', 'true');
  choose();
  // o painel começa escondido (aba): pinta a película quando ele ganha tamanho
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { if (!revealed) paint(); }).observe(card);
  } else paint();
  if (document.fonts) document.fonts.ready.then(() => { if (!revealed && moves === 0) paint(); });
}
