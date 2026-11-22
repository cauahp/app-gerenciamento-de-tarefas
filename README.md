# Gerenciador de tarefas pessoais

O projeto já oferece cadastro, login e consulta de perfil pelo navegador. Os usuários são persistidos no PostgreSQL. O MongoDB está configurado no Docker para o futuro módulo de tarefas.

## Persistência poliglota

| Banco | Papel na aplicação |
| --- | --- |
| PostgreSQL 16 | Guarda os usuários no banco `tarefas_auth`. A tabela `Usuario` exige um e-mail único e armazena a senha como hash bcrypt. |
| MongoDB 7 | Guardará árvores de tarefas. Uma tarefa como “Preparar apresentação” poderá conter as subtarefas “Revisar slides” e “Ensaiar”, representadas no mesmo documento. |

## Organização do código

O princípio da responsabilidade única (SRP) orienta a divisão das camadas. Por exemplo, mudar a forma de salvar uma tarefa será responsabilidade do repositório. O controlador continuará cuidando da requisição HTTP.

| Pasta | Responsabilidade prevista |
| --- | --- |
| `backend/src/config` | Emitir e verificar tokens de autenticação. |
| `backend/src/dominio/composite` | Aplicar o padrão Composite para tratar uma tarefa simples e um grupo de subtarefas por meio de operações comuns. |
| `backend/src/dominio/estrategias` | Encapsular regras intercambiáveis com o padrão Estratégia, como critérios de ordenação de tarefas. |
| `backend/src/repositorios/interfaces` | Definir os contratos de acesso aos dados usados pelos serviços. |
| `backend/src/repositorios/postgres` | Implementar a persistência de usuários e dados de autenticação. |
| `backend/src/repositorios/mongo` | Implementar a persistência das árvores de tarefas. |
| `backend/src/servicos` | Coordenar os casos de uso, como cadastrar um usuário ou adicionar uma subtarefa. |
| `backend/src/controladores` | Receber requisições HTTP, chamar os serviços e devolver respostas. |
| `backend/src/intermediarios` | Executar verificações compartilhadas pelas rotas, como a autenticação. |
| `backend/src/rotas` | Associar métodos e caminhos HTTP aos controladores. |
| `frontend/src` | Reúne as telas atuais de cadastro, login e perfil em HTML, CSS e JavaScript. |

## Como executar

Com o Docker em execução e o Docker Compose instalado, abra um terminal na raiz do projeto. Se ainda não houver um arquivo `.env`, crie a cópia local (comando para PowerShell, Linux ou macOS).

```sh
cp .env.example .env
```

Gere duas senhas longas e diferentes em um gerenciador de senhas. No `.env`, preencha `POSTGRES_PASSWORD` e `MONGO_INITDB_ROOT_PASSWORD`. Coloque cada valor entre aspas simples se contiver caracteres como `$` ou `#`. O Git ignora o `.env`. O Compose exige que ambos os valores estejam preenchidos.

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

## Executar a autenticação

Na raiz, inicie o PostgreSQL:

```sh
docker compose up -d --wait usuarios
```

Se `backend/.env` ainda não existir, copie `backend/.env.example`. Configure `PORTA=3333`, um `SEGREDO_JWT` aleatório e `DATABASE_URL` usando a senha e a porta do `.env` da raiz. Codifique caracteres especiais da senha para uso em URL. O exemplo usa a porta padrão `5432`.

```text
postgresql://admin:SENHA_CODIFICADA@127.0.0.1:5432/tarefas_auth?schema=public
```

O MongoDB e `MONGO_URL` serão usados pelo módulo de tarefas; cadastro e login dependem somente do PostgreSQL.

Execute no diretório `backend`:

```sh
npm ci
npx prisma db push
npm test
npm run build
npm start
```

Para desenvolvimento, use `npm run dev` no lugar de `npm start`. Execute apenas uma instância da API na porta `3333`.

No Windows, encerre a API antes de rodar `npm run build` novamente. Se o Prisma reportar `EPERM` ao atualizar `query_engine-windows.dll.node`, a instância em execução pode estar usando o arquivo.

Abra [http://127.0.0.1:3333](http://127.0.0.1:3333) no navegador. Crie uma conta e entre com o mesmo e-mail e senha. O painel mostra o nome e o e-mail do perfil. A sessão permanece ao recarregar a aba e é encerrada pelo botão **Sair da conta**. O token é mantido no `sessionStorage` da aba durante a sessão.

| Método | Rota | Corpo JSON / resultado |
| --- | --- | --- |
| GET | `/` | Abre a interface de cadastro, login e perfil. |
| GET | `/saude` | Retorna `200` com `{"estado":"ativo"}`. |
| POST | `/autenticacao/registrar` | Recebe `nome`, `email` e `senha`; retorna `201` com o perfil, sem a senha ou seu hash. |
| POST | `/autenticacao/login` | Recebe `email` e `senha`; retorna `200` com `token` JWT válido por uma hora. |
| GET | `/autenticacao/eu` | Exige `Authorization: Bearer <token>` e retorna `200` com `id`, `nome`, `email` e `criadoEm`. |

Campos inválidos retornam `400` e e-mail já cadastrado retorna `409`. Credenciais inválidas no login ou token ausente, inválido ou expirado na rota de perfil retornam `401`. Se o token for válido mas o usuário já não existir, a rota de perfil retorna `404`.
