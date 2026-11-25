import { pedirJson } from "./api";

const rotaTarefas = "/tarefas";

function rotaDoItem(tarefaId, subtarefaId) {
  const rota = `${rotaTarefas}/${encodeURIComponent(tarefaId)}`;
  return subtarefaId ? `${rota}/subtarefas/${encodeURIComponent(subtarefaId)}` : rota;
}

export function listarTarefas(ordenacao, opcoes) {
  return pedirJson(`${rotaTarefas}?${new URLSearchParams({ ordenarPor: ordenacao })}`, opcoes);
}

export function criarTarefa(dados, opcoes) {
  return pedirJson(rotaTarefas, { ...opcoes, metodo: "POST", dados });
}

export function criarSubtarefa(tarefaId, paiId, dados, opcoes) {
  return pedirJson(`${rotaDoItem(tarefaId)}/subtarefas`, { ...opcoes, metodo: "POST", dados: { ...dados, paiId } });
}

export function alterarItem(tarefaId, subtarefaId, dados, opcoes) {
  return pedirJson(rotaDoItem(tarefaId, subtarefaId), { ...opcoes, metodo: "PATCH", dados });
}

export function excluirItem(tarefaId, subtarefaId, opcoes) {
  return pedirJson(rotaDoItem(tarefaId, subtarefaId), { ...opcoes, metodo: "DELETE" });
}
