// Tela: Perfil do Mentor (edição) — lógica
// =========================================
// Carrega GET /mentors/me + o perfil extra do navegador, preenche o formulário
// e mostra ao lado uma prévia ao vivo do card que a startup vê em Mentorias.
//
// Ao salvar:
//   - PATCH /mentors/me com área, bio, especialidades, dias e horários, duração,
//     mentorias por mês e modalidade (tudo isso fica no banco)
//   - salvarPerfilExtra() com foto, nome, cargo, empresa, experiência e
//     LinkedIn (ficam só no navegador, scripts/mentorDemo.ts)

import { api, ApiError } from '../../scripts/api';
import { requireAuth } from '../../scripts/auth';
import {
  MODALIDADE_LABEL,
  iniciais,
  lerPerfilExtra,
  reduzirFoto,
  salvarPerfilExtra,
  type Modalidade,
  type PerfilExtraMentor,
} from '../../scripts/mentorDemo';
import { renderNav } from '../../scripts/nav';
import { redesSociaisHtml } from '../../scripts/redesSociais';
import type { Mentor } from '../../scripts/types';

const usuario = requireAuth(['mentor']);
renderNav(document.getElementById('nav-links') as HTMLElement, usuario.tipo);

const form = document.getElementById('form-perfil') as HTMLFormElement;
const errorEl = document.getElementById('form-error') as HTMLParagraphElement;
const successEl = document.getElementById('form-success') as HTMLParagraphElement;
const btnSalvar = document.getElementById('btn-salvar') as HTMLButtonElement;
const previaEl = document.getElementById('previa') as HTMLDivElement;
const fotoInput = document.getElementById('foto') as HTMLInputElement;
const btnRemoverFoto = document.getElementById('remover-foto') as HTMLButtonElement;

const campo = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const nomeEl = campo<HTMLInputElement>('nome');
const linkedinEl = campo<HTMLInputElement>('linkedin');
const youtubeEl = campo<HTMLInputElement>('youtube');
const instagramEl = campo<HTMLInputElement>('instagram');
const siteEl = campo<HTMLInputElement>('site');
const telefoneEl = campo<HTMLInputElement>('telefone');
const emailContatoEl = campo<HTMLInputElement>('emailContato');
const mostrarContatosEl = campo<HTMLInputElement>('mostrarContatos');
const cargoEl = campo<HTMLInputElement>('cargo');
const empresaEl = campo<HTMLInputElement>('empresa');
const anosEl = campo<HTMLInputElement>('anos');
const modalidadeEl = campo<HTMLSelectElement>('modalidade');
const duracaoEl = campo<HTMLSelectElement>('duracao');
const mentoriasMesEl = campo<HTMLInputElement>('mentoriasPorMes');
const areaEl = campo<HTMLInputElement>('areaAtuacao');
const bioEl = campo<HTMLTextAreaElement>('bio');
const especialidadesEl = campo<HTMLInputElement>('especialidades');
const disponibilidadeEl = campo<HTMLInputElement>('disponibilidade');
const vinculoEl = campo<HTMLInputElement>('vinculoPortoDigital');

let mentorId: number | null = null;
let fotoAtual = '';

