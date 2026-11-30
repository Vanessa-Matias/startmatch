// Tela: Análise com IA — ponto de entrada
// ========================================
//
// A MESMA tela serve aos dois lados do match:
//   - investidor: compara o perfil dele com as startups (investidor.ts);
//   - startup: compara a startup com os investidores (startup.ts).
// As regras são as mesmas (scripts/iaLocal.ts no navegador e
// compatibility-rules.ts no servidor); só mudam quem é comparado e os textos.

import { requireAuth } from '../../scripts/auth';

const usuario = requireAuth(['investidor', 'startup']);

if (usuario.tipo === 'startup') {
  void import('./startup');
} else {
  void import('./investidor');
}
