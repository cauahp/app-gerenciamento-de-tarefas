import "dotenv/config";
import verificar from "node:assert/strict";
import { randomUUID as gerarId } from "node:crypto";
import { once as aguardarEvento } from "node:events";
import { createServer as criarServidor } from "node:http";
import testar from "node:test";
import { PrismaClient as ClientePrisma } from "@prisma/client";
import { criarAplicacao } from "../src/aplicacao";
import { conectarMongo } from "../src/config/mongo";
import { AutenticacaoController } from "../src/controladores/AutenticacaoController";
import { MongoTarefaRepositorio } from "../src/repositorios/mongo/MongoTarefaRepositorio";
import { obterModeloTarefa } from "../src/repositorios/mongo/modeloTarefa";
import { PostgresUsuarioRepositorio } from "../src/repositorios/postgres/PostgresUsuarioRepositorio";
import { AutenticacaoService } from "../src/servicos/AutenticacaoService";

testar("API gerencia tarefas e subtarefas no MongoDB e isola duas contas", async () => {
  const segredo = gerarId();
  const contas = [1, 2].map(() => ({ nome: "Conta temporária", email: `${gerarId()}@example.invalid`, senha: gerarId() }));
  const mongo = await conectarMongo(process.env.MONGO_URL);
  const postgres = new ClientePrisma();
  const modelo = obterModeloTarefa(mongo);
  const tarefas = new MongoTarefaRepositorio(modelo);
  const usuarios = new PostgresUsuarioRepositorio(postgres);
  const autenticacao = new AutenticacaoController(new AutenticacaoService(usuarios, segredo));
  const servidor = criarServidor(criarAplicacao(autenticacao, segredo, tarefas));
  const donos: string[] = [];

  try {
    await modelo.init();
    servidor.listen(0, "127.0.0.1");
    await aguardarEvento(servidor, "listening");
    const endereco = servidor.address();
    verificar.ok(endereco && typeof endereco !== "string");
    const origem = `http://127.0.0.1:${endereco.port}`;

    async function pedir(metodo: string, caminho: string, status: number, token?: string, dados?: object) {
      const resposta = await fetch(`${origem}${caminho}`, {
        method: metodo,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(dados && { "Content-Type": "application/json" })
        },
        body: dados && JSON.stringify(dados)
      });
      verificar.equal(resposta.status, status, `${metodo} ${caminho}`);
      return status === 204 ? undefined : resposta.json();
    }

    await pedir("GET", "/tarefas", 401);
    await pedir("POST", "/tarefas", 401, "token-invalido", { titulo: "Sem sessão", prioridade: "alta" });
    const tokens = [];
    for (const conta of contas) {
      const cadastrada = await pedir("POST", "/autenticacao/registrar", 201, undefined, conta);
      donos.push(cadastrada.id);
      const { token } = await pedir("POST", "/autenticacao/login", 200, undefined, { email: conta.email, senha: conta.senha });
      tokens.push(token);
    }

    const [titular, outraConta] = tokens;
    await pedir("POST", "/tarefas", 400, titular, { titulo: "Inválida", prioridade: "urgente" });
    await pedir("POST", "/tarefas", 400, titular, { titulo: "Inválida", prioridade: "alta", usuarioId: donos[1] });
    await pedir("GET", "/tarefas?ordenarPor=incorreto", 400, titular);

    const principal = await pedir("POST", "/tarefas", 201, titular, { titulo: "  Planejar viagem  ", prioridade: "alta" });
    const secundaria = await pedir("POST", "/tarefas", 201, titular, { titulo: "Organizar fotos", prioridade: "baixa" });
    const caminho = `/tarefas/${principal.id}`;
    verificar.equal(principal.titulo, "Planejar viagem");
    verificar.equal(principal.usuarioId, donos[0]);
    verificar.equal(principal.concluida, false);
    verificar.deepEqual((await pedir("GET", "/tarefas", 200, titular)).map((item: { id: string }) => item.id), [secundaria.id, principal.id]);
    verificar.deepEqual((await pedir("GET", "/tarefas?ordenarPor=prioridade", 200, titular)).map((item: { id: string }) => item.id), [principal.id, secundaria.id]);
    verificar.deepEqual(await pedir("GET", "/tarefas", 200, outraConta), []);

    await pedir("GET", caminho, 404, outraConta);
    await pedir("PATCH", caminho, 404, outraConta, { concluida: true });
    await pedir("DELETE", caminho, 404, outraConta);
    await pedir("POST", `${caminho}/subtarefas`, 404, outraConta, { titulo: "Proibida", prioridade: "baixa" });
    await pedir("PATCH", caminho, 400, titular, { concluida: "sim" });
    const atualizada = await pedir("PATCH", caminho, 200, titular, { titulo: "Planejar viagem de férias" });
    verificar.equal(atualizada.titulo, "Planejar viagem de férias");

    const atualizar = tarefas.atualizar.bind(tarefas);
    tarefas.atualizar = async (dono, id, versao, dados) => {
      const concorrente = await atualizar(dono, id, versao, { ...dados, titulo: "Edição concorrente" });
      verificar.ok(concorrente);
      return atualizar(dono, id, versao, dados);
    };
    try {
      await pedir("PATCH", caminho, 409, titular, { titulo: "Edição com versão antiga" });
      verificar.equal((await pedir("GET", caminho, 200, titular)).titulo, "Edição concorrente");
    } finally {
      tarefas.atualizar = atualizar;
    }

    const comFilha = await pedir("POST", `${caminho}/subtarefas`, 201, titular, { titulo: "Reservar hotel", prioridade: "media" });
    const filhaId = comFilha.subtarefas[0].id;
    await pedir("POST", `${caminho}/subtarefas`, 404, titular, { titulo: "Pai inexistente", prioridade: "baixa", paiId: secundaria.id });
    const comNeta = await pedir("POST", `${caminho}/subtarefas`, 201, titular, { titulo: "Comparar preços", prioridade: "alta", paiId: filhaId });
    const netaId = comNeta.subtarefas[0].subtarefas[0].id;
    const caminhoNeta = `${caminho}/subtarefas/${netaId}`;
    const neta = await pedir("GET", caminhoNeta, 200, titular);
    verificar.equal(neta.titulo, "Comparar preços");
    await pedir("DELETE", caminhoNeta, 404, outraConta);
    const comNetaConcluida = await pedir("PATCH", caminhoNeta, 200, titular, { concluida: true });
    verificar.equal(comNetaConcluida.subtarefas[0].subtarefas[0].concluida, true);
    verificar.equal(comNetaConcluida.subtarefas[0].concluida, false);
    verificar.equal(comNetaConcluida.concluida, false);
    const registro = await tarefas.buscarPorId(donos[0], principal.id);
    verificar.equal(registro?.subtarefas[0].subtarefas[0].concluida, true);

    const semFilha = await pedir("DELETE", `${caminho}/subtarefas/${filhaId}`, 200, titular);
    verificar.deepEqual(semFilha.subtarefas, []);
    await pedir("GET", caminhoNeta, 404, titular);
    const concluida = await pedir("PATCH", caminho, 200, titular, { concluida: true });
    verificar.equal(concluida.concluida, true);
    await pedir("DELETE", caminho, 204, titular);
    await pedir("GET", caminho, 404, titular);
  } finally {
    try {
      if (servidor.listening) await new Promise<void>(resolver => servidor.close(() => resolver()));
      try {
        if (donos.length > 0) await modelo.deleteMany({ usuarioId: { $in: donos } });
      } finally {
        await postgres.usuario.deleteMany({ where: { email: { in: contas.map(conta => conta.email) } } });
      }
    } finally {
      await Promise.all([mongo.destroy(), postgres.$disconnect()]);
    }
  }
});
