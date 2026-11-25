import assert from "node:assert/strict";
import { createServer as criarServidor } from "node:http";
import testar from "node:test";
import { criarAplicacao } from "../src/aplicacao";
import { AutenticacaoController } from "../src/controladores/AutenticacaoController";
import type { IUsuarioRepositorio } from "../src/repositorios/interfaces/IUsuarioRepositorio";
import { AutenticacaoService } from "../src/servicos/AutenticacaoService";

testar("Express entrega o HTML, o JavaScript e o CSS compilados pelo Vite", async () => {
  const usuarios: IUsuarioRepositorio = {
    async buscarPorEmail() { return null; },
    async buscarPorId() { return null; },
    async criar() { throw new Error("A interface estática não deve criar usuários."); }
  };
  const segredo = "segredo-exclusivo-deste-teste";
  const controlador = new AutenticacaoController(new AutenticacaoService(usuarios, segredo));
  const servidor = criarServidor(criarAplicacao(controlador, segredo));
  await new Promise<void>(resolver => servidor.listen(0, "127.0.0.1", resolver));

  try {
    const endereco = servidor.address();
    assert.ok(endereco && typeof endereco !== "string");
    const origem = `http://127.0.0.1:${endereco.port}`;
    const pagina = await fetch(origem);
    assert.equal(pagina.status, 200, "Compile o frontend com npm run build antes deste teste.");
    assert.match(pagina.headers.get("content-type") ?? "", /text\/html/);
    const html = await pagina.text();
    const caminhoScript = html.match(/<script\b[^>]*\bsrc="(\/assets\/[^"/]+\.js)"/)?.[1];
    const caminhoEstilo = html.match(/<link\b[^>]*\bhref="(\/assets\/[^"/]+\.css)"/)?.[1];
    assert.ok(caminhoScript, "O HTML deve apontar para o JavaScript compilado.");
    assert.ok(caminhoEstilo, "O HTML deve apontar para o CSS compilado.");
    const [script, estilo] = await Promise.all([
      fetch(`${origem}${caminhoScript}`),
      fetch(`${origem}${caminhoEstilo}`)
    ]);
    assert.equal(script.status, 200);
    assert.match(script.headers.get("content-type") ?? "", /javascript/);
    assert.equal(estilo.status, 200);
    assert.match(estilo.headers.get("content-type") ?? "", /text\/css/);
  } finally {
    await new Promise<void>((resolver, rejeitar) => {
      servidor.close(erro => erro ? rejeitar(erro) : resolver());
    });
  }
});
