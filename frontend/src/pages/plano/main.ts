// Tela: Plano e assinatura — lógica
//
// Mostra os planos correspondentes ao tipo
// de usuário logado, com os mesmos nomes,
// badges e preços da página pública de Planos.
//
// A seleção e o pagamento (cartão ou PIX) são
// tratados somente no frontend nesta etapa —
// ver scripts/payment.ts.

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { renderNav } from '../../scripts/nav';
import { createPayment } from '../../scripts/payment';
import { checklistHtml, planosDe, type PlanoDef } from '../../scripts/planos';
import { definirPlanoSimulado, planoEfetivo } from '../../scripts/perfilExtra';
import type {
  Investidor,
  PlanoAssinatura,
  Startup,
} from '../../scripts/types';

// Mentores são voluntários e não têm plano: quem chegar aqui volta ao painel.
const usuario = requireAuth([
  'startup',
  'investidor',
  'mentor',
]);

if (usuario.tipo === 'mentor') {
  window.location.replace('../dashboard-mentor/index.html');
}

renderNav(
  document.getElementById('nav-links') as HTMLElement,
  usuario.tipo,
);

const planoAtualEl =
  document.getElementById('plano-atual') as HTMLElement;

const donoPlano = usuario.tipo === 'startup' ? 'startup' : 'investidor';

/** Nome do último plano escolhido (para aplicar depois do pagamento simulado). */
let ultimoPlanoEscolhido = '';

/** Card "Plano atual" no mesmo visual dos cards de plano (cor do nível). */
function renderPlanoAtual(plano: PlanoAssinatura): void {
  const def = planosDe(donoPlano).find((p) => p.plano === plano);
  if (!def) return;
  planoAtualEl.className = `card plan-card plan-card--${def.classe} plano-atual-card`;
  planoAtualEl.innerHTML = `
    <div class="plano-atual-topo">
      <span class="plano-atual-rotulo">Plano atual</span>
      <span class="${def.badge}">${def.nome}</span>
    </div>
    <p class="plano-atual-texto">Você está no plano <strong>${def.nome}</strong> · ${def.preco}</p>
    <p class="plano-atual-resumo text-muted">${def.resumo}</p>
  `;
}

const comparacaoEl =
  document.getElementById('planos-comparacao') as HTMLDivElement;

const errorEl =
  document.getElementById('form-error') as HTMLParagraphElement;

const pagamento = createPayment(
  document.getElementById('pagamento-area') as HTMLElement,
  {
    onPaid: () => {
      marcarSelecionado('');
      // pagamento simulado: o plano escolhido vira o plano atual da demonstração
      const escolhido = planosDe(donoPlano).find((p) => p.nome === ultimoPlanoEscolhido)?.plano;
      if (escolhido) {
        definirPlanoSimulado(donoPlano, escolhido);
        renderPlanoAtual(escolhido);
        renderComparacao(escolhido);
      }
    },
  },
);

/*
 * ================================
 * PLANOS (iguais aos da página pública /planos)
 * ================================
 * badge: classe do badge do nome do plano.
 */

/*
 * ================================
 * SELEÇÃO DO PLANO
 * ================================
 */

function marcarSelecionado(nome: string): void {
  document
    .querySelectorAll('.plan-card')
    .forEach((card) => {
      card.classList.toggle(
        'plan-selected',
        nome !== '' && card.getAttribute('data-plano') === nome,
      );
    });
}

function selecionarPlano(nome: string, preco: string): void {
  ultimoPlanoEscolhido = nome;
  marcarSelecionado(nome);
  pagamento.open(`Plano ${nome} — ${preco}`, nome);
}

/*
 * ================================
 * RENDERIZAÇÃO DOS PLANOS
 * ================================
 */

function renderComparacao(planoAtual: PlanoAssinatura): void {
  const planos: PlanoDef[] = planosDe(usuario.tipo === 'startup' ? 'startup' : 'investidor');

  comparacaoEl.innerHTML = `
    <div class="grid plan-grid">
      ${planos
        .map((plano) => {
          const ativo = plano.plano === planoAtual.toLowerCase();

          // O Básico é gratuito: não abre pagamento.
          let acao = '';
          if (ativo) {
            acao = '<span class="badge badge-success">Plano atual</span>';
          } else if (plano.plano !== 'basico') {
            acao = `
              <button
                type="button"
                class="btn btn-primary btn-escolher-plano"
                data-plano="${plano.nome}"
                data-preco="${plano.preco}"
              >
                Assinar plano
              </button>
            `;
          }

          return `
            <div
              class="card plan-card plan-card--${plano.classe} ${ativo ? 'plan-current' : ''}"
              data-plano="${plano.nome}"
            >
              <div class="card-title plan-head">
                <span class="${plano.badge}">${plano.nome}</span>
                <span class="plan-price">${plano.preco}</span>
              </div>

              <p class="plan-resumo">${plano.resumo}</p>
              ${checklistHtml(plano)}

              ${acao ? `<div class="plan-actions">${acao}</div>` : ''}
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  document
    .querySelectorAll<HTMLButtonElement>('.btn-escolher-plano')
    .forEach((button) => {
      button.addEventListener('click', () => {
        const nome = button.dataset.plano ?? '';
        const preco = button.dataset.preco ?? '';
        if (!nome || nome === 'Básico') {
          return;
        }
        selecionarPlano(nome, preco);
      });
    });
}

/*
 * ================================
 * CARREGAMENTO DO PERFIL
 * ================================
 */

async function init(): Promise<void> {
  if (usuario.tipo === 'mentor') return;

  const path = usuario.tipo === 'startup' ? '/startups/me' : '/investors/me';

  // mesmo plano que o painel mostra (na demonstração, startup e investidor estão no Premium)
  const perfil = await api.get<Startup | Investidor>(path).catch(() => null);
  const planoAtual = planoEfetivo(donoPlano, perfil?.planoAssinatura);

  renderPlanoAtual(planoAtual);
  renderComparacao(planoAtual);
}

init().catch((error) => {
  errorEl.textContent =
    error instanceof ApiError
      ? error.message
      : 'Erro ao carregar plano.';
});
