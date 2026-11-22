# Interface web para autenticação Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir cadastro e login pelo navegador e validar o JWT por uma consulta protegida de perfil.

**Architecture:** O Express serve `frontend/src` e a API na mesma origem. Uma rota protegida resolve o usuário pelo identificador do JWT e responde apenas com dados públicos; o navegador guarda o token em `sessionStorage` e envia o cabeçalho Bearer.

**Tech Stack:** Node.js, Express, TypeScript, Prisma, PostgreSQL e HTML/CSS/JavaScript sem dependências novas.

**Spec:** `docs/superpowers/specs/2026-11-22-autenticacao-frontend-design.md`

## Global Constraints

- Servir a interface em `http://127.0.0.1:3333` sem criar outro servidor de frontend.
- Guardar o JWT em `sessionStorage` durante a sessão da aba, enviá-lo como `Authorization: Bearer` e removê-lo ao sair.
- Não adicionar framework nem dependências ao frontend.
- Credenciais inválidas ou token ausente/inválido devem continuar sem expor detalhes internos.
- Não retornar `senhaHash` pela rota de perfil.

## Review Focus

- Cabeçalho Authorization ausente ou token malformado: `GET /autenticacao/eu` responde `401`.
- Token válido assinado para usuário inexistente: responde `404` sem erro interno.
- Perfil de usuário existente: resposta pública não contém `senhaHash`.
- API rejeita o cadastro ou login: a interface apresenta a mensagem e não guarda token.
- Token expirado ou rejeitado durante a carga da página: a interface limpa a sessão e retorna ao formulário de login.

---

### Task 1: Rota de perfil autenticado

**Files:**
- Create: `backend/src/aplicacao.ts`
- Create: `backend/testes/autenticacao-http.test.ts`
- Modify: `backend/src/servidor.ts`
- Modify: `backend/src/rotas/autenticacaoRotas.ts`
- Modify: `backend/src/controladores/AutenticacaoController.ts`
- Modify: `backend/src/servicos/AutenticacaoService.ts`
- Modify: `backend/package.json`

**Interfaces:**
- `criarAplicacao(controlador: AutenticacaoController, segredo: string): Express` monta middlewares e rotas para testes HTTP; a Task 2 também monta os arquivos estáticos do frontend.
- `criarRotasAutenticacao(controlador: AutenticacaoController, segredo: string)` expõe `GET /eu` protegido, além das rotas existentes.
- `AutenticacaoService.obterPerfil(usuarioId: string)` retorna `{ id, nome, email, criadoEm }` ou lança erro HTTP `404` se o usuário não existir.
- O controlador expõe `perfil` usando `requisicao.usuarioId` preenchido pelo middleware.

- [x] **Step 1: Escrever testes HTTP que falham para a rota de perfil**

Em `autenticacao-http.test.ts`, montar a aplicação com repositório em memória e verificar: sem Bearer e com Bearer inválido retorna `401`; um JWT válido para usuário existente retorna `200` com os campos públicos e sem `senhaHash`; um JWT assinado para ID inexistente retorna `404`.

- [x] **Step 2: Rodar o teste e confirmar a falha esperada**

Run: `npx tsx --test testes/autenticacao-http.test.ts`
Expected: FAIL porque `GET /autenticacao/eu` ainda não existe.

- [x] **Step 3: Implementar serviço, controlador, rota protegida e fábrica Express**

Usar `buscarPorId`, o middleware `garantirAutenticacao(segredo)` e selecionar explicitamente `id`, `nome`, `email` e `criadoEm` na resposta. Fazer `servidor.ts` usar a fábrica antes de escutar na porta configurada. Incluir os arquivos `testes/autenticacao.test.ts` e `testes/autenticacao-http.test.ts` explicitamente no script do projeto, sem adicionar dependência.

- [x] **Step 4: Rodar os testes HTTP e os testes existentes**

Run: `npm test`
Expected: todos os testes de serviço e de rota passam.

### Task 2: Interface de cadastro e login

**Files:**
- Create: `frontend/src/index.html`
- Create: `frontend/src/style.css`
- Create: `frontend/src/app.js`
- Modify: `backend/src/aplicacao.ts`

**Interfaces:**
- A aplicação Express serve `frontend/src` em `/` e arquivos estáticos associados.
- Os formulários usam `POST /autenticacao/registrar` e `POST /autenticacao/login`.
- A sessão usa as chaves DOM `#form-cadastro`, `#form-login`, `#painel-usuario` e `#mensagem`; o token usa a chave `token` em `sessionStorage`.
- O painel usa `GET /autenticacao/eu` com `Authorization: Bearer <token>` e encerra a sessão em respostas de autenticação inválida.

- [x] **Step 1: Escrever o teste HTTP de entrega da interface**

Estender `autenticacao-http.test.ts` para conferir que `GET /` responde `200` com a página de autenticação e que `/style.css` e `/app.js` são servidos pela mesma origem.

- [x] **Step 2: Rodar o teste e confirmar a falha esperada**

Run: `npm test`
Expected: FAIL porque `GET /` e os arquivos estáticos ainda não são servidos.

- [x] **Step 3: Criar a página acessível e servir os arquivos estáticos**

Adicionar formulários com `label`, estado de envio e região `aria-live`; carregar `app.js` e `style.css`. Montar `express.static(resolve(__dirname, "../../frontend/src"))` em `criarAplicacao`.

- [x] **Step 4: Implementar a comunicação com a API e a sessão de aba**

Alternar cadastro/login, exibir respostas e erros da API, salvar o JWT após login bem-sucedido, carregar o perfil no início, limpar o JWT em erro de autenticação e logout.

- [x] **Step 5: Rodar a suíte HTTP e validar o fluxo no navegador**

Run: `npm test`
Expected: todos os testes de serviço, rota protegida e entrega estática passam.

No navegador, abrir `http://127.0.0.1:3333`, cadastrar um e-mail de teste, entrar, confirmar que o painel exibe o perfil, recarregar a aba e sair. Confirmar que senha incorreta ou e-mail duplicado mostra o erro sem criar sessão. Inserir um valor inválido na chave `token` de `sessionStorage`, recarregar e confirmar que a sessão é apagada e o formulário de login retorna.

### Task 3: Documentação e verificação final

**Files:**
- Modify: `README.md`

- [x] **Step 1: Documentar acesso à interface e a rota protegida**

Registrar que a interface usa a mesma porta da API, descrever a rota `GET /autenticacao/eu` e atualizar o fluxo local para abrir a página depois de iniciar o backend.

- [x] **Step 2: Executar build, testes e revisão do diff**

Run em `backend`: `npm run build` e `npm test`.
Expected: comandos terminam com código zero; `git diff --check` não aponta erros de espaço.
