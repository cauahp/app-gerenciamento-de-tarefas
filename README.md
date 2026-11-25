# WeekPlan

O WeekPlan oferece cadastro, login e gerenciamento de tarefas e subtarefas com prioridade em uma interface React. O PostgreSQL guarda os usuários e o MongoDB guarda as tarefas.

## Persistência poliglota

| Banco | Papel na aplicação |
| --- | --- |
| PostgreSQL 16 | Guarda os usuários no banco `tarefas_auth`. A tabela `Usuario` exige um e-mail único e armazena a senha como hash bcrypt. |
| MongoDB 7 | Guarda árvores de tarefas na coleção `tarefas` do banco `tarefas_db`. Uma tarefa como “Preparar apresentação” pode conter as subtarefas “Revisar slides” e “Ensaiar” no mesmo documento. |

## Organização do código

O princípio da responsabilidade única (SRP) orienta a divisão das camadas. Por exemplo, mudar a forma de salvar uma tarefa será responsabilidade do repositório. O controlador continuará cuidando da requisição HTTP.

| Pasta | Responsabilidade |
| --- | --- |
| `backend/src/config` | Emitir e verificar tokens de autenticação e abrir a conexão com o MongoDB. |
| `backend/src/dominio/composite` | Aplicar o padrão Composite para tratar uma tarefa simples e um grupo de subtarefas por meio de operações comuns. |
| `backend/src/dominio/estrategias` | Encapsular regras intercambiáveis com o padrão Estratégia, como critérios de ordenação de tarefas. |
| `backend/src/repositorios/interfaces` | Definir os contratos de acesso aos dados usados pelos serviços. |
| `backend/src/repositorios/postgres` | Implementar a persistência de usuários e dados de autenticação. |
| `backend/src/repositorios/mongo` | Implementar a persistência das árvores de tarefas. |
| `backend/src/servicos` | Coordenar os casos de uso, como cadastrar um usuário ou adicionar uma subtarefa. |
| `backend/src/controladores` | Receber requisições HTTP, chamar os serviços e devolver respostas. |
| `backend/src/intermediarios` | Executar verificações compartilhadas pelas rotas, como a autenticação. |
| `backend/src/rotas` | Associar métodos e caminhos HTTP aos controladores. |
| `frontend/src` | Reúne os componentes React de cadastro, login e do painel de tarefas, além da comunicação com a API. |

## Instalação local

Use Docker com Docker Compose, Node.js 20.19 ou posterior na série 20, ou Node.js 22.12 ou posterior. Execute os comandos a partir da raiz do projeto. Se ainda não tiver os arquivos de ambiente, copie os exemplos.

```sh
cp .env.example .env
cp backend/.env.example backend/.env
```

### Iniciar os bancos

Gere duas senhas longas e diferentes. No `.env` da raiz, preencha `POSTGRES_PASSWORD` e `MONGO_INITDB_ROOT_PASSWORD`. Coloque cada valor entre aspas simples se contiver caracteres como `$` ou `#`. Os arquivos `.env` são ignorados pelo Git.

Se você já tem volumes inicializados com senhas diferentes das configuradas, veja a seção **Trocar as senhas de bancos existentes**. Para uma instalação nova, execute os comandos abaixo.

```sh
docker compose up -d --wait
docker compose ps
```

Os dois serviços devem aparecer como `healthy`. O PostgreSQL conecta pela rede do Compose com a senha configurada e executa `SELECT 1`. O MongoDB autentica o usuário, verifica a sessão e executa um `ping`.

| Serviço | Endereço local | Usuário | Banco de autenticação |
| --- | --- | --- | --- |
| PostgreSQL | `127.0.0.1:5432` | `admin` | `tarefas_auth` |
| MongoDB | `127.0.0.1:27017` | `admin` (raiz) | `admin` |

Se a porta `5432` estiver ocupada, defina outra no `.env` da raiz, por exemplo `POSTGRES_PORT=5433`, e use a mesma porta em `DATABASE_URL` no backend. A porta interna do contêiner é `5432`.

Para encerrar os contêineres, execute o comando abaixo. Os volumes preservam os dados para a próxima execução.

```sh
docker compose down
```

