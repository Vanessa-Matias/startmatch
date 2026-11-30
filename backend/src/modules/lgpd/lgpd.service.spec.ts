// Testes da gestão de consentimento e dos pedidos do titular (LGPD).
import { LgpdService } from './lgpd.service';
import { TipoSolicitacaoLgpd } from './dto/create-solicitacao.dto';
import { ResultadoAuditoria, TipoEventoAuditoria } from '../../common/enums';

const montar = () => {
  const repo = {
    create: jest.fn().mockImplementation((x) => x),
    save: jest.fn().mockImplementation(async (x) => ({ id: 1, ...x })),
  };
  const audit = { registrar: jest.fn().mockResolvedValue(undefined) };
  return { service: new LgpdService(repo as never, audit as never), repo, audit };
};

describe('LgpdService', () => {
  it('consentimento: grava e registra auditoria', async () => {
    const { service, repo, audit } = montar();
    await service.register(5, {
      tipoConsentimento: 'termos_uso',
      aceito: true,
      versaoDocumento: '1.0',
    } as never);
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ usuarioId: 5, aceito: true }));
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ tipoEvento: TipoEventoAuditoria.LGPD }),
    );
  });

  it('pedido de exclusão: gera protocolo e audita como pendente', async () => {
    const { service, audit } = montar();
    const r = await service.registrarSolicitacao(
      12,
      { tipo: TipoSolicitacaoLgpd.EXCLUSAO },
      new Date('2026-12-03T10:00:00Z'),
    );
    expect(r.protocolo).toBe('LGPD-20261203-12');
    expect(r.mensagem).toMatch(/exclusão/);
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoEvento: TipoEventoAuditoria.LGPD,
        evento: 'Solicitação de exclusão de dados',
        resultado: ResultadoAuditoria.PENDENTE,
      }),
    );
  });

  it('pedido de acesso: mensagem própria e auditoria', async () => {
    const { service, audit } = montar();
    const r = await service.registrarSolicitacao(3, { tipo: TipoSolicitacaoLgpd.ACESSO });
    expect(r.mensagem).toMatch(/acesso/);
    expect(audit.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'Solicitação de acesso aos dados' }),
    );
  });
});
