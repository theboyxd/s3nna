// "Já no ar": cartões com foto que abrem ao passar o mouse (referência: together.ai, seção de clientes).
// O cartão aberto mostra o título; os fechados mostram o número. A navegação de vidro pode abrir um cartão.
export function initStories() {
  const wrap = document.querySelector('[data-stories]');
  if (!wrap) return;
  const cards = [...wrap.querySelectorAll('.story')];
  const canHover = matchMedia('(hover: hover) and (min-width: 768px)');
  const open = (card, announce = true) => {
    cards.forEach((c) => c.classList.toggle('is-open', c === card));
    if (announce) document.dispatchEvent(new CustomEvent('s3nna:story-open', { detail: card.id }));
  };
  cards.forEach((card) => {
    card.addEventListener('pointerenter', () => { if (canHover.matches) open(card); });
    card.addEventListener('focus', () => open(card));
  });
  document.addEventListener('s3nna:story', (e) => {
    const card = document.getElementById(e.detail);
    if (card && cards.includes(card)) open(card);
  });
  // quem chega por um link direto (#cardapio-3d) vê o cartão certo aberto
  const fromHash = cards.find((c) => `#${c.id}` === location.hash);
  if (fromHash) open(fromHash);
}