### Trocar as senhas de bancos existentes

Quem já iniciou os bancos deve fazer a troca em cada instalação. Os volumes guardam as credenciais antigas, mesmo após editar o `.env`. Os passos abaixo preservam os dados.

1. Preencha o `.env` com as duas novas senhas e execute `docker compose up -d`. Um serviço com a senha antiga pode aparecer como `unhealthy` até a troca.
2. Abra o PostgreSQL com `docker compose exec usuarios psql -h usuarios -U admin -d tarefas_auth -W`. Informe a senha **atual** quando solicitado. No prompt do `psql`, execute `\password admin`, digite a **nova** senha do PostgreSQL duas vezes e saia com `\q`.
3. Abra o MongoDB com `docker compose exec tarefas mongosh --host 127.0.0.1 --username admin --authenticationDatabase admin --password`. Informe a senha **atual** quando solicitado. No shell, execute `db.getSiblingDB("admin").changeUserPassword("admin", passwordPrompt())`, digite a **nova** senha do MongoDB e saia com `exit`.
4. Execute `docker compose up -d --wait` e `docker compose ps`. Confira se ambos exibem `healthy`. Se apenas um banco já existia, troque a senha somente nele.

### Configurar a API e instalar as dependências

Em `backend/.env`, mantenha `PORTA=3333` e configure um `SEGREDO_JWT` aleatório. Preencha `DATABASE_URL` com a senha e a porta do PostgreSQL definidas no `.env` da raiz. Codifique caracteres especiais da senha para uso na URL. O exemplo usa a porta padrão `5432`.

```text
postgresql://admin:SENHA_CODIFICADA@127.0.0.1:5432/tarefas_auth?schema=public
```

Preencha também `MONGO_URL` com a senha do MongoDB definida no `.env` da raiz. No Compose, o usuário `admin` autentica no banco `admin`, enquanto o backend grava os dados em `tarefas_db`.

```text
mongodb://admin:SENHA_CODIFICADA@127.0.0.1:27017/tarefas_db?authSource=admin
```

O backend conecta ao MongoDB e prepara a coleção `tarefas` com seu índice por usuário antes de escutar na porta da API. Cadastro e login usam o PostgreSQL.

Com os bancos saudáveis, instale as dependências travadas e crie a tabela de usuários.

```sh
cd backend
npm ci
npx prisma db push
cd ..
npm --prefix frontend ci
```

### Desenvolvimento com Vite

