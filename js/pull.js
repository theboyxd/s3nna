// Puxar para atualizar com a mão (referência: "Hand Pull Refresh", emiralbayrak038).
// A mão desce do topo, balança enquanto carrega, agarra a tela como um lençol e puxa de volta.
// Aqui a mão usa luva branca de garçom (combina com delivery e com a marca em preto e branco).
const NS = 'http://www.w3.org/2000/svg';

const TILES = [
  { icon: 'i-repost', title: 'Repostar o story', meta: '+10% no pedido', tint: '#e4ebff' },
  { icon: 'i-comment', title: 'Comentar no post', meta: '+50 pontos', tint: '#fde6ee' },
  { icon: 'i-at', title: 'Marcar 2 amigos', meta: 'Frete grátis', tint: '#e2f3e7' },
  { icon: 'i-heart', title: 'Seguir há 3 meses', meta: 'Nível prata', tint: '#fff1d6' },
  { icon: 'i-share', title: 'Compartilhar o cardápio', meta: '+80 pontos', tint: '#ece4ff' },
  { icon: 'i-photo', title: 'Postar foto do lanche', meta: 'Cupom de 15%', tint: '#dcf2f6' },
  { icon: 'i-star', title: 'Avaliar o pedido', meta: '+30 pontos', tint: '#ffe8da' },
  { icon: 'i-gift', title: 'Indicar um amigo', meta: 'R$ 10 para os dois', tint: '#efe8de' },
];
const BANNERS = [
  ['Missões de hoje', '3 novas · até 15%', '340 pts'],
  ['Cupom liberado', '15% para seguidor', '390 pts'],
  ['Novas missões', '2 novas · frete grátis', '470 pts'],
];

function icon(id) { return `<svg aria-hidden="true"><use href="#${id}"/></svg>`; }

function feedHTML(tick, cols) {
  const count = cols === 3 ? 6 : 4;
  const items = TILES.map((_, i) => TILES[(i + tick * 3) % TILES.length]).slice(0, count);
  const [bt, bs, pts] = BANNERS[tick % BANNERS.length];
  return `
    <div class="feed" style="--cols:${cols}">
      <div class="feed-top">
        <div><p class="feed-kicker">${tick === 0 ? 'Puxe para atualizar' : `Atualizado agora · ${tick}×`}</p><p class="feed-h">Hoje</p></div>
        <button type="button" class="feed-refresh" aria-label="Atualizar a tela de exemplo">${icon('i-refresh')}</button>
      </div>
      <div class="chips" aria-hidden="true"><span class="on">Tudo</span><span>Missões</span><span>Cupons</span><span>Cardápio</span></div>
      <div class="banner"><span class="banner-ico">${icon('i-bolt')}</span><div><b>${bt}</b><small>${bs}</small></div><span class="banner-pts">${pts}</span></div>
      <div class="tiles">
        ${items.map((t) => `<div class="tile"><div class="tile-img" style="--tint:${t.tint}">${icon(t.icon)}</div><b>${t.title}</b><small>${t.meta}</small></div>`).join('')}
      </div>
    </div>`;
}

