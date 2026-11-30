// src/scripts/planos.ts
// ======================
// UMA definição dos planos (Básico, Plus e Premium) de startups e investidores.
// Alimenta a página pública de Planos, a tela "Plano e assinatura", as opções do
// formulário de perfil e as regras de bloqueio das telas (IA, eventos etc.).
//
// Regra de ouro: cada plano inclui tudo do anterior; o Premium sempre tem mais.
//
// Só texto e regras do front-end; os limites reais de interesses e mentorias são
// validados no backend (backend/src/common/plan-limits.ts).

import type { PlanoAssinatura } from './types';

export type PapelAssinante = 'startup' | 'investidor';

export interface PlanoDef {
  plano: PlanoAssinatura;
  nome: string;
  preco: string;
  /** Variante visual do card (classes .plan-card--basic|plus|premium|mentor). */
  classe: 'basic' | 'plus' | 'premium' | 'mentor';
  /** Classe do selo (badge-plan). */
  badge: string;
  /** Frase curta sob o preço. */
  resumo: string;
  /** Linha que explica o que vem do plano anterior (vazia no Básico). */
  herda: string;
  /** Itens do checklist. */
  recursos: string[];
}

/** Mentorias por mês de cada plano de startup (iguais às do backend). */
export const MENTORIAS_POR_MES: Record<PlanoAssinatura, number> = {
  basico: 0,
  plus: 2,
  premium: 3,
};

export const PLANOS_STARTUP: PlanoDef[] = [
  {
    plano: 'basico',
    nome: 'Básico',
    preco: 'Grátis',
    classe: 'basic',
    badge: 'badge-plan badge-plan--gray',
    resumo: 'Para começar a aparecer para os investidores.',
    herda: '',
    recursos: [
      'Perfil público da startup',
      'Até 3 interesses por mês',
      'Busca com filtros básicos',
      'Conversa com o investidor depois do match',
      'Resumo dos 2 próximos eventos',
    ],
  },
  {
    plano: 'plus',
    nome: 'Plus',
    preco: 'R$ 550/mês',
    classe: 'plus',
    badge: 'badge-plan badge-plan--blue',
    resumo: 'Para quem quer falar com mais investidores.',
    herda: 'Tudo do Básico, e mais:',
    recursos: [
      'Interesses ilimitados',
      '2 mentorias por mês com a rede de mentores',
      'IA que indica os investidores mais compatíveis',
      'Vídeo de pitch para divulgar a sua startup',
      'Calendário completo de eventos e workshops',
    ],
  },
  {
    plano: 'premium',
    nome: 'Premium',
    preco: 'R$ 800/mês',
    classe: 'premium',
    badge: 'badge-plan badge-plan--green',
    resumo: 'Para quem quer ir mais longe e aparecer primeiro.',
    herda: 'Tudo do Plus, e mais:',
    recursos: [
      '3 mentorias por mês',
      'Análise da IA explicada: por que cada investidor combina',
      'Prioridade no match e perfil em destaque',
      'Selo de startup verificada',
      'Relatório de compatibilidade',
      'Editais, hackathons e eventos de tecnologia',
    ],
  },
];