Na raiz, inicie a API em um terminal com `npm --prefix backend run dev`. Em outro, execute `npm --prefix frontend run dev` e abra [http://127.0.0.1:5173](http://127.0.0.1:5173). O Vite encaminha as chamadas de autenticação, tarefas e saúde para a API na porta `3333`. Se a API usar outra porta, defina `PORTA` também no ambiente do terminal que inicia o Vite.

### Versão compilada no Express

Na raiz, execute os comandos abaixo. Use [http://127.0.0.1:3333](http://127.0.0.1:3333) para acessar a interface e a API pela mesma origem.

```sh
npm --prefix frontend run build
npm --prefix backend run build
npm --prefix backend start
```

No Windows, encerre a API antes de rodar `npm run build` novamente. Se o Prisma reportar `EPERM` ao atualizar `query_engine-windows.dll.node`, a instância em execução pode estar usando o arquivo.

## Roteiro de demonstração

1. Crie uma conta e entre com o mesmo e-mail e senha.
2. No painel **Minhas tarefas**, crie `Preparar apresentação` com prioridade alta e `Guardar links` com prioridade baixa. Escolha **Prioridade** no campo **Ordenar por** e confira a ordem.
3. Em `Preparar apresentação`, adicione `Revisar slides` como subtarefa. Adicione `Conferir referências` dentro dela, edite o título e marque essa subtarefa como concluída. Confira que a tarefa principal continua pendente.
4. Recarregue a página, saia e entre de novo. Confira se título, prioridade, hierarquia e conclusão foram preservados.
5. Abra uma janela privativa e entre com outra conta. Ela deve mostrar a própria lista, inicialmente vazia. Pela API, uma requisição sem token retorna `401`, e uma consulta à tarefa da primeira conta com o token da segunda retorna `404`.
6. Volte à primeira conta e confirme a exclusão de uma subtarefa ou tarefa para conferir a remoção de seus descendentes.

A sessão permanece ao recarregar a aba e é encerrada pelo botão **Sair da conta**. O token fica no `sessionStorage` da aba. Quando a API informa que a sessão expirou, o painel volta para o login.

## Verificações automatizadas

Com os dois bancos ativos, as variáveis de `backend/.env` configuradas, a tabela criada e o frontend compilado, execute a partir da raiz.

```sh
npm --prefix backend test
npm --prefix backend run test:interface
npm --prefix backend run test:mongo
npm --prefix backend run test:tarefas
```

As suítes cobrem autenticação, entrega do frontend compilado, persistência de árvores, controle de versão e rotas de tarefas com isolamento entre duas contas. Os testes de integração criam e removem apenas seus registros temporários.

## API de autenticação

| Método | Rota | Corpo JSON / resultado |
| --- | --- | --- |
| GET | `/` | Abre a interface de cadastro, login e painel de tarefas. |
| GET | `/saude` | Retorna `200` com `{"estado":"ativo"}`. |
| POST | `/autenticacao/registrar` | Recebe `nome`, `email` e `senha`; retorna `201` com o perfil, sem a senha ou seu hash. |
| POST | `/autenticacao/login` | Recebe `email` e `senha`; retorna `200` com `token` JWT válido por uma hora. |
| GET | `/autenticacao/eu` | Exige `Authorization: Bearer <token>` e retorna `200` com `id`, `nome`, `email` e `criadoEm`. |

Campos inválidos retornam `400` e e-mail já cadastrado retorna `409`. Credenciais inválidas no login ou token ausente, inválido ou expirado na rota de perfil retornam `401`. Se o token for válido mas o usuário já não existir, a rota de perfil retorna `404`.

## API de tarefas

Envie `Authorization: Bearer <token>` em todas as chamadas de tarefas. A API identifica a conta pelo token e responde `404` se o item não existir ou pertencer a outra conta.

| Método | Rota | Resultado |
| --- | --- | --- |
| `GET` | `/tarefas` | Lista as tarefas da conta com suas subtarefas. Aceita `?ordenarPor=recentes` (padrão) ou `?ordenarPor=prioridade`. |
| `POST` | `/tarefas` | Cria uma tarefa principal e retorna `201` com a tarefa criada. |
| `GET` | `/tarefas/:tarefaId` | Retorna a tarefa principal com toda a árvore de subtarefas. |
| `PATCH` | `/tarefas/:tarefaId` | Edita a tarefa principal e retorna a árvore atualizada. |
| `DELETE` | `/tarefas/:tarefaId` | Exclui a tarefa principal e todas as suas subtarefas. Retorna `204`. |
| `POST` | `/tarefas/:tarefaId/subtarefas` | Cria uma subtarefa e retorna `201` com a árvore atualizada. Envie `paiId` para adicioná-la a uma subtarefa já existente. |
| `GET` | `/tarefas/:tarefaId/subtarefas/:subtarefaId` | Retorna a subtarefa e seus descendentes. |
| `PATCH` | `/tarefas/:tarefaId/subtarefas/:subtarefaId` | Edita a subtarefa e retorna a árvore atualizada. |
| `DELETE` | `/tarefas/:tarefaId/subtarefas/:subtarefaId` | Exclui a subtarefa e seus descendentes. Retorna a árvore atualizada. |

Para criar um item, envie `titulo` com até 160 caracteres e `prioridade` como `baixa`, `media` ou `alta`. O campo opcional `concluida` começa como `false`. Em um `PATCH`, envie apenas os campos que deseja editar. Por exemplo, `{ "concluida": true }` conclui o item indicado e deixa os estados de pais e filhos como estavam. A árvore permite até dez níveis de subtarefas abaixo da tarefa principal.

Entradas inválidas retornam `400`. Token ausente, inválido ou expirado retorna `401`. Se outra edição alterar a árvore durante a gravação, a API retorna `409`. Nesse caso, consulte a tarefa de novo antes de reenviar a alteração.
