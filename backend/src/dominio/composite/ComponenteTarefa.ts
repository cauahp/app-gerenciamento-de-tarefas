import type { DadosSubtarefa, DadosTarefa } from "../../repositorios/interfaces/ITarefaRepositorio";

type CamposTarefa = Pick<DadosTarefa, "titulo" | "prioridade" | "concluida">;
export type AlteracoesTarefa = Partial<CamposTarefa>;

interface LocalizacaoTarefa {
  componente: ComponenteTarefa;
  nivel: number;
}

export class ComponenteTarefa {
  private readonly id: string | undefined;
  private campos: CamposTarefa;
  private readonly subtarefas: ComponenteTarefa[];

  constructor(dados: DadosSubtarefa) {
    this.id = dados.id;
    this.campos = { titulo: dados.titulo, prioridade: dados.prioridade, concluida: dados.concluida ?? false };
    this.subtarefas = (dados.subtarefas ?? []).map(subtarefa => new ComponenteTarefa(subtarefa));
  }

  localizar(id: string, nivel = 0): LocalizacaoTarefa | undefined {
    if (this.id === id) return { componente: this, nivel };
    for (const subtarefa of this.subtarefas) {
      const encontrada = subtarefa.localizar(id, nivel + 1);
      if (encontrada) return encontrada;
    }
  }

  alterar(dados: AlteracoesTarefa) {
    this.campos = { ...this.campos, ...dados };
  }

  adicionarSubtarefa({ titulo, prioridade, concluida }: CamposTarefa) {
    this.subtarefas.push(new ComponenteTarefa({ titulo, prioridade, concluida }));
  }

  removerSubtarefa(id: string): boolean {
    const indice = this.subtarefas.findIndex(subtarefa => subtarefa.id === id);
    if (indice < 0) return this.subtarefas.some(subtarefa => subtarefa.removerSubtarefa(id));
    this.subtarefas.splice(indice, 1);
    return true;
  }

  paraDados(): DadosSubtarefa {
    return {
      id: this.id,
      ...this.campos,
      subtarefas: this.subtarefas.map(subtarefa => subtarefa.paraDados())
    };
  }
}
