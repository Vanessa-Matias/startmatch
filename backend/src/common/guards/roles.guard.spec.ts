// Testes do controle de acesso por papel (RolesGuard).
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { TipoUsuario } from '../enums';

const contexto = (tipo?: TipoUsuario) =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({ user: tipo ? { id: 1, tipo } : undefined }),
    }),
  }) as unknown as ExecutionContext;

const guardaCom = (papeis?: TipoUsuario[]) => {
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(papeis) };
  return new RolesGuard(reflector as unknown as Reflector);
};

describe('RolesGuard', () => {
  it('sem papéis exigidos, libera', () => {
    expect(guardaCom(undefined).canActivate(contexto(TipoUsuario.STARTUP))).toBe(true);
  });

  it('libera quem tem o papel exigido', () => {
    const g = guardaCom([TipoUsuario.ADMIN]);
    expect(g.canActivate(contexto(TipoUsuario.ADMIN))).toBe(true);
  });

  it('bloqueia quem não tem o papel exigido (403)', () => {
    const g = guardaCom([TipoUsuario.ADMIN]);
    expect(() => g.canActivate(contexto(TipoUsuario.STARTUP))).toThrow(ForbiddenException);
    expect(() => g.canActivate(contexto(TipoUsuario.INVESTIDOR))).toThrow(ForbiddenException);
  });

  it('bloqueia quando não há usuário na requisição', () => {
    const g = guardaCom([TipoUsuario.STARTUP]);
    expect(() => g.canActivate(contexto(undefined))).toThrow(ForbiddenException);
  });

  it('a IA da startup só aceita o papel startup', () => {
    const g = guardaCom([TipoUsuario.STARTUP]);
    expect(g.canActivate(contexto(TipoUsuario.STARTUP))).toBe(true);
    expect(() => g.canActivate(contexto(TipoUsuario.INVESTIDOR))).toThrow(ForbiddenException);
  });
});
