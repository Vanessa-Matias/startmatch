// login-attempts.service.ts
// ===========================
// Limite de tentativas de login: depois de 5 senhas erradas seguidas para o mesmo
// e-mail, o login desse e-mail fica bloqueado por 15 minutos (HTTP 429). Um login
// correto zera a contagem. A contagem fica na memória da API (suficiente para esta
// versão, com uma única instância); se a API reiniciar, a contagem recomeça.
//
// Observação: como a chave é o e-mail, alguém pode bloquear o login de outra pessoa
// por 15 minutos errando a senha de propósito. É um custo aceito nesta fase, em troca
// de impedir tentativas de adivinhar senhas.
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

export const MAX_TENTATIVAS_LOGIN = 5;
export const JANELA_BLOQUEIO_MS = 15 * 60 * 1000;

interface Registro {
  falhas: number;
  primeiraFalhaEm: number;
  bloqueadoAte: number | null;
}

@Injectable()
export class LoginAttemptsService {
  private readonly registros = new Map<string, Registro>();

  private chave(email: string): string {
    return email.trim().toLowerCase();
  }

  /** Lança 429 se o e-mail estiver bloqueado. */
  assertPermitido(email: string, agora: number = Date.now()): void {
    const r = this.registros.get(this.chave(email));
    if (!r) return;
    if (r.bloqueadoAte !== null && r.bloqueadoAte > agora) {
      const minutos = Math.max(1, Math.ceil((r.bloqueadoAte - agora) / 60000));
      throw new HttpException(
        `Muitas tentativas de login. Tente novamente em ${minutos} minuto${minutos === 1 ? '' : 's'}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (r.bloqueadoAte !== null && r.bloqueadoAte <= agora) {
      this.registros.delete(this.chave(email));
    }
  }

  registrarFalha(email: string, agora: number = Date.now()): void {
    const k = this.chave(email);
    let r = this.registros.get(k);
    if (!r || agora - r.primeiraFalhaEm > JANELA_BLOQUEIO_MS) {
      r = { falhas: 0, primeiraFalhaEm: agora, bloqueadoAte: null };
    }
    r.falhas += 1;
    if (r.falhas >= MAX_TENTATIVAS_LOGIN) {
      r.bloqueadoAte = agora + JANELA_BLOQUEIO_MS;
    }
    this.registros.set(k, r);
  }

  registrarSucesso(email: string): void {
    this.registros.delete(this.chave(email));
  }
}
