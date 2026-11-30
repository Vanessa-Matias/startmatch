// src/scripts/painel.ts
// ======================
// Peças visuais compartilhadas pelos dashboards de Startup, Investidor e Mentor:
// cabeçalho com foto, indicadores, gráfico de segmentos, filtros e as vitrines
// (cards) de startups, investidores e mentores.
//
// Só monta HTML (strings) — as telas decidem de onde vêm os dados.
// Estilos: src/styles/perfil.css (seção "Dashboards").

import { avatarImg, type Genero } from './avatars';
import { escapeHtml, TIPO_INVESTIDOR_LABEL } from './investidor';
import { dinheiroCurto, ESTAGIO_LABEL } from './perfilExtra';
import { iconeSegmento } from './segmentIcons';
import type { Investidor, PlanoAssinatura, Startup } from './types';

// ---------------------------------------------------------------------------
// Rótulos
// ---------------------------------------------------------------------------

/** Nome "de gente" para cada segmento (Edtech -> Educação). */
const ROTULO_SEGMENTO: Record<string, string> = {
  Edtech: 'Educação',
  Healthtech: 'Saúde',
  Agtech: 'Agro',
  Retailtech: 'Varejo',
  'Economia Criativa': 'Economia criativa',
  'Greentech / Cleantech': 'Energia e clima',
  Cybersecurity: 'Segurança digital',
  Logtech: 'Logística',
  Mobtech: 'Mobilidade',
};

export function rotuloSegmento(nome: string): string {
  return ROTULO_SEGMENTO[nome] ?? nome;
}

/** Segmentos de uma startup + a etiqueta "Moda" quando a descrição fala de moda. */
export function etiquetasStartup(st: Startup): string[] {
  const nomes = (st.segmentos ?? []).map((s) => s.nome);
  if (/\bmoda\b|costura|confec/i.test(`${st.nomeFantasia} ${st.descricao}`)) nomes.push('Moda');
  return nomes;
}

export function chipsEtiquetas(nomes: string[], maximo = 3): string {
  return nomes
    .slice(0, maximo)
    .map((n) => `<li>${escapeHtml(rotuloSegmento(n))}</li>`)
    .join('');
}

const PLANO_BADGE: Record<PlanoAssinatura, { nome: string; classe: string }> = {
  basico: { nome: 'Básico', classe: 'badge-plan--gray' },
  plus: { nome: 'Plus', classe: 'badge-plan--blue' },
  premium: { nome: 'Premium', classe: 'badge-plan--green' },
};

export function selosPlano(plano: PlanoAssinatura | undefined): string {
  const info = PLANO_BADGE[plano ?? 'basico'];
  return `<span class="badge-plan ${info.classe}">Plano ${info.nome}</span>`;
}

// ---------------------------------------------------------------------------
// Ícones (traço, 24x24)
// ---------------------------------------------------------------------------

const ICONES = {
  startup:
    '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/>',
  investidor: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  mentor: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  segmentos: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  match: '<path d="M12 21l-1.4-1.3C5.4 15.1 2 12 2 8.5A5.5 5.5 0 0 1 7.5 3c1.7 0 3.4.8 4.5 2.1A6 6 0 0 1 16.5 3 5.5 5.5 0 0 1 22 8.5c0 3.5-3.4 6.6-8.6 11.2z"/>',
  interesse: '<path d="M4 4h16v12H5.2L4 17.2z"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  caixa: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  estrela: '<path d="M12 2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17l-5.9 3 1.2-6.5L2.5 8.9 9.1 8z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.2A8 8 0 1 1 21 12z"/>',
  pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20c0-2.8-1.7-5.2-4.2-6.1"/>',
} as const;

export type IconePainel = keyof typeof ICONES;

