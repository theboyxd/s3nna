// Cashback simulado: cada compra de R$ 60 devolve 5% (R$ 3,00). A moeda voa até o cartão fidelidade, o carimbo
// aparece e o saldo sobe; com 5 compras (R$ 15,00) a recompensa abre com confete. Valores de exemplo.
import { burstFrom } from './confetti.js';
import { mission } from './journey.js';

const PRICE = 60;
const BACK = 3;
const GOAL = 5;
const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function initCashback(reduced) {
  const root = document.querySelector('[data-cashback]');
  if (!root) return;
  const bal = root.querySelector('[data-cb-bal]');
  const stamps = [...root.querySelectorAll('[data-cb-stamps] li')];
  const gift = root.querySelector('[data-cb-gift]');
  const out = root.querySelector('[data-cb-out]');
  const buy = root.querySelector('[data-cb-buy]');
  const label = buy.lastChild;
  const intro = out.textContent;
  let count = 0, shown = 0, busy = false;

  function countTo(to) {
    const from = shown;
    shown = to;
    bal.classList.remove('bump'); void bal.offsetWidth; bal.classList.add('bump');
    if (reduced) { bal.textContent = brl(to); return; }
    const t0 = performance.now(), dur = 600;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      bal.textContent = brl(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function float(text, x, y) {
    if (reduced) return;
    const el = document.createElement('span');
    el.className = 'fx-plus';
    el.textContent = text;
    document.body.append(el);
    el.animate([
      { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(.6)`, opacity: 0 },
      { transform: `translate(${x}px, ${y - 26}px) translate(-50%, -50%) scale(1)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${x}px, ${y - 60}px) translate(-50%, -50%) scale(.95)`, opacity: 0 },
    ], { duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.then(() => el.remove(), () => el.remove());
  }

  // moeda em arco do botão até o próximo carimbo
  function fly(target) {
    if (reduced) return Promise.resolve();
    const a = buy.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    const x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 90;
    const coin = document.createElement('span');
    coin.className = 'fx-coin';
    coin.textContent = 'R$';
    document.body.append(coin);
    const anim = coin.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(.6) rotate(0deg)` },
      { transform: `translate(${mx}px, ${my}px) scale(1.15) rotate(200deg)`, offset: 0.5 },
      { transform: `translate(${x1}px, ${y1}px) scale(.9) rotate(380deg)` },
    ], { duration: 620, easing: 'cubic-bezier(.45,.05,.4,1)' });
    return anim.finished.then(() => coin.remove(), () => coin.remove());
  }

  async function purchase() {
    if (busy) return;
    if (count >= GOAL) { restart(); return; }
    busy = true;
    buy.disabled = true;
    const slot = stamps[count];
    await fly(slot);
    count += 1;
    slot.classList.add('on');
    const r = slot.getBoundingClientRect();
    float(`+${brl(BACK)}`, r.left + r.width / 2, r.top);
    countTo(count * BACK);
    out.textContent = '';
    const b = document.createElement('b');
    b.textContent = `Compra ${count} de ${GOAL}: ${brl(PRICE)}.`;
    out.append(b, ` Voltaram ${brl(BACK)} de cashback. Saldo: ${brl(count * BACK)}.`);
    if (count >= GOAL) {
      gift.classList.add('open');
      out.textContent = '';
      const done = document.createElement('b');
      done.textContent = `Recompensa liberada: ${brl(GOAL * BACK)} de desconto.`;
      out.append(done, ' Na vida real o saldo aparece no WhatsApp e no site, e o cliente volta para usar.');
      burstFrom(gift, 120, 1.2);
      if (navigator.vibrate) { try { navigator.vibrate([18, 40, 18]); } catch (e) { /* sem vibração */ } }
      mission('cashback');
      label.textContent = 'Começar de novo';
    }
    buy.disabled = false;
    busy = false;
  }

  function restart() {
    count = 0;
    stamps.forEach((s) => s.classList.remove('on'));
    gift.classList.remove('open');
    countTo(0);
    out.textContent = intro;
    label.textContent = `Simular compra de ${brl(PRICE).replace(',00', '')}`;
  }

  buy.addEventListener('click', purchase);
}