function handSVG(uid) {
  // braço com manga preta, punho branco e luva branca
  return `
  <svg class="hpr-hand" viewBox="0 0 120 400" aria-hidden="true">
    <defs>
      <linearGradient id="hpr-glove-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#cfcfcf"/><stop offset=".34" stop-color="#ffffff"/><stop offset=".72" stop-color="#f1f1f1"/><stop offset="1" stop-color="#c9c9c9"/>
      </linearGradient>
      <radialGradient id="hpr-palm-${uid}" cx="38%" cy="30%" r="80%">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f0f0f0"/><stop offset="1" stop-color="#cdcdcd"/>
      </radialGradient>
      <linearGradient id="hpr-sleeve-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0d0d0d"/><stop offset=".4" stop-color="#2c2c2c"/><stop offset="1" stop-color="#101010"/>
      </linearGradient>
    </defs>
    <rect x="36" y="-60" width="48" height="300" rx="22" fill="url(#hpr-sleeve-${uid})"/>
    <rect x="33" y="226" width="54" height="26" rx="9" fill="url(#hpr-glove-${uid})" stroke="#bdbdbd" stroke-width="1.2"/>
    <g class="hpr-wrist">
      <rect class="hpr-finger" x="22" y="306" width="19" height="62" rx="9.5" fill="url(#hpr-glove-${uid})" stroke="#c2c2c2" stroke-width="1.1" style="--r:-7deg;--d:0s"/>
      <rect class="hpr-finger" x="41" y="306" width="19" height="76" rx="9.5" fill="url(#hpr-glove-${uid})" stroke="#c2c2c2" stroke-width="1.1" style="--r:-2deg;--d:.07s"/>
      <rect class="hpr-finger" x="60" y="306" width="19" height="72" rx="9.5" fill="url(#hpr-glove-${uid})" stroke="#c2c2c2" stroke-width="1.1" style="--r:3deg;--d:.14s"/>
      <rect class="hpr-finger" x="79" y="306" width="19" height="56" rx="9.5" fill="url(#hpr-glove-${uid})" stroke="#c2c2c2" stroke-width="1.1" style="--r:8deg;--d:.21s"/>
      <rect class="hpr-palm" x="19" y="248" width="82" height="90" rx="36" fill="url(#hpr-palm-${uid})" stroke="#c2c2c2" stroke-width="1.1"/>
      <path d="M44 268 Q60 274 76 268" fill="none" stroke="#d4d4d4" stroke-width="2" stroke-linecap="round"/>
      <rect class="hpr-thumb" x="3" y="266" width="25" height="60" rx="12.5" fill="url(#hpr-glove-${uid})" stroke="#c2c2c2" stroke-width="1.1"/>
      <g class="hpr-knuckles" fill="none" stroke="#b9b9b9" stroke-width="2.2" stroke-linecap="round">
        <path d="M40 330q0-9 0-14"/><path d="M60 333q0-10 0-16"/><path d="M80 330q0-9 0-14"/>
      </g>
    </g>
  </svg>`;
}

function creasesSVG(R) {
  // vincos do "lençol" saindo do ponto onde a mão agarra
  let paths = '';
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (i % 2 ? 0.12 : -0.08);
    const r0 = 10 + (i % 3) * 3;
    const r1 = R * (0.5 + ((i * 37) % 45) / 100);
    const bend = (i % 2 ? 1 : -1) * 0.18;
    const cx = Math.cos(a + bend) * (r0 + r1) / 2, cy = Math.sin(a + bend) * (r0 + r1) / 2;
    paths += `<path class="hpr-crease" pathLength="1" style="--d:${(i % 5) * 0.03}s" d="M${(Math.cos(a) * r0).toFixed(1)} ${(Math.sin(a) * r0).toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}"/>`;
  }
  return `<svg class="hpr-creases" width="${2 * R}" height="${2 * R}" viewBox="${-R} ${-R} ${2 * R} ${2 * R}" style="left:${-R}px;top:${-R}px" aria-hidden="true">${paths}<ellipse class="hpr-pinch" rx="16" ry="6"/></svg>`;
}

let uidSeq = 0;

export function initPull(reduced) {
  const hosts = [...document.querySelectorAll('[data-pull]')];
  const pullers = hosts.map((host) => makePuller(host, reduced));
  if (reduced || !pullers.length) return;
  // mostra a mão uma vez quando a seção aparece
  const sec = document.getElementById('delivery-social');
  if (!sec || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    const visibleOnes = pullers.filter((p) => p.host.offsetParent);
    visibleOnes.forEach((p, i) => setTimeout(() => p.refresh(), 900 + i * 650));
  }, { threshold: 0.45 });
  io.observe(sec.querySelector('.devices') || sec);
}

