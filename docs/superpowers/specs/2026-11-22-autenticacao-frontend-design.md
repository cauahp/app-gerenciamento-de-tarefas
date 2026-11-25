# Interface web para autenticação

## Intenção e objetivo

Permitir cadastro e login pelo navegador e confirmar que o token emitido pela API autoriza uma consulta do perfil do usuário.

## Escopo

- Criar telas responsivas de cadastro e login usando HTML, CSS e JavaScript sem framework ou dependências adicionais.
- Servir a interface estática pelo backend na mesma origem `http://127.0.0.1:3333`.
- Enviar os formulários a `POST /autenticacao/registrar` e `POST /autenticacao/login`, exibindo sucesso e erros da API.
- Guardar o JWT em `sessionStorage` durante a sessão da aba, enviá-lo como `Authorization: Bearer` e removê-lo ao sair.
- Adicionar `GET /autenticacao/eu`, protegido pelo middleware JWT, para retornar o perfil correspondente ao token. Sem token ou com token inválido, a API retorna `401`.

## Fora do escopo

Não inclui redefinição de senha, confirmação de e-mail, renovação de token, gestão de tarefas ou implantação em produção.

## Abordagens consideradas

- HTML/CSS/JavaScript servido pelo backend: escolhido. Mantém o projeto sem stack de frontend existente, sem novas dependências e sem configuração de CORS entre portas.
- React com Vite: adiciona ecossistema, compilação e servidor separados antes de haver uma interface existente que os exija.
- Testar somente com chamadas HTTP: não entrega a experiência no navegador solicitada ao conectar o frontend.

## Restrições e decisões

A pasta `frontend/src` está vazia. A interface será servida pelo Express e usará a API na mesma origem. O token ficará em `sessionStorage` e será apagado ao encerrar a sessão da aba ou sair; essa opção evita mantê-lo após fechar a sessão, mas scripts executados na página podem acessá-lo.

## Verificação prevista

Confirmar cadastro e login pela interface, consulta do perfil com token e rejeição da rota protegida sem token. Também executar build e testes já existentes do backend.
