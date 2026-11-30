// Tela: Eventos e Editais — lógica
// =================================
// Só cards, um ao lado do outro, no estilo da plataforma do NERD. O card inteiro é um
// link: ao clicar, a pessoa vai para a página oficial do evento ou do edital (nova
// aba). Não existe inscrição dentro do StartMatch. Os dados ficam em eventosData.ts.

import { requireAuth } from '../../scripts/auth';
import { renderNav } from '../../scripts/nav';
import { OPORTUNIDADES, type Oportunidade, type TipoOportunidade } from './eventosData';

const usuario = requireAuth(['admin', 'startup', 'investidor', 'mentor']);
renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const listaEl = document.getElementById('op-lista') as HTMLElement;
const filtrosEl = document.getElementById('op-filtros') as HTMLElement;

type Filtro = 'todos' | TipoOportunidade;
const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'evento', rotulo: 'Eventos' },
  { id: 'edital', rotulo: 'Editais' },
];
const VAZIO: Record<Filtro, string> = {
  todos: 'Nenhuma oportunidade cadastrada no momento.',
  evento: 'Nenhum evento cadastrado no momento.',
  edital: 'Nenhum edital aberto no momento. Volte em breve.',
};

let filtro: Filtro = 'todos';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function escapeHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function partes(iso: string): { d: number; m: number; a: number } {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { d, m, a };
}

function dataTexto(o: Oportunidade): string {
  if (o.dataTexto) return o.dataTexto;
  const i = partes(o.inicio);
  const f = partes(o.fim);
  if (o.inicio.slice(0, 10) === o.fim.slice(0, 10)) return `${i.d} ${MESES[i.m - 1]} ${i.a}`;
  if (i.m === f.m && i.a === f.a) return `${i.d} a ${f.d} ${MESES[f.m - 1]} ${f.a}`;
  return `${i.d} ${MESES[i.m - 1]} a ${f.d} ${MESES[f.m - 1]} ${f.a}`;
}

function encerrada(o: Oportunidade): boolean {
  // vale até o fim do dia do último dia
  return new Date(`${o.fim.slice(0, 10)}T23:59:59`).getTime() < Date.now();
}

/** Quem encerra primeiro aparece primeiro; as encerradas vão para o fim. */
function ordenadas(lista: Oportunidade[]): Oportunidade[] {
  return [...lista].sort((a, b) => {
    const ea = encerrada(a);
    const eb = encerrada(b);
    if (ea !== eb) return ea ? 1 : -1;
    return ea ? b.fim.localeCompare(a.fim) : a.fim.localeCompare(b.fim);
  });
}

const SETA =
  '<svg class="op-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

function cartao(o: Oportunidade): string {
  const fim = encerrada(o);
  const selos = [...(o.selos ?? [])];
  if (fim) selos.push('Encerrado');
  const rotuloTipo = o.tipo === 'edital' ? 'Edital' : 'Evento';
  const imagem = o.imagem
    ? `<div class="op-imagem"><img src="${escapeHtml(o.imagem)}" alt="Divulgação: ${escapeHtml(o.titulo)}" loading="lazy" style="object-position:${escapeHtml(o.imagemPosicao ?? 'center')}" /></div>`
    : '';
  return `
    <a class="op-card${fim ? ' op-card--fim' : ''}" href="${escapeHtml(o.link)}" target="_blank" rel="noopener noreferrer">
      ${imagem}
      <div class="op-corpo">
        <div class="op-tags">
          <span class="op-tag op-tag--${o.tipo}">${rotuloTipo}</span>
          ${selos.map((s) => `<span class="op-selo${s === 'Encerrado' ? ' op-selo--fim' : ''}">${escapeHtml(s)}</span>`).join('')}
          ${SETA}
        </div>
        <h2>${escapeHtml(o.titulo)}</h2>
        <p>${escapeHtml(o.resumo)}</p>
        <div class="op-rodape">${escapeHtml(o.cidade)} · ${escapeHtml(dataTexto(o))}<span class="sr-only"> (abre a página oficial em uma nova aba)</span></div>
      </div>
    </a>`;
}

function desenharFiltros(): void {
  filtrosEl.innerHTML = FILTROS.map(
    (f) =>
      `<button type="button" class="op-filtro${f.id === filtro ? ' is-ativo' : ''}" data-filtro="${f.id}" aria-pressed="${f.id === filtro}">${f.rotulo}</button>`,
  ).join('');
}

function desenhar(): void {
  desenharFiltros();
  const itens = ordenadas(OPORTUNIDADES.filter((o) => filtro === 'todos' || o.tipo === filtro));
  listaEl.innerHTML = itens.length
    ? itens.map(cartao).join('')
    : `<p class="text-muted op-vazio">${VAZIO[filtro]}</p>`;
}

filtrosEl.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-filtro]');
  if (!b) return;
  filtro = b.dataset.filtro as Filtro;
  desenhar();
});

desenhar();
