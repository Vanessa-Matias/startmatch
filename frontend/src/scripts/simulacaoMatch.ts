// src/scripts/simulacaoMatch.ts
// ==============================
// Botão "Ver simulação de match" dos dashboards (startup e investidor).
//
// Mostra, para quem está vendo o site, como um match acontece: cria mais um
// match de exemplo (só no navegador, ver matchSimulado.ts) e abre o aviso
// "É um match!" com a animação. Dali dá para abrir a conversa. Nada é gravado
// no banco de dados.

import { avatarSrc } from './avatars';
import { abrirModalMatch, iniciais } from './matchModal';
import { carregarMeuPerfil } from './meuPerfil';
import { exemplosPara, simularNovoMatch } from './matchSimulado';
import type { Usuario } from './types';

export async function simularMatchNaTela(usuario: Usuario): Promise<void> {
  const tipo = usuario.tipo;
  const todos = exemplosPara(tipo);
  if (!todos.length) return;

  // cada clique cria um novo match de exemplo; quando acabam, repete um deles
  const exemplo = simularNovoMatch(tipo) ?? todos[Math.floor(Math.random() * todos.length)];

  const meu = await carregarMeuPerfil(usuario).catch(() => null);
  const nomeVoce = meu?.nome ?? usuario.nome;
  const imgVoce =
    meu?.img ?? avatarSrc(usuario.nome, { tipo: tipo === 'startup' ? 'startup' : 'pessoa' });

  const outroEhLogo = exemplo.papel === 'startup' || exemplo.id === 'rede-nordeste-anjos';

  abrirModalMatch({
    iniciaisVoce: iniciais(nomeVoce),
    iniciaisOutro: iniciais(exemplo.nome),
    nomeOutro: exemplo.nome,
    score: exemplo.score,
    hrefMatches: '../matches/index.html',
    hrefMensagem: `../mensagens/index.html?simulado=${encodeURIComponent(exemplo.id)}`,
    imgVoce,
    imgOutro: avatarSrc(exemplo.nome, {
      tipo: outroEhLogo ? 'startup' : 'pessoa',
      genero: exemplo.genero,
    }),
    simulado: true,
  });
}
