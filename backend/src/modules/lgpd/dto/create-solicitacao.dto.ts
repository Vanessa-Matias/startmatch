import { IsEnum } from 'class-validator';

export enum TipoSolicitacaoLgpd {
  ACESSO = 'acesso',
  EXCLUSAO = 'exclusao',
}

export class CreateSolicitacaoDto {
  @IsEnum(TipoSolicitacaoLgpd)
  tipo: TipoSolicitacaoLgpd;
}

export class SolicitacaoResponseDto {
  protocolo: string;
  mensagem: string;
}
