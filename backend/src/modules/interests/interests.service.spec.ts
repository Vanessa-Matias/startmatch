// Testes de interesse e match: cota do plano Básico, interesse mútuo gera match e
// tudo fica na auditoria. Banco e outros serviços são simulados.
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { InterestsService } from './interests.service';
import {
  OrigemInteresse,
  PlanoAssinatura,
  TipoEventoAuditoria,
  TipoUsuario,
} from '../../common/enums';

interface Opcoes {
  plano?: PlanoAssinatura;
  jaRecebido?: boolean;
  usadosNoMes?: number;
  mutuo?: boolean;
  falhaAoSalvar?: boolean;
}

const montar = (o: Opcoes = {}) => {
  const qb: Record<string, jest.Mock> = {};
  ['where', 'andWhere'].forEach((m) => (qb[m] = jest.fn().mockReturnValue(qb)));
  qb.getCount = jest.fn().mockResolvedValue(o.usadosNoMes ?? 0);
  const repo = {
    findOne: jest.fn().mockImplementation(async () =>
      o.jaRecebido || o.mutuo ? { id: 99 } : null,
    ),
    create: jest.fn().mockImplementation((x) => x),
    save: o.falhaAoSalvar
      ? jest.fn().mockRejectedValue(new QueryFailedError('insert', [], new Error('dup')))
      : jest.fn().mockImplementation(async (x) => ({ id: 1, ...x })),
    createQueryBuilder: jest.fn().mockReturnValue(qb),
  };
  const startups = {
    findByUserId: jest.fn().mockResolvedValue({ id: 10, planoAssinatura: o.plano ?? PlanoAssinatura.BASICO }),
    findById: jest.fn().mockResolvedValue({ id: 10 }),
  };
  const investors = {
    findByUserId: jest.fn().mockResolvedValue({ id: 20, planoAssinatura: o.plano ?? PlanoAssinatura.BASICO }),
    findById: jest.fn().mockResolvedValue({ id: 20 }),
  };
  const matches = { createIfNotExists: jest.fn().mockResolvedValue({ id: 5 }) };
  const audit = { registrar: jest.fn().mockResolvedValue(undefined) };
  const service = new InterestsService(
    repo as never,
    startups as never,
    investors as never,
    matches as never,
    audit as never,
  );
  return { service, repo, matches, audit };
};

describe('InterestsService.create', () => {
  it('registra o interesse e audita; sem interesse do outro lado, não cria match', async () => {
    const { service, matches, audit } = montar();
    const r = await service.create(1, TipoUsuario.STARTUP, { contraparteId: 20 });
    expect(r.origem).toBe(OrigemInteresse.STARTUP);
    expect(matches.createIfNotExists).not.toHaveBeenCalled();
    expect(audit.registrar).toHaveBeenCalledTimes(1);
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ tipoEvento: TipoEventoAuditoria.INTERESSE }),
    );
  });

  it('interesse mútuo cria o match e audita o match', async () => {
    const { service, matches, audit } = montar({ mutuo: true, jaRecebido: true });
    await service.create(2, TipoUsuario.INVESTIDOR, { contraparteId: 10 });
    expect(matches.createIfNotExists).toHaveBeenCalledWith(10, 20);
    const tipos = audit.registrar.mock.calls.map((c) => c[0].tipoEvento);
    expect(tipos).toEqual([TipoEventoAuditoria.INTERESSE, TipoEventoAuditoria.MATCH]);
  });

  it('plano Básico: bloqueia o 4º interesse do mês (403)', async () => {
    const { service, repo } = montar({ usadosNoMes: 3 });
    await expect(
      service.create(1, TipoUsuario.STARTUP, { contraparteId: 20 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('plano Básico: dentro do limite (2 usados) permite', async () => {
    const { service } = montar({ usadosNoMes: 2 });
    await expect(
      service.create(1, TipoUsuario.STARTUP, { contraparteId: 20 }),
    ).resolves.toBeDefined();
  });

  it('plano Plus não tem limite de interesses', async () => {
    const { service } = montar({ plano: PlanoAssinatura.PLUS, usadosNoMes: 50 });
    await expect(
      service.create(1, TipoUsuario.STARTUP, { contraparteId: 20 }),
    ).resolves.toBeDefined();
  });

  it('aceitar interesse já recebido não gasta a cota do Básico', async () => {
    const { service } = montar({ usadosNoMes: 3, jaRecebido: true, mutuo: true });
    await expect(
      service.create(2, TipoUsuario.INVESTIDOR, { contraparteId: 10 }),
    ).resolves.toBeDefined();
  });

  it('interesse repetido vira 409', async () => {
    const { service } = montar({ falhaAoSalvar: true });
    await expect(
      service.create(1, TipoUsuario.STARTUP, { contraparteId: 20 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