export const PLANOS_INVESTIDOR: PlanoDef[] = [
  {
    plano: 'basico',
    nome: 'Básico',
    preco: 'Grátis',
    classe: 'basic',
    badge: 'badge-plan badge-plan--gray',
    resumo: 'Para conhecer as startups do Nordeste.',
    herda: '',
    recursos: [
      'Dashboard simples',
      'Até 3 interesses por mês',
      'Filtros básicos de busca',
      'Conversa com a startup depois do match',
      'Resumo dos 2 próximos eventos',
    ],
  },
  {
    plano: 'plus',
    nome: 'Plus',
    preco: 'R$ 700/mês',
    classe: 'plus',
    badge: 'badge-plan badge-plan--blue',
    resumo: 'Para quem investe com frequência.',
    herda: 'Tudo do Básico, e mais:',
    recursos: [
      'Dashboard completo com indicadores',
      'Filtros avançados de busca',
      'Interesses ilimitados',
      'IA que indica as startups mais compatíveis',
      'Vídeo de pitch das startups no perfil',
      'Calendário completo de eventos e workshops',
    ],
  },
  {
    plano: 'premium',
    nome: 'Premium',
    preco: 'R$ 1.200/mês',
    classe: 'premium',
    badge: 'badge-plan badge-plan--green',
    resumo: 'Para quem quer sair na frente nas oportunidades.',
    herda: 'Tudo do Plus, e mais:',
    recursos: [
      'Aviso de novas startups compatíveis',
      'Análise da IA explicada: por que cada startup combina',
      'Seção Premium com startups em destaque',
      'Relatórios e exportação de listas',
      'Editais, hackathons e eventos de tecnologia',
    ],
  },
];

/** Mentores não pagam: o card mostra o que eles ganham ao mentorar. */
export const PLANO_MENTOR: PlanoDef = {
  plano: 'basico',
  nome: 'Grátis',
  preco: 'Mentoria voluntária',
  classe: 'mentor',
  badge: 'badge-plan badge-plan--green',
  resumo:
    'Mentores não pagam assinatura. As mentorias são voluntárias: você escolhe os dias da semana e o melhor horário para mentorar as startups.',
  herda: 'E o que você ganha com isso?',
  recursos: [
    'Selo de mentor verificado',
    'Perfil em destaque junto com os outros mentores',
    'Biografia no perfil: quem você é e o que você faz',
    'Vitrine divulgada, com links para o seu LinkedIn, Instagram e canal no YouTube',
    'Contato com startups e investidores sem depender de match',
    'Informações sobre eventos e workshops de tecnologia',
    'Certificado de cada mentoria realizada, exportável para o LinkedIn',
    'Quer oferecer seus serviços à parte? Fica a seu critério',
  ],
};

export function planosDe(papel: PapelAssinante): PlanoDef[] {
  return papel === 'startup' ? PLANOS_STARTUP : PLANOS_INVESTIDOR;
}

// ---------------------------------------------------------------------------
// Regras de acesso por plano (usadas pelas telas)
// ---------------------------------------------------------------------------

/** Interesses por mês no plano Básico. Plus e Premium: sem limite. */
export const LIMITE_INTERESSES_BASICO = 3;

/** Plus e Premium usam a IA para ordenar os perfis mais compatíveis. */
export function temIa(plano: PlanoAssinatura): boolean {
  return plano === 'plus' || plano === 'premium';
}

/** Só o Premium vê o porquê de cada recomendação da IA. */
export function temAnaliseExplicada(plano: PlanoAssinatura): boolean {
  return plano === 'premium';
}

export type NivelEventos = 'resumo' | 'completo' | 'premium';

/** Básico: resumo; Plus: calendário completo; Premium: + editais e hackathons. */
export function nivelEventos(plano: PlanoAssinatura): NivelEventos {
  return plano === 'premium' ? 'premium' : plano === 'plus' ? 'completo' : 'resumo';
}

/** Perfil em destaque (aparece primeiro) é do Premium. */
export function emDestaque(plano: PlanoAssinatura | undefined): boolean {
  return plano === 'premium';
}

// ---------------------------------------------------------------------------
// HTML dos cards (checklist)
// ---------------------------------------------------------------------------

const ICONE_CHECK =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

function esc(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Lista com ícone de check para cada recurso. */
export function checklistHtml(def: PlanoDef): string {
  return `
    ${def.herda ? `<p class="plan-herda">${esc(def.herda)}</p>` : ''}
    <ul class="plan-checklist">
      ${def.recursos.map((r) => `<li><span class="plan-check">${ICONE_CHECK}</span><span>${esc(r)}</span></li>`).join('')}
    </ul>`;
}