function makePuller(host, reduced) {
  const cols = +host.dataset.cols || 2;
  const big = cols === 3;
  const uid = ++uidSeq;
  let tick = 0;
  host.setAttribute('data-ui', '');
  host.innerHTML = `
    <div class="hpr" data-phase="idle">
      <div class="hpr-shade"></div>
      <div class="hpr-arm"><div class="hpr-swing" style="width:${big ? 84 : 70}px">${handSVG(uid)}</div></div>
      <div class="hpr-origin">${creasesSVG(big ? 260 : 170)}</div>
      <p class="hpr-label" aria-live="polite"></p>
      <div class="hpr-move"><div class="hpr-content">${feedHTML(tick, cols)}</div></div>
    </div>`;
  const root = host.querySelector('.hpr');
  const content = host.querySelector('.hpr-content');
  const label = host.querySelector('.hpr-label');
  const hand = host.querySelector('.hpr-hand');
  hand.style.width = big ? '84px' : '70px';
  hand.style.height = big ? '280px' : '233px';
  const ARM = big ? 120 : 142;   // altura em que a mão fica enquanto carrega (no celular, abaixo do entalhe)
  const MAX = big ? 170 : 178;   // quanto dá para puxar
  let busy = false;

  const setGap = (g) => root.style.setProperty('--gap', `${g}px`);
  const phase = (p) => { root.dataset.phase = p; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function run() {
    busy = true;
    root.dataset.armed = 'false';
    phase('loading');
    label.textContent = 'Atualizando…';
    setGap(ARM);
    await wait(1450);
    phase('grab');
    await wait(420);
    phase('yank');
    setGap(0);
    await wait(470);
    tick += 1;
    content.innerHTML = feedHTML(tick, cols);
    phase('settle');
    label.textContent = '';
    root.style.setProperty('--lean', '0deg');
    await wait(430);
    phase('idle');
    busy = false;
  }
  async function refresh() {
    if (busy) return;
    if (reduced) { tick += 1; content.innerHTML = feedHTML(tick, cols); return; }
    run();
  }

  // botão de atualizar dentro da tela (delegado: o conteúdo é trocado a cada atualização)
  host.addEventListener('click', (e) => { if (e.target.closest('.feed-refresh')) refresh(); });

  if (reduced) return { host, refresh };

  // arrastar com o mouse
  let startY = 0, startX = 0, dragging = false, gap = 0;
  const rubber = (dy) => Math.min(MAX, dy * 0.75);
  const move = (cx, cy) => {
    const dy = cy - startY;
    gap = dy > 0 ? rubber(dy) : 0;
    setGap(gap);
    root.style.setProperty('--lean', `${Math.max(-12, Math.min(12, (cx - startX) / 6))}deg`);
    root.dataset.armed = String(gap > ARM * 0.75);
    label.textContent = gap > ARM * 0.75 ? 'Solte para atualizar' : '';
  };
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (gap > ARM * 0.75) run();
    else { phase('idle'); root.dataset.armed = 'false'; setGap(0); label.textContent = ''; root.style.setProperty('--lean', '0deg'); }
  };
  host.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || busy || e.button !== 0 || e.target.closest('button')) return;
    dragging = true; startY = e.clientY; startX = e.clientX; gap = 0;
    phase('pull');
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove', (e) => { if (dragging && e.pointerType === 'mouse') move(e.clientX, e.clientY); });
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);

  // arrastar com o dedo: só segura o gesto quando é para baixo; para cima a página rola normal
  let touchId = null;
  host.addEventListener('touchstart', (e) => {
    if (busy || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchId = t.identifier; startY = t.clientY; startX = t.clientX; gap = 0;
  }, { passive: true });
  host.addEventListener('touchmove', (e) => {
    if (touchId === null || busy) return;
    const t = [...e.changedTouches].find((k) => k.identifier === touchId);
    if (!t) return;
    const dy = t.clientY - startY;
    if (!dragging) {
      if (dy > 6 && Math.abs(dy) > Math.abs(t.clientX - startX)) { dragging = true; phase('pull'); }
      else if (dy < -6) { touchId = null; return; }
      else return;
    }
    if (e.cancelable) e.preventDefault();
    move(t.clientX, t.clientY);
  }, { passive: false });
  host.addEventListener('touchend', () => { touchId = null; release(); });
  host.addEventListener('touchcancel', () => { touchId = null; release(); });

  return { host, refresh };
}
