# StartMatch

Plataforma de matchmaking que conecta **startups**, **investidores-anjo** e **mentores** do Nordeste, com foco inicial em Recife e no ecossistema do Porto Digital.

Projeto Integrador (PI) do curso de Tecnologia em Análise e Desenvolvimento de Sistemas (turma TADS044) do **Senac**, desenvolvido na Unidade de Extensão Full Stack, sob orientação do Prof. Geraldo Gomes.

## Finalidade

Startups em estágio inicial têm dificuldade de chegar aos investidores certos, e investidores gastam tempo avaliando negócios que não combinam com a sua tese. O StartMatch resolve isso em um único ambiente: cada perfil informa segmento, estágio, localização e faixa de investimento, e a plataforma calcula uma nota de compatibilidade de 0 a 100, sugere conexões e, quando há interesse dos dois lados, abre o chat. Mentores voluntários completam o ecossistema, orientando as startups.

O produto foi pensado como um SaaS, com modelo de assinatura (plano gratuito e planos pagos), governança de dados conforme a LGPD e validação com usuários.

## Equipe

- Agnes Letícia
- Vanessa Matias da Silva
- Wedja Souza

## Endereços

- Site: https://startmatch.vercel.app
- API: https://startmatch-api.onrender.com (documentação Swagger em `/docs`)
- Código: https://github.com/Vanessa-Matias/startmatch (front-end em `frontend/` e back-end em `backend/`)

A API roda no plano gratuito do Render e "dorme" após um tempo sem uso; a primeira chamada pode levar cerca de 50 segundos.

## Funcionalidades

- Cadastro, login e logout com JWT, para startup, investidor, mentor e administrador.
- Perfis completos por tipo de usuário, com segmentos, estágio, localização e faixa de investimento.
- Busca com filtros por segmento, estágio, localização e faixa de valor.
- Nota de compatibilidade de 0 a 100 (segmentos até 50 pontos, valor pretendido até 30 e localização até 20), com sugestões e ranking.
- Manifestação de interesse, match por interesse mútuo e chat liberado só após o match.
- Análise com IA nos dois lados (investidor e startup): as regras em código decidem e a IA apenas escreve a justificativa, com revisão humana.
- Mentorias agendadas, com certificado.
- Business Model Canvas por startup.
- Eventos e editais de tecnologia.
- Planos Básico, Plus e Premium para startups e investidores, com limites aplicados no back-end. Mentores são voluntários. O pagamento é demonstração, sem cobrança real.
- Painel administrativo com indicadores, auditoria e resumo de LGPD.
- LGPD: consentimento versionado, página pública de Termos de Uso e Privacidade (`/termos`), pedidos do titular com protocolo e registro de auditoria.
- Segurança: senhas com hash (bcrypt), controle de acesso por papel, validação de entrada, CORS restrito e bloqueio de login após 5 erros por 15 minutos.
- PWA: manifest e service worker, com layout responsivo.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end | Vite + TypeScript, aplicação com várias páginas (uma pasta por tela em `frontend/src/pages/`), PWA |
| Back-end | NestJS (Node.js) + TypeORM, API REST documentada com Swagger |
| Banco de dados | PostgreSQL (Supabase em produção; Docker no desenvolvimento) |
| IA | Groq, modelo `openai/gpt-oss-120b` (só justificativas; a decisão vem das regras) |
| Hospedagem | Vercel (site), Render (API) e Supabase (banco) |
| Testes | Jest (58 testes unitários no back-end) e Katalon Studio (29 casos de tela) |

## Estrutura do repositório

```
backend/    API NestJS (módulos, regras de negócio, testes e scripts SQL)
frontend/   Site e PWA em Vite + TypeScript
docs/       Documentos de apoio do projeto
docker-compose.yml   PostgreSQL local e Adminer
```

## Como rodar localmente

### 1. Banco de dados

```bash
docker compose up -d
```

Sobe o PostgreSQL em `localhost:5432` (usuário, senha e banco: `startmatch`) e o Adminer em `http://localhost:8080`.

### 2. Back-end

```bash
cd backend
npm install
cp .env.example .env    # preencha as variáveis
npm run start:dev
```

A API fica em `http://localhost:3000/api` e o Swagger em `http://localhost:3000/docs`.

Variáveis do back-end (`backend/.env`): `NODE_ENV`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `GROQ_API_KEY` e `GROQ_MODEL`. A chave da Groq é opcional: sem ela, a justificativa da IA é gerada pelas regras. Nunca coloque valores reais em arquivos versionados.

### 3. Front-end

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

O site fica em `http://localhost:5173`. Variáveis do front-end (`frontend/.env`):

- `VITE_API_URL`: endereço da API (padrão `/api`, que o servidor de desenvolvimento encaminha para `localhost:3000`).
- `VITE_MOCK_MODE`: `false` por padrão, e o site usa a API real. Com `true`, o site usa dados fictícios e dá para navegar sem back-end nem banco.
- `VITE_DEMO_LOGIN`: `false` esconde os botões de acesso rápido da tela de login (usados na apresentação).

## Testes

```bash
cd backend
npm install
npm test
```

Os testes não dependem de banco nem de rede. Eles cobrem as regras de compatibilidade da IA, autenticação, bloqueio de login, cotas de interesses e planos, controle de acesso por papel, pontuação de match e LGPD.

## Publicação

- **Site (Vercel):** pasta `frontend`, comando `npm run build`, saída `dist`, com `VITE_API_URL` apontando para a API.
- **API (Render):** pasta `backend`, build `nest build`, início `npm run start:prod`, com as variáveis de ambiente configuradas no painel do Render.
- **Banco (Supabase):** o schema não é sincronizado automaticamente em produção. As mudanças de tabelas e tipos ficam em `backend/src/database/sql/` e são executadas uma vez no SQL Editor, antes de publicar a API nova.

## Limitações conhecidas

- A consulta de CNPJ feita pela IA é simulada, e não há integração com a Receita Federal.
- O pagamento de planos e mentorias extras é demonstração.
- O bloqueio de login e o limite de uso da IA ficam na memória da API (reiniciar a API zera as contagens).
- Eventos e editais vêm de uma lista mantida no código do front-end.

## Documentação

A arquitetura detalhada (modelo de dados, autenticação e LGPD) está em [`docs/arquitetura.md`](docs/arquitetura.md). A documentação técnica completa, o plano de negócio, o Canvas e o documento de Governança e LGPD foram entregues junto com o projeto.
