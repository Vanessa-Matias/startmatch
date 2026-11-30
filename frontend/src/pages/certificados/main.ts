// Tela: Certificado de Mentoria — lógica
// ======================================
//
// Cada mentoria marcada como "realizada" gera um certificado com código único
// (GET /mentorias). A tela monta um certificado para cada sessão realizada, e o
// botão "Exportar" imprime / salva em PDF só o documento do certificado.
//
// ======================================

import { requireAuth } from '../../scripts/auth';
import { apelidoMentorTeste } from '../../scripts/demoExtras';
import {
  SESSOES_REALIZADAS,
  carregarMentoriasDoMentor,
  type SessaoRealizada,
} from '../../scripts/mentorDemo';
import { renderNav } from '../../scripts/nav';

const usuario = requireAuth(['mentor']);

renderNav(
  document.getElementById('nav-links') as HTMLElement,
  usuario.tipo
);

// --------------------------------------------------
// Dados (vêm da API: mentorias realizadas)
// --------------------------------------------------

interface SessaoMentoria {
  startup: string;
  data: string;
  horario: string;
  duracao: string;
  formato: string;
  tema: string;
}

interface CertificadoMentoria {
  id: string;
  titulo: string;
  periodo: string;
  dataInicio: string;
  dataFim: string;
  sessoes: SessaoMentoria[];
  status: 'Disponível para PDF' | 'Pendente';
  /** Data de emissão (para o LinkedIn). */
  emissao: Date;
  registro: string;
}

let certificados: CertificadoMentoria[] = [];

function paraSessaoCert(m: SessaoRealizada): SessaoMentoria {
  return {
    startup: m.startup,
    data: m.data,
    horario: m.horario,
    duracao: `${String(m.horas).replace('.', ',')}h`,
    formato: m.formato,
    tema: m.tema,
  };
}

/** dd/mm/aaaa -> Date */
function lerData(br: string): Date {
  const [d, mes, a] = br.split('/').map(Number);
  return new Date(a, (mes || 1) - 1, d || 1);
}

/** Um certificado por sessão realizada + um certificado geral com todas elas. */
function montarCertificados(sessoes: SessaoRealizada[]): CertificadoMentoria[] {
  if (!sessoes.length) return [];
  const ordenadas = [...sessoes].sort((a, b) => lerData(a.data).getTime() - lerData(b.data).getTime());
  const primeira = ordenadas[0];
  const ultima = ordenadas[ordenadas.length - 1];
  const fim = lerData(ultima.data);
  const geral: CertificadoMentoria = {
    id: 'cert-geral',
    titulo: `Certificado geral — ${sessoes.length} sessões realizadas`,
    periodo: `${primeira.data} a ${ultima.data}`,
    dataInicio: primeira.data,
    dataFim: ultima.data,
    status: 'Disponível para PDF',
    registro: `SM-MENT-${fim.getFullYear()}-GERAL`,
    emissao: fim,
    sessoes: ordenadas.map(paraSessaoCert),
  };
  const individuais = [...sessoes]
    .sort((a, b) => lerData(b.data).getTime() - lerData(a.data).getTime())
    .map((m) => {
      const data = lerData(m.data);
      return {
        id: `cert-${m.mentoriaId}`,
        titulo: `${m.startup} — ${m.data}`,
        periodo: data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
        dataInicio: m.data,
        dataFim: m.data,
        status: 'Disponível para PDF' as const,
        registro: m.codigo ?? '—',
        emissao: data,
        sessoes: [paraSessaoCert(m)],
      };
    });
  return [geral, ...individuais];
}

// --------------------------------------------------
// Elementos
// --------------------------------------------------

const seletorCertificado = document.getElementById(
  'seletor-certificado'
) as HTMLSelectElement;

const certificadoHoras = document.getElementById(
  'certificado-horas'
) as HTMLElement;

const certificadoSessoes = document.getElementById(
  'certificado-sessoes'
) as HTMLElement;

const certificadoStartups = document.getElementById(
  'certificado-startups'
) as HTMLElement;

