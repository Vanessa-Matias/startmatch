// Tela: Dashboard do Mentor — lógica
// ====================================
// Busca GET /mentors/me e junta com os dados da área do mentor que ficam no
// navegador (scripts/mentorDemo.ts):
//   - cabeçalho: foto, nome, cargo e empresa salvos na tela Perfil
//   - indicadores: solicitações pendentes e próximas sessões (tela
//     Solicitações), horas realizadas (Histórico) e startups na plataforma
//   - vitrine de startups (API + perfis de exemplo da demonstração) para o
//     mentor conhecer quem pode precisar da sua ajuda.

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { avatarImg } from '../../scripts/avatars';
import { DEMO_STARTUPS } from '../../scripts/demoData';
import { escapeHtml } from '../../scripts/investidor';
import {
  carregarMentoriasDoMentor,
  formatarHoras,
  lerPerfilExtra,
  MODALIDADE_LABEL,
  proximasSessoes,
  solicitacoesPendentes,
  totalHoras,
} from '../../scripts/mentorDemo';
import { renderNav } from '../../scripts/nav';
import { cardVitrineStartup, chipsEtiquetas, heroPainel, kpisPainel, secaoPainel } from '../../scripts/painel';
import { extraStartup } from '../../scripts/perfilExtra';
import type { Mentor, Startup } from '../../scripts/types';

const usuario = requireAuth(['mentor']);

renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const heroEl = document.getElementById('painel-hero') as HTMLElement;
const kpisEl = document.getElementById('painel-kpis') as HTMLElement;
const solicEl = document.getElementById('lista-solicitacoes') as HTMLElement;
const resumoMentoriaEl = document.getElementById('resumo-mentoria') as HTMLElement;
const vitrineEl = document.getElementById('vitrine-startups') as HTMLElement;

/**
 * Selo da área: no celular a última palavra desce para a 2ª linha
 * ("Growth e captação de" / "investimento"), e o selo fica do tamanho do texto.
 */
function seloArea(area: string): string {
  const palavras = (area || '').trim().split(/\s+/);
  if (palavras.length < 3) return `<span class="badge-eyebrow">${escapeHtml(area)}</span>`;
  const ultima = palavras.pop() as string;
  return `<span class="badge-eyebrow badge-area"><span class="badge-area-texto"><span class="badge-area-l1">${escapeHtml(palavras.join(' '))}</span> <span class="badge-area-l2">${escapeHtml(ultima)}</span></span></span>`;
}

function renderHero(mentor: Mentor): void {
  const extra = lerPerfilExtra(mentor.id);
  const nome = extra.nome || mentor.nome || usuario.nome || 'Mentor';
  const cargoEmpresa = [extra.cargo, extra.empresa].filter(Boolean).join(' · ');

  const selos = [
    mentor.vinculoPortoDigital
      ? '<span class="badge-eyebrow badge-eyebrow--green">Mentor da Rede Parceira</span>'
      : '<span class="badge-eyebrow badge-eyebrow--sky">Mentor independente</span>',
    seloArea(mentor.areaAtuacao),
    extra.anosExperiencia
      ? `<span class="badge-eyebrow badge-eyebrow--gray">${extra.anosExperiencia} anos de experiência</span>`
      : '',
  ].join('');

  heroEl.innerHTML = heroPainel({
    // sem foto salva: usa a foto fictícia (gerada por IA) do Rafael Cavalcanti
    avatar: avatarImg(nome, { foto: extra.foto || '/imagens/mentores/rafael-cavalcanti.png', tamanho: 92 }),
    // sempre a forma neutra, ao lado da foto
    titulo: 'Olá, mentor(a)',
    verificado: true,
    subtitulo: cargoEmpresa,
    selos,
    acoes: [
      { href: '../solicitacoes/index.html', rotulo: 'Ver solicitações', principal: true },
      { href: '../agenda/index.html', rotulo: 'Minha agenda' },
    ],
  });
}

function renderSolicitacoes(): void {
  const pendentes = solicitacoesPendentes();
  if (!pendentes.length) {
    solicEl.innerHTML = `
      <p class="text-muted" style="margin:0 0 12px">Nenhuma solicitação pendente. Quando uma startup pedir mentoria, ela aparece aqui.</p>
      <a class="btn-pill btn-pill--sm" href="../solicitacoes/index.html">Abrir solicitações</a>`;
    return;
  }
  solicEl.innerHTML = `
    <ul class="lista-solic">
      ${pendentes
        .slice(0, 3)
        .map(
          (s) => `
        <li>
          ${avatarImg(s.startup, { tipo: 'startup', tamanho: 44 })}
          <div>
            <strong>${escapeHtml(s.startup)}</strong>
            <small>${escapeHtml(s.tema)} · ${escapeHtml(s.data)}, ${escapeHtml(s.horario)}</small>
          </div>
        </li>`,
        )
        .join('')}
    </ul>
    <p style="margin:14px 0 0"><a class="btn-pill btn-pill--sm" href="../solicitacoes/index.html">Responder (${pendentes.length})</a></p>`;
}

