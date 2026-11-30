// src/scripts/iaLocal.ts
// =======================
// Análise de compatibilidade feita NO NAVEGADOR, com as mesmas regras do back-end
// (backend/src/modules/ai-analysis/compatibility-rules.ts: R1 estágio, R2 segmento,
// R3 valor, R4 localização, R5 CNPJ, R6 consistência).
//
// Quando é usada: se a chamada à IA do servidor falhar (limite de uso do Groq,
// servidor dormindo, modo demonstração sem API), a tela continua funcionando com
// a justificativa gerada pelas regras. A DECISÃO é sempre a das regras; a IA só
// escreve o texto. Nada é enviado nem gravado em lugar nenhum.

export type EstagioChave = 'ideacao' | 'mvp' | 'operacao' | 'scale_up';
export type SituacaoCnpj = 'ativa' | 'baixada' | 'suspensa' | 'inapta' | 'nao_consultada';
export type Decisao = 'sugerir_conversa' | 'nao_recomendar' | 'pendencia';
export type ResultadoRegra = 'atende' | 'nao_atende' | 'atencao' | 'pendente' | 'conflito';

export interface RegraVerificada {
  codigo: string;
  nome: string;
  eliminatoria: boolean;
  startup: string;
  investidor: string;
  resultado: ResultadoRegra;
  detalhe: string;
}

export interface FichaStartup {
  id: number;
  nome: string;
  cidade?: string | null;
  uf?: string | null;
  segmentos: string[];
  estagio?: EstagioChave | null;
  valorPretendido?: number | null;
  cnpj?: string | null;
  situacaoCnpj?: SituacaoCnpj;
  documento?: { estagioDeclarado?: EstagioChave | null; trecho?: string | null } | null;
}

export interface FichaInvestidor {
  nome?: string | null;
  cidade?: string | null;
  uf?: string | null;
  segmentos: string[];
  estagiosAceitos: EstagioChave[];
  faixaMin?: number | null;
  faixaMax?: number | null;
  exigeCnpjAtivo: boolean;
}

export interface Destaque {
  startupId: number;
  nome: string;
  decisao: Decisao;
  decisaoLabel: string;
  score: number;
  regras: RegraVerificada[];
  pendencias: string[];
  evidencias: string[];
  justificativa: string;
  origemJustificativa: 'ia' | 'regras';
}

export interface RespostaRecomendacao {
  analisadas: number;
  resumo: Record<Decisao, number>;
  destaques: Destaque[];
  modelo: string | null;
  aviso: string | null;
  limitacao: string;
}

const ESTAGIO_LABEL: Record<EstagioChave, string> = {
  ideacao: 'Ideação',
  mvp: 'MVP',
  operacao: 'Operação',
  scale_up: 'Expansão (scale-up)',
};

const SITUACAO_LABEL: Record<SituacaoCnpj, string> = {
  ativa: 'Ativa',
  baixada: 'Baixada',
  suspensa: 'Suspensa',
  inapta: 'Inapta',
  nao_consultada: 'Não consultada',
};

export const DECISAO_LABEL: Record<Decisao, string> = {
  sugerir_conversa: 'Sugerir conversa inicial',
  nao_recomendar: 'Não recomendar',
  pendencia: 'Pendência / revisão humana',
};

const TOLERANCIA_VALOR = 0.2;
const MAX_DESTAQUES = 5;
const MAX_FILTRADAS = 6;

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

