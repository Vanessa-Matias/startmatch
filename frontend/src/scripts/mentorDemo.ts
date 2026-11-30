// src/scripts/mentorDemo.ts
// ==========================
// Camada de dados da área do MENTOR.
//
//   - PERFIL EXTRA (foto, cargo, empresa, tempo de experiência, LinkedIn): ainda
//     fica só no navegador (localStorage), ligado ao id do mentor. Por isso a
//     startup só vê esses extras quando as duas contas usam o MESMO navegador
//     (caso da apresentação). O que o mentor define de verdade no backend:
//     área, bio, especialidades, dias e horários, duração, mentorias por mês e
//     modalidade (PATCH /mentors/me).
//   - SOLICITAÇÕES e SESSÕES: agora vêm da API (GET /mentorias). As telas
//     Dashboard, Solicitações, Agenda e Histórico chamam
//     carregarMentoriasDoMentor() antes de desenhar e depois leem as listas
//     abaixo. Aceitar/recusar/realizar chama PATCH /mentorias/:id/status.

import { api } from './api';
import { REDES_SIMULADAS } from './redesSociais';
import type { Mentoria, ModalidadeMentor } from './types';

// ---------------------------------------------------------------------------
// Armazenamento
// ---------------------------------------------------------------------------

function ler<T>(chave: string, padrao: T): T {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? (JSON.parse(valor) as T) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown): boolean {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Perfil extra do mentor
// ---------------------------------------------------------------------------

export type Modalidade = ModalidadeMentor;

export interface PerfilExtraMentor {
  nome: string;
  cargo: string;
  empresa: string;
  anosExperiencia: number | null;
  linkedin: string;
  /** Foto já reduzida para ~320px, em data URL (JPEG). */
  foto: string;
  /** Contatos que o mentor autorizou mostrar (LGPD). */
  telefone: string;
  emailContato: string;
  /** "Eu concordo em mostrar meus dados pessoais": só então telefone e e-mail aparecem. */
  mostrarContatos: boolean;
  /** Redes sociais (cards em "Ver perfil"). */
  youtube: string;
  instagram: string;
  site: string;
}

export const MODALIDADE_LABEL: Record<Modalidade, string> = {
  presencial: 'Presencial',
  hibrido: 'Híbrido (presencial ou remoto)',
  remoto: 'Remoto',
};

const PERFIL_VAZIO: PerfilExtraMentor = {
  nome: '',
  cargo: '',
  empresa: '',
  anosExperiencia: null,
  // redes simuladas na demonstração: o mentor troca pelos links dele no Perfil
  linkedin: REDES_SIMULADAS.linkedin,
  foto: '',
  telefone: '',
  emailContato: '',
  mostrarContatos: false,
  youtube: REDES_SIMULADAS.youtube,
  instagram: REDES_SIMULADAS.instagram,
  site: REDES_SIMULADAS.site,
};

export function lerPerfilExtra(mentorId: number): PerfilExtraMentor {
  return { ...PERFIL_VAZIO, ...ler<Partial<PerfilExtraMentor>>(`sm_mentor_perfil_${mentorId}`, {}) };
}

/** Retorna false quando o navegador não conseguiu guardar (ex.: foto grande demais). */
export function salvarPerfilExtra(mentorId: number, perfil: PerfilExtraMentor): boolean {
  return gravar(`sm_mentor_perfil_${mentorId}`, perfil);
}

/** Reduz a imagem escolhida para no máximo `lado` px e devolve um data URL JPEG. */
export function reduzirFoto(arquivo: File, lado = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const escala = Math.min(1, lado / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'M';
  return partes
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

// ---------------------------------------------------------------------------
// Solicitações de mentoria e sessões (vêm da API)
// ---------------------------------------------------------------------------

export type StatusSolicitacao = 'pendente' | 'aceita' | 'recusada';

export interface Solicitacao {
  /** Id da mentoria (em texto, para usar em data-id). */
  id: string;
  mentoriaId: number;
  startup: string;
  /** Id da startup (para iniciar conversa direta). */
  startupId: number;
  cidade: string;
  tema: string;
  data: string;
  horario: string;
  formato: string;
  mensagem: string;
  /** true quando a sessão aceita já passou do horário e pode ser marcada como realizada. */
  podeConcluir: boolean;
}

export interface SessaoRealizada {
  mentoriaId: number;
  startup: string;
  data: string;
  horario: string;
  /** Duração em horas. */
  horas: number;
  formato: string;
  tema: string;
  codigo: string | null;
}

// Listas preenchidas por carregarMentoriasDoMentor() (export let: quem importa
// sempre enxerga o valor mais recente).
export let SOLICITACOES: Solicitacao[] = [];
export let SESSOES_REALIZADAS: SessaoRealizada[] = [];
let STATUS: Record<string, StatusSolicitacao> = {};

function dataBonita(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
  });
}

function hora(data: Date): string {
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function paraSolicitacao(m: Mentoria): Solicitacao {
  const inicio = new Date(m.dataHora);
  const fim = new Date(inicio.getTime() + m.duracaoMinutos * 60_000);
  return {
    id: String(m.id),
    mentoriaId: m.id,
    startup: m.startupNome,
    startupId: m.startupId,
    cidade: m.startupCidade ? `${m.startupCidade}/${m.startupUf}` : '—',
    tema: m.tema,
    data: dataBonita(m.dataHora),
    horario: `${hora(inicio)} às ${hora(fim)}`,
    formato: MODALIDADE_LABEL[m.modalidade],
    mensagem: m.mensagem || 'Sem mensagem.',
    podeConcluir: m.status === 'aceita' && inicio.getTime() <= Date.now(),
  };
}

function paraSessao(m: Mentoria): SessaoRealizada {
  const inicio = new Date(m.dataHora);
  return {
    mentoriaId: m.id,
    startup: m.startupNome,
    data: inicio.toLocaleDateString('pt-BR'),
    horario: hora(inicio),
    horas: m.duracaoMinutos / 60,
    formato: MODALIDADE_LABEL[m.modalidade],
    tema: m.tema,
    codigo: m.codigoCertificado,
  };
}

// ---------------------------------------------------------------------------
// Mentorias SIMULADAS (demonstração)
// Usadas quando a API não responde ou o mentor ainda não tem nenhuma mentoria:
// assim Dashboard, Solicitações, Agenda, Histórico e Certificados nunca ficam
// vazios nem mostram erro. Ids negativos = simulados (não vão para a API).
// ---------------------------------------------------------------------------

function diaRelativo(dias: number, horaDoDia: number, minuto = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(horaDoDia, minuto, 0, 0);
  return d.toISOString();
}

function mentoriaSimulada(
  id: number,
  startupNome: string,
  cidade: string,
  uf: string,
  tema: string,
  dataHora: string,
  status: Mentoria['status'],
  modalidade: ModalidadeMentor,
  duracaoMinutos: number,
  mensagem = '',
): Mentoria {
  const ano = new Date(dataHora).getFullYear();
  return {
    id,
    mentorId: 0,
    mentorNome: '',
    mentorUsuarioId: 0,
    startupId: 0,
    startupNome,
    startupUsuarioId: 0,
    startupCidade: cidade,
    startupUf: uf,
    tema,
    dataHora,
    status,
    modalidade,
    duracaoMinutos,
    mensagem,
    codigoCertificado: status === 'realizada' ? `SM-MENT-${ano}-${String(Math.abs(id)).padStart(4, '0')}` : null,
    realizadaEm: status === 'realizada' ? dataHora : null,
    criadoEm: dataHora,
  };
}

function mentoriasSimuladas(): Mentoria[] {
  return [
    // pendentes (Solicitações)
    mentoriaSimulada(-101, 'AgroSense', 'Petrolina', 'PE', 'Pitch para investidores', diaRelativo(3, 18), 'pendente', 'remoto', 60,
      'Vamos apresentar para um fundo em duas semanas e queremos revisar a narrativa do pitch e os números de tração.'),
    mentoriaSimulada(-102, 'Saúde Já', 'Recife', 'PE', 'Precificação e modelo de receita', diaRelativo(5, 19), 'pendente', 'hibrido', 60,
      'Estamos em dúvida entre assinatura mensal e cobrança por consulta. Gostaríamos da sua visão.'),
    mentoriaSimulada(-103, 'EduTrilha', 'Caruaru', 'PE', 'Métricas de crescimento', diaRelativo(8, 18, 30), 'pendente', 'remoto', 30,
      'Queremos definir as métricas certas para acompanhar retenção de alunos.'),
    // aceitas (Próximas sessões da Agenda)
    mentoriaSimulada(-104, 'LogiMove', 'Jaboatão', 'PE', 'Captação de investimento-anjo', diaRelativo(2, 18), 'aceita', 'remoto', 60),
    mentoriaSimulada(-105, 'GreenBox', 'Olinda', 'PE', 'Estratégia de go-to-market', diaRelativo(6, 14), 'aceita', 'presencial', 90),
    // realizadas (Histórico e Certificados)
    mentoriaSimulada(-1, 'FinPop', 'Recife', 'PE', 'Valuation e rodada pré-seed', diaRelativo(-6, 18), 'realizada', 'remoto', 60),
    mentoriaSimulada(-2, 'AgroSense', 'Petrolina', 'PE', 'Tese de investimento e métricas', diaRelativo(-13, 19), 'realizada', 'remoto', 60),
    mentoriaSimulada(-3, 'Saúde Já', 'Recife', 'PE', 'Modelo de negócio B2B2C', diaRelativo(-20, 14), 'realizada', 'hibrido', 90),
    mentoriaSimulada(-4, 'EduTrilha', 'Caruaru', 'PE', 'Pitch deck', diaRelativo(-27, 18), 'realizada', 'remoto', 60),
    mentoriaSimulada(-5, 'LogiMove', 'Jaboatão', 'PE', 'Unit economics', diaRelativo(-34, 18, 30), 'realizada', 'remoto', 60),
    mentoriaSimulada(-6, 'FinPop', 'Recife', 'PE', 'Preparação para due diligence', diaRelativo(-41, 15), 'realizada', 'presencial', 120),
  ];
}

/** Status das mentorias simuladas que o mentor aceitou/recusou nesta demonstração. */
const CHAVE_STATUS_SIMULADO = 'sm_mentorias_simuladas_status';

function listaSimulada(): Mentoria[] {
  const salvos = ler<Record<string, Mentoria['status']>>(CHAVE_STATUS_SIMULADO, {});
  return mentoriasSimuladas().map((m) => (salvos[String(m.id)] ? { ...m, status: salvos[String(m.id)] } : m));
}

export function ehSimulada(id: string): boolean {
  return Number(id) < 0;
}

function gravarStatusSimulado(id: string, status: Mentoria['status']): void {
  const salvos = ler<Record<string, Mentoria['status']>>(CHAVE_STATUS_SIMULADO, {});
  salvos[id] = status;
  gravar(CHAVE_STATUS_SIMULADO, salvos);
}

/** true quando as listas atuais são as simuladas (demonstração). */
export let USANDO_SIMULACAO = false;

/** Busca as mentorias do mentor logado (GET /mentorias) e atualiza as listas. */
export async function carregarMentoriasDoMentor(): Promise<void> {
  let lista = await api.get<Mentoria[]>('/mentorias').catch(() => [] as Mentoria[]);
  USANDO_SIMULACAO = lista.length === 0;
  if (USANDO_SIMULACAO) lista = listaSimulada();
  const recebidas = lista.filter(
    (m) => m.status === 'pendente' || m.status === 'aceita' || m.status === 'recusada',
  );
  SOLICITACOES = recebidas.map(paraSolicitacao);
  STATUS = Object.fromEntries(
    recebidas.map((m) => [String(m.id), m.status as StatusSolicitacao]),
  );
  SESSOES_REALIZADAS = lista.filter((m) => m.status === 'realizada').map(paraSessao);
}

export function statusDe(id: string): StatusSolicitacao {
  return STATUS[id] ?? 'pendente';
}

/** Aceita ou recusa uma solicitação (PATCH /mentorias/:id/status) e recarrega. */
export async function definirStatus(id: string, status: StatusSolicitacao): Promise<void> {
  if (ehSimulada(id)) {
    gravarStatusSimulado(id, status);
    await carregarMentoriasDoMentor();
    return;
  }
  await api.patch(`/mentorias/${id}/status`, { status });
  await carregarMentoriasDoMentor();
}

/** Marca uma sessão aceita como realizada (gera o certificado) e recarrega. */
export async function marcarRealizada(id: string): Promise<void> {
  if (ehSimulada(id)) {
    gravarStatusSimulado(id, 'realizada');
    await carregarMentoriasDoMentor();
    return;
  }
  await api.patch(`/mentorias/${id}/status`, { status: 'realizada' });
  await carregarMentoriasDoMentor();
}

export function solicitacoesPendentes(): Solicitacao[] {
  return SOLICITACOES.filter((s) => statusDe(s.id) === 'pendente');
}

/** Solicitações aceitas = próximas sessões da agenda. */
export function proximasSessoes(): Solicitacao[] {
  return SOLICITACOES.filter((s) => statusDe(s.id) === 'aceita');
}

export function totalHoras(): number {
  return SESSOES_REALIZADAS.reduce((total, s) => total + s.horas, 0);
}

export function formatarHoras(horas: number): string {
  return `${horas.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}h`;
}
