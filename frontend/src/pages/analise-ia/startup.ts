// Tela: Análise com IA (Startup) — lógica
// ========================================
//
// Mesma tela e mesmas etapas da visão do investidor, com o
// lado invertido: a startup logada é comparada com os INVESTIDORES cadastrados.
//
// 1) "Analisar com IA": envia a ficha da startup e as fichas dos investidores para
//    POST /ai/recomendar-investidores. As regras decidem; a IA escreve a
//    justificativa. Se a IA não responder, as MESMAS regras rodam no navegador.
// 2) "Modo de teste": 2 cenários (investidores compatíveis e incompatíveis com a
//    startup). Nada é gravado no banco e nada aparece antes de a pessoa pedir.

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import { renderNav } from '../../scripts/nav';
import { avatarImg } from '../../scripts/avatars';
import { escapeHtml, TIPO_INVESTIDOR_LABEL } from '../../scripts/investidor';
import { DEMO_INVESTIDORES } from '../../scripts/demoData';
import { extraInvestidor, dinheiroCurto } from '../../scripts/perfilExtra';
import {
  recomendarInvestidoresLocal,
  type Decisao,
  type DestaqueInvestidor,
  type EstagioChave,
  type FichaInvestidorComId,
  type FichaStartup,
  type RegraVerificada,
  type RespostaRecomendacaoInvestidores,
} from '../../scripts/iaLocal';
import type { Investidor, PaginatedResponse, Startup } from '../../scripts/types';

const usuario = requireAuth(['startup']);
renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

// ---------------------------------------------------------------------------
// Textos da tela adaptados para a startup (o HTML é o mesmo do investidor)
// ---------------------------------------------------------------------------
function texto(seletor: string, valor: string): void {
  const el = document.querySelector<HTMLElement>(seletor);
  if (el) el.textContent = valor;
}

document.title = 'StartMatch — Análise com IA';
texto('.ia-header p', 'Encontre os investidores mais alinhados à sua startup.');
texto('.ia-hero h2', 'Descubra os investidores mais alinhados à sua startup');
texto(
  '.ia-hero > div > p',
  'A IA compara a sua startup com os investidores cadastrados, indica os que mais combinam e explica o porquê. A decisão de conversar é sempre sua.',
);
// os critérios do investidor (estágios aceitos, exigir CNPJ) não se aplicam à startup
const criterios = document.querySelector<HTMLElement>('.ia-criterios');
if (criterios) criterios.hidden = true;
const entrada = document.querySelector<HTMLElement>('#fluxo li[data-etapa="entrada"]');
if (entrada) entrada.innerHTML = '<strong>1. Entrada</strong>Sua startup e os investidores';
texto(
  '.ia-teste-corpo > p.text-muted',
  'Escolha o tipo de situação que você quer analisar. A IA mostra os investidores cadastrados que se encaixam nela, com o motivo. Cada cenário dá sempre o mesmo resultado nas regras.',
);
const OPCOES: Record<string, string> = {
  t1: 'Investidores compatíveis com você',
  t2: 'Investidores incompatíveis com você',
};
// na visão da startup só fazem sentido os cenários de compatíveis e incompatíveis
document.querySelectorAll<HTMLOptionElement>('#modo option').forEach((o) => {
  if (OPCOES[o.value]) o.textContent = OPCOES[o.value];
  else o.remove();
});
const voltar = document.querySelector<HTMLAnchorElement>('.voltar-dashboard a');
if (voltar) voltar.href = '../dashboard-startup/index.html';

// ---------------------------------------------------------------------------
// Rótulos e utilidades (as mesmas da visão do investidor)
// ---------------------------------------------------------------------------
type SituacaoCnpj = NonNullable<FichaStartup['situacaoCnpj']>;

const TODOS_ESTAGIOS: EstagioChave[] = ['ideacao', 'mvp', 'operacao', 'scale_up'];

const RESULTADO_LABEL: Record<RegraVerificada['resultado'], string> = {
  atende: 'Atende',
  nao_atende: 'Não atende',
  atencao: 'Atenção',
  pendente: 'Pendente',
  conflito: 'Conflito',
};

