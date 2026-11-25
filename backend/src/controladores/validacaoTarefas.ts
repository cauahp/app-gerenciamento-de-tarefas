import type { AlteracoesTarefa } from "../dominio/composite/ComponenteTarefa";
import type { OrdenacaoTarefas } from "../dominio/estrategias/ordenarTarefas";
import { prioridadesTarefa, type DadosTarefa, type PrioridadeTarefa } from "../repositorios/interfaces/ITarefaRepositorio";
import { ErroTarefa } from "../servicos/ErroTarefa";

const camposTarefa = ["titulo", "prioridade", "concluida"];

function lerObjeto(corpo: unknown, camposPermitidos: string[]): Record<string, unknown> {
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) {
    throw new ErroTarefa(400, "Envie um objeto JSON.");
  }
  if (Object.keys(corpo).some(campo => !camposPermitidos.includes(campo))) {
    throw new ErroTarefa(400, `Use apenas os campos ${camposPermitidos.join(", ")}.`);
  }
  return corpo as Record<string, unknown>;
}

function lerTitulo(valor: unknown): string {
  const titulo = typeof valor === "string" ? valor.trim() : "";
  if (!titulo || titulo.length > 160) throw new ErroTarefa(400, "Informe um título de 1 a 160 caracteres.");
  return titulo;
}

function lerPrioridade(valor: unknown): PrioridadeTarefa {
  const prioridade = prioridadesTarefa.find(opcao => opcao === valor);
  if (!prioridade) throw new ErroTarefa(400, "A prioridade deve ser baixa, media ou alta.");
  return prioridade;
}

function lerConclusao(valor: unknown): boolean {
  if (typeof valor !== "boolean") throw new ErroTarefa(400, "Informe concluida como true ou false.");
  return valor;
}

function lerCriacao(dados: Record<string, unknown>): DadosTarefa {
  return {
    titulo: lerTitulo(dados.titulo),
    prioridade: lerPrioridade(dados.prioridade),
    concluida: dados.concluida === undefined ? false : lerConclusao(dados.concluida)
  };
}

export function lerNovaTarefa(corpo: unknown): DadosTarefa {
  return lerCriacao(lerObjeto(corpo, camposTarefa));
}

export function lerNovaSubtarefa(corpo: unknown): { dados: DadosTarefa; paiId?: string } {
  const campos = lerObjeto(corpo, [...camposTarefa, "paiId"]);
  const dados = lerCriacao(campos);
  if (campos.paiId === undefined) return { dados };
  if (typeof campos.paiId !== "string" || !/^[a-f\d]{24}$/i.test(campos.paiId)) {
    throw new ErroTarefa(400, "Informe um identificador válido para a subtarefa pai.");
  }
  return { dados, paiId: campos.paiId.toLowerCase() };
}

export function lerAlteracoes(corpo: unknown): AlteracoesTarefa {
  const dados = lerObjeto(corpo, camposTarefa);
  if (Object.keys(dados).length === 0) throw new ErroTarefa(400, "Informe pelo menos um campo para editar.");

  const alteracoes: AlteracoesTarefa = {};
  if ("titulo" in dados) alteracoes.titulo = lerTitulo(dados.titulo);
  if ("prioridade" in dados) alteracoes.prioridade = lerPrioridade(dados.prioridade);
  if ("concluida" in dados) alteracoes.concluida = lerConclusao(dados.concluida);
  return alteracoes;
}

export function lerOrdenacao(valor: unknown): OrdenacaoTarefas {
  if (valor === undefined || valor === "recentes") return "recentes";
  if (valor === "prioridade") return "prioridade";
  throw new ErroTarefa(400, "Ordene as tarefas por recentes ou prioridade.");
}
