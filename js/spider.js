// Garimpo de leads: uma aranha procedural anda sobre uma página de resultados do Maps (dados de exemplo),
// acende as palavras onde pisa e, quando pisa numa empresa que passa no filtro, ela entra na lista.
// Referência: "Spider Crawler" (Jainil): página de texto escuro, aranha de traço claro com juntas rosadas,
// palavras que acendem e blocos de "glitch". Aqui a aranha é desenhada em canvas 2D (sem three.js) para pesar pouco.
const LISTINGS = [
  // nome, categoria, nota, avaliações, endereço, telefone, tem site
  ['Barbearia Navalha de Ouro', 'Barbearia', 4.8, 412, 'Rua das Acácias, 1180', '(51) 90000-0112', false],
  ['Clínica Sorriso Pleno', 'Dentista', 4.9, 521, 'Rua do Comércio, 77', '(51) 90000-0163', true],
  ['Pet Shop Amigo Fiel', 'Pet shop', 4.7, 268, 'Av. Central, 2950', '(51) 90000-0147', false],
  ['Estúdio Pilates Leve', 'Pilates', 4.9, 97, 'Rua dos Ipês, 56', '(51) 90000-0139', false],
  ['Padaria Nova Aurora', 'Padaria', 4.6, 189, 'Rua XV de Novembro, 340', '(51) 90000-0128', false],
  ['Hamburgueria Brasa Viva', 'Hamburgueria', 4.7, 634, 'Rua do Porto, 410', '(51) 90000-0151', true],
  ['Auto Center Zona Sul', 'Oficina mecânica', 4.5, 143, 'Av. das Indústrias, 1201', '(51) 90000-0175', false],
  ['Ótica Visão Clara', 'Ótica', 4.4, 211, 'Av. Brasil, 1500', '(51) 90000-0194', false],
  ['Salão Bela Raiz', 'Salão de beleza', 4.8, 302, 'Rua Primavera, 88', '(51) 90000-0186', false],
  ['Academia Força Total', 'Academia', 4.6, 377, 'Av. Getúlio Vargas, 2200', '(51) 90000-0172', true],
  ['Floricultura Jardim Secreto', 'Floricultura', 4.9, 158, 'Rua das Hortênsias, 23', '(51) 90000-0108', false],
  ['Lavanderia Bolha Azul', 'Lavanderia', 4.7, 121, 'Rua Sete de Setembro, 812', '(51) 90000-0115', false],
  ['Pizzaria Forno de Pedra', 'Pizzaria', 4.5, 488, 'Rua da Paz, 19', '(51) 90000-0137', false],
  ['Imobiliária Casa Certa', 'Imobiliária', 4.3, 88, 'Av. Paraná, 3100', '(51) 90000-0179', true],
  ['Doceria Vó Lurdes', 'Doceria', 4.9, 276, 'Rua das Palmeiras, 14', '(51) 90000-0161', false],
  ['Chaveiro 24 Horas Centro', 'Chaveiro', 4.8, 109, 'Rua Tiradentes, 600', '(51) 90000-0143', false],
  ['Tattoo Studio Traço Fino', 'Tatuagem', 4.9, 233, 'Rua São João, 905', '(51) 90000-0183', false],
  ['Vidraçaria Cristal', 'Vidraçaria', 4.6, 134, 'Rua Marechal Deodoro, 260', '(51) 90000-0120', false],
];
const qualifies = (l) => l[2] >= 4.5 && l[3] >= 100 && !l[6];
const nota = (v) => v.toFixed(1).replace('.', ',');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const words = (text, cls) => `<span class="${cls}">${text.split(' ').map((t) => `<span class="w">${esc(t)}</span>`).join(' ')}</span>`;
const GLITCH = [
  { bg: '#22c55e', fg: '#03150a' },
  { bg: '#2563eb', fg: '#ffffff' },
  { bg: null, fg: '#fb923c' },
];

