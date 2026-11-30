// ai-analysis.controller.ts
// ==========================
// Rotas da atividade de IA:
//   - POST /api/ai/analise-compatibilidade e /api/ai/recomendar-startups: INVESTIDOR;
//   - POST /api/ai/recomendar-investidores: STARTUP (mesmas regras, visão da startup).
// O @Roles do método substitui o da classe (RolesGuard usa getAllAndOverride).
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { CurrentUser, Roles } from '../../common/decorators';
import {
  ResultadoAuditoria,
  TipoEventoAuditoria,
  TipoUsuario,
} from '../../common/enums';
import { AuditService } from '../audit/audit.service';
import type { RequestUser } from '../../common/interfaces';
import {
  AiAnalysisService,
  AnaliseResposta,
  RecomendacaoInvestidoresResposta,
  RecomendacaoResposta,
} from './ai-analysis.service';
import {
  AnaliseCompatibilidadeDto,
  RecomendarInvestidoresDto,
  RecomendarStartupsDto,
} from './dto/analise-compatibilidade.dto';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(TipoUsuario.INVESTIDOR)
@Controller('ai')
export class AiAnalysisController {
  constructor(
    private readonly aiAnalysisService: AiAnalysisService,
    private readonly auditService: AuditService,
  ) {}

  // Cada análise de IA fica registrada na auditoria (quem rodou e qual tipo).
  private async registrarUso(usuarioId: number, acao: string): Promise<void> {
    await this.auditService.registrar({
      usuarioId,
      tipoEvento: TipoEventoAuditoria.IA,
      evento: 'Análise com IA',
      acao,
      resultado: ResultadoAuditoria.SUCESSO,
    });
  }

  @ApiOperation({
    summary:
      'Análise de compatibilidade startup x investidor (regras em código + justificativa por IA)',
  })
  @Post('analise-compatibilidade')
  @HttpCode(200)
  async analisar(
    @CurrentUser() user: RequestUser,
    @Body() dto: AnaliseCompatibilidadeDto,
  ): Promise<AnaliseResposta> {
    const r = await this.aiAnalysisService.analisar(user.id, dto);
    await this.registrarUso(user.id, 'Análise de compatibilidade executada');
    return r;
  }

  @ApiOperation({
    summary:
      'Recomenda as startups mais alinhadas ao perfil do investidor (regras em código + justificativas por IA)',
  })
  @Post('recomendar-startups')
  @HttpCode(200)
  async recomendar(
    @CurrentUser() user: RequestUser,
    @Body() dto: RecomendarStartupsDto,
  ): Promise<RecomendacaoResposta> {
    const r = await this.aiAnalysisService.recomendar(user.id, dto);
    await this.registrarUso(user.id, 'Recomendação de startups executada');
    return r;
  }

  @ApiOperation({
    summary:
      'Recomenda os investidores mais alinhados à startup (mesmas regras em código + justificativas por IA)',
  })
  @Roles(TipoUsuario.STARTUP)
  @Post('recomendar-investidores')
  @HttpCode(200)
  async recomendarInvestidores(
    @CurrentUser() user: RequestUser,
    @Body() dto: RecomendarInvestidoresDto,
  ): Promise<RecomendacaoInvestidoresResposta> {
    const r = await this.aiAnalysisService.recomendarInvestidores(user.id, dto);
    await this.registrarUso(user.id, 'Recomendação de investidores executada');
    return r;
  }
}
