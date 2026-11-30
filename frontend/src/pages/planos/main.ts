// Tela: Planos (Área Pública) — lógica
// ======================================
// Página de apresentação de preços — sem chamadas de API. Os cards de Startups e
// Investidores são montados a partir de scripts/planos.ts (uma única definição
// dos planos, a mesma usada na tela "Plano" da área logada). A tela "Plano"
// dentro da área logada (src/pages/plano/) mostra o plano ATUAL do usuário.

import { checklistHtml, PLANO_MENTOR, PLANOS_INVESTIDOR, PLANOS_STARTUP, type PlanoDef } from '../../scripts/planos';
import { initPublicNav } from '../../scripts/publicNav';
import { initReveal } from '../../scripts/reveal';

function cardsHtml(planos: PlanoDef[]): string {
  return planos
    .map(
      (p, i) => `
    <div class="card plan-card--${p.classe} sm-reveal" style="animation-delay: ${i * 0.05}s">
      <div class="card-title plan-head"><span class="${p.badge}">${p.nome}</span><span class="plan-price">${p.preco}</span></div>
      <p class="plan-resumo">${p.resumo}</p>
      ${checklistHtml(p)}
    </div>`,
    )
    .join('');
}

(document.getElementById('planos-startup') as HTMLElement).innerHTML = cardsHtml(PLANOS_STARTUP);
(document.getElementById('planos-investidor') as HTMLElement).innerHTML = cardsHtml(PLANOS_INVESTIDOR);
(document.getElementById('planos-mentor') as HTMLElement).innerHTML = cardsHtml([PLANO_MENTOR]);

initReveal();
initPublicNav();