function escapeHtml(texto: string): string {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function listaEspecialidades(): string[] {
  return especialidadesEl.value
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
}

function nomeExibido(): string {
  return nomeEl.value.trim() || usuario.nome || 'Seu nome';
}

function fotoHtml(classe: string): string {
  return fotoAtual
    ? `<img class="${classe}" src="${fotoAtual}" alt="" />`
    : `<span class="${classe} foto-iniciais" aria-hidden="true">${iniciais(nomeExibido())}</span>`;
}

function renderFoto(): void {
  // o elemento troca entre <img> e <span>, então é buscado de novo a cada vez
  const fotoPreviewEl = document.getElementById('foto-preview') as HTMLElement;
  fotoPreviewEl.outerHTML = fotoAtual
    ? `<img id="foto-preview" class="foto-preview" src="${fotoAtual}" alt="Sua foto de perfil" />`
    : `<span id="foto-preview" class="foto-preview foto-iniciais" aria-hidden="true">${iniciais(nomeExibido())}</span>`;
  btnRemoverFoto.hidden = !fotoAtual;
}

// Prévia: o mesmo conteúdo do card e do "Ver perfil" da tela de Mentorias
function renderPrevia(): void {
  const cargoEmpresa = [cargoEl.value.trim(), empresaEl.value.trim()].filter(Boolean).join(' · ');
  const badge = vinculoEl.checked
    ? '<span class="badge-eyebrow badge-eyebrow--green">Mentor da Rede Parceira</span>'
    : '<span class="badge-eyebrow badge-eyebrow--sky">Mentor independente</span>';
  const anos = Number(anosEl.value);
  const tags = listaEspecialidades()
    .map((e) => `<span class="badge">${escapeHtml(e)}</span>`)
    .join('');

  previaEl.innerHTML = `
    <div class="previa-head">
      ${fotoHtml('foto-preview')}
      <div>
        <p class="previa-nome">${escapeHtml(nomeExibido())}</p>
        <p class="previa-cargo">${escapeHtml(cargoEmpresa || 'Cargo · Empresa')}</p>
      </div>
    </div>
    ${badge}
    <p><strong>${escapeHtml(areaEl.value.trim() || 'Área de atuação')}</strong></p>
    ${tags ? `<div class="previa-tags">${tags}</div>` : ''}
    <ul class="previa-info">
      <li><strong>Experiência:</strong> ${anos > 0 ? `${anos} anos` : '—'}</li>
      <li><strong>Modalidade:</strong> ${MODALIDADE_LABEL[modalidadeEl.value as Modalidade]}</li>
      <li><strong>Duração:</strong> ${duracaoEl.value === '30' ? '30 minutos' : '1 hora'} · ${escapeHtml(mentoriasMesEl.value || '—')} por mês</li>
      <li><strong>Disponibilidade:</strong> ${escapeHtml(disponibilidadeEl.value.trim() || '—')}</li>
      <li><strong>Contatos:</strong> ${mostrarContatosEl.checked ? 'visíveis para startups Plus e Premium' : 'protegidos (você não autorizou)'}</li>
    </ul>
    ${redesSociaisHtml({
      linkedin: linkedinEl.value,
      youtube: youtubeEl.value,
      instagram: instagramEl.value,
      site: siteEl.value,
    })}
  `;
}

function preencher(mentor: Mentor, extra: PerfilExtraMentor): void {
  nomeEl.value = extra.nome || usuario.nome || '';
  linkedinEl.value = extra.linkedin;
  youtubeEl.value = extra.youtube;
  instagramEl.value = extra.instagram;
  siteEl.value = extra.site;
  telefoneEl.value = extra.telefone;
  emailContatoEl.value = extra.emailContato;
  mostrarContatosEl.checked = extra.mostrarContatos;
  cargoEl.value = extra.cargo;
  empresaEl.value = extra.empresa;
  anosEl.value = extra.anosExperiencia ? String(extra.anosExperiencia) : '';
  modalidadeEl.value = mentor.modalidade ?? 'remoto';
  duracaoEl.value = String(mentor.duracaoMinutos ?? 60);
  mentoriasMesEl.value = String(mentor.mentoriasPorMes ?? 4);
  areaEl.value = mentor.areaAtuacao ?? '';
  bioEl.value = mentor.bio ?? '';
  especialidadesEl.value = (mentor.especialidades ?? []).join(', ');
  disponibilidadeEl.value = mentor.disponibilidade ?? '';
  vinculoEl.checked = Boolean(mentor.vinculoPortoDigital);
  // sem foto salva: a foto fictícia (gerada por IA) do Rafael Cavalcanti, a mesma do painel
  fotoAtual = extra.foto || '/imagens/mentores/rafael-cavalcanti.png';
  renderFoto();
  renderPrevia();
}

// prévia atualiza enquanto digita
form.addEventListener('input', () => {
  successEl.textContent = '';
  renderPrevia();
  if (!fotoAtual) renderFoto();
});

fotoInput.addEventListener('change', async () => {
  const arquivo = fotoInput.files?.[0];
  if (!arquivo) return;
  errorEl.textContent = '';
  try {
    fotoAtual = await reduzirFoto(arquivo);
    renderFoto();
    renderPrevia();
  } catch (error) {
    errorEl.textContent = error instanceof Error ? error.message : 'Não foi possível carregar a foto.';
  } finally {
    fotoInput.value = '';
  }
});

btnRemoverFoto.addEventListener('click', () => {
  fotoAtual = '';
  renderFoto();
  renderPrevia();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.textContent = '';
  successEl.textContent = '';

  const especialidades = listaEspecialidades();
  if (!areaEl.value.trim() || !bioEl.value.trim() || !disponibilidadeEl.value.trim()) {
    errorEl.textContent = 'Preencha área de atuação, "Sobre você" e disponibilidade.';
    return;
  }
  if (especialidades.length === 0) {
    errorEl.textContent = 'Informe ao menos uma especialidade.';
    especialidadesEl.focus();
    return;
  }
  if (mentorId === null) {
    errorEl.textContent = 'Perfil ainda não carregado. Tente novamente em instantes.';
    return;
  }

  btnSalvar.disabled = true;
  btnSalvar.textContent = 'Salvando…';

  try {
    await api.patch<Mentor>('/mentors/me', {
      areaAtuacao: areaEl.value.trim(),
      bio: bioEl.value.trim(),
      especialidades,
      disponibilidade: disponibilidadeEl.value.trim(),
      vinculoPortoDigital: vinculoEl.checked,
      duracaoMinutos: Number(duracaoEl.value),
      mentoriasPorMes: Number(mentoriasMesEl.value) || 4,
      modalidade: modalidadeEl.value,
    });

    const anos = Number(anosEl.value);
    const salvou = salvarPerfilExtra(mentorId, {
      nome: nomeEl.value.trim(),
      cargo: cargoEl.value.trim(),
      empresa: empresaEl.value.trim(),
      anosExperiencia: anos > 0 ? anos : null,
      linkedin: linkedinEl.value.trim(),
      youtube: youtubeEl.value.trim(),
      instagram: instagramEl.value.trim(),
      site: siteEl.value.trim(),
      foto: fotoAtual,
      telefone: telefoneEl.value.trim(),
      emailContato: emailContatoEl.value.trim(),
      mostrarContatos: mostrarContatosEl.checked,
    });

    if (!salvou) {
      errorEl.textContent =
        'As informações principais foram salvas, mas o navegador não conseguiu guardar a foto. Tente uma imagem menor.';
    } else {
      successEl.textContent = 'Perfil salvo! As startups já veem as novas informações em Mentorias.';
    }
  } catch (error) {
    errorEl.textContent = error instanceof ApiError ? error.message : 'Erro ao salvar perfil.';
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.textContent = 'Salvar perfil';
  }
});

async function init(): Promise<void> {
  const mentor = await api.get<Mentor>('/mentors/me');
  mentorId = mentor.id;
  preencher(mentor, lerPerfilExtra(mentor.id));
}

init().catch((error) => {
  errorEl.textContent = error instanceof ApiError ? error.message : 'Erro ao carregar perfil.';
});