export function iconeSvg(nome: IconePainel, tamanho = 20): string {
  return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`;
}

// ---------------------------------------------------------------------------
// Cabeçalho (hero) do painel
// ---------------------------------------------------------------------------

export interface AcaoHero {
  href: string;
  rotulo: string;
  /** Se informado, vira um <button> com esse id (em vez de um link). */
  botaoId?: string;
  /** true = botão claro de destaque; false = botão vazado. */
  principal?: boolean;
}

export interface OpcoesHero {
  /** HTML do avatar (já pronto, ex.: avatarImg(...)). */
  avatar: string;
  titulo: string;
  /** Plano atual: aparece no canto superior direito do cabeçalho. */
  plano?: PlanoAssinatura;
  /** Mostra o selo de verificado (estilo Instagram) ao lado do nome. */
  verificado?: boolean;
  subtitulo: string;
  /** HTML dos selos (planos, "Mentor da Rede Parceira" etc.). */
  selos?: string;
  acoes?: AcaoHero[];
  aviso?: string;
}

/** Selo de verificado, no estilo do Instagram (círculo recortado azul com check). */
export function iconeVerificado(titulo = 'Perfil verificado pela StartMatch'): string {
  return `<span class="selo-ig" title="${escapeHtml(titulo)}" aria-label="${escapeHtml(titulo)}" role="img"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1d9bf0" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"/><path fill="#fff" d="M10.5 16.2l-3.3-3.3 1.4-1.4 1.9 1.9 4.9-4.9 1.4 1.4z"/></svg></span>`;
}

/** "Olá, Nome": sem nome próprio usa a forma neutra (ex.: "investidor(a)"). */
export function saudacao(primeiroNome: string): string {
  const neutro = primeiroNome.trim().match(/^(investidor|mentor|usu[aá]rio)a?$/i);
  return `Olá, ${neutro ? `${neutro[1].toLowerCase()}(a)` : primeiroNome}`;
}

export function heroPainel(o: OpcoesHero): string {
  const acoes = (o.acoes ?? [])
    .map((a) => {
      // principal = azul ("Buscar ..."); os demais = degradê azul→verde ("Simulação de match")
      const classe = `painel-btn ${a.principal ? 'painel-btn--principal' : 'painel-btn--secundario'}`;
      return a.botaoId
        ? `<button type="button" class="${classe}" id="${a.botaoId}">${escapeHtml(a.rotulo)}</button>`
        : `<a class="${classe}" href="${a.href}">${escapeHtml(a.rotulo)}</a>`;
    })
    .join('');
  return `
    ${o.plano ? `<div class="painel-hero-plano">${selosPlano(o.plano)}</div>` : ''}
    <div class="painel-hero-avatar">${o.avatar}</div>
    <div class="painel-hero-texto">
      <h1>${escapeHtml(o.titulo)}${o.verificado ? iconeVerificado() : ''}</h1>
      ${o.subtitulo ? `<p>${escapeHtml(o.subtitulo)}</p>` : ''}
      ${o.selos ? `<div class="painel-hero-selos">${o.selos}</div>` : ''}
      ${o.aviso ? `<p class="painel-hero-aviso">${escapeHtml(o.aviso)}</p>` : ''}
    </div>
    ${acoes ? `<div class="painel-hero-acoes">${acoes}</div>` : ''}
  `;
}

// ---------------------------------------------------------------------------
// Indicadores
// ---------------------------------------------------------------------------

export interface Kpi {
  icone: IconePainel;
  /** blue (padrão) | green | sky | violet | amber */
  cor?: 'green' | 'sky' | 'violet' | 'amber';
  valor: string;
  rotulo: string;
  detalhe?: string;
  href?: string;
}

export function kpisPainel(kpis: Kpi[]): string {
  return kpis
    .map((k) => {
      // card moderno: rótulo em cima, número em destaque e o ícone no canto superior direito
      const corpo = `
        <div class="kpi-body">
          <p class="kpi-label">${escapeHtml(k.rotulo)}</p>
          <div class="kpi-numero">${escapeHtml(k.valor)}</div>
          ${k.detalhe ? `<p class="kpi-detalhe">${escapeHtml(k.detalhe)}</p>` : ''}
        </div>
        <span class="kpi-icon${k.cor ? ` kpi-icon--${k.cor}` : ''}" aria-hidden="true">${iconeSvg(k.icone)}</span>`;
      const cor = ` kpi-card--${k.cor ?? 'blue'}`;
      return k.href
        ? `<a class="card kpi-card kpi-card--painel kpi-card--link${cor}" href="${k.href}">${corpo}</a>`
        : `<div class="card kpi-card kpi-card--painel${cor}">${corpo}</div>`;
    })
    .join('');
}

// ---------------------------------------------------------------------------
// Gráfico de segmentos (barras horizontais, uma cor só)
// ---------------------------------------------------------------------------

export function barrasSegmentos(
  contagem: { nome: string; total: number }[],
  maxLinhas = 8,
): string {
  if (!contagem.length) return '<p class="text-muted">Sem dados ainda.</p>';
  const topo = contagem.slice(0, maxLinhas);
  const maior = Math.max(...topo.map((c) => c.total), 1);
  return `
    <ul class="barras">
      ${topo
        .map(
          (c) => `
        <li>
          <span class="barras-rotulo">${escapeHtml(rotuloSegmento(c.nome))}</span>
          <span class="barras-trilho"><span class="barras-barra" style="width:${Math.max(8, Math.round((c.total / maior) * 100))}%"></span></span>
          <span class="barras-valor">${c.total}</span>
        </li>`,
        )
        .join('')}
    </ul>`;
}

// ---------------------------------------------------------------------------
// Filtro por segmento (chips)
// ---------------------------------------------------------------------------

export function chipsFiltro(opcoes: { chave: string; rotulo: string; total: number }[], ativa: string): string {
  return opcoes
    .map(
      (o) =>
        `<button type="button" class="chip-filtro${o.chave === ativa ? ' chip-filtro--ativo' : ''}" data-filtro="${escapeHtml(o.chave)}" aria-pressed="${o.chave === ativa}">${escapeHtml(o.rotulo)} <span>${o.total}</span></button>`,
    )
    .join('');
}

// ---------------------------------------------------------------------------
// Vitrines (cards)
// ---------------------------------------------------------------------------

export function pilulaCompat(score: number | undefined): string {
  if (score === undefined) return '';
  const nivel = score >= 75 ? 'alta' : score >= 50 ? 'media' : 'baixa';
  return `<span class="pilula-compat pilula-compat--${nivel}" title="Compatibilidade calculada pelas regras do StartMatch">${score}% compatível</span>`;
}

/** Abre o card como link (quando há destino) ou como bloco simples. */
function abreCard(href: string): [string, string] {
  return href
    ? [`<a class="vitrine-card" href="${href}">`, '</a>']
    : ['<div class="vitrine-card vitrine-card--estatico">', '</div>'];
}

export function cardVitrineStartup(
  st: Startup,
  o: { href: string; score?: number; logoCor?: number | null } = { href: '#' },
): string {
  const nomes = etiquetasStartup(st);
  const [abre, fecha] = abreCard(o.href);
  return `
    ${abre}
      <div class="vitrine-topo">
        ${avatarImg(st.nomeFantasia, { tipo: 'startup', cor: o.logoCor ?? undefined, tamanho: 52 })}
        <div class="vitrine-titulos">
          <h3>${escapeHtml(st.nomeFantasia)}</h3>
          <p>${escapeHtml(st.cidade)}/${escapeHtml(st.uf)} · ${escapeHtml(ESTAGIO_LABEL[st.estagio] ?? st.estagio)}</p>
        </div>
        <span class="vitrine-ico">${iconeSegmento(nomes, 20)}</span>
      </div>
      <p class="vitrine-texto">${escapeHtml(st.descricao)}</p>
      <ul class="tile-chips">${chipsEtiquetas(nomes)}</ul>
      <div class="vitrine-rodape">
        <span>Busca <strong>${dinheiroCurto(Number(st.investimentoPretendido))}</strong></span>
        ${pilulaCompat(o.score)}
      </div>
    ${fecha}`;
}

export function cardVitrineInvestidor(
  inv: Investidor,
  o: { href: string; genero?: Genero; foto?: string; score?: number; nome?: string } = { href: '#' },
): string {
  const nome = o.nome ?? inv.nome ?? 'Investidor';
  const nomes = (inv.segmentos ?? []).map((s) => s.nome);
  const [abre, fecha] = abreCard(o.href);
  return `
    ${abre}
      <div class="vitrine-topo">
        ${avatarImg(nome, { genero: o.genero, foto: o.foto, tamanho: 52 })}
        <div class="vitrine-titulos">
          <h3>${escapeHtml(nome)}</h3>
          <p>${escapeHtml(TIPO_INVESTIDOR_LABEL[inv.tipo] ?? inv.tipo)} · ${escapeHtml(inv.cidade)}/${escapeHtml(inv.uf)}</p>
        </div>
        <span class="vitrine-ico">${iconeSegmento(nomes, 20)}</span>
      </div>
      <p class="vitrine-texto">${escapeHtml(inv.teseInvestimento)}</p>
      <ul class="tile-chips">${chipsEtiquetas(nomes)}</ul>
      <div class="vitrine-rodape">
        <span>Ticket <strong>${dinheiroCurto(Number(inv.investimentoMin))} a ${dinheiroCurto(Number(inv.investimentoMax))}</strong></span>
        ${pilulaCompat(o.score)}
      </div>
    ${fecha}`;
}

export interface DadosVitrineMentor {
  nome: string;
  genero?: Genero;
  foto?: string;
  cargo: string;
  empresa: string;
  area: string;
  especialidades: string[];
  portoDigital: boolean;
  duracaoMinutos: number;
  modalidade: string;
  href: string;
}

export function cardVitrineMentor(m: DadosVitrineMentor): string {
  const cargoEmpresa = [m.cargo, m.empresa].filter(Boolean).join(' · ');
  const [abre, fecha] = abreCard(m.href);
  return `
    ${abre}
      <div class="vitrine-topo">
        ${avatarImg(m.nome, { genero: m.genero, foto: m.foto, tamanho: 52 })}
        <div class="vitrine-titulos">
          <h3>${escapeHtml(m.nome)}</h3>
          <p>${escapeHtml(cargoEmpresa || m.area)}</p>
        </div>
        <span class="vitrine-ico vitrine-ico--mentor">${iconeSvg('mentor', 20)}</span>
      </div>
      <p class="vitrine-texto">${escapeHtml(m.area)}</p>
      <ul class="tile-chips">
        ${m.portoDigital ? '<li class="chip-porto">Porto Digital</li>' : ''}
        ${m.especialidades
          .slice(0, m.portoDigital ? 2 : 3)
          .map((e) => `<li>${escapeHtml(e)}</li>`)
          .join('')}
      </ul>
      <div class="vitrine-rodape">
        <span>${m.duracaoMinutos} min · <strong>${escapeHtml(m.modalidade)}</strong></span>
      </div>
    ${fecha}`;
}

/** Botão pequeno com seta, no estilo do "Voltar para o site" do login. */
export function botaoSecao(href: string, rotulo: string): string {
  return `<a class="btn-pill btn-pill--sm painel-secao-btn" href="${href}">${escapeHtml(rotulo)}<svg class="btn-pill-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`;
}

