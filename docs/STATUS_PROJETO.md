# Visão geral do projeto

## 1. O que é

O projeto é um aplicativo web de gerenciamento pessoal de tarefas, no estilo **To do list**. Cada pessoa cria uma conta, entra no sistema e organiza suas próprias tarefas em uma interface feita com React.

A proposta principal é permitir que o usuário crie tarefas, acompanhe o que já concluiu e organize itens mais complexos com subtarefas. O sistema também demonstra uma arquitetura com frontend, API e persistência poliglota: PostgreSQL para usuários e autenticação, e MongoDB para tarefas.

## 2. Tecnologias

| Parte | Tecnologia | Responsabilidade |
| --- | --- | --- |
| Interface | React 19 e Vite | Cadastro, login, painel e interação com as tarefas. |
| API | Node.js, Express 5 e TypeScript | Receber as chamadas do frontend, aplicar regras e acessar os bancos. |
| Usuários e autenticação | PostgreSQL 16 e Prisma | Guardar os usuários e permitir autenticação por e-mail e senha. |
| Tarefas | MongoDB 7 e Mongoose | Guardar tarefas e suas subtarefas como documentos. |
| Sessão | JWT e bcryptjs | Criar tokens de acesso e armazenar senhas como hashes. |
| Ambiente local | Docker Compose | Iniciar PostgreSQL e MongoDB para desenvolvimento. |

## 3. Como as partes se comunicam

1. O usuário interage com a interface React.
2. O frontend envia requisições HTTP para a API Express.
3. No cadastro e no login, a API usa PostgreSQL para consultar ou salvar o usuário. A senha é protegida com hash bcrypt.
4. Após o login, a API devolve um token JWT. O frontend o mantém na sessão da aba e o envia nas chamadas protegidas.
5. Para as operações de tarefas, a API valida o token e usa o identificador do usuário para buscar ou alterar somente os dados daquela conta no MongoDB.

Essa separação dos dados entre dois bancos é chamada de **persistência poliglota**. O PostgreSQL não é usado por uma limitação técnica de login; ele foi escolhido para os dados dos usuários, enquanto o MongoDB guarda as tarefas.

## 4. Funcionalidades que já estão no código

### Conta e acesso

- Cadastro com nome, e-mail e senha.
- Login com e-mail e senha.
- Verificação de e-mail duplicado e de campos inválidos.
- Hash da senha com bcrypt.
- Token JWT com validade de uma hora.
- Consulta do perfil autenticado e opção para sair da conta.
- Proteção das rotas de tarefas e separação dos dados por usuário.

### Gerenciamento de tarefas

- Criar, listar, consultar, editar e excluir tarefas.
- Definir prioridade baixa, média ou alta.
- Marcar uma tarefa como concluída ou pendente.
- Criar subtarefas e níveis adicionais de subtarefas.
- Ordenar tarefas por data de criação ou prioridade.
- Excluir uma tarefa junto com suas subtarefas descendentes.
- Limitar o título a 160 caracteres e a hierarquia a dez níveis abaixo da tarefa principal.
- Impedir acesso a tarefas de outra conta.

### Interface

- Telas de cadastro e login.
- Painel “Minhas tarefas”.
- Formulários para criar e editar tarefas.
- Lista de tarefas com prioridade e estado de conclusão.
- Indicadores de carregamento, salvamento, lista vazia e erros, com opção para tentar novamente.
- Indicador de progresso das tarefas principais concluídas.
- Layout e estilos próprios para a área de tarefas.

### Organização do código

- Separação entre rotas, controladores, serviços, repositórios e configuração dos bancos.
- Interface de repositório para isolar o serviço dos detalhes de persistência.
- Padrão **Composite** para tratar tarefas e subtarefas como uma estrutura hierárquica.
- Padrão **Estratégia** para separar as formas de ordenação.
- Variáveis de ambiente para credenciais e configurações locais.

## 5. Rotas principais da API

### Autenticação

| Método | Rota | Uso |
| --- | --- | --- |
| `POST` | `/autenticacao/registrar` | Criar uma conta. |
| `POST` | `/autenticacao/login` | Entrar e receber o token. |
| `GET` | `/autenticacao/eu` | Consultar o perfil usando o token. |

### Tarefas

Todas as rotas abaixo exigem o token de autenticação.

| Método | Rota | Uso |
| --- | --- | --- |
| `GET` | `/tarefas` | Listar tarefas; aceita ordenação por recentes ou prioridade. |
| `POST` | `/tarefas` | Criar uma tarefa principal. |
| `GET`, `PATCH`, `DELETE` | `/tarefas/:tarefaId` | Consultar, editar ou excluir uma tarefa. |
| `POST` | `/tarefas/:tarefaId/subtarefas` | Criar uma subtarefa. |
| `GET`, `PATCH`, `DELETE` | `/tarefas/:tarefaId/subtarefas/:subtarefaId` | Consultar, editar ou excluir uma subtarefa. |

## 6. Infraestrutura e documentação existentes

- `docker-compose.yml` configura PostgreSQL e MongoDB com verificações de saúde.
- Há arquivos `.env.example` na raiz e no backend para orientar a configuração local.
- O `README.md` explica instalação, configuração, inicialização e uso da API.
- Há scripts de build e suítes automatizadas para autenticação, interface servida pela API, persistência MongoDB e rotas de tarefas.

A existência dos testes e dos scripts não confirma, por si só, que todos passaram na versão atual. O resultado precisa ser verificado durante a validação final.

## 7. O que falta fazer

### Para concluir a entrega com segurança

- [ ] Configurar os arquivos `.env` locais com credenciais próprias e conferir que não serão enviados ao GitHub.
- [ ] Subir os dois bancos e validar que aparecem saudáveis no Docker Compose.
- [ ] Executar os builds do frontend e do backend.
- [ ] Rodar as suítes automatizadas já existentes e corrigir eventuais falhas.
- [ ] Fazer uma demonstração manual completa: cadastrar usuário, entrar, criar/editar/concluir/excluir tarefas, usar subtarefas, sair e entrar novamente.
- [ ] Conferir com o professor se o escopo de subtarefas, prioridades e dois bancos atende ao que ele espera de um aplicativo simples de gerenciamento de tarefas.
- [ ] Preparar a apresentação: objetivo, tecnologias, divisão dos bancos, fluxo de autenticação e demonstração das funcionalidades.

### Decisões ou melhorias que dependem do objetivo da disciplina

- [ ] Publicar o aplicativo em um serviço de hospedagem, caso a entrega exija acesso online. Não há uma publicação de produção documentada aqui.
- [ ] Adicionar funcionalidades extras — como prazo, categorias, busca ou filtros — somente se forem solicitadas; elas não são necessárias para o núcleo atual de uma To do list.
- [ ] Revisar o visual e a experiência em celular e desktop durante a validação final.

## 8. Como executar localmente

O passo a passo atualizado está no [`README.md`](../README.md). Em resumo: configure os arquivos de ambiente, inicie os bancos com Docker Compose, instale as dependências, prepare a tabela de usuários com Prisma e inicie a API e o frontend com os scripts de desenvolvimento.

## 9. Resumo do estado

O repositório já contém a estrutura e o código das partes centrais: interface React, API Node/Express, autenticação PostgreSQL, tarefas no MongoDB e integração entre frontend e backend. O foco restante é **validar o estado atual, corrigir o que aparecer nessa validação e confirmar os requisitos finais da disciplina**. A publicação online e funcionalidades extras dependem do que o professor exigir.
