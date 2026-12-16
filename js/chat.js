// Atendimento com IA: o agente se apresenta numa conversa ao vivo e responde às perguntas que o visitante escolhe.
// É uma demonstração com respostas prontas (o selo "demonstração" fica no topo da conversa): nada é enviado a lugar
// nenhum e não há campo de texto livre fingindo ser uma IA de verdade.
const QA = [
  {
    q: 'O que você faz?',
    a: ['Atendo na hora, 24 horas: qualifico o cliente, tiro dúvidas, conduzo pedidos e agendamentos e chamo de volta quem sumiu.',
      'Tudo fica no seu CRM, e quando é hora de fechar eu chamo alguém da sua equipe.'],
  },
  {
    q: 'E se você não souber?',
    a: ['Eu não invento resposta nem preço.',
      'Se a pergunta sai do que eu sei, passo a conversa para uma pessoa da sua equipe, com o resumo pronto.'],
  },
  {
    q: 'Como você aprende?',
    a: ['A frente de software me treina com o seu material: cardápio ou catálogo, preços, horários e as regras da casa.',
      'Antes de eu atender alguém, você testa a conversa e aprova.'],
  },
  {
    q: 'Onde a estratégia entra?',
    a: ['A frente de estratégia define o que eu ofereço, como eu falo e qual benefício entra em cada conversa.',
      'Ela também cuida das campanhas e dos creators que trazem gente para conversar comigo.'],
  },
  {
    q: 'E o dono, vê o quê?',
    a: ['Tudo. Cada conversa fica no seu CRM.',
      'No fim do dia chega no seu WhatsApp quem falou, o que queria e quem precisa de retorno.'],
  },
];
import { mission } from './journey.js';

const CTA = { label: 'Quero um agente assim', href: '#diagnostico' };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function initChat(reduced) {
  const root = document.querySelector('[data-chat]');
  if (!root) return;
  const log = root.querySelector('[data-chat-log]');
  const quick = root.querySelector('[data-chat-quick]');
  const status = root.querySelector('[data-chat-status]');
  const intro = [...log.querySelectorAll('.msg')];
  const asked = new Set();
  let busy = false;

  const toBottom = () => { log.scrollTop = log.scrollHeight; };

  function bubble(text, who) {
    const li = document.createElement('li');
    li.className = `msg ${who} new`;
    li.textContent = text;
    log.append(li);
    toBottom();
    return li;
  }

  async function botSays(lines) {
    for (const text of lines) {
      if (!reduced) {
        status.textContent = 'digitando…';
        const dots = document.createElement('li');
        dots.className = 'msg bot typing new';
        dots.setAttribute('aria-hidden', 'true');
        dots.innerHTML = '<i></i><i></i><i></i>';
        log.append(dots);
        toBottom();
        await wait(Math.min(1500, 450 + text.length * 14));
        dots.remove();
      }
      bubble(text, 'bot');
      if (!reduced) await wait(260);
    }
    status.textContent = 'online agora';
  }

  function renderChips() {
    quick.textContent = '';
    const left = QA.map((item, i) => ({ ...item, i })).filter((item) => !asked.has(item.i));
    left.forEach((item) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'new';
      b.textContent = item.q;
      b.disabled = busy;
      b.addEventListener('click', () => ask(item.i));
      quick.append(b);
    });
    if (asked.size >= 2 || !left.length) {
      const a = document.createElement('a');
      a.className = 'go new';
      a.href = CTA.href;
      a.textContent = CTA.label;
      quick.append(a);
    }
  }

  async function ask(i) {
    if (busy) return;
    busy = true;
    asked.add(i);
    mission('agente');
    quick.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    bubble(QA[i].q, 'me');
    if (!reduced) await wait(350);
    await botSays(QA[i].a);
    busy = false;
    renderChips();
  }

  if (reduced || !('IntersectionObserver' in window)) { renderChips(); return; }

  // a apresentação toca uma vez, quando a conversa aparece na tela
  intro.forEach((m) => m.classList.add('hold'));
  const io = new IntersectionObserver(async ([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    busy = true;
    for (const m of intro) {
      status.textContent = 'digitando…';
      const dots = document.createElement('li');
      dots.className = 'msg bot typing new';
      dots.setAttribute('aria-hidden', 'true');
      dots.innerHTML = '<i></i><i></i><i></i>';
      log.insertBefore(dots, m);
      toBottom();
      await wait(Math.min(1300, 400 + m.textContent.length * 10));
      dots.remove();
      m.classList.remove('hold');
      m.classList.add('new');
      toBottom();
      await wait(240);
    }
    status.textContent = 'online agora';
    busy = false;
    renderChips();
  }, { threshold: 0.45 });
  io.observe(root);
}