/** Bloco com título, frase e conteúdo — usado para organizar o dashboard. */
export function secaoPainel(
  titulo: string,
  frase: string,
  conteudo: string,
  link?: { href: string; rotulo: string; botao?: boolean },
): string {
  // botao: mesmo botão "Voltar para o site" do login (.btn-pill--sm com seta)
  const linkHtml = !link
    ? ''
    : link.botao
      ? botaoSecao(link.href, link.rotulo)
      : `<a class="painel-link" href="${link.href}">${escapeHtml(link.rotulo)} →</a>`;
  return `
    <section class="painel-secao">
      <div class="painel-secao-cab">
        <div>
          <h2>${escapeHtml(titulo)}</h2>
          <p class="text-muted">${escapeHtml(frase)}</p>
        </div>
        ${linkHtml}
      </div>
      ${conteudo}
    </section>`;
}

// ---------------------------------------------------------------------------
// Carrossel (vitrine de 5 mais recentes) e banner da IA
// ---------------------------------------------------------------------------

/**
 * Vitrine dos 5 mais recentes.
 * - Computador: os 5 cards fixos, lado a lado (sem carrossel).
 * - Celular: carrossel automático infinito — a faixa desliza sozinha, sem fim
 *   (os cards são repetidos uma vez para emendar o final no começo).
 * Chame iniciarCarrossel() depois de inserir.
 */
