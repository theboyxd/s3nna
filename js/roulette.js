// Gamificação que dá para testar: a roleta gira de verdade e para num benefício de exemplo.
// É demonstração (a página diz isso embaixo da roleta): nenhum prêmio é real e nada é guardado.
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

export function initRoulette(reduced) {
  const root = document.querySelector('[data-wheel]');
  if (!root) return;
  const rot = root.querySelector('[data-wheel-rot]');
  const btn = root.querySelector('[data-spin]');
  const out = document.querySelector('[data-wheel-out]');
  const cta = document.querySelector('[data-wheel-cta]');
  const labels = [...rot.querySelectorAll('.w-t')].map((t) => t.textContent);
  const n = labels.length;
  const slice = 360 / n;
  let angle = 0;
  let spinning = false;

  btn.addEventListener('click', () => {
    if (spinning) return;
    spinning = true;
    btn.disabled = true;
    const i = Math.floor(Math.random() * n);
    // o centro da fatia i fica embaixo do ponteiro (no topo); várias voltas antes de parar
    const target = 360 - (i * slice + slice / 2) + (Math.random() - 0.5) * slice * 0.6;
    const base = angle - (angle % 360);
    angle = base + 360 * (reduced ? 1 : 6) + target;
    rot.style.transform = `rotate(${angle}deg)`;
    out.textContent = 'Girando…';
    const done = () => {
      spinning = false;
      btn.disabled = false;
      btn.textContent = 'De novo';
      const prize = labels[i];
      out.innerHTML = '';
      const b = document.createElement('b');
      b.textContent = `Benefício desbloqueado: ${prize}.`;
      const s = document.createElement('span');
      s.textContent = ` No seu negócio, isso ${USE[prize] || 'vira um motivo para o cliente voltar.'}`;
      out.append(b, s);
      if (cta) cta.hidden = false;
    };
    if (reduced) done();
    else setTimeout(done, 4500);
  });
}
