// Tela: Dashboard do Investidor — lógica
// ======================================
//
// Mostra, ao entrar: quem é o investidor (foto, tipo, faixa), quantas startups
// estão inscritas, em quais segmentos, quantos matches e interesses ele tem e
// uma vitrine de startups com filtro por segmento.
//
// As startups vêm da API (GET /startups) e são completadas com os perfis de
// exemplo da demonstração (scripts/demoData.ts + demoExtras.ts), para a vitrine
// aparecer cheia na apresentação. A compatibilidade de cada startup usa as
// mesmas regras fixas das outras telas (perfilExtra.compatibilidade) e só
// aparece nos planos Plus e Premium.

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { avatarImg } from '../../scripts/avatars';
import { contarSegmentos } from '../../scripts/demoCatalogo';
import { DEMO_STARTUPS } from '../../scripts/demoData';
import { escapeHtml, TIPO_INVESTIDOR_LABEL } from '../../scripts/investidor';
import { renderNav } from '../../scripts/nav';
import { simularMatchNaTela } from '../../scripts/simulacaoMatch';
import {
  bannerIaHtml,
  barrasSegmentos,
  carrosselHtml,
  cardVitrineStartup,
  chipsEtiquetas,
  heroPainel,
  iniciarCarrossel,
  saudacao,
  kpisPainel,
  secaoPainel,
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
import type { Interesse, Investidor, Match, Startup } from '../../scripts/types';

const usuario = requireAuth(['investidor']);

renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const heroEl = document.getElementById('painel-hero') as HTMLElement;
const kpisEl = document.getElementById('painel-kpis') as HTMLElement;
const graficoEl = document.getElementById('grafico-segmentos') as HTMLElement;
const resumoEl = document.getElementById('resumo-perfil') as HTMLElement;
const vitrineEl = document.getElementById('vitrine-startups') as HTMLElement;
const bannerEl = document.getElementById('banner-ia') as HTMLElement;

interface StartupComScore {
  startup: Startup;
  score: number;
  compativel: boolean;
}

/** Junta as startups da API com as de exemplo, sem repetir nomes. */
function todasAsStartups(reais: Startup[]): Startup[] {
  const nomes = new Set(reais.map((s) => s.nomeFantasia.trim().toLowerCase()));
  return [...reais, ...DEMO_STARTUPS.filter((d) => !nomes.has(d.nomeFantasia.trim().toLowerCase()))];
}

function hrefStartup(st: Startup): string {
  return 'slug' in st
    ? `../perfil-startup/index.html?demo=${(st as { slug: string }).slug}`
    : `../perfil-startup/index.html?id=${st.id}`;
}

function renderHero(inv: Investidor, plano: Investidor['planoAssinatura']): void {
  const extra = extraInvestidor(inv);
  const nome = extra.nome || inv.nome || usuario.nome;
  const primeiro = nome.trim().split(/\s+/)[0] ?? nome;

  heroEl.innerHTML = heroPainel({
    avatar: avatarImg(nome, { genero: extra.genero, foto: extra.foto || undefined, tamanho: 92 }),
    titulo: saudacao(primeiro),
    plano,
    verificado: extra.verificado,
    subtitulo: `${TIPO_INVESTIDOR_LABEL[inv.tipo] ?? inv.tipo} · ${inv.cidade}/${inv.uf} · ticket de ${dinheiroCurto(Number(inv.investimentoMin))} a ${dinheiroCurto(Number(inv.investimentoMax))}`,
    acoes: [
      { href: '../busca/index.html', rotulo: 'Buscar startups', principal: true },
      { href: '#', rotulo: 'Simulação de match', botaoId: 'btn-simular-match' },
    ],
  });
}

function renderResumo(inv: Investidor): void {
  const extra = extraInvestidor(inv);
  const estagios = extra.estagios.map((e) => ESTAGIO_LABEL[e]).join(', ') || 'Todos os estágios';
  resumoEl.innerHTML = `
    <p class="dados-tese">${escapeHtml(inv.teseInvestimento)}</p>
    <dl class="dados-lista">
      <div><dt>Tipo</dt><dd>${escapeHtml(TIPO_INVESTIDOR_LABEL[inv.tipo] ?? inv.tipo)}</dd></div>
      <div><dt>Localização</dt><dd>${escapeHtml(inv.cidade)}/${escapeHtml(inv.uf)}</dd></div>
      <div><dt>Faixa</dt><dd>${dinheiroCurto(Number(inv.investimentoMin))} a ${dinheiroCurto(Number(inv.investimentoMax))}</dd></div>
      <div><dt>Estágios</dt><dd>${escapeHtml(estagios)}</dd></div>
      <div><dt>Segmentos</dt><dd><ul class="tile-chips" style="margin:0">${chipsEtiquetas((inv.segmentos ?? []).map((s) => s.nome), 6)}</ul></dd></div>
    </dl>`;
}

/**
 * "Startups mais recentes": as 5 últimas que entraram, em carrossel, e o botão para ver
 * todas (a tela de busca é onde se filtra à mão). A análise com IA fica no banner abaixo.
 */
function renderVitrine(recentes: StartupComScore[], total: number, mostrarScore: boolean): void {
  const faixaPlano = mostrarScore
    ? ''
    : `<div class="faixa-plano"><span>No plano Básico você vê as startups. Nos planos <strong>Plus</strong> e <strong>Premium</strong> aparece também a compatibilidade com o seu perfil.</span><a class="btn-pill btn-pill--sm" href="../plano/index.html">Ver planos</a></div>`;

  const cards = recentes.map(({ startup, score }) =>
    cardVitrineStartup(startup, {
      href: hrefStartup(startup),
      score: mostrarScore ? score : undefined,
      logoCor: extraStartup(startup).logoCor,
    }),
  );

  vitrineEl.innerHTML = secaoPainel(
    'Startups mais recentes',
    `As ${recentes.length} últimas startups que entraram na plataforma.`,
    `${faixaPlano}
     ${carrosselHtml(cards)}
     <div class="vitrine-mais"><a class="btn btn-primary" href="../busca/index.html">Ver todas as ${total} startups</a></div>`,
  );
  iniciarCarrossel(vitrineEl);
}

async function init(): Promise<void> {
  const investidor = await api.get<Investidor>('/investors/me');
  const plano = planoEfetivo('investidor', investidor.planoAssinatura);
  const extra = extraInvestidor(investidor);

  renderHero(investidor, plano);
  renderResumo(investidor);

  const [paginaReais, matches, recebidos] = await Promise.all([
    api.get<{ items: Startup[] }>('/startups?limit=100').catch(() => ({ items: [] as Startup[] })),
    api.get<Match[]>('/matches').catch(() => [] as Match[]),
    api.get<Interesse[]>('/interests/received').catch(() => [] as Interesse[]),
  ]);

  const startups = todasAsStartups(paginaReais.items);

  const comMatch = new Set(matches.map((m) => m.startupId));
  const pendentes = recebidos.filter((i) => !comMatch.has(i.startupId));

  const itens: StartupComScore[] = startups
    .map((startup) => {
      const r = compatibilidade(startup, {
        investimentoMin: investidor.investimentoMin,
        investimentoMax: investidor.investimentoMax,
        uf: investidor.uf,
        segmentos: investidor.segmentos ?? [],
        estagios: extra.estagios,
      });
      return { startup, score: r.score, compativel: r.compativel };
    })
    .sort((a, b) => b.score - a.score);

  const contagemSegmentos = contarSegmentos(startups);
  const compativeis = itens.filter((i) => i.compativel).length;

  kpisEl.innerHTML = kpisPainel([
    {
      icone: 'startup',
      valor: String(startups.length),
      rotulo: 'Startups inscritas',
      detalhe: `em ${contagemSegmentos.length} segmentos`,
      href: '../busca/index.html',
    },
    {
      icone: 'estrela',
      cor: 'violet',
      valor: String(compativeis),
      rotulo: 'Compatíveis com você',
      detalhe: 'segmento e valor dentro do seu perfil',
    },
    {
      icone: 'match',
      cor: 'green',
      valor: String(matches.length),
      rotulo: 'Matches',
      href: '../matches/index.html',
    },
    {
      icone: 'interesse',
      cor: 'sky',
      valor: String(pendentes.length),
      rotulo: 'Interesses recebidos',
      href: '../interesses-investidor/index.html',
    },
  ]);

  graficoEl.innerHTML = barrasSegmentos(contagemSegmentos, 8);
  // as 5 mais recentes: primeiro as reais (id maior = mais nova), depois as de exemplo
  const scorePorId = new Map(itens.map((i) => [i.startup, i]));
  const reais = startups.filter((st) => !('slug' in st)).sort((a, b) => b.id - a.id);
  const exemplos = startups.filter((st) => 'slug' in st).reverse();
  const recentes = [...reais, ...exemplos]
    .slice(0, 5)
    .map((st) => scorePorId.get(st))
    .filter((i): i is StartupComScore => !!i);
  renderVitrine(recentes, startups.length, planoPago(plano));
  bannerEl.innerHTML = bannerIaHtml({
    titulo: 'Descubra as startups mais alinhadas ao seu investimento',
    texto: 'A IA compara o seu perfil com as startups cadastradas e explica o porquê. A decisão final é sempre sua.',
    href: '../analise-ia/index.html',
    rotulo: 'Analisar com IA',
  });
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
