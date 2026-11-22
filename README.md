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

Com o Docker em execução e o Docker Compose instalado, abra um terminal na raiz do projeto. Para iniciar os bancos em segundo plano e conferir o estado dos contêineres, execute os dois comandos abaixo.

```sh
docker compose up -d
docker compose ps
```

| Serviço | Endereço local | Usuário | Senha de desenvolvimento | Banco de autenticação |
| --- | --- | --- | --- | --- |
| PostgreSQL | `127.0.0.1:5432` | `admin` | `admin123` | `tarefas_auth` |
| MongoDB | `127.0.0.1:27017` | `admin` (raiz) | `admin123` | `admin` |

Para encerrar os contêineres, execute o comando abaixo. Os volumes preservam os dados para a próxima execução.

```sh
docker compose down
```
