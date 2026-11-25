export const prioridadesTarefa = ["baixa", "media", "alta"] as const;
export type PrioridadeTarefa = typeof prioridadesTarefa[number];

export interface DadosTarefa {
  titulo: string;
  prioridade: PrioridadeTarefa;
  concluida?: boolean;
  subtarefas?: DadosSubtarefa[];
}

export interface DadosSubtarefa extends DadosTarefa {
  id?: string;
}

export interface Subtarefa {
  id: string;
  titulo: string;
  prioridade: PrioridadeTarefa;
  concluida: boolean;
  subtarefas: Subtarefa[];
}

export interface Tarefa extends Subtarefa {
  usuarioId: string;
  criadaEm: Date;
  atualizadaEm: Date;
  versao: number;
}

export interface ITarefaRepositorio {
  criar(usuarioId: string, dados: DadosTarefa): Promise<Tarefa>;
  listarPorUsuario(usuarioId: string): Promise<Tarefa[]>;
  buscarPorId(usuarioId: string, tarefaId: string): Promise<Tarefa | null>;
  /** Salva a árvore inteira se a versão consultada ainda for a atual. */
  atualizar(usuarioId: string, tarefaId: string, versao: number, dados: DadosTarefa): Promise<Tarefa | null>;
  excluir(usuarioId: string, tarefaId: string): Promise<boolean>;
}
