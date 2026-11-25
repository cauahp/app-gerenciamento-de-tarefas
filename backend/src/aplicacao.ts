import express, { type ErrorRequestHandler as TratadorDeErro } from "express";
import cors from "cors";
import { resolve as resolverCaminho } from "node:path";
import type { AutenticacaoController } from "./controladores/AutenticacaoController";
import { TarefaController } from "./controladores/TarefaController";
import type { ITarefaRepositorio } from "./repositorios/interfaces/ITarefaRepositorio";
import { ErroAutenticacao } from "./servicos/ErroAutenticacao";
import { ErroTarefa } from "./servicos/ErroTarefa";
import { TarefaService } from "./servicos/TarefaService";
import { criarRotasAutenticacao } from "./rotas/autenticacaoRotas";
import { criarRotasTarefas } from "./rotas/tarefaRotas";

export function criarAplicacao(controlador: AutenticacaoController, segredo: string, tarefas?: ITarefaRepositorio) {
  const aplicacao = express();
  aplicacao.use(cors());
  aplicacao.use(express.json());
  aplicacao.get("/saude", (_requisicao, resposta) => { resposta.json({ estado: "ativo" }); });
  aplicacao.use("/autenticacao", criarRotasAutenticacao(controlador, segredo));
  if (tarefas) {
    aplicacao.use("/tarefas", criarRotasTarefas(new TarefaController(new TarefaService(tarefas)), segredo));
  }
  aplicacao.use(express.static(resolverCaminho(__dirname, "../../frontend/dist")));

  const tratarErro: TratadorDeErro = (erro, _requisicao, resposta, proximo) => {
    if (resposta.headersSent) return proximo(erro);
    if (erro instanceof ErroAutenticacao || erro instanceof ErroTarefa) {
      resposta.status(erro.codigoHttp).json({ mensagem: erro.message });
      return;
    }
    if (erro?.type === "entity.parse.failed" || erro?.type === "entity.too.large") {
      resposta.status(erro.status).json({ mensagem: "Corpo da requisição inválido." });
      return;
    }
    resposta.status(500).json({ mensagem: "Falha interna ao processar a requisição." });
  };
  aplicacao.use(tratarErro);
  return aplicacao;
}
