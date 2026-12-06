let arvore = null;
let atual = null;
let paiAtual = null;   // nó pai do nó atual (para inserir o aprendizado no lugar certo)
let ladoAtual = null;  // 'sim' ou 'nao': galho usado para chegar ao nó atual

function salvarArvore() {
  localStorage.setItem('guru_arvore', JSON.stringify(arvore));
}

function carregarArvore() {
  const salva = localStorage.getItem('guru_arvore');
  if (salva) {
    try {
      const dados = JSON.parse(salva);
      // Só aceita se parecer uma árvore válida (folha ou nó de pergunta).
      if (dados && typeof dados === 'object' && (dados.resposta || dados.pergunta)) {
        arvore = dados;
        return;
      }
    } catch (e) {
      // Dados corrompidos no localStorage: ignora e recria a árvore inicial abaixo.
    }
  }
  // Primeira pergunta inicial
  arvore = {
    pergunta: "Seu personagem é real?",
    sim: { resposta: "Pelé" },
    nao: { resposta: "Homem-Aranha" }
  };
  salvarArvore();
}

// Começa o jogo a partir da raiz da árvore.
function iniciar() {
  if (!arvore) carregarArvore();
  atual = arvore;
  paiAtual = null;
  ladoAtual = null;
  document.getElementById('aprendizado').hidden = true;
  document.getElementById('mensagem').textContent = '';
  mostrarNoAtual();
}

// Exibe o nó atual: pergunta com botões Sim/Não, ou palpite com confirmação.
function mostrarNoAtual() {
  const perguntaEl = document.getElementById('pergunta');
  const botoesEl = document.getElementById('botoes');
  botoesEl.innerHTML = '';

  if (atual.pergunta) {
    perguntaEl.textContent = atual.pergunta;
    botoesEl.appendChild(criarBotao('Sim', function () { responder(true); }));
    botoesEl.appendChild(criarBotao('Não', function () { responder(false); }));
  } else {
    perguntaEl.textContent = 'Você pensou em ' + atual.resposta + '?';
    botoesEl.appendChild(criarBotao('Sim, acertou!', acertou));
    botoesEl.appendChild(criarBotao('Não, errou!', errou));
  }
}

function criarBotao(texto, aoClicar) {
  const botao = document.createElement('button');
  botao.textContent = texto;
  botao.addEventListener('click', aoClicar);
  return botao;
}

// Segue o galho correspondente à resposta do jogador.
function responder(sim) {
  paiAtual = atual;
  ladoAtual = sim ? 'sim' : 'nao';
  atual = atual[ladoAtual];
  mostrarNoAtual();
}

// O Guru acertou o palpite.
function acertou() {
  const botoesEl = document.getElementById('botoes');
  botoesEl.innerHTML = '';
  document.getElementById('pergunta').textContent = 'Acertei! Eu sabia!';
  document.getElementById('mensagem').textContent = 'O Guru adivinhou seu personagem. Quer jogar de novo?';
  botoesEl.appendChild(criarBotao('Jogar novamente', iniciar));
}

// O Guru errou: mostra o formulário para aprender com o jogador.
function errou() {
  document.getElementById('pergunta').textContent = 'Que pena, errei! Me ensina?';
  document.getElementById('botoes').innerHTML = '';
  document.getElementById('texto-aprendizado').textContent =
    'Em quem você pensou? E qual pergunta diferencia esse personagem de ' + atual.resposta + '?';
  document.getElementById('aprendizado').hidden = false;
  document.getElementById('novo-personagem').value = '';
  document.getElementById('nova-pergunta').value = '';
  document.getElementById('novo-personagem').focus();
}

// Insere o novo personagem na árvore e salva no localStorage.
// A pergunta informada deve ter resposta "Sim" para o personagem correto.
function aprender() {
  const personagem = document.getElementById('novo-personagem').value.trim();
  const pergunta = document.getElementById('nova-pergunta').value.trim();

  if (!personagem || !pergunta) {
    document.getElementById('mensagem').textContent = 'Preencha o personagem e a pergunta para eu aprender.';
    return;
  }

  const palpiteErrado = atual.resposta;
  const novoNo = {
    pergunta: pergunta,
    sim: { resposta: personagem },
    nao: { resposta: palpiteErrado }
  };

  if (paiAtual) {
    paiAtual[ladoAtual] = novoNo;
  } else {
    arvore = novoNo;
  }
  salvarArvore();

  document.getElementById('aprendizado').hidden = true;
  document.getElementById('pergunta').textContent = 'Aprendi! Na próxima vez eu acerto.';
  document.getElementById('mensagem').textContent =
    'Agora eu já sei diferenciar ' + personagem + ' de ' + palpiteErrado + '.';
  const botoesEl = document.getElementById('botoes');
  botoesEl.innerHTML = '';
  botoesEl.appendChild(criarBotao('Jogar novamente', iniciar));
}

// Carrega a árvore salva (ou cria a inicial) ao abrir a página.
carregarArvore();
