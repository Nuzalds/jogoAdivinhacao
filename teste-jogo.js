// Testes do Jogo do Guru Inteligente (Node, sem navegador, sem dependências).
// Carrega script.js com um mini-DOM e um localStorage fake e verifica:
// navegação na árvore, acerto, aprendizado (incluindo na raiz e com campos
// vazios) e persistência (árvore salva, JSON corrompido e nada salvo).
const fs = require("fs");
const path = require("path");

const DIR = __dirname;
let falhas = 0;
let checks = 0;

function assert(cond, msg) {
  checks++;
  if (!cond) {
    falhas++;
    console.error("  FALHOU: " + msg);
  }
}

// ---------- Mini-DOM (só o que script.js usa) ----------

class Element {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.parentElement = null;
    this.textContent = "";
    this.value = "";
    this.hidden = false;
    this._listeners = {};
    this.id = "";
  }
  appendChild(child) {
    if (child.parentElement) {
      const i = child.parentElement.children.indexOf(child);
      if (i >= 0) child.parentElement.children.splice(i, 1);
    }
    child.parentElement = this;
    this.children.push(child);
    return child;
  }
  set innerHTML(v) {
    if (v === "") {
      this.children.forEach((c) => { c.parentElement = null; });
      this.children = [];
    }
  }
  get innerHTML() { return ""; }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  focus() {}
}

function criarDocument() {
  const byId = {};
  const ids = [
    "pergunta", "botoes", "mensagem", "aprendizado",
    "texto-aprendizado", "novo-personagem", "nova-pergunta",
  ];
  ids.forEach((id) => {
    const tag = (id === "novo-personagem" || id === "nova-pergunta") ? "input"
      : (id === "botoes" || id === "aprendizado" ? "div" : "p");
    const el = new Element(tag);
    el.id = id;
    byId[id] = el;
  });
  return {
    _byId: byId,
    getElementById: (id) => byId[id] || null,
    createElement: (tag) => new Element(tag),
  };
}

// ---------- localStorage fake ----------

function criarLocalStorage(semente) {
  const dados = Object.assign({}, semente || {});
  return {
    _dados: dados,
    getItem: (chave) => (chave in dados ? dados[chave] : null),
    setItem: (chave, valor) => { dados[chave] = String(valor); },
    removeItem: (chave) => { delete dados[chave]; },
    clear: () => { for (const k of Object.keys(dados)) delete dados[k]; },
  };
}

// ---------- Carrega script.js expondo as funções internas ----------

function carregarJogo(semente) {
  const document = criarDocument();
  const localStorage = criarLocalStorage(semente);
  const src = fs.readFileSync(path.join(DIR, "script.js"), "utf8");
  const exposicao = `
;return {
  iniciar, responder, acertou, errou, aprender,
  carregarArvore, salvarArvore, mostrarNoAtual, criarBotao,
  get arvore() { return arvore; },
  get atual() { return atual; },
  get paiAtual() { return paiAtual; },
  get ladoAtual() { return ladoAtual; },
  document, localStorage
};`;
  const factory = new Function("document", "localStorage", src + exposicao);
  return factory(document, localStorage);
}

// ---------- Auxiliares do teste ----------

function textosDosBotoes(J) {
  return J.document._byId["botoes"].children.map((b) => b.textContent);
}

function arvoreInicial() {
  return {
    pergunta: "Seu personagem é real?",
    sim: { resposta: "Pelé" },
    nao: { resposta: "Homem-Aranha" },
  };
}

function arvoreSalva(J) {
  return JSON.parse(J.localStorage.getItem("guru_arvore"));
}

// ---------- (a) Início e navegação na árvore ----------

