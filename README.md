# Gerenciador de tarefas pessoais

Esta primeira etapa prepara os dois bancos de dados e organiza as pastas que receberão o código da aplicação.

## Persistência poliglota

| Banco | Papel na aplicação |
| --- | --- |
| PostgreSQL 16 | Guardará os usuários e os dados de autenticação no banco `tarefas_auth`. Uma restrição de unicidade poderá, por exemplo, impedir dois cadastros com o mesmo e-mail. |
| MongoDB 7 | Guardará árvores de tarefas. Uma tarefa como “Preparar apresentação” poderá conter as subtarefas “Revisar slides” e “Ensaiar”, representadas no mesmo documento. |

## Organização do código

O princípio da responsabilidade única (SRP) orienta a divisão das camadas. Por exemplo, mudar a forma de salvar uma tarefa será responsabilidade do repositório. O controlador continuará cuidando da requisição HTTP.

| Pasta | Responsabilidade prevista |
| --- | --- |
| `backend/src/config` | Configurar as conexões com os bancos de dados. |
| `backend/src/dominio/composite` | Aplicar o padrão Composite para tratar uma tarefa simples e um grupo de subtarefas por meio de operações comuns. |
| `backend/src/dominio/estrategias` | Encapsular regras intercambiáveis com o padrão Estratégia, como critérios de ordenação de tarefas. |
| `backend/src/repositorios/interfaces` | Definir os contratos de acesso aos dados usados pelos serviços. |
| `backend/src/repositorios/postgres` | Implementar a persistência de usuários e dados de autenticação. |
| `backend/src/repositorios/mongo` | Implementar a persistência das árvores de tarefas. |
| `backend/src/servicos` | Coordenar os casos de uso, como cadastrar um usuário ou adicionar uma subtarefa. |
| `backend/src/controladores` | Receber requisições HTTP, chamar os serviços e devolver respostas. |
| `backend/src/intermediarios` | Executar verificações compartilhadas pelas rotas, como a autenticação. |
| `backend/src/rotas` | Associar métodos e caminhos HTTP aos controladores. |
| `frontend/src` | Reunir o código da interface que a pessoa usará para gerenciar suas tarefas. |

## Como executar

Com o Docker em execução e o Docker Compose instalado, abra um terminal na raiz do projeto. Se ainda não houver um arquivo `.env`, crie a cópia local (comando para PowerShell, Linux ou macOS).

```sh
cp .env.example .env
```

Gere duas senhas longas e diferentes em um gerenciador de senhas. No `.env`, preencha `POSTGRES_PASSWORD` e `MONGO_INITDB_ROOT_PASSWORD`. Coloque cada valor entre aspas simples se contiver caracteres como `$` ou `#`. O Git ignora o `.env`. O Compose exige que ambos os valores estejam preenchidos.

Se você já executou a versão anterior, siga primeiro a seção **Trocar as senhas de bancos existentes**. Para uma instalação nova, execute os comandos abaixo.

```sh
docker compose up -d --wait
docker compose ps
```

Os dois serviços devem aparecer como `healthy`. O PostgreSQL conecta pela rede do Compose com a senha configurada e executa `SELECT 1`. O MongoDB autentica o usuário, verifica a sessão e executa um `ping`.

| Serviço | Endereço local | Usuário | Banco de autenticação |
| --- | --- | --- | --- |
| PostgreSQL | `127.0.0.1:5432` | `admin` | `tarefas_auth` |
| MongoDB | `127.0.0.1:27017` | `admin` (raiz) | `admin` |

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
