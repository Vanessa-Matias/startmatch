// auth.service.ts
// ==================
// Regra de negócio de autenticação: cadastro (delega a criação da conta ao
// UsersService, que já cuida do hash de senha), validação de credenciais no
// login e emissão do JWT assinado que o frontend guarda e reenvia em cada
// request. Não lida com HTTP nem validação de formato — isso é do controller
// e dos DTOs.
//
// Também registra os eventos de auditoria de login e cadastro (ver
// modules/audit) — cadastro e login (sucesso e falha) são, junto com o
// consentimento LGPD e o cadastro de mentor, os eventos que alimentam a tela
// admin-auditoria.
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { Usuario } from '../users/entities/usuario.entity';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from '../../common/interfaces';
import { AuditService } from '../audit/audit.service';
import { LoginAttemptsService } from './login-attempts.service';
import { TipoEventoAuditoria, ResultadoAuditoria } from '../../common/enums';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
    private readonly loginAttempts: LoginAttemptsService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
  // >> Cadastro: cria a conta do usuário no banco.
    const usuario = await this.usersService.create({
      nome: dto.nome,
      email: dto.email,
      senha: dto.senha,
      tipo: dto.tipoUsuario,
    });

    await this.auditService.registrar({
      usuarioId: usuario.id,
      tipoEvento: TipoEventoAuditoria.CADASTRO,
      evento: 'Cadastro de conta',
      acao: `Conta criada como ${dto.tipoUsuario}`,
      resultado: ResultadoAuditoria.SUCESSO,
    });

    return this.buildAuthResponse(usuario);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
  // >> Login: confere e-mail e senha e devolve o token.
    // >> Antes de tudo, barra quem errou a senha vezes demais (limite de tentativas).
    this.loginAttempts.assertPermitido(dto.email);
    try {
      const usuario = await this.validateCredentials(dto.email, dto.senha);
      this.loginAttempts.registrarSucesso(dto.email);

      await this.auditService.registrar({
        usuarioId: usuario.id,
        tipoEvento: TipoEventoAuditoria.LOGIN,
        evento: 'Login',
        acao: 'Login realizado',
        resultado: ResultadoAuditoria.SUCESSO,
      });

      return this.buildAuthResponse(usuario);
    } catch (error) {
      // Só é possível registrar a tentativa falha se o e-mail existir (não
      // dá para ligar o log a um usuário que não existe) — evita vazar, via
      // log, se um e-mail está ou não cadastrado.
      const usuarioExistente = await this.usersService.findByEmail(dto.email);
      if (usuarioExistente) {
        this.loginAttempts.registrarFalha(dto.email);
        await this.auditService.registrar({
          usuarioId: usuarioExistente.id,
          tipoEvento: TipoEventoAuditoria.LOGIN,
          evento: 'Login',
          acao: 'Tentativa de login com senha incorreta',
          resultado: ResultadoAuditoria.FALHA,
        });
      }
      throw error;
    }
  }

  async validateCredentials(email: string, senha: string): Promise<Usuario> {
    const usuario = await this.usersService.findByEmail(email);
    if (!usuario) {
      // E-mail sem cadastro: 404 com mensagem própria, para o frontend orientar
      // a pessoa a se cadastrar (requisito de QA).
      throw new NotFoundException(
        'Você não possui cadastro. Efetue o seu cadastro para poder acessar a plataforma.',
      );
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
    // >> Compara a senha digitada com a senha criptografada (hash) do banco.
    if (!senhaValida) {
      throw new UnauthorizedException(
        'Senha ou e-mail incorretos, digite novamente.',
      );
    }

    return usuario;
  }

  private buildAuthResponse(usuario: Usuario): AuthResponseDto {
  // >> Monta a resposta do login: token + dados do usuário.
    const payload: JwtPayload = { sub: usuario.id, tipo: usuario.tipo };
    return {
      accessToken: this.jwtService.sign(payload),
      // >> Gera o token (JWT): a chave que prova que o usuário fez login.
      usuario: plainToInstance(UserResponseDto, usuario),
    };
  }
}
