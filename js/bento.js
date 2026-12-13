// "O que fazemos": os três diagramas vivos do bento (referência: "Animated Features Bento", kedhareswer).
const NS = 'http://www.w3.org/2000/svg';
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('pt-BR');

function onVisible(el, cb) {
  if (!('IntersectionObserver' in window)) { cb(true); return; }
  new IntersectionObserver(([en]) => cb(en.isIntersecting), { threshold: 0.1 }).observe(el);
}

export function initBento(reduced) {
  flow(reduced);
  hub(reduced);
  chart(reduced);
}

// ---------- 1. canais -> s3nna -> resumo do dia
function flow(reduced) {
  const svg = document.querySelector('[data-flow]');
  if (!svg) return;
  const live = document.querySelector('[data-flow-tip]');
  const tip = document.createElementNS(NS, 'g');
  tip.setAttribute('class', 'flow-tipg');
  tip.style.opacity = '0';
  const box = document.createElementNS(NS, 'rect');
  box.setAttribute('class', 'tip-box');
  box.setAttribute('rx', '3');
  box.setAttribute('height', '24');
  const txt = document.createElementNS(NS, 'text');
  txt.setAttribute('class', 'mono-t tip-t');
  txt.setAttribute('y', '16');
  txt.setAttribute('x', '9');
  tip.append(box, txt);
  svg.append(tip);
  const show = (av) => {
    const g = av.parentNode;
    const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(g.getAttribute('transform') || '');
    const x = m ? +m[1] : 0, y = m ? +m[2] : 0;
    txt.textContent = av.dataset.tip;
    const w = Math.ceil(txt.getComputedTextLength()) + 18;
    box.setAttribute('width', w);
    const tx = Math.min(x + 22, 760 - w), ty = y < 40 ? y + 20 : y - 36;
    tip.setAttribute('transform', `translate(${tx} ${ty})`);
    tip.style.opacity = '1';
    if (live) live.textContent = av.dataset.tip;
  };
  const hide = () => { tip.style.opacity = '0'; };
  svg.querySelectorAll('.av').forEach((av) => {
    av.addEventListener('pointerenter', () => show(av));
    av.addEventListener('focus', () => show(av));
    av.addEventListener('click', () => show(av));
    av.addEventListener('pointerleave', hide);
    av.addEventListener('blur', hide);
  });

  // um resumo novo chega de tempos em tempos
  const top = svg.querySelector('.sheet-top');
  const label = svg.querySelector('[data-sheet-label]');
  const bars = [...svg.querySelectorAll('.sheet-top .bar')];
  if (reduced || !top) return;
  let n = 214, timer = 0;
  const next = () => {
    n += 1;
    label.textContent = `RESUMO #${n}`;
    bars.forEach((b) => {
      const h = 18 + Math.round(Math.random() * 40);
      b.setAttribute('y', 142 - h);
      b.setAttribute('height', h);
    });
    top.classList.remove('new');
    void top.getBBox();
    top.classList.add('new');
  };
  onVisible(svg, (v) => { clearInterval(timer); if (v) timer = setInterval(next, 3400); });
}