export function carrosselHtml(cards: string[]): string {
  const itens = (copia: boolean): string =>
    cards
      .map((c) => `<div class="carrossel-item${copia ? ' carrossel-item--copia' : ''}"${copia ? ' aria-hidden="true"' : ''}>${c}</div>`)
      .join('');
  // duração proporcional ao número de cards: ~5 s por card, velocidade confortável de leitura
  return `
    <div class="carrossel" data-carrossel style="--carrossel-duracao:${Math.max(cards.length, 1) * 5}s">
      <div class="carrossel-pista" aria-label="Mais recentes">
        <div class="carrossel-trilho">
          ${itens(false)}${itens(true)}
        </div>
      </div>
    </div>`;
}

export function iniciarCarrossel(raiz: ParentNode): void {
  raiz.querySelectorAll<HTMLElement>('[data-carrossel]').forEach((car) => {
    // as cópias só servem para o efeito infinito: fora do teclado
    car.querySelectorAll<HTMLElement>('.carrossel-item--copia a, .carrossel-item--copia button').forEach((el) => {
      el.tabIndex = -1;
    });
    // pausa enquanto o dedo está no card e volta a andar assim que ele sai da tela
    // (também depois de rolar a página); no computador, pausa com o mouse em cima
    const pausar = (): void => car.classList.add('is-pausado');
    const continuar = (): void => car.classList.remove('is-pausado');
    car.addEventListener('touchstart', pausar, { passive: true });
    car.addEventListener('touchend', continuar, { passive: true });
    car.addEventListener('touchcancel', continuar, { passive: true });
    car.addEventListener('mouseenter', pausar);
    car.addEventListener('mouseleave', continuar);
  });
}

export interface OpcoesBannerIa {
  titulo: string;
  texto: string;
  href: string;
  rotulo: string;
}

/** Banner com a imagem da mão e do robô (banner.png no computador, banner2.ia.mobile.png no celular). */
export function bannerIaHtml(o: OpcoesBannerIa): string {
  return `
    <section class="banner-ia" aria-label="Análise com IA">
      <div class="banner-ia-texto">
        <h2>${escapeHtml(o.titulo)}</h2>
        <p>${escapeHtml(o.texto)}</p>
      </div>
      <div class="banner-ia-cta">
        <a class="btn-pill banner-ia-btn" href="${o.href}">${escapeHtml(o.rotulo)}</a>
      </div>
    </section>`;
}
