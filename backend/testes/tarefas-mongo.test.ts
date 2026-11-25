import "dotenv/config";
import verificar from "node:assert/strict";
import { randomUUID as gerarId } from "node:crypto";
import testar from "node:test";
import { conectarMongo } from "../src/config/mongo";
import { obterModeloTarefa } from "../src/repositorios/mongo/modeloTarefa";
import { MongoTarefaRepositorio } from "../src/repositorios/mongo/MongoTarefaRepositorio";

testar("MongoDB persiste uma árvore de tarefas e limita o acesso ao dono", async () => {
  const usuario = gerarId();
  const outroUsuario = gerarId();
  const conexao = await conectarMongo(process.env.MONGO_URL);
  const modelo = obterModeloTarefa(conexao);
  const tarefas = new MongoTarefaRepositorio(modelo);

  try {
    await modelo.init();
    const criada = await tarefas.criar(usuario, {
      titulo: "  Preparar apresentação  ",
      prioridade: "alta",
      subtarefas: [{ titulo: "Revisar slides", prioridade: "media", subtarefas: [
        { titulo: "Conferir exemplos", prioridade: "baixa", concluida: true }
      ] }]
    });
    verificar.equal(criada.titulo, "Preparar apresentação");
    verificar.equal(criada.usuarioId, usuario);
    verificar.equal(criada.concluida, false);
    verificar.equal(criada.versao, 0);
    verificar.ok(criada.criadaEm instanceof Date);
    const [subtarefa] = criada.subtarefas;
    verificar.match(subtarefa.id, /^[0-9a-f]{24}$/);
    verificar.equal(subtarefa.subtarefas[0].concluida, true);

    const conexaoDeLeitura = await conectarMongo(process.env.MONGO_URL);
    try {
      const leitura = new MongoTarefaRepositorio(obterModeloTarefa(conexaoDeLeitura));
      verificar.deepEqual(await leitura.buscarPorId(usuario, criada.id), criada);
    } finally {
      await conexaoDeLeitura.destroy();
    }

    verificar.deepEqual(await tarefas.listarPorUsuario(usuario), [criada]);
    verificar.deepEqual(await tarefas.listarPorUsuario(outroUsuario), []);
    verificar.equal(await tarefas.buscarPorId(outroUsuario, criada.id), null);
    verificar.equal(await tarefas.buscarPorId(usuario, "id-invalido"), null);

    const alteracoes = {
      titulo: criada.titulo,
      prioridade: "alta" as const,
      concluida: true,
      subtarefas: [{ ...subtarefa, concluida: true }]
    };
    verificar.equal(await tarefas.atualizar(outroUsuario, criada.id, criada.versao, alteracoes), null);
    verificar.equal(await tarefas.excluir(outroUsuario, criada.id), false);

    const atualizada = await tarefas.atualizar(usuario, criada.id, criada.versao, alteracoes);
    verificar.ok(atualizada);
    verificar.equal(atualizada.concluida, true);
    verificar.equal(atualizada.versao, 1);
    verificar.equal(atualizada.subtarefas[0].id, subtarefa.id);
    verificar.equal(atualizada.subtarefas[0].subtarefas[0].id, subtarefa.subtarefas[0].id);
    verificar.equal(atualizada.subtarefas[0].concluida, true);
    verificar.equal(await tarefas.atualizar(usuario, criada.id, criada.versao, alteracoes), null);
    verificar.deepEqual(await tarefas.buscarPorId(usuario, criada.id), atualizada);

    verificar.equal(await tarefas.excluir(usuario, criada.id), true);
    verificar.equal(await tarefas.buscarPorId(usuario, criada.id), null);
  } finally {
    try {
      await modelo.deleteMany({ usuarioId: usuario });
    } finally {
      await conexao.destroy();
    }
  }
});

testar("MongoDB rejeita prioridade inválida em uma subtarefa", async () => {
  const usuario = gerarId();
  const conexao = await conectarMongo(process.env.MONGO_URL);
  const modelo = obterModeloTarefa(conexao);
  try {
    await verificar.rejects(modelo.create({
      usuarioId: usuario,
      titulo: "Tarefa temporária",
      prioridade: "alta",
      subtarefas: [{ titulo: "Inválida", prioridade: "urgente" }]
    }), { name: "ValidationError" });
    verificar.equal(await modelo.countDocuments({ usuarioId: usuario }), 0);
  } finally {
    try {
      await modelo.deleteMany({ usuarioId: usuario });
    } finally {
      await conexao.destroy();
    }
  }
});