const NOTA_CONSULTA = `Consulta externa simulada: situação cadastral do CNPJ (Receita Federal), em ${new Date().toLocaleDateString('pt-BR')}. Nenhuma consulta real é feita.`;

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) {
    return erro.status === 429
      ? erro.message
      : `Não foi possível analisar agora (erro ${erro.status}: ${erro.message}).`;
  }
  console.error('Erro na análise com IA:', erro);
  const detalhe = erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro);
  return `Não foi possível analisar agora (${detalhe}).`;
}

function etapas(ativa: string | null, feitas: string[]): void {
  document.querySelectorAll<HTMLElement>('#fluxo li').forEach((li) => {
    const id = li.dataset.etapa ?? '';
    li.classList.toggle('is-ativo', id === ativa);
    li.classList.toggle('is-feito', feitas.includes(id));
  });
}

function listaRegras(regras: RegraVerificada[]): string {
  return regras
    .map(
      (x) => `<li class="ia-regra">
        <div class="ia-regra-topo">
          <span><strong>${escapeHtml(x.codigo)}</strong> ${escapeHtml(x.nome)}${x.eliminatoria ? ' <span class="text-muted">(elimina)</span>' : ''}</span>
          <span class="ia-tag ia-tag--${x.resultado}">${RESULTADO_LABEL[x.resultado]}</span>
        </div>
        <div class="ia-regra-dados"><span>Sua startup: ${escapeHtml(x.startup)}</span><span>Investidor: ${escapeHtml(x.investidor)}</span></div>
        <div class="ia-regra-detalhe">${escapeHtml(x.detalhe)}</div>
      </li>`,
    )
    .join('');
}

function itens(lista: string[]): string {
  return lista.map((i) => `<li>${escapeHtml(i)}</li>`).join('');
}

// ---------------------------------------------------------------------------
// Dados: minha startup + investidores (reais + de exemplo)
// ---------------------------------------------------------------------------
function todosOsInvestidores(reais: Investidor[]): Investidor[] {
  reais = reais.filter((i) => i.nome?.trim()); // investidor sem nome não tem como ser apresentado
  const nomes = new Set(reais.map((i) => (i.nome ?? '').trim().toLowerCase()));
  return [
    ...reais,
    ...DEMO_INVESTIDORES.filter((d) => !nomes.has((d.nome ?? '').trim().toLowerCase())),
  ].slice(0, 50); // a rota aceita até 50 de uma vez
}

function fichaStartup(st: Startup): FichaStartup {
  const valor = Number(st.investimentoPretendido);
  return {
    id: st.id,
    nome: st.nomeFantasia,
    cidade: st.cidade ?? null,
    uf: st.uf ?? null,
    segmentos: (st.segmentos ?? []).map((x) => x.nome),
    estagio: (st.estagio as EstagioChave) ?? null,
    valorPretendido: Number.isFinite(valor) ? valor : null,
    cnpj: st.cnpj ?? null,
    // Consulta ao CNPJ SIMULADA: tem CNPJ cadastrado = situação Ativa.
    situacaoCnpj: (st.cnpj ? 'ativa' : 'nao_consultada') as SituacaoCnpj,
  };
}

function fichaInvestidor(inv: Investidor): FichaInvestidorComId {
  const extra = extraInvestidor(inv);
  return {
    id: inv.id,
    nome: extra.nome || inv.nome || `Investidor ${inv.id}`,
    cidade: inv.cidade ?? null,
    uf: inv.uf ?? null,
    segmentos: (inv.segmentos ?? []).map((x) => x.nome),
    estagiosAceitos: (extra.estagios?.length ? extra.estagios : TODOS_ESTAGIOS) as EstagioChave[],
    faixaMin: Number(inv.investimentoMin),
    faixaMax: Number(inv.investimentoMax),
    // a startup não decide isso pelo investidor: o CNPJ entra só como informação
    exigeCnpjAtivo: false,
  };
}

async function carregarDados(): Promise<{ startup: Startup; investidores: Investidor[] }> {
  const [startup, pagina] = await Promise.all([
    api.get<Startup>('/startups/me'),
    api
      .get<PaginatedResponse<Investidor>>('/investors?limit=50')
      .catch(() => ({ items: [] as Investidor[] }) as PaginatedResponse<Investidor>),
  ]);
  return { startup, investidores: todosOsInvestidores(pagina.items ?? []) };
}

