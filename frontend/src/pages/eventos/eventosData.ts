// Dados da tela "Eventos e Editais"
// ===================================
// A tela mostra só os CARDS das oportunidades do ecossistema (no estilo da plataforma
// do NERD). Ao clicar em um card a pessoa é levada à página oficial do evento ou
// chamada, em uma nova aba. Não há inscrição dentro do StartMatch e nada vai para o
// banco de dados: os itens abaixo são reais e vêm direto deste arquivo.
//
// Para ADICIONAR um item, copie um bloco e preencha. Para um edital ou chamada aberta use
// `tipo: 'edital'`; ele aparece no filtro "Editais".

export type TipoOportunidade = 'evento' | 'edital';

export interface Oportunidade {
  id: string;
  tipo: TipoOportunidade;
  titulo: string;
  /** Resumo curto (o card mostra só as primeiras linhas). */
  resumo: string;
  cidade: string;
  /** Início (ISO, só a data basta). */
  inicio: string;
  /** Fim do evento ou prazo final do edital (ISO) — usado para marcar "Encerrado". */
  fim: string;
  /** Substitui a data mostrada no rodapé (ex.: "Até 11 Jan 2027" para editais). */
  dataTexto?: string;
  /** Selos extras do card (ex.: "Gratuito", "Inscrições abertas"). */
  selos?: string[];
  /** Arquivo em /public/eventos. */
  imagem?: string;
  /** Ajuste do recorte da imagem no card (padrão: centro). */
  imagemPosicao?: string;
  /** Página oficial: o card inteiro leva para ela. */
  link: string;
}

export const OPORTUNIDADES: Oportunidade[] = [
  {
    id: 'pre-incubacao-2027-1',
    tipo: 'edital',
    titulo: 'Pré-incubação 2027.1',
    resumo:
      'Edital do Porto Digital para startups em estágio inicial: 10 semanas de pré-incubação, 50 vagas, 50 horas de formação e mentoria individual. Não exige CNPJ.',
    cidade: 'Pernambuco',
    inicio: '2026-11-18',
    fim: '2027-01-11',
    dataTexto: 'Até 11 Jan 2027',
    selos: ['Inscrições abertas'],
    imagem: '/eventos/pre-incubacao-2027-1.png',
    link: 'https://portodigital.org/noticia/pre-incubacao-2027-1-inscricoes/',
  },
  {
    id: 'mangue-bit-2026',
    tipo: 'evento',
    titulo: 'Mangue.Bit 2026 — 10 anos',
    resumo:
      'Edição de 10 anos de um dos principais eventos de startups do Nordeste. Tema: "Da lama ao caos da inovação".',
    cidade: 'Recife',
    inicio: '2026-09-23',
    fim: '2026-09-23',
    imagem: '/eventos/mangue-bit.png',
    link: 'https://movimentoeconomico.com.br/tag/mangue-bit/',
  },
  {
    id: 'rec-n-play-2026',
    tipo: 'evento',
    titulo: "REC'n'Play 2026",
    resumo:
      'O maior festival de conhecimento e criatividade do Recife, com tecnologia, inovação e espaço para startups se apresentarem.',
    cidade: 'Recife',
    inicio: '2026-11-11',
    fim: '2026-11-14',
    selos: ['Gratuito'],
    imagem: '/eventos/rec-n-play.png',
    imagemPosicao: 'center 50%',
    link: 'https://www.diariodepernambuco.com.br/vida-urbana/2026/07/11718526-abertas-as-inscricoes-gratuitas-para-o-recnplay-2026.html',
  },
  {
    id: 'fing-2026',
    tipo: 'evento',
    titulo: 'FING 2026 em Garanhuns',
    resumo:
      'Festival de Inovação e Negócios de Garanhuns: quatro palcos, Arena de Startups com Batalha de Pitches, oficinas e show de encerramento.',
    cidade: 'Garanhuns',
    inicio: '2026-11-28',
    fim: '2026-11-28',
    selos: ['Gratuito'],
    imagem: '/eventos/fing-2026.png',
    link: 'https://www.listadeeventos.com.br/evento/fing-2026-festival-de-inovacao-e-negocios-de-garanhuns',
  },
  {
    id: 'recife-data-saturday-2026',
    tipo: 'evento',
    titulo: 'Recife Data Saturday — 6ª Edição',
    resumo:
      'O maior encontro da comunidade de dados de Recife e do Nordeste: engenharia de dados, BI, nuvem, inteligência artificial e governança.',
    cidade: 'Recife',
    inicio: '2026-12-19',
    fim: '2026-12-19',
    imagem: '/eventos/recife-data-saturday.png',
    link: 'https://www.sympla.com.br/evento/recife-data-saturday-6-edicao/3590794',
  },
];
