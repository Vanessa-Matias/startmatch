// Tela: Relatórios — lógica (investidor e startup)
// =================================================
//
// Busca GET /interests/sent, /interests/received e /matches e calcula, no próprio
// frontend, os indicadores. Os cards usam o mesmo visual dos indicadores do painel
// (kpisPainel). Sem dados (ou sem API), mostra números simulados da demonstração.

import { api } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { renderNav } from '../../scripts/nav';
import { kpisPainel, secaoPainel } from '../../scripts/painel';
import type { Interesse, Match } from '../../scripts/types';

const usuario = requireAuth(['investidor', 'startup']);
renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const ehStartup = usuario.tipo === 'startup';
const outro = ehStartup ? 'investidores' : 'startups';

const metricasEl = document.getElementById('metricas') as HTMLElement;
const funilEl = document.getElementById('funil') as HTMLElement;
const fraseEl = document.getElementById('relatorios-frase');
if (fraseEl) {
  fraseEl.textContent = ehStartup
    ? 'Como os investidores estão respondendo à sua startup na plataforma.'
    : 'Visão geral do seu desempenho e das suas conexões com startups.';
}

interface Numeros {
  enviados: number;
  recebidos: number;
  matches: number;
  scoreMedio: number;
  simulado: boolean;
}

/** Números da demonstração (usados quando ainda não há atividade). */
const SIMULADO: Numeros = ehStartup
  ? { enviados: 6, recebidos: 9, matches: 4, scoreMedio: 81, simulado: true }
  : { enviados: 12, recebidos: 5, matches: 4, scoreMedio: 78, simulado: true };

/** Desiste da API depois de alguns segundos (no celular ela podia ficar pendurada). */
function comLimite<T>(promessa: Promise<T>, padrao: T, ms = 4000): Promise<T> {
  return Promise.race([
    promessa.catch(() => padrao),
    new Promise<T>((resolve) => window.setTimeout(() => resolve(padrao), ms)),
  ]);
}

async function carregar(): Promise<Numeros> {
  const [enviados, recebidos, matches] = await Promise.all([
    comLimite(api.get<Interesse[]>('/interests/sent'), [] as Interesse[]),
    comLimite(api.get<Interesse[]>('/interests/received'), [] as Interesse[]),
    comLimite(api.get<Match[]>('/matches'), [] as Match[]),
  ]);
  if (!enviados.length && !recebidos.length && !matches.length) return SIMULADO;
  const scoreMedio = matches.length
    ? Math.round(matches.reduce((s, m) => s + m.scoreCompatibilidade, 0) / matches.length)
    : 0;
  return { enviados: enviados.length, recebidos: recebidos.length, matches: matches.length, scoreMedio, simulado: false };
}

function barra(rotulo: string, valor: number, maior: number, detalhe: string): string {
  const largura = maior ? Math.max(6, Math.round((valor / maior) * 100)) : 0;
  return `
    <li>
      <span class="barras-rotulo">${rotulo}</span>
      <span class="barras-trilho"><span class="barras-barra" style="width:${largura}%"></span></span>
      <span class="barras-valor">${valor}</span>
      <small class="funil-detalhe">${detalhe}</small>
    </li>`;
}

function render(n: Numeros): void {
  const taxa = n.enviados ? Math.round((n.matches / n.enviados) * 100) : 0;

  metricasEl.innerHTML = kpisPainel([
    { icone: 'interesse', valor: String(n.enviados), rotulo: 'Interesses enviados', detalhe: `${outro} em que você demonstrou interesse` },
    { icone: 'chat', cor: 'sky', valor: String(n.recebidos), rotulo: 'Interesses recebidos', detalhe: `${outro} interessados em você` },
    { icone: 'match', cor: 'green', valor: String(n.matches), rotulo: 'Matches confirmados', detalhe: 'interesse mútuo, conversa aberta', href: '../matches/index.html' },
    { icone: 'estrela', cor: 'violet', valor: `${n.scoreMedio}%`, rotulo: 'Compatibilidade média', detalhe: `taxa de conversão de ${taxa}%` },
  ]);

  const maior = Math.max(n.enviados, n.recebidos, n.matches, 1);
  funilEl.innerHTML = secaoPainel(
    'Funil de conexões',
    n.simulado
      ? 'Números simulados da demonstração: mudam conforme você usa a plataforma.'
      : 'Do primeiro interesse ao match.',
    `<div class="card funil-card"><ul class="barras funil">
      ${barra('Enviados', n.enviados, maior, 'seus interesses')}
      ${barra('Recebidos', n.recebidos, maior, 'interesses em você')}
      ${barra('Matches', n.matches, maior, `${taxa}% dos enviados`)}
    </ul></div>`,
  );
}

// mostra os números fictícios na hora (nunca fica em "Calculando…") e troca
// pelos reais quando a API responder com atividade de verdade
render(SIMULADO);
void carregar().then((n) => {
  if (!n.simulado) render(n);
});
