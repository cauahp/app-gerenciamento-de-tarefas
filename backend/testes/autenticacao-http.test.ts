import { randomUUID as gerarId } from "node:crypto";
import { createServer as criarServidor } from "node:http";
import testar from "node:test";
import verificar from "node:assert/strict";
import { criarAplicacao } from "../src/aplicacao";
import { emitirToken } from "../src/config/token";
import { AutenticacaoController } from "../src/controladores/AutenticacaoController";
import type { IUsuarioRepositorio, Usuario } from "../src/repositorios/interfaces/IUsuarioRepositorio";
import { AutenticacaoService } from "../src/servicos/AutenticacaoService";

testar("rota de perfil exige token válido e retorna apenas dados públicos", async (contexto) => {
  const segredo = "segredo-de-teste-com-tamanho-suficiente";
  const usuario: Usuario = {
    id: gerarId(),
    nome: "Ana de Teste",
    email: "ana@example.invalid",
    senhaHash: "hash-que-nao-deve-ser-exposto",
    criadoEm: new Date("2026-01-15T12:00:00.000Z")
  };
  const usuarios: IUsuarioRepositorio = {
    async buscarPorEmail(email) { return email === usuario.email ? usuario : null; },
    async buscarPorId(id) { return id === usuario.id ? usuario : null; },
    async criar(dados) { return { ...dados, id: gerarId(), criadoEm: new Date() }; }
  };
  const controlador = new AutenticacaoController(new AutenticacaoService(usuarios, segredo));
  const aplicacao = criarAplicacao(controlador, segredo);
  const servidor = criarServidor(aplicacao);
  await new Promise<void>((resolver) => servidor.listen(0, "127.0.0.1", resolver));
  const endereco = servidor.address();
  verificar.ok(endereco && typeof endereco !== "string");
  const perfilUrl = `http://127.0.0.1:${endereco.port}/autenticacao/eu`;

  try {
    await contexto.test("sem token responde 401", async () => {
      const resposta = await fetch(perfilUrl);
      verificar.equal(resposta.status, 401);
    });

    await contexto.test("token malformado responde 401", async () => {
      const resposta = await fetch(perfilUrl, { headers: { Authorization: "Bearer token-invalido" } });
      verificar.equal(resposta.status, 401);
    });

    await contexto.test("token válido retorna perfil sem hash de senha", async () => {
      const token = emitirToken(usuario.id, segredo);
      const resposta = await fetch(perfilUrl, { headers: { Authorization: `Bearer ${token}` } });
      verificar.equal(resposta.status, 200);
      verificar.deepEqual(await resposta.json(), {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        criadoEm: usuario.criadoEm.toISOString()
      });
    });

    await contexto.test("token assinado para usuário inexistente responde 404", async () => {
      const token = emitirToken(gerarId(), segredo);
      const resposta = await fetch(perfilUrl, { headers: { Authorization: `Bearer ${token}` } });
      verificar.equal(resposta.status, 404);
      verificar.deepEqual(await resposta.json(), { mensagem: "Usuário não encontrado." });
    });

    await contexto.test("página de autenticação e arquivos estáticos são servidos", async () => {
      const baseUrl = `http://127.0.0.1:${endereco.port}`;
      const pagina = await fetch(baseUrl);
      verificar.equal(pagina.status, 200);
      verificar.match(pagina.headers.get("content-type") ?? "", /text\/html/);
      const html = await pagina.text();
      verificar.match(html, /id="form-login"/);
      verificar.match(html, /id="form-cadastro"/);

      const [estilo, script] = await Promise.all([
        fetch(`${baseUrl}/style.css`),
        fetch(`${baseUrl}/app.js`)
      ]);
      verificar.equal(estilo.status, 200);
      verificar.match(estilo.headers.get("content-type") ?? "", /text\/css/);
      verificar.equal(script.status, 200);
      verificar.match(script.headers.get("content-type") ?? "", /javascript/);
    });
  } finally {
    await new Promise<void>((resolver, rejeitar) => {
      servidor.close(erro => erro ? rejeitar(erro) : resolver());
    });
  }
});