/**
 * Chama a IA do servidor. Se ela falhar (limite de uso, servidor dormindo, modo
 * demonstração), usa as MESMAS regras no navegador: a decisão é igual e a
 * justificativa vem das regras. Assim a análise sempre funciona.
 */
async function chamarRecomendacao(corpo: {
  startup: FichaStartup;
  investidores: FichaInvestidorComId[];
  mostrar?: Decisao;
}): Promise<RespostaRecomendacaoInvestidores> {
  try {
    return await api.post<RespostaRecomendacaoInvestidores>('/ai/recomendar-investidores', corpo);
  } catch (erro) {
    console.warn('IA do servidor indisponível; usando as regras no navegador.', erro);
    const motivo =
      erro instanceof ApiError && erro.status === 429
        ? 'A IA atingiu o limite de uso por alguns instantes.'
        : 'A IA não respondeu agora.';
    return recomendarInvestidoresLocal(
      corpo.startup,
      corpo.investidores,
      corpo.mostrar,
      `${motivo} Mostrando as justificativas geradas pelas regras.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Card de cada investidor recomendado
// ---------------------------------------------------------------------------
function hrefInvestidor(inv: Investidor | undefined, id: number): string {
  return inv && 'slug' in inv
    ? `../perfil-investidor/index.html?demo=${(inv as { slug: string }).slug}`
    : `../perfil-investidor/index.html?id=${id}`;
}

function cardDestaque(d: DestaqueInvestidor, inv: Investidor | undefined): string {
  const extra = inv ? extraInvestidor(inv) : null;
  const nomesSeg = (inv?.segmentos ?? []).map((x) => x.nome);
  const chips = [
    inv ? TIPO_INVESTIDOR_LABEL[inv.tipo] ?? '' : '',
    inv ? `${inv.cidade}/${inv.uf}` : '',
    inv ? `Ticket ${dinheiroCurto(Number(inv.investimentoMin))} a ${dinheiroCurto(Number(inv.investimentoMax))}` : '',
    ...nomesSeg,
  ].filter(Boolean);
  const avatar = avatarImg(d.nome, { genero: extra?.genero, foto: extra?.foto || undefined, tamanho: 44 });
  return `
    <article class="card ia-rec">
      <div class="ia-rec-topo">
        <span class="ia-rec-avatar">${avatar}</span>
        <div class="ia-rec-nome">
          <h3>${escapeHtml(d.nome)}</h3>
          <span class="ia-decisao ia-decisao--sm ia-decisao--${d.decisao}">${escapeHtml(d.decisaoLabel)}</span>
        </div>
        <div class="ia-score">${d.score}<small>de 100</small></div>
      </div>
      <ul class="ia-chips">${chips.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
      <p class="ia-rec-just">${escapeHtml(d.justificativa)}</p>
      <p class="ia-origem">${
        d.origemJustificativa === 'ia' ? 'Justificativa escrita por IA.' : 'Justificativa gerada pelas regras.'
      }</p>
      ${d.pendencias.length ? `<div><strong>Pendências</strong><ul class="ia-lista">${itens(d.pendencias)}</ul></div>` : ''}
      ${d.evidencias.length ? `<details><summary>Ver evidências</summary><ul class="ia-lista">${itens(d.evidencias)}</ul></details>` : ''}
      <details>
        <summary>Ver regras aplicadas</summary>
        <ul class="ia-regras">${listaRegras(d.regras)}</ul>
      </details>
      <div class="ia-humana">
        <button type="button" class="btn btn-accent" data-humana="conversar">Quero conversar</button>
        <button type="button" class="btn btn-outline" data-humana="aguardar">Aguardar revisão</button>
        <button type="button" class="btn btn-outline" data-humana="descartar">Descartar</button>
      </div>
      <p class="text-muted ia-humana-msg" hidden></p>
      <div class="ia-rec-rodape">
        <span class="text-muted" style="font-size:0.82rem">A IA só recomenda: a decisão final é sua.</span>
        <a class="btn btn-outline" href="${hrefInvestidor(inv, d.investidorId)}">Ver perfil</a>
      </div>
    </article>`;
}

function origemTexto(r: RespostaRecomendacaoInvestidores): string {
  return r.modelo
    ? `Justificativas escritas por IA (modelo ${r.modelo}). A decisão de cada investidor foi calculada pelas regras.`
    : `Justificativas geradas pelas regras (modo sem IA).${r.aviso ? ' ' + r.aviso : ''}`;
}

// ======================================================================
// 1) BOTÃO "ANALISAR COM IA"
// ======================================================================
const btnAnalisar = $<HTMLButtonElement>('btn-analisar');
const statusEl = $<HTMLElement>('status');
const erroEl = $<HTMLElement>('erro-entrada');
const recomendacoesEl = $<HTMLElement>('recomendacoes');

async function analisarComIa(): Promise<void> {
  erroEl.hidden = true;
  btnAnalisar.disabled = true;
  recomendacoesEl.hidden = true;
  statusEl.textContent = 'Lendo sua startup e os investidores…';
  etapas('entrada', []);

  try {
    const { startup, investidores } = await carregarDados();
    if (investidores.length === 0) {
      statusEl.textContent = 'Ainda não há investidores cadastrados para analisar.';
      etapas(null, []);
      return;
    }
    const corpo = { startup: fichaStartup(startup), investidores: investidores.map(fichaInvestidor) };

    statusEl.textContent = 'Aplicando as regras e consultando a IA…';
    etapas('verificacao', ['entrada']);
    const pronto = chamarRecomendacao(corpo);
    window.setTimeout(() => etapas('ia', ['entrada', 'verificacao']), 350);
    const r = await pronto;

    etapas('resultado', ['entrada', 'verificacao', 'ia']);
    const porId = new Map(investidores.map((i) => [i.id, i]));
    const { sugerir_conversa: ok, pendencia: pend, nao_recomendar: nao } = r.resumo;
    $<HTMLElement>('resumo').innerHTML =
      `Analisamos <strong>${r.analisadas}</strong> investidor${r.analisadas === 1 ? '' : 'es'}: ` +
      `<strong>${ok}</strong> com conversa sugerida, <strong>${pend}</strong> com pendência e ` +
      `<strong>${nao}</strong> não recomendado${nao === 1 ? '' : 's'}.`;
    $<HTMLElement>('cards').innerHTML = r.destaques.length
      ? r.destaques.map((d) => cardDestaque(d, porId.get(d.investidorId))).join('')
      : '<p class="text-muted">Nenhum investidor combina com a sua startup agora. Revise segmentos, estágio e valor no seu perfil.</p>';
    $<HTMLElement>('origem-rec').textContent = origemTexto(r);
    $<HTMLElement>('limitacao-rec').textContent = `${NOTA_CONSULTA} ${r.limitacao}`;
    recomendacoesEl.hidden = false;
    recomendacoesEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    etapas(null, ['entrada', 'verificacao', 'ia', 'resultado']);
    statusEl.textContent = '';
  } catch (erro) {
    etapas(null, ['entrada']);
    statusEl.textContent = mensagemDeErro(erro);
  } finally {
    btnAnalisar.disabled = false;
  }
}

btnAnalisar.addEventListener('click', () => void analisarComIa());

// ======================================================================
// 2) MODO DE TESTE — cenários compatíveis e incompatíveis, do ponto de vista da startup
// ======================================================================
const INFO_CENARIO: Record<string, { nome: string; texto: string }> = {
  t1: {
    nome: 'Investidores compatíveis com você',
    texto:
      'Investidores cadastrados que atendem à sua startup: segmento, estágio aceito, faixa de investimento e local. A decisão sai das regras (análise real). Resultado esperado: sugerir conversa.',
  },
  t2: {
    nome: 'Investidores incompatíveis com você',
    texto:
      'Simulação: os investidores passam a aceitar apenas estágios diferentes do estágio da sua startup. Assim, o estágio exclui a conexão. Resultado esperado: não recomendar.',
  },
};

const modoEl = $<HTMLSelectElement>('modo');
const btnTeste = $<HTMLButtonElement>('btn-teste');
const statusTesteEl = $<HTMLElement>('status-teste');
const resultadoEl = $<HTMLElement>('resultado');

function mostrarInfoCenario(): void {
  const i = INFO_CENARIO[modoEl.value];
  $<HTMLElement>('cenario-info').innerHTML = `<strong>${escapeHtml(i.nome)}</strong>${escapeHtml(i.texto)}`;
  resultadoEl.hidden = true;
}

async function rodarTeste(): Promise<void> {
  btnTeste.disabled = true;
  resultadoEl.hidden = true;
  statusTesteEl.textContent = 'Lendo sua startup e os investidores…';
  try {
    const { startup, investidores } = await carregarDados();
    if (investidores.length === 0) {
      statusTesteEl.textContent = 'Ainda não há investidores cadastrados para analisar.';
      return;
    }
    const modo = modoEl.value;
    const base = investidores;

    const minha = fichaStartup(startup);
    const estagio = (minha.estagio ?? 'mvp') as EstagioChave;
    let fichas = base.map(fichaInvestidor);
    let avisoSegmentos = '';

    // Teste 1 com startup sem segmentos: para a demonstração não depender desse
    // dado, usamos os segmentos dos investidores analisados e avisamos.
    if (modo === 't1' && minha.segmentos.length === 0) {
      minha.segmentos = Array.from(new Set(fichas.flatMap((f) => f.segmentos))).slice(0, 10);
      avisoSegmentos =
        ' Sua startup ainda não tem segmentos cadastrados; nesta demonstração usamos os segmentos dos investidores analisados (simulação).';
    }
    // Teste 2: os investidores passam a aceitar só estágios diferentes do da startup.
    if (modo === 't2') {
      fichas = fichas.map((f) => ({ ...f, estagiosAceitos: TODOS_ESTAGIOS.filter((e) => e !== estagio) }));
    }
    const mostrar: Decisao = modo === 't1' ? 'sugerir_conversa' : 'nao_recomendar';

    statusTesteEl.textContent = 'Aplicando as regras e consultando a IA…';
    const r = await chamarRecomendacao({ startup: minha, investidores: fichas, mostrar });

    const porId = new Map(investidores.map((i) => [i.id, i]));
    const n = r.destaques.length;
    $<HTMLElement>('teste-resumo').innerHTML = n
      ? `<strong>${n}</strong> investidor${n === 1 ? '' : 'es'} neste cenário de ${r.analisadas} analisados.${escapeHtml(avisoSegmentos)}`
      : `Nenhum investidor cadastrado se encaixa neste cenário agora.${escapeHtml(avisoSegmentos)}`;
    $<HTMLElement>('teste-cards').innerHTML = r.destaques
      .map((d) => cardDestaque(d, porId.get(d.investidorId)))
      .join('');
    $<HTMLElement>('origem').textContent = origemTexto(r);
    $<HTMLElement>('limitacao').textContent = `${NOTA_CONSULTA} ${r.limitacao}`;
    resultadoEl.hidden = false;
    resultadoEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    statusTesteEl.textContent = '';
  } catch (erro) {
    statusTesteEl.textContent = mensagemDeErro(erro);
  } finally {
    btnTeste.disabled = false;
  }
}

modoEl.addEventListener('change', mostrarInfoCenario);
btnTeste.addEventListener('click', () => void rodarTeste());

// Decisão humana (apenas visual): botões de cada card.
document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-humana]');
  if (!b) return;
  const textos: Record<string, string> = {
    conversar: 'Decisão registrada nesta tela: quero conversar com este investidor.',
    aguardar: 'Decisão registrada nesta tela: aguardar a revisão.',
    descartar: 'Decisão registrada nesta tela: descartar.',
  };
  const msg = b.closest('.ia-rec')?.querySelector<HTMLElement>('.ia-humana-msg');
  if (!msg) return;
  msg.textContent = `${textos[b.dataset.humana ?? ''] ?? ''} (Apenas visual: nada é salvo.)`;
  msg.hidden = false;
});

// ---------- início ----------
etapas('entrada', []);
mostrarInfoCenario();
// A tela sempre abre vazia (menu ou dashboard): a análise só roda ao clicar em Analisar.