function testeInicioENavegacao() {
  console.log("(a) início e navegação na árvore");
  const J = carregarJogo();
  J.iniciar();
  assert(
    J.document._byId["pergunta"].textContent === "Seu personagem é real?",
    `pergunta inicial errada: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(
    textosDosBotoes(J).join("|") === "Sim|Não",
    `botões iniciais errados: ${textosDosBotoes(J).join("|")}`
  );
  assert(J.document._byId["aprendizado"].hidden === true, "o painel de aprendizado deveria começar escondido");
  assert(J.document._byId["mensagem"].textContent === "", "a mensagem deveria começar vazia");
  assert(J.atual === J.arvore, "o nó atual deveria ser a raiz após iniciar()");
  assert(J.paiAtual === null && J.ladoAtual === null, "pai/lado deveriam ser nulos no início");

  // Galho "sim" -> Pelé.
  J.responder(true);
  assert(
    J.document._byId["pergunta"].textContent === "Você pensou em Pelé?",
    `palpite do galho sim errado: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(
    textosDosBotoes(J).join("|") === "Sim, acertou!|Não, errou!",
    `botões do palpite errados: ${textosDosBotoes(J).join("|")}`
  );
  assert(J.atual.resposta === "Pelé", "o nó atual deveria ser o palpite Pelé");
  assert(J.paiAtual === J.arvore && J.ladoAtual === "sim", "pai deveria ser a raiz e lado 'sim'");

  // Galho "nao" -> Homem-Aranha.
  J.iniciar();
  J.responder(false);
  assert(
    J.document._byId["pergunta"].textContent === "Você pensou em Homem-Aranha?",
    `palpite do galho nao errado: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(J.atual.resposta === "Homem-Aranha", "o nó atual deveria ser o palpite Homem-Aranha");
  assert(J.paiAtual === J.arvore && J.ladoAtual === "nao", "pai deveria ser a raiz e lado 'nao'");

  // iniciar() reinicia a partida do zero.
  J.iniciar();
  assert(
    J.document._byId["pergunta"].textContent === "Seu personagem é real?",
    "iniciar() deveria voltar à pergunta inicial"
  );
  assert(J.atual === J.arvore, "iniciar() deveria voltar o nó atual para a raiz");
}

// ---------- (b) Acerto ----------

function testeAcerto() {
  console.log("(b) acerto do palpite");
  const J = carregarJogo();
  J.iniciar();
  J.responder(false); // Homem-Aranha
  J.acertou();
  assert(
    J.document._byId["pergunta"].textContent === "Acertei! Eu sabia!",
    `mensagem de acerto errada: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(
    J.document._byId["mensagem"].textContent === "O Guru adivinhou seu personagem. Quer jogar de novo?",
    `mensagem após acerto errada: "${J.document._byId["mensagem"].textContent}"`
  );
  assert(
    textosDosBotoes(J).join("|") === "Jogar novamente",
    `botão após acerto errado: ${textosDosBotoes(J).join("|")}`
  );

  // "Jogar novamente" volta ao início (o botão chama iniciar()).
  const botao = J.document._byId["botoes"].children[0];
  botao._listeners.click[0]();
  assert(
    J.document._byId["pergunta"].textContent === "Seu personagem é real?",
    "clicar em 'Jogar novamente' deveria reiniciar o jogo"
  );
}

// ---------- (c) Aprendizado ----------

function testeAprendizado() {
  console.log("(c) aprendizado de um personagem novo");
  const J = carregarJogo();
  J.iniciar();
  J.responder(true); // Pelé
  J.errou();
  assert(
    J.document._byId["pergunta"].textContent === "Que pena, errei! Me ensina?",
    `pergunta após erro errada: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(J.document._byId["aprendizado"].hidden === false, "o painel de aprendizado deveria aparecer após errar");
  assert(
    J.document._byId["texto-aprendizado"].textContent.includes("Pelé"),
    "o texto de aprendizado deveria citar o palpite errado (Pelé)"
  );
  assert(textosDosBotoes(J).length === 0, "os botões deveriam sumir ao abrir o aprendizado");

  J.document._byId["novo-personagem"].value = "Neymar";
  J.document._byId["nova-pergunta"].value = "Seu personagem ainda joga futebol?";
  J.aprender();
  assert(J.document._byId["aprendizado"].hidden === true, "o painel de aprendizado deveria sumir após aprender");
  assert(
    J.document._byId["pergunta"].textContent === "Aprendi! Na próxima vez eu acerto.",
    `pergunta após aprender errada: "${J.document._byId["pergunta"].textContent}"`
  );
  assert(
    J.document._byId["mensagem"].textContent === "Agora eu já sei diferenciar Neymar de Pelé.",
    `mensagem após aprender errada: "${J.document._byId["mensagem"].textContent}"`
  );

  // O galho do pai passa a ser a nova pergunta, com sim=novo e nao=palpite antigo.
  const novoNo = J.arvore.sim;
  assert(novoNo.pergunta === "Seu personagem ainda joga futebol?", "o galho sim deveria virar a nova pergunta");
  assert(novoNo.sim && novoNo.sim.resposta === "Neymar", "o sim da nova pergunta deveria ser o Neymar");
  assert(novoNo.nao && novoNo.nao.resposta === "Pelé", "o nao da nova pergunta deveria ser o Pelé");
  assert(J.arvore.nao.resposta === "Homem-Aranha", "o galho nao da raiz não deveria mudar");

  // A árvore aprendida foi persistida no localStorage.
  const salva = arvoreSalva(J);
  assert(salva.sim.pergunta === "Seu personagem ainda joga futebol?", "a árvore salva deveria ter a nova pergunta");
  assert(salva.sim.sim.resposta === "Neymar", "a árvore salva deveria ter o Neymar");

  // Jogando de novo, dá para chegar ao personagem novo (e ao antigo).
  J.iniciar();
  J.responder(true);
  assert(
    J.document._byId["pergunta"].textContent === "Seu personagem ainda joga futebol?",
    "após aprender, responder sim deveria chegar à nova pergunta"
  );
  J.responder(true);
  assert(
    J.document._byId["pergunta"].textContent === "Você pensou em Neymar?",
    "após aprender, responder sim de novo deveria chegar ao Neymar"
  );
  J.iniciar();
  J.responder(true);
  J.responder(false);
  assert(
    J.document._byId["pergunta"].textContent === "Você pensou em Pelé?",
    "após aprender, responder nao na nova pergunta deveria chegar ao Pelé"
  );

  // Aprender no galho "nao" também insere no lugar certo.
  const J2 = carregarJogo();
  J2.iniciar();
  J2.responder(false); // Homem-Aranha
  J2.errou();
  J2.document._byId["novo-personagem"].value = "Batman";
  J2.document._byId["nova-pergunta"].value = "Seu personagem usa capa?";
  J2.aprender();
  assert(J2.arvore.nao.pergunta === "Seu personagem usa capa?", "o galho nao deveria virar a nova pergunta");
  assert(J2.arvore.nao.sim.resposta === "Batman", "o sim da nova pergunta deveria ser o Batman");
  assert(J2.arvore.nao.nao.resposta === "Homem-Aranha", "o nao da nova pergunta deveria ser o Homem-Aranha");
  assert(J2.arvore.sim.resposta === "Pelé", "o galho sim da raiz não deveria mudar");
}

// ---------- (d) Aprendizado rejeita campos vazios ----------

function testeAprendizadoCamposVazios() {
  console.log("(d) aprendizado rejeita campos vazios");
  const J = carregarJogo();
  const antes = JSON.stringify(J.arvore);

  function tentarAprender(personagem, pergunta) {
    J.iniciar();
    J.responder(true); // Pelé
    J.errou();
    J.document._byId["novo-personagem"].value = personagem;
    J.document._byId["nova-pergunta"].value = pergunta;
    J.aprender();
    assert(
      J.document._byId["mensagem"].textContent === "Preencha o personagem e a pergunta para eu aprender.",
      `mensagem de campo vazio errada: "${J.document._byId["mensagem"].textContent}"`
    );
    assert(JSON.stringify(J.arvore) === antes, "a árvore não deveria mudar com campo vazio");
    assert(J.document._byId["aprendizado"].hidden === false, "o painel de aprendizado deveria continuar aberto");
  }

  tentarAprender("", "Seu personagem ainda joga futebol?");
  tentarAprender("Neymar", "");
  tentarAprender("", "");
  tentarAprender("   ", "Seu personagem ainda joga futebol?");
  tentarAprender("Neymar", "   ");
}

// ---------- (e) Persistência ----------

function testePersistencia() {
  console.log("(e) persistência no localStorage");
  // Sem nada salvo: cria a árvore inicial e salva.
  const J1 = carregarJogo();
  assert(
    JSON.stringify(J1.arvore) === JSON.stringify(arvoreInicial()),
    "sem nada salvo, a árvore deveria ser a inicial"
  );
  assert(
    JSON.stringify(arvoreSalva(J1)) === JSON.stringify(arvoreInicial()),
    "sem nada salvo, a árvore inicial deveria ser salva no localStorage"
  );

  // Com uma árvore salva: carrega ela.
  const salva = {
    pergunta: "Seu personagem é brasileiro?",
    sim: { resposta: "Pelé" },
    nao: { resposta: "Batman" },
  };
  const J2 = carregarJogo({ guru_arvore: JSON.stringify(salva) });
  assert(JSON.stringify(J2.arvore) === JSON.stringify(salva), "a árvore salva deveria ser carregada");
  J2.iniciar();
  assert(
    J2.document._byId["pergunta"].textContent === "Seu personagem é brasileiro?",
    "a pergunta inicial deveria vir da árvore salva"
  );
  J2.responder(false);
  assert(
    J2.document._byId["pergunta"].textContent === "Você pensou em Batman?",
    "o galho nao da árvore salva deveria ser o Batman"
  );

  // carregarArvore() recarrega do localStorage (inclusive após mudar o valor).
  const J3 = carregarJogo();
  J3.localStorage.setItem("guru_arvore", JSON.stringify(salva));
  J3.carregarArvore();
  assert(JSON.stringify(J3.arvore) === JSON.stringify(salva), "carregarArvore() deveria ler a árvore do localStorage");

  // JSON corrompido: ignora e recria a árvore inicial (e salva por cima).
  const J4 = carregarJogo({ guru_arvore: "{isto não é json" });
  assert(
    JSON.stringify(J4.arvore) === JSON.stringify(arvoreInicial()),
    "JSON corrompido deveria recriar a árvore inicial"
  );
  assert(
    JSON.stringify(arvoreSalva(J4)) === JSON.stringify(arvoreInicial()),
    "JSON corrompido deveria ser substituído pela árvore inicial salva"
  );

  // JSON válido mas sem pergunta nem resposta: também recria a inicial.
  const J5 = carregarJogo({ guru_arvore: JSON.stringify({ foo: 1 }) });
  assert(
    JSON.stringify(J5.arvore) === JSON.stringify(arvoreInicial()),
    "JSON sem pergunta/resposta deveria recriar a árvore inicial"
  );
  const J6 = carregarJogo({ guru_arvore: "null" });
  assert(
    JSON.stringify(J6.arvore) === JSON.stringify(arvoreInicial()),
    "JSON null deveria recriar a árvore inicial"
  );

  // Árvore salva que é só um palpite (folha na raiz) também carrega.
  const J7 = carregarJogo({ guru_arvore: JSON.stringify({ resposta: "Pelé" }) });
  assert(J7.arvore.resposta === "Pelé", "uma folha salva na raiz deveria ser carregada");
  J7.iniciar();
  assert(
    J7.document._byId["pergunta"].textContent === "Você pensou em Pelé?",
    "uma folha na raiz deveria ir direto ao palpite"
  );
}

// ---------- (f) Aprendizado na raiz (sem pai) ----------

function testeAprendizadoNaRaiz() {
  console.log("(f) aprendizado na raiz, sem pai");
  const J = carregarJogo({ guru_arvore: JSON.stringify({ resposta: "Pelé" }) });
  J.iniciar();
  assert(J.paiAtual === null, "com folha na raiz, o pai deveria ser nulo");
  J.errou();
  J.document._byId["novo-personagem"].value = "Neymar";
  J.document._byId["nova-pergunta"].value = "Seu personagem ainda joga futebol?";
  J.aprender();
  assert(
    J.arvore.pergunta === "Seu personagem ainda joga futebol?",
    "aprender na raiz deveria substituir a árvore inteira pela nova pergunta"
  );
  assert(J.arvore.sim.resposta === "Neymar", "o sim da nova raiz deveria ser o Neymar");
  assert(J.arvore.nao.resposta === "Pelé", "o nao da nova raiz deveria ser o Pelé");
  assert(
    arvoreSalva(J).pergunta === "Seu personagem ainda joga futebol?",
    "a nova raiz deveria ser salva no localStorage"
  );
  J.iniciar();
  J.responder(true);
  assert(
    J.document._byId["pergunta"].textContent === "Você pensou em Neymar?",
    "após aprender na raiz, responder sim deveria chegar ao Neymar"
  );
}

// ---------- Roda tudo ----------

(() => {
  try {
    testeInicioENavegacao();
    testeAcerto();
    testeAprendizado();
    testeAprendizadoCamposVazios();
    testePersistencia();
    testeAprendizadoNaRaiz();
  } catch (e) {
    falhas++;
    console.error("  EXCEÇÃO: " + (e && e.stack ? e.stack : e));
  }
  console.log(`\n${checks - falhas}/${checks} verificações passaram.`);
  if (falhas > 0) {
    console.error(`${falhas} falha(s).`);
    process.exit(1);
  } else {
    console.log("Tudo certo!");
  }
})();