const certificadoStatusResumo = document.getElementById(
  'certificado-status-resumo'
) as HTMLElement;

const certificadoNome = document.getElementById(
  'certificado-nome'
) as HTMLElement;

const certificadoPeriodo = document.getElementById(
  'certificado-periodo'
) as HTMLElement;

const certificadoDataInicio = document.getElementById(
  'certificado-data-inicio'
) as HTMLElement;

const certificadoDataFim = document.getElementById(
  'certificado-data-fim'
) as HTMLElement;

const certificadoHorasDocumento = document.getElementById(
  'certificado-horas-documento'
) as HTMLElement;

const certificadoSessoesDocumento = document.getElementById(
  'certificado-sessoes-documento'
) as HTMLElement;

const certificadoArea = document.getElementById(
  'certificado-area'
) as HTMLElement;

const certificadoFormato = document.getElementById(
  'certificado-formato'
) as HTMLElement;

const certificadoStartupsDetalhe = document.getElementById(
  'certificado-startups-detalhe'
) as HTMLElement;

const certificadoRegistro = document.getElementById(
  'certificado-registro'
) as HTMLElement;

const certificadoTitulo = document.getElementById(
  'certificado-titulo'
) as HTMLElement;

const certificadoStatus = document.getElementById(
  'certificado-status'
) as HTMLElement;

const btnExportar = document.getElementById(
  'btn-exportar-certificado'
) as HTMLButtonElement;

// --------------------------------------------------
// Preenche o seletor
// --------------------------------------------------

function preencherSeletor(): void {
  seletorCertificado.innerHTML = certificados
    .map(
      (certificado) => `
        <option value="${certificado.id}">
          ${certificado.titulo}
        </option>
      `
    )
    .join('');
}

// --------------------------------------------------
// Calcula informações do certificado
// --------------------------------------------------

function calcularInformacoes(
  certificado: CertificadoMentoria
) {
  const totalSessoes = certificado.sessoes.length;

  const startupsUnicas = new Set(
    certificado.sessoes.map(
      (sessao) => sessao.startup
    )
  );

  const totalHoras = certificado.sessoes.reduce(
    (total, sessao) => {
      const duracao = sessao.duracao
        .replace('h', '')
        .replace(',', '.')
        .trim();

      const horas = Number(duracao);

      return total + (
        Number.isNaN(horas)
          ? 0
          : horas
      );
    },
    0
  );

  const temas = certificado.sessoes
    .map((sessao) => sessao.tema)
    .filter(Boolean);

  const formatos = certificado.sessoes
    .map((sessao) => sessao.formato)
    .filter(Boolean);

  return {
    totalSessoes,
    totalHoras,
    totalStartups: startupsUnicas.size,
    temaPrincipal: temas[0] || 'Não informado',
    formatoPrincipal: formatos[0] || 'Não informado'
  };
}

// --------------------------------------------------
// Formata quantidade de horas
// --------------------------------------------------

function formatarHoras(horas: number): string {
  if (horas === 1) {
    return '1 hora';
  }

  return `${String(horas).replace('.', ',')} horas`;
}

// --------------------------------------------------
// Formata quantidade de sessões
// --------------------------------------------------

function formatarSessoes(
  sessoesTotal: number
): string {
  if (sessoesTotal === 1) {
    return '1 sessão';
  }

  return `${sessoesTotal} sessões`;
}

// --------------------------------------------------
// Obtém certificado selecionado
// --------------------------------------------------

function obterCertificadoSelecionado():
  CertificadoMentoria | undefined {

  return certificados.find(
    (certificado) =>
      certificado.id === seletorCertificado.value
  );
}

// --------------------------------------------------
// Atualiza o certificado exibido
// --------------------------------------------------

