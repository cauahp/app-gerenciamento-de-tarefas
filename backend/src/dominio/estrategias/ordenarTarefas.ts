import type { Tarefa } from "../../repositorios/interfaces/ITarefaRepositorio";

const pesoPrioridade = { alta: 3, media: 2, baixa: 1 };

function compararRecentes(a: Tarefa, b: Tarefa): number {
  return b.criadaEm.getTime() - a.criadaEm.getTime() || b.id.localeCompare(a.id);
}

const estrategiasOrdenacao = {
  recentes: compararRecentes,
  prioridade(a: Tarefa, b: Tarefa) {
    return pesoPrioridade[b.prioridade] - pesoPrioridade[a.prioridade] || compararRecentes(a, b);
  }
};

export type OrdenacaoTarefas = keyof typeof estrategiasOrdenacao;

export function ordenarTarefas(tarefas: Tarefa[], ordenacao: OrdenacaoTarefas): Tarefa[] {
  return [...tarefas].sort(estrategiasOrdenacao[ordenacao]);
}
