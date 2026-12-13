// Diagrama da abertura: clientes chegam pelos canais, passam por quatro vazamentos até o caixa,
// e cada app da s3nna tapa um. Toca sozinho; passar o mouse ou tocar num vazamento tapa ele.
const NS = 'http://www.w3.org/2000/svg';

const LEAKS = [
  { lines: ['Mensagem das 23h40', 'sem resposta'], app: 'CRM com IA' },
  { lines: ['23% de comissão', 'em cada pedido'], app: 'Pedidos sem comissão' },
  { lines: ['Seguidor que curte', 'e nunca compra'], app: 'Delivery social' },
  { lines: ['Cliente que nem', 'sabe que você existe'], app: 'Garimpo de leads' },
];
const SOURCES = [
  { icon: 'i-camera', name: 'Instagram' },
  { icon: 'i-chat', name: 'WhatsApp' },
  { icon: 'i-pin', name: 'Google Maps' },
  { icon: 'i-globe', name: 'Site' },
  { icon: 'i-users', name: 'Indicação' },
];

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
}

function layoutWide() {
  return {
    vb: [0, 0, 940, 300],
    dir: 'x',
    src: [[52, 82], [106, 50], [154, 104], [62, 166], [122, 206]],
    start: [212, 140],
    end: [822, 140],
    leaks: [304, 432, 560, 688].map((x) => ({ x, y: 140 })),
    drop: [0, 58],
    label: (l) => ({ x: l.x, y: 236, anchor: 'middle', dy: 15 }),
    app: (l) => ({ x: l.x, y: 110, anchor: 'middle' }),
    box: { x: 822, y: 62, w: 104, h: 156 },
  };
}
function layoutTall() {
  return {
    vb: [0, 0, 340, 672],
    dir: 'y',
    src: [[46, 44], [108, 30], [170, 50], [232, 30], [294, 44]],
    start: [56, 112],
    end: [56, 498],
    leaks: [176, 262, 348, 434].map((y) => ({ x: 56, y })),
    drop: [-30, 34],
    label: (l) => ({ x: 92, y: l.y + 12, anchor: 'start', dy: 15 }),
    app: (l) => ({ x: 92, y: l.y - 8, anchor: 'start' }),
    box: { x: 118, y: 524, w: 104, h: 140 },
  };
}

