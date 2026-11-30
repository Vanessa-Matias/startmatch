// Tela: Dashboard da Startup — lógica
// =====================================
//
// Mostra, ao entrar: a startup (logo, estágio, valor buscado), quantos
// investidores e mentores existem na plataforma, os interesses recebidos, em
// quais segmentos os investidores atuam e duas vitrines: investidores (com
// filtro por segmento) e mentores.
//
// Investidores e mentores vêm da API e são completados com os perfis de exemplo
// da demonstração (scripts/demoData.ts + demoExtras.ts). A compatibilidade com
// cada investidor usa as regras fixas de perfilExtra.compatibilidade e só
// aparece nos planos Plus e Premium (o plano Básico vê a lista, sem a nota).

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { avatarImg } from '../../scripts/avatars';
import { contarSegmentos } from '../../scripts/demoCatalogo';
import { DEMO_INVESTIDORES } from '../../scripts/demoData';
import { DEMO_MENTORES, apelidoMentorTeste } from '../../scripts/demoExtras';
import { escapeHtml } from '../../scripts/investidor';
import { lerPerfilExtra } from '../../scripts/mentorDemo';
import { renderNav } from '../../scripts/nav';
import { simularMatchNaTela } from '../../scripts/simulacaoMatch';
import {
  bannerIaHtml,
  botaoSecao,
  carrosselHtml,
  barrasSegmentos,
  cardVitrineInvestidor,
  cardVitrineMentor,
  chipsEtiquetas,
  heroPainel,
  iniciarCarrossel,
  saudacao,
  kpisPainel,
  secaoPainel,
  type DadosVitrineMentor,
} from '../../scripts/painel';
import {
  compatibilidade,
  dinheiroCurto,
  ESTAGIO_LABEL,
  extraInvestidor,
  extraStartup,
  planoEfetivo,
  planoPago,
} from '../../scripts/perfilExtra';
import { MODALIDADE_LABEL } from '../../scripts/mentorDemo';
import type { Interesse, Investidor, Match, Mentor, Startup } from '../../scripts/types';

const usuario = requireAuth(['startup']);

renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const heroEl = document.getElementById('painel-hero') as HTMLElement;
const kpisEl = document.getElementById('painel-kpis') as HTMLElement;
const graficoEl = document.getElementById('grafico-segmentos') as HTMLElement;
const resumoEl = document.getElementById('resumo-perfil') as HTMLElement;
const interessesEl = document.getElementById('interesses-recebidos') as HTMLElement;
const vitrineInvEl = document.getElementById('vitrine-investidores') as HTMLElement;
const bannerEl = document.getElementById('banner-ia') as HTMLElement;
const vitrineMentEl = document.getElementById('vitrine-mentores') as HTMLElement;

interface InvestidorComScore {
  investidor: Investidor;
  score: number;
  compativel: boolean;
}

function todosOsInvestidores(reais: Investidor[]): Investidor[] {
  const nomes = new Set(reais.map((i) => (i.nome ?? '').trim().toLowerCase()));
  return [...reais, ...DEMO_INVESTIDORES.filter((d) => !nomes.has(d.nome.trim().toLowerCase()))];
}

function hrefInvestidor(inv: Investidor): string {
  return 'slug' in inv
    ? `../perfil-investidor/index.html?demo=${(inv as { slug: string }).slug}`
    : `../perfil-investidor/index.html?id=${inv.id}`;
}

