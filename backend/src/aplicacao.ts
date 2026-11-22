import express, { type ErrorRequestHandler as TratadorDeErro } from "express";
import cors from "cors";
import { resolve as resolverCaminho } from "node:path";
import type { AutenticacaoController } from "./controladores/AutenticacaoController";
import { ErroAutenticacao } from "./servicos/ErroAutenticacao";
import { criarRotasAutenticacao } from "./rotas/autenticacaoRotas";

export function criarAplicacao(controlador: AutenticacaoController, segredo: string) {
  const aplicacao = express();
  aplicacao.use(cors());
  aplicacao.use(express.json());
  aplicacao.get("/saude", (_requisicao, resposta) => { resposta.json({ estado: "ativo" }); });
  aplicacao.use("/autenticacao", criarRotasAutenticacao(controlador, segredo));
  aplicacao.use(express.static(resolverCaminho(__dirname, "../../frontend/src")));

  const tratarErro: TratadorDeErro = (erro, _requisicao, resposta, proximo) => {
    if (resposta.headersSent) return proximo(erro);
    if (erro instanceof ErroAutenticacao) {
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