export function initLeaks(reduced) {
  const host = document.querySelector('[data-leaks]');
  if (!host) return;
  let L = null, svg = null, groups = [], bars = [], countT = null, packets = [], pathLen = 0;
  const plugged = [false, false, false, false];
  let visible = false, raf = 0, last = 0;
  let userUntil = 0, autoT = 0, autoStep = 0, holdUntil = 0;

  function build() {
    const wide = host.clientWidth >= 600;
    const next = wide ? layoutWide() : layoutTall();
    if (L && L.dir === next.dir && svg) return;
    L = next;
    host.textContent = '';
    svg = el('svg', { viewBox: L.vb.join(' '), 'aria-hidden': 'true' }, host);
    svg.classList.add('diagram');
    if (L.dir === 'y') svg.classList.add('tall');
    const g = el('g', {}, svg);

    // canais até o começo do cano
    L.src.forEach(([x, y], i) => {
      const [sx, sy] = L.start;
      const d = L.dir === 'x'
        ? `M${x} ${y} C ${x + 50} ${y}, ${sx - 50} ${sy}, ${sx} ${sy}`
        : `M${x} ${y} C ${x} ${y + 40}, ${sx} ${sy - 40}, ${sx} ${sy}`;
      el('path', { d, class: `flow-l dash${i % 2 ? '' : ' flow-on'}` }, g);
    });
    // cano
    const [sx, sy] = L.start, [ex, ey] = L.end;
    el('path', { d: `M${sx} ${sy} L ${ex} ${ey}`, class: 'lk-pipe' }, g);
    pathLen = L.dir === 'x' ? ex - sx : ey - sy;
    if (L.dir === 'y') el('path', { d: `M${ex} ${ey} C ${ex} ${ey + 40}, ${L.box.x - 40} ${L.box.y + L.box.h / 2}, ${L.box.x} ${L.box.y + L.box.h / 2}`, class: 'lk-pipe' }, g);
    // nós dos canais
    L.src.forEach(([x, y], i) => {
      const s = SOURCES[i];
      const n = el('g', { transform: `translate(${x} ${y})` }, g);
      el('circle', { r: 15, class: 'node' }, n);
      el('use', { href: `#${s.icon}`, x: -8.5, y: -8.5, width: 17, height: 17, class: 'ico' }, n);
      el('circle', { cx: 11, cy: 10, r: 3.4, class: 'presence' }, n);
      el('title', {}, n).textContent = s.name;
    });
    // nó de entrada
    const inN = el('g', { transform: `translate(${sx} ${sy})` }, g);
    el('rect', { x: -14, y: -14, width: 28, height: 28, rx: 4, class: 'node node-strong' }, inN);
    el('use', { href: '#i-users', x: -8, y: -8, width: 16, height: 16, class: 'ico' }, inN);

    // pacotes andando pelo cano
    packets = [];
    const pk = el('g', {}, svg);
    for (let i = 0; i < 12; i++) {
      const c = el('circle', { r: 3, class: 'pkt', cx: -20, cy: -20 }, pk);
      packets.push({ c, p: i / 12, fall: 0, fx: 0, fy: 0, gone: 0 });
    }

    // vazamentos
    groups = LEAKS.map((lk, i) => {
      const pos = L.leaks[i];
      const grp = el('g', { class: 'lk-g', tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': `Vazamento: ${lk.lines.join(' ')}. Tapado pelo app ${lk.app}.` }, svg);
      for (let k = 0; k < 3; k++) {
        const drop = el('circle', { class: 'lk-drop', r: 2.2, cx: pos.x, cy: pos.y }, grp);
        drop.style.setProperty('--dx', `${L.drop[0]}px`);
        drop.style.setProperty('--dy', `${L.drop[1]}px`);
        drop.style.animationDelay = `${k * 0.42 + i * 0.13}s`;
      }
      const node = el('g', { class: 'lk-node', transform: `translate(${pos.x} ${pos.y})` }, grp);
      el('circle', { class: 'lk-ring', r: 15 }, node);
      el('rect', { class: 'lk-box', x: -13, y: -13, width: 26, height: 26, rx: 4 }, node);
      el('path', { class: 'lk-x', d: L.dir === 'x' ? 'M0 -5 V4 M-3.5 1 0 4.5 3.5 1' : 'M5 0 H-4 M-1 -3.5 -4.5 0 -1 3.5' }, node);
      const s3 = el('text', { class: 'lk-s3', 'text-anchor': 'middle', y: 4.2 }, node);
      s3.textContent = 's3';
      const la = L.label(pos);
      const t = el('text', { class: 'lk-label', x: la.x, y: la.y, 'text-anchor': la.anchor }, grp);
      lk.lines.forEach((line, k) => { const sp = el('tspan', { x: la.x, dy: k ? la.dy : 0 }, t); sp.textContent = line; });
      const ap = L.app(pos);
      const at = el('text', { class: 'lk-app', x: ap.x, y: ap.y, 'text-anchor': ap.anchor }, grp);
      at.textContent = lk.app;
      grp.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { userUntil = performance.now() + 8000; set(i, true); } });
      grp.addEventListener('click', () => { userUntil = performance.now() + 8000; set(i, !plugged[i]); });
      grp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); userUntil = performance.now() + 8000; set(i, !plugged[i]); } });
      return { grp, node, pos };
    });

    // caixa
    const b = L.box;
    const box = el('g', { transform: `translate(${b.x} ${b.y})` }, svg);
    el('rect', { x: 8, y: -8, width: b.w, height: b.h, rx: 3, class: 'sheet' }, box);
    el('rect', { x: 0, y: 0, width: b.w, height: b.h, rx: 3, class: 'sheet s1' }, box);
    const tt = el('text', { x: 12, y: 20, class: 'mono-t small' }, box);
    tt.textContent = 'SEU CAIXA';
    bars = [0, 1, 2, 3].map((k) => el('rect', { class: 'lk-bar', x: 14 + k * 20, width: 13, y: b.h - 16, height: 0, rx: 1 }, box));
    countT = el('text', { x: L.dir === 'x' ? b.x + b.w / 2 : 170, y: L.dir === 'x' ? b.y + b.h + 26 : b.y - 10, class: 'lk-count', 'text-anchor': 'middle' }, svg);
    if (L.dir === 'y') countT.setAttribute('y', b.y - 12);
    refresh();
  }

  function set(i, v) {
    if (plugged[i] === v) return;
    plugged[i] = v;
    const { grp, node } = groups[i];
    grp.classList.toggle('plugged', v);
    node.classList.toggle('plugged', v);
    grp.setAttribute('aria-pressed', String(v));
    if (v) { node.classList.remove('plugged'); void node.getBBox(); node.classList.add('plugged'); }
    refresh();
  }
  function refresh() {
    const n = plugged.filter(Boolean).length;
    const b = L.box;
    bars.forEach((r, k) => {
      const h = 18 + k * 8 + (plugged[k] ? 34 + k * 6 : 0);
      r.setAttribute('height', h);
      r.setAttribute('y', b.h - 14 - h);
      r.classList.toggle('on', plugged[k]);
    });
    if (countT) countT.textContent = `${n} de 4 vazamentos tapados`;
    svg?.querySelector('.lk-pipe')?.classList.toggle('live', n === 4);
  }

  // pacotes: alguns caem nos vazamentos abertos
  function tick(now) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const [sx, sy] = L.start;
    for (const k of packets) {
      if (k.fall) {
        k.fall += dt;
        const t = k.fall / 0.9;
        k.c.setAttribute('cx', k.fx + L.drop[0] * t);
        k.c.setAttribute('cy', k.fy + L.drop[1] * t + (L.dir === 'x' ? 20 * t * t : 0));
        k.c.style.opacity = String(Math.max(0, 1 - t));
        if (t >= 1) { k.fall = 0; k.p = 0; k.c.style.opacity = '1'; }
        continue;
      }
      const before = k.p;
      k.p += dt * 0.16;
      for (let i = 0; i < 4; i++) {
        const lp = ((L.dir === 'x' ? L.leaks[i].x - sx : L.leaks[i].y - sy)) / pathLen;
        if (!plugged[i] && before < lp && k.p >= lp && Math.random() < 0.55) {
          k.fall = 0.0001; k.fx = L.dir === 'x' ? L.leaks[i].x : sx; k.fy = L.dir === 'x' ? sy : L.leaks[i].y;
        }
      }
      if (k.p >= 1) k.p -= 1;
      if (!k.fall) {
        k.c.setAttribute('cx', L.dir === 'x' ? sx + k.p * pathLen : sx);
        k.c.setAttribute('cy', L.dir === 'x' ? sy : sy + k.p * pathLen);
      }
    }
    // tocar sozinho
    if (now > userUntil && now > holdUntil) {
      if (now - autoT > 1300) {
        autoT = now;
        const nextI = plugged.indexOf(false);
        if (nextI >= 0) set(nextI, true);
        else if (autoStep++ % 2 === 0) holdUntil = now + 2600;
        else { for (let i = 0; i < 4; i++) set(i, false); holdUntil = now + 1400; }
      }
    }
    raf = requestAnimationFrame(tick);
  }

  build();
  if (reduced) { for (let i = 0; i < 4; i++) set(i, true); packets.forEach((k) => k.c.remove()); return; }
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
  }, { threshold: 0.05 });
  io.observe(host);
  if ('ResizeObserver' in window) new ResizeObserver(() => { const keep = [...plugged]; build(); keep.forEach((v, i) => { plugged[i] = !v; set(i, v); }); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !raf) { last = 0; raf = requestAnimationFrame(tick); } });
}
