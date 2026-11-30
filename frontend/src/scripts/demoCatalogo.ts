// src/scripts/demoCatalogo.ts
// ============================
// Filtros e contagens sobre os perfis FICTÍCIOS de demonstração
// (scripts/demoData.ts + scripts/demoExtras.ts).
//
// Usado pela Busca e pelos dashboards para mostrar vitrines cheias na
// apresentação, misturando os perfis reais da API com os de exemplo.

import { DEMO_INVESTIDORES, DEMO_STARTUPS, type DemoInvestidor, type DemoStartup } from './demoData';
import { DEMO_MENTORES, type DemoMentor } from './demoExtras';

export interface FiltroDemo {
  texto?: string;
  segmentoId?: number;
  uf?: string;
  estagio?: string;
  investimentoMin?: number;
  investimentoMax?: number;
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function combinaTexto(textos: string[], busca?: string): boolean {
  if (!busca?.trim()) return true;
  const alvo = normalizar(textos.join(' '));
  return normalizar(busca)
    .split(/\s+/)
    .filter(Boolean)
    .every((parte) => alvo.includes(parte));
}

export function startupsDemo(f: FiltroDemo = {}): DemoStartup[] {
  return DEMO_STARTUPS.filter((s) => {
    if (f.segmentoId && !s.segmentos.some((x) => x.segmentoId === f.segmentoId)) return false;
    if (f.uf && s.uf !== f.uf) return false;
    if (f.estagio && s.estagio !== f.estagio) return false;
    return combinaTexto(
      [s.nomeFantasia, s.descricao, s.cidade, s.fundador, ...s.segmentos.map((x) => x.nome)],
      f.texto,
    );
  });
}

export function investidoresDemo(f: FiltroDemo = {}): DemoInvestidor[] {
  return DEMO_INVESTIDORES.filter((i) => {
    if (f.segmentoId && !i.segmentos.some((x) => x.segmentoId === f.segmentoId)) return false;
    if (f.uf && i.uf !== f.uf) return false;
    // a faixa do investidor precisa cruzar com a faixa pedida
    if (f.investimentoMin && i.investimentoMax < f.investimentoMin) return false;
    if (f.investimentoMax && i.investimentoMin > f.investimentoMax) return false;
    return combinaTexto(
      [i.nome, i.teseInvestimento, i.cidade, ...i.segmentos.map((x) => x.nome)],
      f.texto,
    );
  });
}

export function mentoresDemo(): DemoMentor[] {
  return DEMO_MENTORES;
}

/** Quantas vezes cada segmento aparece, do mais frequente para o menos. */
export function contarSegmentos(
  itens: { segmentos: { nome: string }[] }[],
): { nome: string; total: number }[] {
  const mapa = new Map<string, number>();
  for (const item of itens) {
    for (const seg of item.segmentos) mapa.set(seg.nome, (mapa.get(seg.nome) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([nome, total]) => ({ nome, total }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
}

export function ehDemo(item: object): item is { slug: string } {
  return 'slug' in item;
}
