// Barra de vidro no topo. O material e a refração da borda vêm da "Liquid Glass Expandable Sidebar"
// (automateflows): a mesma receita de vidro, agora numa barra de site comum, com a pílula de seleção que desliza
// até a seção em que você está. No celular, o botão de menu abre a mesma lista num painel de vidro.
export function initNav() {
  const top = document.querySelector('.top');
  const nav = top?.querySelector('.tn');
  if (!nav) return;
  const pill = nav.querySelector('.tn-pill');
  const links = [...nav.querySelectorAll('.tn-links a')];
  const menuBtn = nav.querySelector('.tn-menu');
  const sheet = document.getElementById('tn-sheet');
  const sections = [...document.querySelectorAll('main > section[data-nav]')];
  const lens = createLens('.tn-links, .tn-sheet-surface');

  function placePill(a) {
    if (!a || !a.offsetParent) { pill.style.opacity = '0'; return; }
    pill.style.width = `${a.offsetWidth}px`;
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
    pill.style.opacity = '1';
  }
  let current = '';
  function spy() {
    top.classList.toggle('scrolled', scrollY > 8);
    const max = document.documentElement.scrollHeight - innerHeight;
    top.style.setProperty('--read', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : '0');
    const line = innerHeight * 0.35;
    let id = 'inicio';
    for (const s of sections) if (s.getBoundingClientRect().top <= line) id = s.dataset.nav;
    if (id === current) return;
    current = id;
    let on = null;
    links.forEach((a) => {
      const hit = a.dataset.spy === id;
      if (hit) { a.setAttribute('aria-current', 'true'); on = a; } else a.removeAttribute('aria-current');
    });
    placePill(on);
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; spy(); });
  }, { passive: true });
  addEventListener('resize', () => { current = ''; spy(); });
  spy();
  if (document.fonts) document.fonts.ready.then(() => { current = ''; spy(); lens.refresh(); });

  // menu do celular
  const use = menuBtn.querySelector('use');
  function setOpen(v) {
    sheet.hidden = !v;
    menuBtn.setAttribute('aria-expanded', String(v));
    menuBtn.setAttribute('aria-label', v ? 'Fechar o menu' : 'Abrir o menu');
    use.setAttribute('href', v ? '#i-close' : '#i-menu');
    if (v) lens.refresh();
  }
  menuBtn.addEventListener('click', () => setOpen(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { setOpen(false); menuBtn.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!sheet.hidden && !e.target.closest('.top')) setOpen(false); });
  matchMedia('(min-width: 960px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });
}

// Refração da borda (o "líquido" do vidro): um mapa de deslocamento do tamanho de cada superfície,
// aplicado ao fundo com backdrop-filter. Só o Chromium aceita url() no backdrop-filter; nos outros o vidro
// continua com desfoque e saturação, sem a curva na borda.
function createLens(selector) {
  const brands = navigator.userAgentData?.brands || [];
  const chromium = brands.some((b) => /Chromium|Google Chrome|Microsoft Edge|Opera|Brave/i.test(b.brand));
  if (!chromium || matchMedia('(prefers-reduced-transparency: reduce)').matches) return { refresh() {} };
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('focusable', 'false');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.prepend(defs);
  const items = [...document.querySelectorAll(selector)].map((el, i) => {
    const f = document.createElementNS(NS, 'filter');
    const id = `gn-lens-${i}`;
    f.setAttribute('id', id);
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    const img = document.createElementNS(NS, 'feImage');
    img.setAttribute('result', 'map');
    img.setAttribute('preserveAspectRatio', 'none');
    const disp = document.createElementNS(NS, 'feDisplacementMap');
    for (const [k, v] of Object.entries({ in: 'SourceGraphic', in2: 'map', scale: 22, xChannelSelector: 'R', yChannelSelector: 'G' })) disp.setAttribute(k, v);
    f.append(img, disp);
    defs.append(f);
    el.style.setProperty('--gn-displacement', `url(#${id})`);
    return { el, f, img, w: 0, h: 0 };
  });
  document.documentElement.classList.add('lens');

  function makeMap(w, h, radius, bevel) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const im = ctx.createImageData(w, h);
    const d = im.data;
    const hx = w / 2, hy = h / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - hx, py = y + 0.5 - hy;
        const qx = Math.abs(px) - (hx - radius), qy = Math.abs(py) - (hy - radius);
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
        const sd = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - radius; // < 0 dentro
        const inside = -sd;
        let dx = 0, dy = 0;
        if (inside >= 0 && inside < bevel) {
          let nx, ny;
          if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = (qx / l) * Math.sign(px); ny = (qy / l) * Math.sign(py); }
          else if (qx > qy) { nx = Math.sign(px); ny = 0; }
          else { nx = 0; ny = Math.sign(py); }
          const k = Math.pow(1 - inside / bevel, 2);
          dx = -nx * k; dy = -ny * k;
        }
        const i = (y * w + x) * 4;
        d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  function refresh() {
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h || (w === it.w && h === it.h)) continue;
      it.w = w; it.h = h;
      const rad = Math.min(parseFloat(getComputedStyle(it.el).borderTopLeftRadius) || 20, w / 2, h / 2);
      it.img.setAttribute('width', w); it.img.setAttribute('height', h);
      it.img.setAttribute('href', makeMap(w, h, rad, 16));
    }
  }
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => refresh()); items.forEach((it) => ro.observe(it.el)); }
  refresh();
  return { refresh };
}