export function initSpider(reduced) {
  const root = document.querySelector('[data-spider]');
  if (!root) return;
  const stage = root.querySelector('.crawl-stage');
  const page = root.querySelector('[data-crawl-page]');
  const fxC = root.querySelector('.crawl-fx');
  const glC = root.querySelector('.crawl-gl');
  const cursorEl = root.querySelector('.crawl-cursor');
  const hint = root.querySelector('[data-crawl-hint]');
  const list = root.querySelector('[data-lead-list]');
  const count = root.querySelector('[data-lead-count]');
  const fx = fxC.getContext('2d');
  const gl = glC.getContext('2d');

  page.innerHTML = LISTINGS.map((l, i) => `
    <div class="lst" data-i="${i}">
      ${words(l[0], 'nm')}
      ${words(l[1], 'cat')} · ${words(`nota ${nota(l[2])} · ${l[3]} avaliações`, 'rt')}<br>
      ${words(l[4], 'ad')}<br>
      ${words(l[5], 'ph')} · ${words(l[6] ? 'tem site' : 'sem site', l[6] ? 'st' : 'st no')}
    </div>`).join('');

  const touch = matchMedia('(hover: none)').matches;
  if (hint) hint.textContent = touch ? 'Toque na lista para guiar a aranha' : 'Passe o mouse para guiar a aranha';

  // ---------- medidas
  let W = 0, H = 0, dpr = 1, s = 1;
  let wordsR = [], blocks = [], grid = new Map();
  const CELL = 32;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [fxC, glC]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    s = W < 560 ? 0.78 : 1;
    wordsR = []; grid = new Map(); blocks = [];
    page.querySelectorAll('.lst').forEach((lst) => {
      const b = lst.getBoundingClientRect();
      const bx = b.left - r.left, by = b.top - r.top;
      if (bx > W - 40 || by > H - 30) return;
      blocks.push({ i: +lst.dataset.i, x: bx, y: by, w: b.width, h: Math.min(b.height, H - by) });
    });
    page.querySelectorAll('.w').forEach((el) => {
      const b = el.getBoundingClientRect();
      const x = b.left - r.left, y = b.top - r.top;
      if (!b.width || x > W || y > H) return;
      const cs = getComputedStyle(el);
      const w = { el, x, y, w: b.width, h: b.height, li: +el.closest('.lst').dataset.i, text: el.textContent, size: parseFloat(cs.fontSize) || 12, family: cs.fontFamily };
      wordsR.push(w);
      for (let gx = Math.floor(x / CELL); gx <= Math.floor((x + w.w) / CELL); gx++) {
        for (let gy = Math.floor(y / CELL); gy <= Math.floor((y + w.h) / CELL); gy++) {
          const k = `${gx},${gy}`;
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(w);
        }
      }
    });
  }
  function wordAt(x, y) {
    const cand = grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) || [];
    let best = null, bd = 9;
    for (const w of cand) {
      const dx = Math.max(w.x - x, 0, x - (w.x + w.w));
      const dy = Math.max(w.y - y, 0, y - (w.y + w.h));
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = w; }
    }
    return best;
  }

  // ---------- aranha
  const HIP = [35, 70, 105, 140].map((d) => (d * Math.PI) / 180);
  const REST = [36, 76, 112, 150].map((d) => (d * Math.PI) / 180);
  const REACH = [64, 66, 62, 66];
  const S = { x: 0, y: 0, a: -Math.PI / 4, vx: 0, vy: 0, legs: [] };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) S.legs.push({ side, i, group: (i + (side > 0 ? 1 : 0)) % 2, foot: { x: 0, y: 0 }, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, t: 1 });
  }
  const dir = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
  function hipOf(l) { const d = dir(S.a + l.side * HIP[l.i]); return { x: S.x + d.x * 7 * s, y: S.y + d.y * 7 * s }; }
  function restOf(l, lead = 0.1) { const d = dir(S.a + l.side * REST[l.i]); return { x: S.x + d.x * REACH[l.i] * s + S.vx * lead, y: S.y + d.y * REACH[l.i] * s + S.vy * lead }; }
  function placeAll() { S.legs.forEach((l) => { const r = restOf(l, 0); l.foot = { ...r }; l.t = 1; }); }

  const cursor = { x: 0, y: 0 };
  const way = { x: 0, y: 0, dwellUntil: 0, picked: false };
  let userUntil = 0;
  const captured = new Set();
  const effects = [];
  let resetAt = 0;

  function plant(l, now) {
    const w = wordAt(l.foot.x, l.foot.y);
    if (!w) return;
    w.el.classList.add('lit');
    clearTimeout(w.timer);
    w.timer = setTimeout(() => w.el.classList.remove('lit'), 900);
    effects.push({ k: 'box', x: w.x - 2, y: w.y - 1, w: w.w + 4, h: w.h + 2, t0: now, life: 700 });
    if (Math.random() < 0.16) effects.push({ k: 'glitch', word: w, c: GLITCH[(Math.random() * GLITCH.length) | 0], t0: now, life: 640 });
    const L = LISTINGS[w.li];
    if (qualifies(L) && !captured.has(w.li)) capture(w.li, now);
  }
  function capture(i, now) {
    captured.add(i);
    const b = blocks.find((k) => k.i === i);
    if (b) effects.push({ k: 'cap', x: b.x - 6, y: b.y - 5, w: b.w + 12, h: b.h + 8, t0: now, life: 1700 });
    const L = LISTINGS[i];
    const row = document.createElement('li');
    row.className = 'lead-row new';
    row.innerHTML = `<b>${esc(L[0])}</b><span>nota ${nota(L[2])} · ${L[3]} avaliações · sem site</span><em>${esc(L[5])}</em>`;
    list.prepend(row);
    while (list.children.length > 8) list.lastElementChild.remove();
    count.textContent = `${captured.size} ${captured.size === 1 ? 'achado' : 'achados'}`;
    const total = blocks.filter((k) => qualifies(LISTINGS[k.i])).length;
    if (captured.size >= total) resetAt = now + 7000;
  }
  function resetLeads() {
    captured.clear();
    list.textContent = '';
    count.textContent = '0 achados';
    resetAt = 0;
  }

  function pickWaypoint() {
    const open = blocks.filter((k) => qualifies(LISTINGS[k.i]) && !captured.has(k.i));
    const pool = open.length && Math.random() < 0.8 ? open : blocks;
    const b = pool[(Math.random() * pool.length) | 0];
    if (!b) return;
    way.x = Math.max(40, Math.min(W - 40, b.x + b.w * (0.3 + Math.random() * 0.4)));
    way.y = Math.max(40, Math.min(H - 40, b.y + b.h * 0.5 + (Math.random() - 0.5) * 20));
    way.dwellUntil = 0;
    way.picked = true;
  }

  // ---------- desenho
  function drawSpider(now) {
    gl.setTransform(dpr, 0, 0, dpr, 0, 0);
    gl.clearRect(0, 0, W, H);
    const d = dir(S.a);
    // sombra
    gl.save();
    gl.translate(S.x - d.x * 8 * s + 5, S.y - d.y * 8 * s + 9);
    gl.rotate(S.a);
    gl.fillStyle = 'rgba(0,0,0,.5)';
    gl.beginPath(); gl.ellipse(0, 0, 30 * s, 17 * s, 0, 0, Math.PI * 2); gl.fill();
    gl.restore();
    // pernas
    const a = 34 * s, b = 40 * s;
    for (const l of S.legs) {
      const h = hipOf(l);
      const f = l.foot;
      const dx = f.x - h.x, dy = f.y - h.y;
      const dd = Math.hypot(dx, dy) || 1;
      const lift = l.t < 1 ? Math.sin(Math.PI * l.t) : 0;
      const reach = Math.min(dd * (1 - lift * 0.12), a + b - 0.5);
      const th = Math.atan2(dy, dx);
      const cosA = Math.max(-1, Math.min(1, (a * a + reach * reach - b * b) / (2 * a * reach)));
      const al = Math.acos(cosA);
      const k1 = { x: h.x + Math.cos(th + al) * a, y: h.y + Math.sin(th + al) * a };
      const k2 = { x: h.x + Math.cos(th - al) * a, y: h.y + Math.sin(th - al) * a };
      const k = Math.hypot(k1.x - S.x, k1.y - S.y) > Math.hypot(k2.x - S.x, k2.y - S.y) ? k1 : k2;
      const fx2 = h.x + Math.cos(th) * reach, fy2 = h.y + Math.sin(th) * reach;
      gl.strokeStyle = lift ? 'rgba(255,255,255,.98)' : 'rgba(226,233,247,.88)';
      gl.lineCap = 'round';
      gl.lineWidth = 1.7 * s;
      gl.beginPath(); gl.moveTo(h.x, h.y); gl.lineTo(k.x, k.y); gl.stroke();
      gl.lineWidth = 1.2 * s;
      gl.beginPath(); gl.moveTo(k.x, k.y); gl.lineTo(fx2, fy2); gl.stroke();
      gl.save();
      gl.shadowColor = '#ff4d8d'; gl.shadowBlur = 8;
      gl.fillStyle = '#ff5b96';
      gl.beginPath(); gl.arc(k.x, k.y, 2.5 * s, 0, Math.PI * 2); gl.fill();
      gl.fillStyle = '#ff8fb5';
      gl.beginPath(); gl.arc(fx2, fy2, (1.7 + lift * 1.3) * s, 0, Math.PI * 2); gl.fill();
      gl.restore();
    }
    // abdome
    gl.save();
    gl.translate(S.x - d.x * 21 * s, S.y - d.y * 21 * s);
    gl.rotate(S.a);
    gl.fillStyle = '#0a0d15';
    gl.strokeStyle = 'rgba(232,238,250,.92)';
    gl.lineWidth = 1.3;
    gl.beginPath(); gl.ellipse(0, 0, 17 * s, 12 * s, 0, 0, Math.PI * 2); gl.fill(); gl.stroke();
    gl.strokeStyle = 'rgba(232,238,250,.35)';
    gl.lineWidth = 1;
    for (let i = -1; i <= 1; i++) { gl.beginPath(); gl.moveTo(-9 * s, i * 5 * s); gl.quadraticCurveTo(0, i * 5 * s - 4 * s, 9 * s, i * 5 * s); gl.stroke(); }
    gl.restore();
    // cefalotórax
    gl.save();
    gl.translate(S.x, S.y);
    gl.rotate(S.a);
    gl.fillStyle = '#0a0d15';
    gl.strokeStyle = 'rgba(232,238,250,.95)';
    gl.lineWidth = 1.3;
    gl.beginPath(); gl.ellipse(0, 0, 10.5 * s, 9 * s, 0, 0, Math.PI * 2); gl.fill(); gl.stroke();
    gl.strokeStyle = 'rgba(232,238,250,.8)';
    gl.beginPath(); gl.moveTo(9 * s, -3 * s); gl.lineTo(15 * s, -5 * s); gl.moveTo(9 * s, 3 * s); gl.lineTo(15 * s, 5 * s); gl.stroke();
    gl.fillStyle = '#ff5b96';
    gl.shadowColor = '#ff4d8d'; gl.shadowBlur = 6;
    gl.beginPath(); gl.arc(6 * s, -2.6 * s, 1.5 * s, 0, Math.PI * 2); gl.arc(6 * s, 2.6 * s, 1.5 * s, 0, Math.PI * 2); gl.fill();
    gl.restore();
    void now;
  }
  function drawFx(now) {
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.clearRect(0, 0, W, H);
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      const t = (now - e.t0) / e.life;
      if (t >= 1) { effects.splice(i, 1); continue; }
      const al = 1 - t;
      if (e.k === 'box') {
        fx.strokeStyle = `rgba(103,196,240,${0.85 * al})`;
        fx.lineWidth = 1;
        fx.strokeRect(e.x + 0.5, e.y + 0.5, e.w, e.h);
      } else if (e.k === 'glitch') {
        const w = e.word;
        const sc = 1.22;
        const bw = w.w * sc + 8, bh = w.h * sc + 2;
        const bx = w.x - (bw - w.w) / 2, by = w.y - (bh - w.h) / 2;
        const jit = t < 0.5 ? (Math.random() - 0.5) * 6 : 0;
        fx.globalAlpha = al;
        if (e.c.bg) { fx.fillStyle = e.c.bg; fx.fillRect(bx + jit, by, bw, bh); }
        fx.fillStyle = e.c.fg;
        fx.font = `700 ${(w.size * sc).toFixed(1)}px ${w.family}`;
        fx.textBaseline = 'middle';
        fx.fillText(w.text, bx + 4 + jit * 0.5, by + bh / 2 + 0.5);
        fx.globalAlpha = 1;
      } else if (e.k === 'cap') {
        const c = `rgba(103,232,249,${al})`;
        fx.strokeStyle = c;
        fx.lineWidth = 1.5;
        const L = 10;
        const { x, y, w, h } = e;
        fx.beginPath();
        fx.moveTo(x, y + L); fx.lineTo(x, y); fx.lineTo(x + L, y);
        fx.moveTo(x + w - L, y); fx.lineTo(x + w, y); fx.lineTo(x + w, y + L);
        fx.moveTo(x, y + h - L); fx.lineTo(x, y + h); fx.lineTo(x + L, y + h);
        fx.moveTo(x + w - L, y + h); fx.lineTo(x + w, y + h); fx.lineTo(x + w, y + h - L);
        fx.stroke();
        fx.fillStyle = `rgba(103,232,249,${0.07 * al})`;
        fx.fillRect(x, y, w, h);
        fx.font = '500 10.5px "JetBrains Mono", monospace';
        const label = '+ lead capturado';
        const tw = fx.measureText(label).width + 12;
        fx.fillStyle = `rgba(103,232,249,${al})`;
        fx.fillRect(x + w - tw, y - 17, tw, 16);
        fx.fillStyle = `rgba(4,18,24,${al})`;
        fx.textBaseline = 'middle';
        fx.fillText(label, x + w - tw + 6, y - 8.5);
      }
    }
  }
  function drawCursor() { cursorEl.style.transform = `translate3d(${cursor.x - 3}px, ${cursor.y - 2}px, 0)`; }

  // ---------- movimento
  function update(dt, now) {
    if (now > userUntil) {
      if (!way.picked) pickWaypoint();
      const k = 1 - Math.exp(-dt * 2.1);
      cursor.x += (way.x - cursor.x) * k;
      cursor.y += (way.y - cursor.y) * k;
      const near = Math.hypot(S.x - cursor.x, S.y - cursor.y) < 46 * s && Math.hypot(way.x - cursor.x, way.y - cursor.y) < 6;
      if (near && !way.dwellUntil) way.dwellUntil = now + 900;
      if (way.dwellUntil && now > way.dwellUntil) way.picked = false;
    }
    const dx = cursor.x - S.x, dy = cursor.y - S.y;
    const dist = Math.hypot(dx, dy) || 1;
    const stop = 30 * s;
    const speed = dist > stop ? Math.min(165 * s, (dist - stop) * 2.4) : 0;
    const k = 1 - Math.exp(-dt * 6);
    S.vx += ((dx / dist) * speed - S.vx) * k;
    S.vy += ((dy / dist) * speed - S.vy) * k;
    S.x = Math.max(26, Math.min(W - 26, S.x + S.vx * dt));
    S.y = Math.max(26, Math.min(H - 26, S.y + S.vy * dt));
    const sp = Math.hypot(S.vx, S.vy);
    if (sp > 10) {
      const want = Math.atan2(S.vy, S.vx);
      let da = want - S.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      S.a += da * (1 - Math.exp(-dt * 6));
    }
    // passos: dois grupos alternados (quatro pernas de cada vez)
    let stepping = null;
    for (const l of S.legs) {
      if (l.t < 1) {
        l.t = Math.min(1, l.t + dt / 0.15);
        const e = l.t < 0.5 ? 2 * l.t * l.t : 1 - Math.pow(-2 * l.t + 2, 2) / 2;
        l.foot.x = l.from.x + (l.to.x - l.from.x) * e;
        l.foot.y = l.from.y + (l.to.y - l.from.y) * e;
        if (l.t >= 1) plant(l, now);
        else stepping = l.group;
      }
    }
    const thr = (sp > 12 ? 24 : 9) * s;
    let urgent = null, ud = 0;
    for (const l of S.legs) {
      if (l.t < 1) continue;
      const r = restOf(l);
      const d2 = Math.hypot(l.foot.x - r.x, l.foot.y - r.y);
      if (d2 > thr && d2 > ud) { ud = d2; urgent = l; }
    }
    if (urgent) {
      const g = stepping ?? urgent.group;
      if (stepping === null || stepping === g) {
        for (const l of S.legs) {
          if (l.group !== g || l.t < 1) continue;
          const r = restOf(l, 0.16);
          if (Math.hypot(l.foot.x - r.x, l.foot.y - r.y) > thr * 0.6) { l.from = { ...l.foot }; l.to = r; l.t = 0; }
        }
      }
    }
    if (resetAt && now > resetAt) resetLeads();
  }

  // ---------- entrada do usuário
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    cursor.x = e.clientX - r.left; cursor.y = e.clientY - r.top;
    userUntil = performance.now() + 3200;
    way.picked = false;
    if (hint) hint.style.opacity = '0';
  });
  stage.addEventListener('pointerdown', (e) => {
    const r = stage.getBoundingClientRect();
    cursor.x = e.clientX - r.left; cursor.y = e.clientY - r.top;
    userUntil = performance.now() + (e.pointerType === 'mouse' ? 3200 : 5000);
    way.picked = false;
    if (hint) hint.style.opacity = '0';
  });

  // ---------- começo
  function start() {
    measure();
    S.x = W * 0.5; S.y = H * 0.55; S.a = -2.4;
    cursor.x = W * 0.45; cursor.y = H * 0.4;
    // a primeira parada é uma empresa que passa no filtro, para a lista começar a encher logo
    const first = blocks.find((k) => qualifies(LISTINGS[k.i]));
    if (first) { way.x = first.x + first.w * 0.45; way.y = first.y + first.h * 0.5; way.picked = true; way.dwellUntil = 0; }
    placeAll();
    list.textContent = '';
    count.textContent = '0 achados';
  }
  const ready = document.fonts ? document.fonts.ready : Promise.resolve();
  ready.then(() => {
    start();
    if (reduced) {
      cursorEl.style.display = 'none';
      if (hint) hint.style.display = 'none';
      const qs = blocks.filter((b) => qualifies(LISTINGS[b.i])).slice(0, 3);
      qs.forEach((b) => capture(b.i, 0));
      effects.length = 0;
      S.x = W * 0.5; S.y = H * 0.5; placeAll();
      drawSpider(0); drawFx(0);
      return;
    }
    let visible = false, raf = 0, last = 0;
    const loop = (now) => {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = Math.min(0.045, (now - (last || now)) / 1000);
      last = now;
      update(dt, now);
      drawFx(now);
      drawSpider(now);
      drawCursor();
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }, { threshold: 0.05 }).observe(stage);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); });
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { const ox = S.x / (W || 1), oy = S.y / (H || 1); measure(); S.x = ox * W; S.y = oy * H; placeAll(); way.picked = false; }, 150); };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
    else addEventListener('resize', onResize);
    setTimeout(() => { if (hint) hint.style.opacity = '0'; }, 9000);
  });
}