function renderResumoMentoria(mentor: Mentor): void {
  resumoMentoriaEl.innerHTML = `
    <p class="dados-tese">${escapeHtml(mentor.bio || 'Adicione uma bio ao seu perfil.')}</p>
    <dl class="dados-lista">
      <div><dt>Disponível</dt><dd>${escapeHtml(mentor.disponibilidade || '—')}</dd></div>
      <div><dt>Duração</dt><dd>${mentor.duracaoMinutos} minutos</dd></div>
      <div><dt>Modalidade</dt><dd>${escapeHtml(MODALIDADE_LABEL[mentor.modalidade] ?? mentor.modalidade)}</dd></div>
      <div><dt>Por mês</dt><dd>até ${mentor.mentoriasPorMes} mentorias</dd></div>
      <div><dt>Temas</dt><dd><ul class="tile-chips" style="margin:0">${chipsEtiquetas(mentor.especialidades ?? [], 6)}</ul></dd></div>
    </dl>`;
}

/** Startups da API + as de exemplo, sem repetir nomes. */
function todasAsStartups(reais: Startup[]): Startup[] {
  const nomes = new Set(reais.map((s) => s.nomeFantasia.trim().toLowerCase()));
  return [...reais, ...DEMO_STARTUPS.filter((d) => !nomes.has(d.nomeFantasia.trim().toLowerCase()))];
}

function renderVitrine(startups: Startup[]): void {
  // sem link: o mentor não abre o perfil público das startups
  const card = (st: Startup): string => cardVitrineStartup(st, { href: '', logoCor: extraStartup(st).logoCor });
  const primeiras = startups.slice(0, 5).map(card).join('');
  const resto = startups.slice(5);
  // só as 5 primeiras; o botão abaixo do último card mostra as demais aqui mesmo
  // (o mentor não tem a tela de busca)
  vitrineEl.innerHTML = secaoPainel(
    'Startups na plataforma',
    `${startups.length} startups de vários segmentos buscam investimento e mentoria.`,
    `<div class="vitrine-grade" id="grade-startups">${primeiras}</div>
     ${
       resto.length
         ? `<div class="vitrine-mais"><button type="button" class="btn-pill btn-pill--sm painel-secao-btn" id="btn-todas-startups">Ver todas as ${startups.length} startups<svg class="btn-pill-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`
         : ''
     }`,
  );
  vitrineEl.querySelector('#btn-todas-startups')?.addEventListener('click', (e) => {
    vitrineEl.querySelector('#grade-startups')?.insertAdjacentHTML('beforeend', resto.map(card).join(''));
    (e.currentTarget as HTMLElement).closest('.vitrine-mais')?.remove();
  });
}

async function init(): Promise<void> {
  const mentor = await api.get<Mentor>('/mentors/me');
  renderHero(mentor);
  renderResumoMentoria(mentor);

  // pendentes, próximas sessões e horas realizadas vêm de GET /mentorias
  await carregarMentoriasDoMentor().catch(() => undefined);
  renderSolicitacoes();

  const paginaStartups = await api
    .get<{ items: Startup[] }>('/startups?limit=100')
    .catch(() => ({ items: [] as Startup[] }));
  const startups = todasAsStartups(paginaStartups.items);

  kpisEl.innerHTML = kpisPainel([
    { icone: 'chat', cor: 'amber', valor: String(solicitacoesPendentes().length), rotulo: 'Solicitações pendentes', href: '../solicitacoes/index.html' },
    { icone: 'calendario', valor: String(proximasSessoes().length), rotulo: 'Próximas sessões', href: '../agenda/index.html' },
    { icone: 'relogio', cor: 'green', valor: formatarHoras(totalHoras()), rotulo: 'Horas de mentoria', href: '../historico-mentorias/index.html' },
    { icone: 'startup', cor: 'violet', valor: String(startups.length), rotulo: 'Startups na plataforma', detalhe: 'Voluntário · sem mensalidade' },
  ]);

  renderVitrine(startups);
}

init().catch((error) => {
  heroEl.innerHTML = `<p class="form-error">${
    error instanceof ApiError ? escapeHtml(error.message) : 'Erro ao carregar dashboard.'
  }</p>`;
});