function renderHero(st: Startup, plano: Startup['planoAssinatura']): void {
  const extra = extraStartup(st);
  const primeiro = usuario.nome.trim().split(/\s+/)[0] ?? usuario.nome;
  // conta de exemplo chama "Startup": nesse caso cumprimenta pelo nome da startup
  const saudar = /^startup$/i.test(primeiro) ? (st.nomeFantasia.trim().split(/\s+/)[0] ?? primeiro) : primeiro;

  heroEl.innerHTML = heroPainel({
    avatar: avatarImg(st.nomeFantasia, { tipo: 'startup', cor: extra.logoCor ?? undefined, tamanho: 92 }),
    titulo: saudacao(saudar),
    plano,
    verificado: plano === 'premium',
    subtitulo: `${st.nomeFantasia} · ${ESTAGIO_LABEL[st.estagio] ?? st.estagio} · ${st.cidade}/${st.uf} · busca ${dinheiroCurto(Number(st.investimentoPretendido))}`,
    acoes: [
      { href: '../busca/index.html', rotulo: 'Buscar investidores', principal: true },
      { href: '#', rotulo: 'Simulação de match', botaoId: 'btn-simular-match' },
    ],
  });
}

function renderResumo(st: Startup): void {
  resumoEl.innerHTML = `
    <p class="dados-tese">${escapeHtml(st.descricao)}</p>
    <dl class="dados-lista">
      <div><dt>Estágio</dt><dd>${escapeHtml(ESTAGIO_LABEL[st.estagio] ?? st.estagio)}</dd></div>
      <div><dt>Localização</dt><dd>${escapeHtml(st.cidade)}/${escapeHtml(st.uf)}</dd></div>
      <div><dt>Investimento</dt><dd>${dinheiroCurto(Number(st.investimentoPretendido))}</dd></div>
      <div><dt>Segmentos</dt><dd><ul class="tile-chips" style="margin:0">${chipsEtiquetas((st.segmentos ?? []).map((s) => s.nome), 6)}</ul></dd></div>
    </dl>`;
}

// Interesses recebidos: investidores que clicaram em "Tenho interesse" e ainda
// não viraram match. Liberado em todos os planos.
async function renderInteresses(recebidos: Interesse[], matches: Match[]): Promise<void> {
  const comMatch = new Set(matches.map((m) => m.investidorId));
  const pendentes = recebidos.filter((i) => !comMatch.has(i.investidorId));

  if (pendentes.length === 0) {
    interessesEl.innerHTML = secaoPainel(
      'Interesses recebidos',
      'Quando um investidor demonstrar interesse no seu perfil, ele aparece aqui.',
      `<div class="card" style="padding:18px 20px"><p class="text-muted" style="margin:0 0 10px">Nenhum interesse novo no momento.${
        matches.length ? ` Você já tem ${matches.length} match(es).` : ''
      }</p><a class="btn-pill btn-pill--sm" href="../interesses-startup/index.html">Ver interesses</a></div>`,
    );
    return;
  }

  const investidores = (
    await Promise.all(
      pendentes.slice(0, 3).map((i) => api.get<Investidor>(`/investors/${i.investidorId}`).catch(() => null)),
    )
  ).filter((inv): inv is Investidor => inv !== null);

  const cards = investidores
    .map((inv) => {
      const extra = extraInvestidor(inv);
      return cardVitrineInvestidor(inv, {
        href: '../interesses-startup/index.html',
        genero: extra.genero,
        foto: extra.foto || undefined,
        nome: extra.nome || inv.nome,
      });
    })
    .join('');

  interessesEl.innerHTML = secaoPainel(
    `${pendentes.length} investidor(es) com interesse no seu perfil`,
    'Aceite o interesse para virar match e abrir a conversa.',
    `<div class="vitrine-grade">${cards}</div>`,
    { href: '../interesses-startup/index.html', rotulo: 'Ver e aceitar', botao: true },
  );
}

