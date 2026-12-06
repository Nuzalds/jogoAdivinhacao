# Jogo do Guru Inteligente

Um jogo de adivinhação estilo "Akinator": pense em um personagem e responda às perguntas do Guru com **Sim** ou **Não**. No final, ele tenta adivinhar em quem você pensou — e, se errar, aprende com você para acertar na próxima vez.

## Como funciona

- **Árvore de decisão:** o jogo usa uma árvore de perguntas. Cada nó interno tem uma pergunta e dois galhos (`sim` e `nao`); cada folha é um personagem. A cada resposta, o Guru desce um nível da árvore até chegar a um palpite.
- **Aprendizado:** quando o palpite está errado, o jogo pergunta em quem você pensou e qual pergunta diferencia esse personagem do palpite errado. Ele então insere um novo nó na árvore (a pergunta, com o personagem correto no galho "sim" e o palpite errado no galho "não"). Assim, o Guru fica mais esperto a cada partida.
- **Memória:** a árvore é salva no `localStorage` do navegador (`guru_arvore`), então tudo o que ele aprende continua valendo nas próximas visitas. Se os dados salvos estiverem corrompidos, o jogo recria a árvore inicial automaticamente.

## Como jogar

1. Pense em um personagem (real ou fictício).
2. Clique em **Sim, vamos!** e responda às perguntas com **Sim** ou **Não**.
3. Quando o Guru fizer um palpite, confirme se ele acertou.
4. Se ele errar, ensine: diga quem era o personagem e uma pergunta que o diferencia do palpite.

## Como rodar

Não precisa instalar nada. Basta abrir o arquivo `index.html` no navegador.

## Tecnologias

- HTML5
- CSS3
- JavaScript

---

> Feito por Nuzalds
