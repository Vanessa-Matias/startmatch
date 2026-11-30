// Testes do limite de tentativas de login: 5 erros seguidos bloqueiam o e-mail por 15 min.
import { HttpException } from '@nestjs/common';
import {
  JANELA_BLOQUEIO_MS,
  LoginAttemptsService,
  MAX_TENTATIVAS_LOGIN,
} from './login-attempts.service';

describe('LoginAttemptsService', () => {
  const email = 'pessoa@exemplo.com';

  it('permite o login enquanto há menos de 5 falhas', () => {
    const s = new LoginAttemptsService();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN - 1; i++) s.registrarFalha(email);
    expect(() => s.assertPermitido(email)).not.toThrow();
  });

  it('bloqueia na 5ª falha com HTTP 429', () => {
    const s = new LoginAttemptsService();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN; i++) s.registrarFalha(email);
    try {
      s.assertPermitido(email);
      fail('deveria bloquear');
    } catch (e) {
      expect((e as HttpException).getStatus()).toBe(429);
      expect((e as HttpException).message).toMatch(/Muitas tentativas/);
    }
  });

  it('não diferencia maiúsculas e minúsculas no e-mail', () => {
    const s = new LoginAttemptsService();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN; i++) s.registrarFalha('PESSOA@exemplo.com');
    expect(() => s.assertPermitido(email)).toThrow(HttpException);
  });

  it('um login correto zera a contagem', () => {
    const s = new LoginAttemptsService();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN - 1; i++) s.registrarFalha(email);
    s.registrarSucesso(email);
    s.registrarFalha(email);
    expect(() => s.assertPermitido(email)).not.toThrow();
  });

  it('o bloqueio termina depois de 15 minutos', () => {
    const s = new LoginAttemptsService();
    const t0 = 1_000_000;
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN; i++) s.registrarFalha(email, t0);
    expect(() => s.assertPermitido(email, t0 + 1000)).toThrow(HttpException);
    expect(() => s.assertPermitido(email, t0 + JANELA_BLOQUEIO_MS + 1)).not.toThrow();
  });

  it('um e-mail bloqueado não afeta os outros', () => {
    const s = new LoginAttemptsService();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN; i++) s.registrarFalha(email);
    expect(() => s.assertPermitido('outra@exemplo.com')).not.toThrow();
  });
});