/** "Investidores mais recentes": os 5 últimos que entraram, em carrossel + botão para ver todos. */
function renderVitrineInvestidores(recentes: InvestidorComScore[], total: number, mostrarScore: boolean): void {
  const faixaPlano = mostrarScore
    ? ''
    : `<div class="faixa-plano"><span>No plano Básico você vê os investidores. Nos planos <strong>Plus</strong> e <strong>Premium</strong> aparece também a compatibilidade com a sua startup.</span><a class="btn-pill btn-pill--sm" href="../plano/index.html">Ver planos</a></div>`;

  const cards = recentes.map(({ investidor, score }) => {
    const extra = extraInvestidor(investidor);
    return cardVitrineInvestidor(investidor, {
      href: hrefInvestidor(investidor),
      genero: extra.genero,
      foto: extra.foto || undefined,
      nome: extra.nome || investidor.nome,
      score: mostrarScore ? score : undefined,
    });
  });

  vitrineInvEl.innerHTML = secaoPainel(
    'Investidores mais recentes',
    `Os ${recentes.length} últimos investidores que entraram na plataforma.`,
    `${faixaPlano}
     ${carrosselHtml(cards)}
     <div class="vitrine-mais"><a class="btn btn-primary" href="../busca/index.html">Ver todos os ${total} investidores</a></div>`,
  );
  iniciarCarrossel(vitrineInvEl);
}

function mentorReal(m: Mentor): DadosVitrineMentor {
  const extra = lerPerfilExtra(m.id);
  const nome = extra.nome || m.nome || 'Mentor';
  const apelido = apelidoMentorTeste(nome);
  return {
    nome: apelido?.nome ?? nome,
    foto: extra.foto || apelido?.foto || undefined,
    cargo: extra.cargo,
    empresa: extra.empresa,
    area: m.areaAtuacao,
    especialidades: m.especialidades ?? [],
    portoDigital: m.vinculoPortoDigital,
    duracaoMinutos: m.duracaoMinutos,
    modalidade: MODALIDADE_LABEL[m.modalidade]?.split(' ')[0] ?? m.modalidade,
    href: '../mentorias/index.html',
  };
}

/** Mentores reais (API) + mentores de exemplo, sem repetir nomes. */
function montarMentores(reais: Mentor[]): DadosVitrineMentor[] {
  const reaisCards = reais.map(mentorReal);
  const nomes = new Set(reaisCards.map((m) => m.nome.trim().toLowerCase()));
  return [
    ...reaisCards,
    ...DEMO_MENTORES.filter((d) => !nomes.has((d.nome ?? '').trim().toLowerCase())).map((d) => ({
      nome: d.nome ?? '',
      genero: d.genero,
      foto: d.foto,
      cargo: d.cargo,
      empresa: d.empresa,
      area: d.areaAtuacao,
      especialidades: d.especialidades,
      portoDigital: d.vinculoPortoDigital,
      duracaoMinutos: d.duracaoMinutos,
      modalidade: MODALIDADE_LABEL[d.modalidade].split(' ')[0] ?? d.modalidade,
      href: '../mentorias/index.html',
    })),
  ];
}

function renderVitrineMentores(cards: DadosVitrineMentor[], plano: Startup['planoAssinatura']): void {
  const faixa = planoPago(plano)
    ? ''
    : `<div class="faixa-plano"><span>Você pode conhecer todos os mentores. Agendar mentorias é um recurso dos planos <strong>Plus</strong> (2 por mês) e <strong>Premium</strong> (3 por mês).</span><a class="btn-pill btn-pill--sm" href="../plano/index.html">Ver planos</a></div>`;

  vitrineMentEl.innerHTML = secaoPainel(
    'Mentores da rede',
    'Executivos, fundadores e especialistas que ajudam voluntariamente.',
    // só os 3 primeiros; o botão para ver todos fica abaixo do último card
    `${faixa}<div class="vitrine-grade">${cards.slice(0, 3).map(cardVitrineMentor).join('')}</div>
     <div class="vitrine-mais">${botaoSecao('../mentorias/index.html', `Ver todos os ${cards.length} mentores`)}</div>`,
  );
}

