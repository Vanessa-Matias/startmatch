// Testes do cadastro e do login: senha com hash, mensagens de erro, auditoria e
// bloqueio por excesso de tentativas. Nenhum banco é usado (dependências simuladas).
import {
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import {
  LoginAttemptsService,
  MAX_TENTATIVAS_LOGIN,
} from './login-attempts.service';
import { ResultadoAuditoria, TipoEventoAuditoria } from '../../common/enums';

const montar = async () => {
  const senhaHash = await bcrypt.hash('12345678', 4);
  const usuario = {
    id: 7,
    nome: 'Ana',
    email: 'ana@exemplo.com',
    senhaHash,
    tipo: 'startup',
  };
  const users = {
    create: jest.fn().mockResolvedValue(usuario),
    findByEmail: jest.fn().mockImplementation(async (e: string) =>
      e === usuario.email ? usuario : null,
    ),
  };
  const jwt = { sign: jest.fn().mockReturnValue('token-de-teste') };
  const audit = { registrar: jest.fn().mockResolvedValue(undefined) };
  const limiter = new LoginAttemptsService();
  const service = new AuthService(
    users as never,
    jwt as never,
    audit as never,
    limiter,
  );
  return { service, users, jwt, audit, limiter };
};

describe('AuthService', () => {
  it('cadastro: cria a conta, registra auditoria e devolve o token', async () => {
    const { service, users, audit } = await montar();
    const r = await service.register({
      nome: 'Ana',
      email: 'ana@exemplo.com',
      senha: '12345678',
      tipoUsuario: 'startup',
    } as never);
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@exemplo.com', tipo: 'startup' }),
    );
    expect(r.accessToken).toBe('token-de-teste');
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoEvento: TipoEventoAuditoria.CADASTRO,
        resultado: ResultadoAuditoria.SUCESSO,
      }),
    );
  });

  it('login correto: devolve o token e audita o sucesso', async () => {
    const { service, audit } = await montar();
    const r = await service.login({ email: 'ana@exemplo.com', senha: '12345678' });
    expect(r.accessToken).toBe('token-de-teste');
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoEvento: TipoEventoAuditoria.LOGIN,
        resultado: ResultadoAuditoria.SUCESSO,
      }),
    );
  });

  it('senha errada: 401 e auditoria de falha', async () => {
    const { service, audit } = await montar();
    await expect(
      service.login({ email: 'ana@exemplo.com', senha: '00000000' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ resultado: ResultadoAuditoria.FALHA }),
    );
  });

  it('e-mail sem cadastro: 404 e nenhuma auditoria (não vaza quem existe)', async () => {
    const { service, audit } = await montar();
    await expect(
      service.login({ email: 'ninguem@exemplo.com', senha: '12345678' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(audit.registrar).not.toHaveBeenCalled();
  });

  it('bloqueia depois de 5 senhas erradas, mesmo com a senha certa', async () => {
    const { service } = await montar();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN; i++) {
      await expect(
        service.login({ email: 'ana@exemplo.com', senha: '00000000' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    }
    try {
      await service.login({ email: 'ana@exemplo.com', senha: '12345678' });
      fail('deveria estar bloqueado');
    } catch (e) {
      expect((e as HttpException).getStatus()).toBe(429);
    }
  });

  it('login correto zera as falhas anteriores', async () => {
    const { service } = await montar();
    for (let i = 0; i < MAX_TENTATIVAS_LOGIN - 1; i++) {
      await expect(
        service.login({ email: 'ana@exemplo.com', senha: '00000000' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    }
    await service.login({ email: 'ana@exemplo.com', senha: '12345678' });
    await expect(
      service.login({ email: 'ana@exemplo.com', senha: '00000000' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
