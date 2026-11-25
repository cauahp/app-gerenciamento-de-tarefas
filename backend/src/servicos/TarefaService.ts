import { ComponenteTarefa, type AlteracoesTarefa } from "../dominio/composite/ComponenteTarefa";
import { ordenarTarefas, type OrdenacaoTarefas } from "../dominio/estrategias/ordenarTarefas";
import type { DadosTarefa, ITarefaRepositorio, Tarefa } from "../repositorios/interfaces/ITarefaRepositorio";
import { ErroTarefa } from "./ErroTarefa";

const limiteNiveisSubtarefas = 10;

export class TarefaService {
  constructor(private readonly tarefas: ITarefaRepositorio) {}

  criar(usuarioId: string, dados: DadosTarefa) {
    return this.tarefas.criar(usuarioId, dados);
  }

  async listar(usuarioId: string, ordenacao: OrdenacaoTarefas) {
    return ordenarTarefas(await this.tarefas.listarPorUsuario(usuarioId), ordenacao);
  }

  async buscar(usuarioId: string, tarefaId: string) {
    const tarefa = await this.tarefas.buscarPorId(usuarioId, tarefaId);
    if (!tarefa) throw new ErroTarefa(404, "Tarefa não encontrada.");
    return tarefa;
  }

  async alterar(usuarioId: string, tarefaId: string, dados: AlteracoesTarefa) {
    const tarefa = await this.buscar(usuarioId, tarefaId);
    const raiz = new ComponenteTarefa(tarefa);
    raiz.alterar(dados);
    return this.salvar(tarefa, raiz);
  }

  async excluir(usuarioId: string, tarefaId: string) {
    if (!await this.tarefas.excluir(usuarioId, tarefaId)) throw new ErroTarefa(404, "Tarefa não encontrada.");
  }

  async adicionarSubtarefa(usuarioId: string, tarefaId: string, dados: DadosTarefa, paiId?: string) {
    const tarefa = await this.buscar(usuarioId, tarefaId);
    const raiz = new ComponenteTarefa(tarefa);
    const pai = paiId ? raiz.localizar(paiId) : { componente: raiz, nivel: 0 };
    if (!pai) throw new ErroTarefa(404, "Subtarefa pai não encontrada.");
    if (pai.nivel >= limiteNiveisSubtarefas) {
      throw new ErroTarefa(400, `O limite é de ${limiteNiveisSubtarefas} níveis de subtarefas.`);
    }
    pai.componente.adicionarSubtarefa(dados);
    return this.salvar(tarefa, raiz);
  }

  async buscarSubtarefa(usuarioId: string, tarefaId: string, subtarefaId: string) {
    const raiz = new ComponenteTarefa(await this.buscar(usuarioId, tarefaId));
    return this.obterSubtarefa(raiz, subtarefaId).paraDados();
  }

  async alterarSubtarefa(usuarioId: string, tarefaId: string, subtarefaId: string, dados: AlteracoesTarefa) {
    const tarefa = await this.buscar(usuarioId, tarefaId);
    const raiz = new ComponenteTarefa(tarefa);
    this.obterSubtarefa(raiz, subtarefaId).alterar(dados);
    return this.salvar(tarefa, raiz);
  }

  async excluirSubtarefa(usuarioId: string, tarefaId: string, subtarefaId: string) {
    const tarefa = await this.buscar(usuarioId, tarefaId);
    const raiz = new ComponenteTarefa(tarefa);
    if (!raiz.removerSubtarefa(subtarefaId)) throw new ErroTarefa(404, "Subtarefa não encontrada.");
    return this.salvar(tarefa, raiz);
  }

  private obterSubtarefa(raiz: ComponenteTarefa, subtarefaId: string) {
    const localizacao = raiz.localizar(subtarefaId);
    if (!localizacao || localizacao.nivel === 0) throw new ErroTarefa(404, "Subtarefa não encontrada.");
    return localizacao.componente;
  }

  private async salvar(tarefa: Tarefa, raiz: ComponenteTarefa) {
    const atualizada = await this.tarefas.atualizar(tarefa.usuarioId, tarefa.id, tarefa.versao, raiz.paraDados());
    if (!atualizada) throw new ErroTarefa(409, "A tarefa mudou durante a edição. Atualize a lista e tente novamente.");
    return atualizada;
  }
}
