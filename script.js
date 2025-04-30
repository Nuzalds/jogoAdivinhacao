let arvore = null;
let atual = null;

function salvarArvore() {
  localStorage.setItem('guru_arvore', JSON.stringify(arvore));
}

function carregarArvore() {
  const salva = localStorage.getItem('guru_arvore');
  if (salva) {
    arvore = JSON.parse(salva);
  } else {
    // Primeira pergunta inicial
    arvore = {
      pergunta: "Seu personagem é real?",
      sim: { resposta: "Pelé" },
      nao: { resposta: "Homem-Aranha" }
    };
    salvarArvore();
  }
}
