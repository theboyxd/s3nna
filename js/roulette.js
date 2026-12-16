// Roleta pré-venda que dá para jogar: gira com física de verdade (desacelera, o ponteiro bate em cada fatia, as luzes
// correm), dá para girar clicando ou puxando a roda, e o prêmio aparece num cupom com confete.
// Giros: 3 grátis + 1 por missão cumprida na página (mostra na prática como a gamificação puxa engajamento).
// É demonstração: os prêmios e os códigos são exemplos (a página diz isso).
import { burstFrom } from './confetti.js';
import { mission, doneCount } from './journey.js';

const USE = {
  '10% no 1º pedido': 'vira cupom de primeira compra no anúncio ou no site.',
  'Frete grátis': 'vira um código para o próximo pedido no WhatsApp.',
  'Cashback de 5%': 'volta como saldo para a próxima compra.',
  'Brinde no balcão': 'vira um QR Code premiado na sacola ou no balcão.',
  '2 por 1 na terça': 'enche o dia mais fraco da semana.',
  'Pontos em dobro': 'acelera o cliente no programa de pontos.',
  'Sobremesa grátis': 'entra junto com o pedido e o cliente lembra de você.',
  'Indique e ganhe': 'transforma o cliente em canal de venda.',
};
const CODE = (p) => `S3-${p.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '').slice(0, 8).toUpperCase()}`;
const FREE = 3;

export function initRoulette(reduced) {
  const root = document.querySelector('[data-wheel]');
  if (!root) return;
  const rot = root.querySelector('[data-wheel-rot]');
  const btn = root.querySelector('[data-spin]');
  const btnTxt = btn.querySelector('span');
  const pin = root.querySelector('[data-pin]');
  const svg = root.querySelector('svg');
  const spinsEl = document.querySelector('[data-spins]');
  const ticket = document.querySelector('[data-ticket]');
  const out = document.querySelector('[data-wheel-out]');
  const labels = [...rot.querySelectorAll('.w-t')].map((t) => t.textContent);
  const n = labels.length;
  const slice = 360 / n;
  let angle = 0, used = 0, spinning = false, lastIdx = -1;

  const left = () => Math.max(0, FREE + doneCount() - used);
  function paintSpins() {
    const k = left();
    spinsEl.textContent = k === 1 ? '1 giro' : `${k} giros`;
    btn.disabled = spinning || k === 0;
    btnTxt.textContent = k === 0 ? 'Sem giros' : (used ? 'De novo' : 'Girar');
    root.classList.toggle('empty', k === 0);
  }
  document.addEventListener('s3:journey', paintSpins);
  paintSpins();

  const draw = () => { rot.style.transform = `rotate(${angle}deg)`; };
  // fatia embaixo do ponteiro (no topo): a roda gira no sentido horário
  const idxAt = (a) => {
    const t = ((360 - (a % 360)) % 360);
    return Math.floor(t / slice) % n;
  };
  function tick() {
    const i = idxAt(angle);
    if (i !== lastIdx) {
      lastIdx = i;
      pin.classList.remove('tick'); void pin.offsetWidth; pin.classList.add('tick');
    }
  }

  function spin(dir = 1, power = 1) {
    if (spinning || left() === 0) return;
    spinning = true;
    used += 1;
    paintSpins();
    root.classList.add('spinning');
    ticket.hidden = true;
    const i = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * slice * 0.6;
    const targetMod = (360 - (i * slice + slice / 2) + jitter + 360) % 360;
    const turns = reduced ? 1 : Math.round(5 + power * 3);
    const start = angle;
    const cur = ((start % 360) + 360) % 360;
    let delta = (targetMod - cur + 360) % 360 + 360 * turns;
    if (dir < 0) delta = -((cur - targetMod + 360) % 360 + 360 * turns);
    const dur = reduced ? 600 : 4200 + power * 900;
    const t0 = performance.now();
    out.textContent = 'Girando…';
    const ease = (k) => 1 - Math.pow(1 - k, 4);
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      angle = start + delta * ease(k);
      draw();
      tick();
      if (k < 1) requestAnimationFrame(frame);
      else finish(i);
    };
    requestAnimationFrame(frame);
  }

  function finish(i) {
    spinning = false;
    root.classList.remove('spinning');
    const prize = labels[i];
    rot.querySelectorAll('.w-slice').forEach((s, k) => s.classList.toggle('win', k === i));
    ticket.querySelector('[data-ticket-prize]').textContent = prize;
    ticket.querySelector('[data-ticket-code]').textContent = CODE(prize);
    ticket.querySelector('[data-ticket-use]').textContent = `No seu negócio, isso ${USE[prize] || 'vira um motivo para o cliente voltar.'}`;
    ticket.hidden = false;
    ticket.classList.remove('in'); void ticket.offsetWidth; ticket.classList.add('in');
    out.textContent = `Benefício desbloqueado: ${prize}.`;
    burstFrom(root, 120, 1.2);
    if (navigator.vibrate) { try { navigator.vibrate([18, 40, 18]); } catch (e) { /* sem vibração */ } }
    mission('roleta');
    paintSpins();
  }

  btn.addEventListener('click', () => spin(1, 1));

  // puxar a roda: o giro segue o sentido e a força do gesto
  let drag = null;
  const center = () => { const r = svg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const ang = (e, c) => Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI;
  svg.addEventListener('pointerdown', (e) => {
    if (spinning || left() === 0) return;
    const c = center();
    drag = { c, a0: ang(e, c), base: angle, last: ang(e, c), t: performance.now(), v: 0 };
    svg.setPointerCapture?.(e.pointerId);
    root.classList.add('grab');
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const a = ang(e, drag.c);
    let d = a - drag.last;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    const now = performance.now();
    drag.v = d / Math.max(1, now - drag.t) * 1000;
    drag.last = a; drag.t = now;
    angle += d;
    draw();
    tick();
  });
  const release = () => {
    if (!drag) return;
    const v = drag.v;
    drag = null;
    root.classList.remove('grab');
    if (Math.abs(v) > 120) spin(Math.sign(v), Math.min(1.6, Math.abs(v) / 700));
  };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);
}