function brl(valor: number): string {
  return `R$ ${valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
}

function temValor(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

interface Verificacao {
  decisao: Decisao;
  regras: RegraVerificada[];
  pendencias: string[];
  evidencias: string[];
}

function verificarRegras(startup: FichaStartup, investidor: FichaInvestidor): Verificacao {
  const regras: RegraVerificada[] = [];
  const pendencias: string[] = [];
  const evidencias: string[] = [];
  const documento = startup.documento ?? null;
  const conflitoEstagio =
    !!startup.estagio && !!documento?.estagioDeclarado && startup.estagio !== documento.estagioDeclarado;

  // R1 Estágio (elimina)
  {
    const aceitos = investidor.estagiosAceitos.map((e) => ESTAGIO_LABEL[e]);
    const base = {
      codigo: 'R1',
      nome: 'Estágio da startup',
      eliminatoria: true,
      startup: startup.estagio ? ESTAGIO_LABEL[startup.estagio] : 'não informado',
      investidor: aceitos.length ? aceitos.join(', ') : 'não informado',
    };
    if (!startup.estagio || aceitos.length === 0) {
      regras.push({
        ...base,
        resultado: 'pendente',
        detalhe: !startup.estagio
          ? 'O estágio da startup não foi informado.'
          : 'O investidor não informou os estágios que aceita.',
      });
      pendencias.push(
        !startup.estagio
          ? 'Solicitar à startup o estágio de desenvolvimento.'
          : 'Informar os estágios que o investidor aceita.',
      );
    } else if (conflitoEstagio) {
      regras.push({
        ...base,
        resultado: 'conflito',
        detalhe:
          'O estágio da ficha é diferente do declarado no documento da startup (ver R6). A regra não foi aplicada até a revisão.',
      });
    } else if (investidor.estagiosAceitos.includes(startup.estagio)) {
      regras.push({ ...base, resultado: 'atende', detalhe: 'O estágio da startup está entre os aceitos pelo investidor.' });
    } else {
      regras.push({
        ...base,
        resultado: 'nao_atende',
        detalhe: 'Regra de exclusão: o estágio da startup não está entre os aceitos pelo investidor.',
      });
    }
    if (startup.estagio) evidencias.push(`Ficha da startup: estágio "${ESTAGIO_LABEL[startup.estagio]}".`);
    if (aceitos.length) evidencias.push(`Ficha do investidor: estágios aceitos "${aceitos.join(', ')}".`);
  }

  // R2 Segmento (elimina)
  {
    const base = {
      codigo: 'R2',
      nome: 'Segmento em comum',
      eliminatoria: true,
      startup: startup.segmentos.join(', ') || 'não informado',
      investidor: investidor.segmentos.join(', ') || 'não informado',
    };
    if (startup.segmentos.length === 0 || investidor.segmentos.length === 0) {
      regras.push({
        ...base,
        resultado: 'pendente',
        detalhe:
          startup.segmentos.length === 0 && investidor.segmentos.length === 0
            ? 'Faltam os segmentos da startup e os do investidor.'
            : startup.segmentos.length === 0
              ? 'Falta informar os segmentos de atuação da startup.'
              : 'Falta informar os segmentos de interesse no perfil do investidor.',
      });
      if (startup.segmentos.length === 0) pendencias.push('Informar os segmentos de atuação da startup.');
      if (investidor.segmentos.length === 0) {
        pendencias.push('Informar os segmentos de interesse no perfil do investidor.');
      }
    } else {
      const doInvestidor = new Set(investidor.segmentos.map(normalizar));
      const comuns = startup.segmentos.filter((s) => doInvestidor.has(normalizar(s)));
      regras.push({
        ...base,
        resultado: comuns.length ? 'atende' : 'nao_atende',
        detalhe: comuns.length
          ? `Segmento(s) em comum: ${comuns.join(', ')}.`
          : 'Regra de exclusão: nenhum segmento em comum.',
      });
    }
  }

  // R3 Valor x faixa
  {
    const valor = startup.valorPretendido;
    const { faixaMin, faixaMax } = investidor;
    const base = {
      codigo: 'R3',
      nome: 'Valor pretendido x faixa do investidor',
      eliminatoria: true,
      startup: temValor(valor) ? brl(valor) : 'não informado',
      investidor:
        temValor(faixaMin) && temValor(faixaMax) ? `${brl(faixaMin)} a ${brl(faixaMax)}` : 'não informada',
    };
    if (!temValor(valor) || !temValor(faixaMin) || !temValor(faixaMax)) {
      regras.push({
        ...base,
        resultado: 'pendente',
        detalhe: !temValor(valor)
          ? 'O valor pretendido não foi informado; a decisão sobre a faixa fica suspensa.'
          : 'A faixa de investimento do investidor não foi informada.',
      });
      pendencias.push(
        !temValor(valor)
          ? 'Solicitar à startup o valor pretendido (decisão sobre a faixa suspensa).'
          : 'Informar a faixa de investimento do investidor.',
      );
    } else if (valor >= faixaMin && valor <= faixaMax) {
      regras.push({ ...base, resultado: 'atende', detalhe: 'O valor pretendido está dentro da faixa declarada pelo investidor.' });
    } else {
      const distancia = Math.min(Math.abs(valor - faixaMin), Math.abs(valor - faixaMax));
      if (distancia <= valor * TOLERANCIA_VALOR) {
        regras.push({ ...base, resultado: 'atencao', detalhe: 'O valor está fora da faixa, mas a até 20% dela.' });
        pendencias.push('Avaliar com o investidor se o valor, um pouco fora da faixa, é negociável.');
      } else {
        regras.push({
          ...base,
          resultado: 'nao_atende',
          detalhe: 'Regra de exclusão: o valor pretendido está mais de 20% fora da faixa do investidor.',
        });
      }
    }
    if (temValor(valor)) evidencias.push(`Ficha da startup: valor pretendido ${brl(valor)}.`);
    if (temValor(faixaMin) && temValor(faixaMax)) {
      evidencias.push(`Ficha do investidor: faixa de ${brl(faixaMin)} a ${brl(faixaMax)}.`);
    }
  }

  // R4 Localização (não elimina)
  {
    const base = {
      codigo: 'R4',
      nome: 'Localização',
      eliminatoria: false,
      startup: [startup.cidade, startup.uf].filter(Boolean).join('/') || 'não informada',
      investidor: [investidor.cidade, investidor.uf].filter(Boolean).join('/') || 'não informada',
    };
    if (startup.uf && investidor.uf && normalizar(startup.uf) === normalizar(investidor.uf)) {
      regras.push({ ...base, resultado: 'atende', detalhe: 'Mesmo estado: ponto positivo.' });
    } else {
      regras.push({ ...base, resultado: 'atencao', detalhe: 'Estados diferentes ou não informados. Não elimina.' });
    }
  }

  // R5 CNPJ (consulta simulada)
  {
    const base = {
      codigo: 'R5',
      nome: 'Situação cadastral (CNPJ)',
      eliminatoria: true,
      startup: startup.cnpj ? 'CNPJ informado' : 'CNPJ não informado',
      investidor: investidor.exigeCnpjAtivo ? 'exige CNPJ ativo' : 'não exige',
    };
    const situacao = startup.situacaoCnpj ?? 'nao_consultada';
    if (!investidor.exigeCnpjAtivo) {
      regras.push({ ...base, resultado: 'atende', detalhe: 'O investidor não exige CNPJ ativo.' });
    } else if (situacao === 'nao_consultada' || !startup.cnpj) {
      regras.push({
        ...base,
        resultado: 'pendente',
        detalhe: !startup.cnpj ? 'A startup não informou o CNPJ.' : 'A consulta ao CNPJ não foi realizada.',
      });
      pendencias.push('Consultar a situação cadastral do CNPJ da startup.');
    } else if (situacao === 'ativa') {
      regras.push({ ...base, resultado: 'atende', detalhe: 'Consulta simulada: situação cadastral Ativa.' });
    } else {
      regras.push({
        ...base,
        resultado: 'nao_atende',
        detalhe: `Regra de exclusão: situação cadastral ${SITUACAO_LABEL[situacao]} (consulta simulada).`,
      });
    }
  }

  // R6 Consistência ficha x documento
  {
    const base = {
      codigo: 'R6',
      nome: 'Consistência entre ficha e documento',
      eliminatoria: false,
      startup: startup.estagio ? `ficha: ${ESTAGIO_LABEL[startup.estagio]}` : 'ficha sem estágio',
      investidor: documento?.estagioDeclarado
        ? `documento: ${ESTAGIO_LABEL[documento.estagioDeclarado]}`
        : 'sem documento para comparar',
    };
    if (conflitoEstagio) {
      regras.push({
        ...base,
        resultado: 'conflito',
        detalhe: 'A ficha e o documento da startup se contradizem quanto ao estágio. Encaminhar para revisão humana.',
      });
      pendencias.push('Confirmar com a startup o estágio real e corrigir a informação divergente.');
      if (documento?.trecho) evidencias.push(`Documento da startup: "${documento.trecho}"`);
    } else {
      regras.push({
        ...base,
        resultado: 'atende',
        detalhe: documento?.estagioDeclarado ? 'Ficha e documento coincidem.' : 'Nenhum documento adicional para comparar.',
      });
    }
  }

  const eliminada = regras.some((r) => r.eliminatoria && r.resultado === 'nao_atende');
  const temConflitoOuFalta = regras.some((r) => r.resultado === 'conflito' || r.resultado === 'pendente');
  let decisao: Decisao;
  if (eliminada) decisao = 'nao_recomendar';
  else if (temConflitoOuFalta) decisao = 'pendencia';
  else {
    decisao = 'sugerir_conversa';
    pendencias.push('Confirmar com o investidor o interesse e a disponibilidade para uma conversa.');
  }
  return { decisao, regras, pendencias, evidencias };
}

function justificativaPorRegras(v: Verificacao, nomeStartup: string): string {
  const atende = v.regras.filter((r) => r.resultado === 'atende').map((r) => r.nome.toLowerCase());
  const exclusao = v.regras.find((r) => r.eliminatoria && r.resultado === 'nao_atende');
  const conflito = v.regras.find((r) => r.resultado === 'conflito' && r.codigo === 'R6');
  const falta = v.regras.filter((r) => r.resultado === 'pendente');
  if (v.decisao === 'nao_recomendar' && exclusao) {
    return `${nomeStartup} não é recomendada neste momento. ${exclusao.detalhe}`;
  }
  if (v.decisao === 'pendencia') {
    if (conflito) return `A análise de ${nomeStartup} foi suspensa para revisão humana. ${conflito.detalhe}`;
    return `A análise de ${nomeStartup} está pendente. Dados em falta: ${falta
      .map((r) => r.nome.toLowerCase())
      .join(', ')}. ${falta[0]?.detalhe ?? ''}`.trim();
  }
  return `${nomeStartup} atende às regras verificadas (${atende.join(', ')}). Sugere-se uma conversa inicial, sujeita à confirmação do investidor.`;
}

/** Nota de 0 a 100 usada só para ordenar (segmento 40, valor 30, estágio 20, local 10). */
function pontuar(v: Verificacao): number {
  const r = (codigo: string): ResultadoRegra | undefined => v.regras.find((x) => x.codigo === codigo)?.resultado;
  let pontos = 0;
  if (r('R2') === 'atende') pontos += 40;
  if (r('R3') === 'atende') pontos += 30;
  else if (r('R3') === 'atencao') pontos += 15;
  if (r('R1') === 'atende') pontos += 20;
  if (r('R4') === 'atende') pontos += 10;
  return pontos;
}

const ORDEM_DECISAO: Record<Decisao, number> = { sugerir_conversa: 0, pendencia: 1, nao_recomendar: 2 };

export const LIMITACAO_LOCAL =
  'A análise segue regras fixas do StartMatch (estágio, segmento, valor, local, CNPJ e consistência) e é apenas um apoio: a decisão final é sempre humana. Os dados usados são os das fichas cadastradas.';

/** Mesma resposta do servidor (POST /ai/recomendar-startups), calculada aqui. */
export function recomendarLocal(
  investidor: FichaInvestidor,
  startups: FichaStartup[],
  mostrar?: Decisao,
  aviso: string | null = null,
): RespostaRecomendacao {
  const avaliadas = startups.map((s) => {
    const verificacao = verificarRegras(s, investidor);
    return { id: s.id, nome: s.nome, verificacao, score: pontuar(verificacao) };
  });
  const resumo: Record<Decisao, number> = { sugerir_conversa: 0, pendencia: 0, nao_recomendar: 0 };
  avaliadas.forEach((a) => (resumo[a.verificacao.decisao] += 1));

  const destaques: Destaque[] = avaliadas
    .map((a) => ({ ...a, decisao: a.verificacao.decisao }))
    .filter((a) => (mostrar ? a.decisao === mostrar : a.decisao !== 'nao_recomendar'))
    .sort((a, b) => ORDEM_DECISAO[a.decisao] - ORDEM_DECISAO[b.decisao] || b.score - a.score)
    .slice(0, mostrar ? MAX_FILTRADAS : MAX_DESTAQUES)
    .map((a) => ({
      startupId: a.id,
      nome: a.nome,
      decisao: a.decisao,
      decisaoLabel: DECISAO_LABEL[a.decisao],
      score: a.score,
      regras: a.verificacao.regras,
      pendencias: a.verificacao.pendencias,
      evidencias: a.verificacao.evidencias,
      justificativa: justificativaPorRegras(a.verificacao, a.nome),
      origemJustificativa: 'regras' as const,
    }));

  return { analisadas: avaliadas.length, resumo, destaques, modelo: null, aviso, limitacao: LIMITACAO_LOCAL };
}

// ---------------------------------------------------------------------------
// Lado da STARTUP: analisa os investidores cadastrados para a startup logada.
// Usa as mesmas regras (R1 a R6); a "ficha do investidor" é a de cada candidato.
// ---------------------------------------------------------------------------

export interface FichaInvestidorComId extends FichaInvestidor {
  id: number;
}

export interface DestaqueInvestidor extends Omit<Destaque, 'startupId'> {
  investidorId: number;
}

export interface RespostaRecomendacaoInvestidores {
  analisadas: number;
  resumo: Record<Decisao, number>;
  destaques: DestaqueInvestidor[];
  modelo: string | null;
  aviso: string | null;
  limitacao: string;
}

function justificativaInvestidor(v: Verificacao, nome: string): string {
  const atende = v.regras.filter((r) => r.resultado === 'atende').map((r) => r.nome.toLowerCase());
  const exclusao = v.regras.find((r) => r.eliminatoria && r.resultado === 'nao_atende');
  const conflito = v.regras.find((r) => r.resultado === 'conflito' && r.codigo === 'R6');
  const falta = v.regras.filter((r) => r.resultado === 'pendente');
  if (v.decisao === 'nao_recomendar' && exclusao) {
    return `${nome} não combina com a sua startup neste momento. ${exclusao.detalhe}`;
  }
  if (v.decisao === 'pendencia') {
    if (conflito) return `A análise de ${nome} foi suspensa para revisão. ${conflito.detalhe}`;
    return `A análise de ${nome} está pendente. Dados em falta: ${falta
      .map((r) => r.nome.toLowerCase())
      .join(', ')}. ${falta[0]?.detalhe ?? ''}`.trim();
  }
  return `${nome} combina com a sua startup: atende às regras verificadas (${atende.join(', ').replace(/\bcnpj\b/g, 'CNPJ')}). Vale iniciar uma conversa.`;
}

/** Mesma resposta do servidor (POST /ai/recomendar-investidores), calculada aqui. */
export function recomendarInvestidoresLocal(
  startup: FichaStartup,
  investidores: FichaInvestidorComId[],
  mostrar?: Decisao,
  aviso: string | null = null,
): RespostaRecomendacaoInvestidores {
  const avaliados = investidores.map((inv) => {
    const verificacao = verificarRegras(startup, inv);
    return { inv, nome: inv.nome ?? `Investidor ${inv.id}`, verificacao, score: pontuar(verificacao) };
  });
  const resumo: Record<Decisao, number> = { sugerir_conversa: 0, pendencia: 0, nao_recomendar: 0 };
  avaliados.forEach((a) => (resumo[a.verificacao.decisao] += 1));

  const destaques: DestaqueInvestidor[] = avaliados
    .map((a) => ({ ...a, decisao: a.verificacao.decisao }))
    .filter((a) => (mostrar ? a.decisao === mostrar : a.decisao !== 'nao_recomendar'))
    .sort((a, b) => ORDEM_DECISAO[a.decisao] - ORDEM_DECISAO[b.decisao] || b.score - a.score)
    .slice(0, mostrar ? MAX_FILTRADAS : MAX_DESTAQUES)
    .map((a) => ({
      investidorId: a.inv.id,
      nome: a.nome,
      decisao: a.decisao,
      decisaoLabel: DECISAO_LABEL[a.decisao],
      score: a.score,
      regras: a.verificacao.regras,
      pendencias: a.verificacao.pendencias,
      evidencias: a.verificacao.evidencias,
      justificativa: justificativaInvestidor(a.verificacao, a.nome),
      origemJustificativa: 'regras' as const,
    }));

  return { analisadas: avaliados.length, resumo, destaques, modelo: null, aviso, limitacao: LIMITACAO_LOCAL };
}