async function init(): Promise<void> {
  const startup = await api.get<Startup>('/startups/me');
  const plano = planoEfetivo('startup', startup.planoAssinatura);

  renderHero(startup, plano);
  renderResumo(startup);

  const [invReais, mentoresReais, recebidos, matches] = await Promise.all([
    api.get<{ items: Investidor[] }>('/investors?limit=100').catch(() => ({ items: [] as Investidor[] })),
    api.get<Mentor[]>('/mentors').catch(() => [] as Mentor[]),
    api.get<Interesse[]>('/interests/received').catch(() => [] as Interesse[]),
    api.get<Match[]>('/matches').catch(() => [] as Match[]),
  ]);

  const investidores = todosOsInvestidores(invReais.items);
  const mentores = montarMentores(mentoresReais);
  const comMatch = new Set(matches.map((m) => m.investidorId));
  const pendentes = recebidos.filter((i) => !comMatch.has(i.investidorId));

  const itens: InvestidorComScore[] = investidores
    .map((investidor) => {
      const extra = extraInvestidor(investidor);
      const r = compatibilidade(startup, {
        investimentoMin: investidor.investimentoMin,
        investimentoMax: investidor.investimentoMax,
        uf: investidor.uf,
        segmentos: investidor.segmentos ?? [],
        estagios: extra.estagios,
      });
      return { investidor, score: r.score, compativel: r.compativel };
    })
    .sort((a, b) => b.score - a.score);

  const contagemSegmentos = contarSegmentos(investidores);

  kpisEl.innerHTML = kpisPainel([
    {
      icone: 'investidor',
      valor: String(investidores.length),
      rotulo: 'Investidores',
      detalhe: `em ${contagemSegmentos.length} segmentos`,
      href: '../busca/index.html',
    },
    {
      icone: 'mentor',
      cor: 'violet',
      valor: String(mentores.length),
      rotulo: 'Mentores',
      detalhe: 'voluntários na rede',
      href: '../mentorias/index.html',
    },
    {
      icone: 'interesse',
      cor: 'sky',
      valor: String(pendentes.length),
      rotulo: 'Interesses recebidos',
      href: '../interesses-startup/index.html',
    },
    {
      icone: 'match',
      cor: 'green',
      valor: String(matches.length),
      rotulo: 'Matches',
      href: '../matches/index.html',
    },
  ]);

  graficoEl.innerHTML = barrasSegmentos(contagemSegmentos, 8);

  await renderInteresses(recebidos, matches).catch(() => {
    interessesEl.innerHTML = '<p class="text-muted">Não foi possível carregar os interesses agora.</p>';
  });
  const scorePorInv = new Map(itens.map((i) => [i.investidor, i]));
  const reais = investidores.filter((inv) => !('slug' in inv)).sort((a, b) => b.id - a.id);
  const exemplos = investidores.filter((inv) => 'slug' in inv).reverse();
  const recentes = [...reais, ...exemplos]
    .slice(0, 5)
    .map((inv) => scorePorInv.get(inv))
    .filter((i): i is InvestidorComScore => !!i);
  renderVitrineInvestidores(recentes, investidores.length, planoPago(plano));
  bannerEl.innerHTML = bannerIaHtml({
    titulo: 'Descubra os investidores mais alinhados à sua startup',
    texto: 'A IA compara a sua startup com os investidores cadastrados e mostra quem mais combina.',
    href: '../analise-ia/index.html',
    rotulo: 'Analisar com IA',
  });
  renderVitrineMentores(mentores, plano);
}

init().catch((error) => {
  heroEl.innerHTML = `<p class="form-error">${
    error instanceof ApiError ? escapeHtml(error.message) : 'Erro ao carregar dashboard.'
  }</p>`;
});

// "Ver simulação de match": o cabeçalho é redesenhado, então o clique é ouvido no próprio bloco.
heroEl.addEventListener('click', (event) => {
  if ((event.target as HTMLElement).closest('#btn-simular-match')) void simularMatchNaTela(usuario);
});
