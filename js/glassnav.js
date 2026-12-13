// Navegação de vidro líquido (referência: "Liquid Glass Expandable Sidebar", automateflows).
// Trilho de ícones que abre numa lista agrupada com busca; a pílula de seleção desliza até o item;
// o item ativo acompanha a rolagem. No celular vira uma barra embaixo e a lista abre como gaveta.
export function initNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const body = document.body;
  const toggle = nav.querySelector('.gn-toggle');
  const closeBtn = nav.querySelector('.gn-close');
  const openBtn = document.querySelector('.gn-open');
  const scrim = document.querySelector('.gn-scrim');
  const search = nav.querySelector('.gn-search input');
  const listBody = nav.querySelector('.gn-body');
  const pill = nav.querySelector('.gn-selection');
  const empty = nav.querySelector('.gn-empty');
  const links = [...nav.querySelectorAll('.gn-group a')];
  const spyEls = [...document.querySelectorAll('[data-spy]')];
  const mqPhone = matchMedia('(max-width: 767px)');
  const mqWide = matchMedia('(min-width: 1280px)');
  const lens = createLens();

  let current = null;
  let hover = null;
  let storyOpen = 'pedidos';

  // ---------- abrir / recolher
  function setExpanded(v, byUser) {
    if (mqPhone.matches) v = true;
    nav.dataset.expanded = String(v);
    toggle.setAttribute('aria-expanded', String(v));
    toggle.setAttribute('aria-label', v ? 'Recolher a navegação' : 'Abrir a navegação');
    body.dataset.nav = v && mqWide.matches ? 'expanded' : 'collapsed';
    if (byUser && mqWide.matches) { try { sessionStorage.setItem('s3nna-nav', v ? 'expanded' : 'collapsed'); } catch (e) { /* sem armazenamento */ } }
    requestAnimationFrame(() => placePill());
    setTimeout(() => { placePill(); lens.refresh(); }, 480);
  }
  function initialState() {
    let pref = null;
    try { pref = sessionStorage.getItem('s3nna-nav'); } catch (e) { /* sem armazenamento */ }
    setExpanded(mqWide.matches ? pref !== 'collapsed' : false, false);
  }
  toggle.addEventListener('click', () => setExpanded(nav.dataset.expanded !== 'true', true));
  mqWide.addEventListener('change', initialState);
  mqPhone.addEventListener('change', () => { setOpen(false); initialState(); });

  // fora da tela larga a lista aberta flutua sobre a página: fecha ao clicar fora
  document.addEventListener('pointerdown', (e) => {
    if (mqWide.matches || mqPhone.matches || nav.dataset.expanded !== 'true') return;
    if (!nav.contains(e.target)) setExpanded(false);
  });

  // ---------- gaveta do celular
  function setOpen(v) {
    nav.dataset.open = String(v);
    if (openBtn) openBtn.setAttribute('aria-expanded', String(v));
    if (scrim) scrim.hidden = !v;
    if (v) { setTimeout(() => { closeBtn?.focus({ preventScroll: true }); placePill(); lens.refresh(); }, 60); }
    else if (nav.contains(document.activeElement)) openBtn?.focus({ preventScroll: true });
  }
  openBtn?.addEventListener('click', () => setOpen(true));
  closeBtn?.addEventListener('click', () => setOpen(false));
  scrim?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (nav.dataset.open === 'true') setOpen(false);
    else if (!mqWide.matches && !mqPhone.matches && nav.dataset.expanded === 'true') setExpanded(false);
  });

  nav.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.story) document.dispatchEvent(new CustomEvent('s3nna:story', { detail: a.dataset.story }));
    if (mqPhone.matches) setOpen(false);
    else if (!mqWide.matches && nav.dataset.expanded === 'true') setExpanded(false);
  });

  // ---------- busca
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  search.addEventListener('input', () => {
    const q = norm(search.value);
    let any = false;
    nav.querySelectorAll('.gn-group').forEach((g) => {
      let groupAny = false;
      g.querySelectorAll('li').forEach((li) => {
        const ok = !q || norm(li.textContent).includes(q);
        li.hidden = !ok;
        if (ok) groupAny = true;
      });
      g.hidden = !groupAny;
      if (groupAny) any = true;
    });
    empty.hidden = any;
    hover = null;
    placePill();
  });
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const first = links.find((a) => !a.closest('li').hidden && !a.closest('.gn-group').hidden);
    if (first) { e.preventDefault(); first.click(); location.hash = first.getAttribute('href'); }
  });

  // ---------- pílula de seleção
  function placePill() {
    const t = hover || current;
    if (!t || t.closest('li')?.hidden || t.closest('.gn-group')?.hidden || !t.offsetParent) { pill.style.opacity = '0'; return; }
    pill.style.height = `${t.offsetHeight}px`;
    pill.style.transform = `translateY(${t.offsetTop}px)`;
    pill.style.opacity = '1';
  }
  links.forEach((a) => {
    a.addEventListener('pointerenter', () => { hover = a; placePill(); });
    a.addEventListener('focus', () => { hover = a; placePill(); });
    a.addEventListener('blur', () => { hover = null; placePill(); });
  });
  listBody.addEventListener('pointerleave', () => { hover = null; placePill(); });

  // ---------- item ativo pela rolagem
  const order = ['inicio', 'o-que-fazemos', 'delivery-social', 'crm-com-ia', 'garimpo-de-leads', 'no-ar', 'como-trabalhamos', 'contato']
    .map((id) => document.getElementById(id)).filter(Boolean);
  document.addEventListener('s3nna:story-open', (e) => { storyOpen = e.detail; lastId = null; spy(); });
  let lastId = null;
  function spy() {
    const line = innerHeight * 0.4;
    let id = 'inicio';
    for (const s of order) if (s.getBoundingClientRect().top <= line) id = s.id;
    if (id === 'no-ar') id = storyOpen;
    if (id === lastId) return;
    lastId = id;
    spyEls.forEach((el) => { if (el.dataset.spy === id) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
    current = links.find((a) => a.dataset.spy === id) || null;
    placePill();
  }
  // no celular a barra de vidro sai do caminho quando a pessoa rola para baixo e volta quando rola para cima
  const dock = document.querySelector('.gn-dock');
  let lastY = scrollY;
  const dockMove = () => {
    const y = scrollY;
    if (!dock || !mqPhone.matches) return;
    if (y > lastY + 6 && y > 160) dock.classList.add('away');
    else if (y < lastY - 6) dock.classList.remove('away');
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  dock?.addEventListener('focusin', () => dock.classList.remove('away'));
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; spy(); dockMove(); }); } }, { passive: true });
  addEventListener('resize', () => { placePill(); lens.refresh(); });

  initialState();
  spy();
  if (document.fonts) document.fonts.ready.then(() => { placePill(); lens.refresh(); });
}

// Refração da borda (o "líquido" do vidro): um mapa de deslocamento do tamanho de cada superfície,
// aplicado ao fundo com backdrop-filter. Só o Chromium aceita url() no backdrop-filter; nos outros o vidro
// continua com desfoque e saturação, sem a curva na borda.
function createLens() {
  const brands = navigator.userAgentData?.brands || [];
  const chromium = brands.some((b) => /Chromium|Google Chrome|Microsoft Edge|Opera|Brave/i.test(b.brand));
  if (!chromium || matchMedia('(prefers-reduced-transparency: reduce)').matches) return { refresh() {} };
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('focusable', 'false');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.prepend(defs);
  const items = [...document.querySelectorAll('.gn-surface, .gn-dock-surface')].map((el, i) => {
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