function atualizarCertificado(): void {
  const certificado =
    obterCertificadoSelecionado();

  if (!certificado) {
    return;
  }

  const informacoes =
    calcularInformacoes(certificado);

  // -----------------------------------------------
  // Indicadores
  // -----------------------------------------------

  certificadoHoras.textContent =
    informacoes.totalHoras > 0
      ? `${String(informacoes.totalHoras).replace('.', ',')}h`
      : '0h';

  certificadoSessoes.textContent =
    String(informacoes.totalSessoes);

  certificadoStartups.textContent =
    String(informacoes.totalStartups);

  certificadoStatusResumo.textContent =
    certificado.status;

  // -----------------------------------------------
  // Nome do mentor
  // -----------------------------------------------

  const nomeConta = (usuario as { nome?: string }).nome || 'Mentor StartMatch';
  // contas de teste aparecem com o nome fictício (o mesmo da foto do perfil)
  const nomeUsuario = apelidoMentorTeste(nomeConta)?.nome ?? nomeConta;

  certificadoNome.textContent =
    nomeUsuario;

  // -----------------------------------------------
  // Documento
  // -----------------------------------------------

  certificadoTitulo.textContent =
    'Certificado de Mentoria';

  certificadoPeriodo.textContent =
    certificado.periodo;

  certificadoDataInicio.textContent =
    certificado.dataInicio;

  certificadoDataFim.textContent =
    certificado.dataFim;

  certificadoHorasDocumento.textContent =
    formatarHoras(
      informacoes.totalHoras
    );

  certificadoSessoesDocumento.textContent =
    formatarSessoes(
      informacoes.totalSessoes
    );

  // -----------------------------------------------
  // Informações da atuação
  // -----------------------------------------------

  certificadoArea.textContent =
    informacoes.temaPrincipal;

  certificadoFormato.textContent =
    informacoes.formatoPrincipal;

  certificadoStartupsDetalhe.textContent =
    String(informacoes.totalStartups);

  // -----------------------------------------------
  // Registro
  // -----------------------------------------------

  certificadoRegistro.textContent =
    certificado.registro;

  // -----------------------------------------------
  // Status
  // -----------------------------------------------

  certificadoStatus.textContent =
    certificado.status;

  certificadoStatus.classList.toggle(
    'certificado-status--pendente',
    certificado.status === 'Pendente'
  );

  // -----------------------------------------------
  // Exportação
  // -----------------------------------------------

  btnExportar.disabled = false;

  btnExportar.title = 'Salvar o certificado em PDF (na janela de impressão, escolha "Salvar como PDF")';

  // "Adicionar ao LinkedIn": abre o formulário de certificação do LinkedIn já preenchido
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: 'Certificado de Mentoria — StartMatch',
    organizationName: 'StartMatch',
    issueYear: String(certificado.emissao.getFullYear()),
    issueMonth: String(certificado.emissao.getMonth() + 1),
    certId: certificado.registro,
  });
  btnLinkedin.href = `https://www.linkedin.com/profile/add?${params.toString()}`;
  btnLinkedin.removeAttribute('aria-disabled');

  const dataEmissao = document.getElementById('certificado-emissao');
  if (dataEmissao) dataEmissao.textContent = certificado.emissao.toLocaleDateString('pt-BR');
  const registroDoc = document.getElementById('certificado-registro-doc');
  if (registroDoc) registroDoc.textContent = certificado.registro;
}

const btnLinkedin = document.getElementById('btn-linkedin-certificado') as HTMLAnchorElement;

btnExportar.addEventListener('click', () => window.print());

// --------------------------------------------------
// Evento de troca do certificado
// --------------------------------------------------

seletorCertificado.addEventListener(
  'change',
  atualizarCertificado
);

// --------------------------------------------------
// Inicialização
// --------------------------------------------------

async function init(): Promise<void> {
  // mentorias realizadas da API; sem elas (ou sem API), as simuladas da demonstração
  await carregarMentoriasDoMentor();
  certificados = montarCertificados(SESSOES_REALIZADAS);

  if (certificados.length === 0) {
    seletorCertificado.innerHTML = '<option value="">Nenhum certificado ainda</option>';
    btnExportar.disabled = true;
    btnExportar.title = 'Você ainda não tem mentorias realizadas.';
    certificadoNome.textContent = 'Nenhuma mentoria realizada ainda';
    certificadoRegistro.textContent = '—';
    return;
  }

  preencherSeletor();
  atualizarCertificado();
}

init();
