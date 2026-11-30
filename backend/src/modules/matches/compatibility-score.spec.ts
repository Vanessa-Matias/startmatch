// Testes da pontuação de compatibilidade (0 a 100): segmento (até 50), valor (até 30)
// e localização (até 20).
import { calculateCompatibilityScore } from './compatibility-score';

const startup = {
  investimentoPretendido: 200000,
  cidade: 'Recife',
  uf: 'PE',
  segmentos: [
    { segmentoId: 1, principal: true },
    { segmentoId: 2, principal: false },
    { segmentoId: 3, principal: false },
  ],
};
const investidor = {
  investimentoMin: 100000,
  investimentoMax: 300000,
  cidade: 'Recife',
  uf: 'PE',
  segmentos: [
    { segmentoId: 1, prioridade: 1 },
    { segmentoId: 2, prioridade: 2 },
    { segmentoId: 3, prioridade: 3 },
  ],
};

describe('calculateCompatibilityScore', () => {
  it('perfil totalmente compatível chega a 100', () => {
    expect(calculateCompatibilityScore(startup, investidor)).toBe(100);
  });

  it('sem segmento em comum, perde os pontos de segmento', () => {
    const r = calculateCompatibilityScore(startup, {
      ...investidor,
      segmentos: [{ segmentoId: 9, prioridade: 1 }],
    });
    expect(r).toBe(50); // 30 de valor + 20 de cidade
  });

  it('valor fora da faixa, mas até 20% perto, vale metade (15)', () => {
    const r = calculateCompatibilityScore(
      { ...startup, investimentoPretendido: 110000 },
      { ...investidor, investimentoMin: 100000, investimentoMax: 105000 },
    );
    expect(r).toBe(50 + 15 + 20);
  });

  it('valor muito fora da faixa não pontua', () => {
    const r = calculateCompatibilityScore(
      { ...startup, investimentoPretendido: 900000 },
      investidor,
    );
    expect(r).toBe(50 + 0 + 20);
  });

  it('mesma UF e cidade diferente vale 10 de localização', () => {
    const r = calculateCompatibilityScore(startup, { ...investidor, cidade: 'Caruaru' });
    expect(r).toBe(50 + 30 + 10);
  });

  it('UF diferente não pontua localização', () => {
    const r = calculateCompatibilityScore(startup, { ...investidor, uf: 'SP', cidade: 'São Paulo' });
    expect(r).toBe(50 + 30);
  });

  it('o resultado fica sempre entre 0 e 100', () => {
    const muitos = {
      ...startup,
      segmentos: [1, 2, 3, 4, 5].map((i) => ({ segmentoId: i, principal: i === 1 })),
    };
    const inv = {
      ...investidor,
      segmentos: [1, 2, 3, 4, 5].map((i) => ({ segmentoId: i, prioridade: i })),
    };
    const r = calculateCompatibilityScore(muitos, inv);
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThanOrEqual(100);
  });
});
