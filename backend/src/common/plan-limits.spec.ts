// Testes dos limites por plano (modelo freemium): interesses e mentorias por mês.
import { PlanoAssinatura } from './enums';
import {
  inicioDoMes,
  LIMITE_INTERESSES_POR_MES,
  LIMITE_MENTORIAS_POR_MES,
} from './plan-limits';

describe('plan-limits', () => {
  it('interesses: Básico tem 3 por mês; Plus e Premium são ilimitados', () => {
    expect(LIMITE_INTERESSES_POR_MES[PlanoAssinatura.BASICO]).toBe(3);
    expect(LIMITE_INTERESSES_POR_MES[PlanoAssinatura.PLUS]).toBeNull();
    expect(LIMITE_INTERESSES_POR_MES[PlanoAssinatura.PREMIUM]).toBeNull();
  });

  it('mentorias: Básico 0, Plus 2, Premium 3 por mês', () => {
    expect(LIMITE_MENTORIAS_POR_MES[PlanoAssinatura.BASICO]).toBe(0);
    expect(LIMITE_MENTORIAS_POR_MES[PlanoAssinatura.PLUS]).toBe(2);
    expect(LIMITE_MENTORIAS_POR_MES[PlanoAssinatura.PREMIUM]).toBe(3);
  });

  it('inicioDoMes devolve o dia 1 à meia-noite', () => {
    const d = inicioDoMes(new Date(2026, 10, 28, 15, 30));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 10, 1, 0]);
  });
});
