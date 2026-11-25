import "dotenv/config";
import { once as aguardarEvento } from "node:events";
import { createServer as criarServidorHttp } from "node:http";
import { PrismaClient as ClientePrisma } from "@prisma/client";
import { conectarMongo } from "./config/mongo";
import { MongoTarefaRepositorio } from "./repositorios/mongo/MongoTarefaRepositorio";
import { obterModeloTarefa } from "./repositorios/mongo/modeloTarefa";
import { PostgresUsuarioRepositorio } from "./repositorios/postgres/PostgresUsuarioRepositorio";
import { AutenticacaoService } from "./servicos/AutenticacaoService";
import { AutenticacaoController } from "./controladores/AutenticacaoController";
import { criarAplicacao } from "./aplicacao";

async function iniciarServidor() {
  const segredo = process.env.SEGREDO_JWT;
  if (!segredo?.trim()) throw new Error("Defina SEGREDO_JWT no ambiente.");
  const porta = Number(process.env.PORTA ?? 3333);
  const mongo = await conectarMongo(process.env.MONGO_URL);
  const postgres = new ClientePrisma();

  async function fecharBancos() {
    const resultados = await Promise.allSettled([mongo.destroy(), postgres.$disconnect()]);
    if (resultados.some(resultado => resultado.status === "rejected")) {
      console.error("Falha ao encerrar as conexões com os bancos de dados.");
      process.exitCode = 1;
    }
  }

  const usuarios = new PostgresUsuarioRepositorio(postgres);
  const controlador = new AutenticacaoController(new AutenticacaoService(usuarios, segredo));
  const modeloTarefa = obterModeloTarefa(mongo);
  const tarefas = new MongoTarefaRepositorio(modeloTarefa);
  const servidor = criarServidorHttp(criarAplicacao(controlador, segredo, tarefas));

  try {
    await modeloTarefa.init().catch(() => {
      throw new Error("Não foi possível preparar a coleção de tarefas no MongoDB.");
    });
    servidor.listen(porta, "127.0.0.1");
    await aguardarEvento(servidor, "listening");
  } catch (erro) {
    await fecharBancos();
    throw erro;
  }

  let encerrando = false;
  async function encerrarServidor() {
    if (encerrando) return;
    encerrando = true;
    await new Promise<void>(resolver => servidor.close(() => resolver()));
    await fecharBancos();
  }

  process.once("SIGINT", encerrarServidor);
  process.once("SIGTERM", encerrarServidor);
  console.log(`Servidor disponível em http://127.0.0.1:${porta}`);
}

void iniciarServidor().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : "Não foi possível iniciar o servidor.");
  process.exitCode = 1;
});
