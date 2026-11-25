import { Router as Roteador } from "express";
import type { TarefaController } from "../controladores/TarefaController";
import { garantirAutenticacao } from "../intermediarios/garantirAutenticacao";

export function criarRotasTarefas(controlador: TarefaController, segredo: string) {
  const rotas = Roteador();
  rotas.use((_requisicao, resposta, proximo) => {
    resposta.set("Cache-Control", "no-store");
    proximo();
  }, garantirAutenticacao(segredo));

  rotas.get("/", controlador.listar);
  rotas.post("/", controlador.criar);
  rotas.get("/:tarefaId", controlador.buscar);
  rotas.patch("/:tarefaId", controlador.alterar);
  rotas.delete("/:tarefaId", controlador.excluir);
  rotas.post("/:tarefaId/subtarefas", controlador.adicionarSubtarefa);
  rotas.get("/:tarefaId/subtarefas/:subtarefaId", controlador.buscarSubtarefa);
  rotas.patch("/:tarefaId/subtarefas/:subtarefaId", controlador.alterarSubtarefa);
  rotas.delete("/:tarefaId/subtarefas/:subtarefaId", controlador.excluirSubtarefa);
  return rotas;
}
