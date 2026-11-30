// src/scripts/redesSociais.ts
// ===========================
// Redes sociais dos perfis (mentor, startup e investidor): LinkedIn, YouTube,
// Instagram e site. Cada perfil guarda os links junto do seu perfil extra no
// navegador; aqui ficam:
//   - os links simulados da demonstração (páginas iniciais das redes);
//   - a limpeza do link digitado (só http/https; sem "https://" ele é completado);
//   - os cards quadrados clicáveis que aparecem em "Ver perfil" e nas prévias.

export interface RedesSociais {
  linkedin: string;
  youtube: string;
  instagram: string;
  site: string;
}

/** Links simulados da demonstração (abrem a página inicial de cada rede). */
export const REDES_SIMULADAS: RedesSociais = {
  linkedin: 'https://www.linkedin.com/',
  youtube: 'https://www.youtube.com/',
  instagram: 'https://www.instagram.com/',
  site: '',
};

/** Completa "https://" e recusa qualquer coisa que não seja http/https. */
export function urlSegura(valor: string | null | undefined): string {
  const texto = (valor ?? '').trim();
  if (!texto) return '';
  const comEsquema = /^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(comEsquema);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function escapeAttr(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

type TipoRede = 'linkedin' | 'youtube' | 'instagram' | 'facebook' | 'x' | 'tiktok' | 'github' | 'site';

const ICONES: Record<TipoRede, { nome: string; icone: string }> = {
  linkedin: {
    nome: 'LinkedIn',
    icone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>',
  },
  youtube: {
    nome: 'YouTube',
    icone: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6z"/></svg>',
  },
  instagram: {
    nome: 'Instagram',
    icone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  },
  facebook: {
    nome: 'Facebook',
    icone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z"/></svg>',
  },
  x: {
    nome: 'X (Twitter)',
    icone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3zM17.7 20h1.7L7.4 3.9H5.6z"/></svg>',
  },
  tiktok: {
    nome: 'TikTok',
    icone: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M16.6 2h-3.4v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V8.9a6.4 6.4 0 1 0 5.4 6.3V8.6A8 8 0 0 0 21 10V6.6a4.5 4.5 0 0 1-4.4-4.6z"/></svg>',
  },
  github: {
    nome: 'GitHub',
    icone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/></svg>',
  },
  site: {
    nome: 'Site',
    icone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  },
};

/** Reconhece a rede pelo endereço do link (os campos são livres: "Opção 1..4"). */
function tipoDaRede(url: string): TipoRede {
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'site';
  }
  const eh = (dominio: string) => host === dominio || host.endsWith(`.${dominio}`);
  if (eh('linkedin.com') || eh('lnkd.in')) return 'linkedin';
  if (eh('youtube.com') || eh('youtu.be')) return 'youtube';
  if (eh('instagram.com')) return 'instagram';
  if (eh('facebook.com') || eh('fb.com')) return 'facebook';
  if (eh('x.com') || eh('twitter.com')) return 'x';
  if (eh('tiktok.com')) return 'tiktok';
  if (eh('github.com')) return 'github';
  return 'site';
}

/**
 * Ícones quadradinhos das redes (só os links preenchidos, sem repetir).
 * Abrem em nova aba. Retorna '' quando não há nenhum link.
 */
export function redesSociaisHtml(redes: Partial<RedesSociais>, titulo = 'Redes sociais'): string {
  const vistos = new Set<string>();
  const cards = [redes.linkedin, redes.youtube, redes.instagram, redes.site]
    .map(urlSegura)
    .filter((url) => url && !vistos.has(url) && vistos.add(url))
    .map((url) => {
      const tipo = tipoDaRede(url);
      const { nome, icone } = ICONES[tipo];
      return `
      <a class="rede-card rede-card--${tipo}" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" title="${nome}" aria-label="Abrir ${nome} (nova aba)">${icone}</a>`;
    })
    .join('');
  if (!cards) return '';
  return `
    <div class="redes-sociais">
      ${titulo ? `<p class="redes-sociais-titulo">${titulo}</p>` : ''}
      <div class="redes-grade">${cards}</div>
    </div>`;
}