// ---------- 2. ferramentas que já usa -> s3nna
function hub(reduced) {
  const svg = document.querySelector('[data-hub]');
  if (!svg) return;
  const names = ['planilha', 'google maps', 'whatsapp', 'instagram'];
  const tools = [...svg.querySelectorAll('.tool')];
  const links = [...svg.querySelectorAll('[data-link]')];
  const toolNames = [...svg.querySelectorAll('[data-tool-name]')];
  const label = svg.querySelector('[data-hub-label]');
  const pkt = svg.querySelector('[data-hub-pkt]');
  let active = 0, pauseUntil = 0, timer = 0, raf = 0, t0 = 0, visible = false;
  const select = (i) => {
    active = i;
    tools.forEach((t, k) => t.classList.toggle('on', k === i));
    links.forEach((l, k) => l.classList.toggle('on', k === i));
    toolNames.forEach((t, k) => t.classList.toggle('on', k === i));
    label.textContent = `sincronizando · ${names[i]}`;
    t0 = performance.now();
  };
  tools.forEach((t, i) => {
    const go = () => { pauseUntil = performance.now() + 6000; select(i); };
    t.addEventListener('click', go);
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  select(0);
  if (reduced) { pkt.style.display = 'none'; return; }
  const frame = (now) => {
    raf = 0;
    if (!visible) return;
    const path = links[active];
    const len = path.getTotalLength();
    const p = ((now - t0) % 1100) / 1100;
    const pt = path.getPointAtLength(p * len);
    pkt.setAttribute('cx', pt.x);
    pkt.setAttribute('cy', pt.y);
    raf = requestAnimationFrame(frame);
  };
  onVisible(svg, (v) => {
    visible = v;
    clearInterval(timer);
    if (v) {
      timer = setInterval(() => { if (performance.now() > pauseUntil) select((active + 1) % tools.length); }, 1800);
      if (!raf) raf = requestAnimationFrame(frame);
    }
  });
}

// ---------- 3. comissão de app x canal próprio (gráfico que se arrasta + controles)
function chart(reduced) {
  const card = document.querySelector('[data-calc]');
  if (!card) return;
  const wrap = card.querySelector('[data-chart]');
  const svg = wrap.querySelector('svg');
  const lineA = svg.querySelector('[data-line-a]');
  const lineB = svg.querySelector('[data-line-b]');
  const area = svg.querySelector('[data-area]');
  const cross = svg.querySelector('[data-cross]');
  const dotA = svg.querySelector('[data-dot-a]');
  const dotB = svg.querySelector('[data-dot-b]');
  const tipg = svg.querySelector('[data-tipg]');
  const tipBox = svg.querySelector('[data-tip-box]');
  const tipText = svg.querySelector('[data-tip-text]');
  const end = svg.querySelector('[data-end]');
  const read = wrap.querySelector('[data-chart-read]');
  const inO = card.querySelector('[data-in-orders]');
  const inT = card.querySelector('[data-in-ticket]');
  const outO = card.querySelector('[data-out="orders"]');
  const outT = card.querySelector('[data-out="ticket"]');
  const X0 = 20, X1 = 344, Y0 = 170, Y1 = 22;
  const x = (m) => X0 + (m / 12) * (X1 - X0);
  let C = 0, F = 0, scrubM = 0;
  const y = (v) => Y0 - (v / (12 * C || 1)) * (Y0 - Y1);

  function stairs(per) {
    let d = `M${x(0)} ${y(0)}`;
    for (let m = 1; m <= 12; m++) d += ` H${x(m).toFixed(1)} V${y(m * per).toFixed(1)}`;
    return d;
  }
  function draw() {
    const orders = +inO.value, ticket = +inT.value;
    C = 0.23 * orders * ticket;
    F = 0.02 * orders * ticket;
    outO.textContent = num.format(orders);
    outT.textContent = brl.format(ticket);
    lineA.setAttribute('d', stairs(C));
    lineB.setAttribute('d', stairs(F));
    let back = '';
    for (let m = 12; m >= 1; m--) back += ` V${y((m - 1) * F).toFixed(1)} H${x(m - 1).toFixed(1)}`;
    area.setAttribute('d', `${stairs(C)} V${y(12 * F).toFixed(1)}${back} Z`);
    end.setAttribute('transform', `translate(${x(12)} ${y(12 * C)})`);
    show(scrubM || 12, !!scrubM);
  }
  function show(m, scrubbing) {
    const kept = m * (C - F);
    const label = scrubbing ? `mês ${m} · ficam ${brl.format(kept)}` : `${brl.format(kept)} por ano`;
    tipText.textContent = label;
    const w = Math.ceil(tipText.getComputedTextLength()) + 16;
    tipBox.setAttribute('width', w);
    const px = x(m), py = y(m * C);
    const tx = Math.max(4, Math.min(px - w - 12, 356 - w)), ty = Math.max(0, py - 12);
    tipg.setAttribute('transform', `translate(${scrubbing ? Math.max(4, Math.min(px + 10, 356 - w)) : tx} ${scrubbing ? Math.max(0, py - 30) : ty})`);
    cross.setAttribute('x1', px); cross.setAttribute('x2', px);
    dotA.setAttribute('cx', scrubbing ? px : -10); dotA.setAttribute('cy', py);
    dotB.setAttribute('cx', scrubbing ? px : -10); dotB.setAttribute('cy', y(m * F));
    read.textContent = `Em ${m === 1 ? '1 mês' : `${m} meses`}: ${brl.format(m * C)} de comissão contra ${brl.format(m * F)} de taxa. Ficam ${brl.format(kept)} com você.`;
  }
  const monthAt = (e) => {
    const r = svg.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * 360;
    return Math.max(1, Math.min(12, Math.round(((sx - X0) / (X1 - X0)) * 12)));
  };
  wrap.addEventListener('pointermove', (e) => { scrubM = monthAt(e); wrap.classList.add('scrub'); show(scrubM, true); });
  wrap.addEventListener('pointerdown', (e) => { scrubM = monthAt(e); wrap.classList.add('scrub'); show(scrubM, true); });
  wrap.addEventListener('pointerleave', () => { scrubM = 0; wrap.classList.remove('scrub'); show(12, false); });
  inO.addEventListener('input', draw);
  inT.addEventListener('input', draw);
  draw();

  if (reduced) { wrap.classList.add('in'); return; }
  lineA.setAttribute('pathLength', '1');
  lineA.classList.add('line-draw');
  onVisible(wrap, (v) => { if (v) wrap.classList.add('in'); });
}
