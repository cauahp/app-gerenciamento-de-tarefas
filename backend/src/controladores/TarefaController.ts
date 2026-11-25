import type { Request as Requisicao, Response as Resposta } from "express";
import { ErroAutenticacao } from "../servicos/ErroAutenticacao";
import type { TarefaService } from "../servicos/TarefaService";
import { lerAlteracoes, lerNovaSubtarefa, lerNovaTarefa, lerOrdenacao } from "./validacaoTarefas";

interface ParametrosTarefa { tarefaId: string; }
interface ParametrosSubtarefa extends ParametrosTarefa { subtarefaId: string; }

function identificarUsuario(requisicao: Pick<Requisicao, "usuarioId">): string {
  if (!requisicao.usuarioId) throw new ErroAutenticacao(401, "Informe o token de autenticação.");
  return requisicao.usuarioId;
}

export class TarefaController {
  constructor(private readonly servico: TarefaService) {}

  criar = async (requisicao: Requisicao, resposta: Resposta) => {
    const tarefa = await this.servico.criar(identificarUsuario(requisicao), lerNovaTarefa(requisicao.body));
    resposta.location(`/tarefas/${tarefa.id}`).status(201).json(tarefa);
  };

  listar = async (requisicao: Requisicao, resposta: Resposta) => {
    const tarefas = await this.servico.listar(identificarUsuario(requisicao), lerOrdenacao(requisicao.query.ordenarPor));
    resposta.json(tarefas);
  };

  buscar = async (requisicao: Requisicao<ParametrosTarefa>, resposta: Resposta) => {
    const tarefa = await this.servico.buscar(identificarUsuario(requisicao), requisicao.params.tarefaId);
    resposta.json(tarefa);
  };

  alterar = async (requisicao: Requisicao<ParametrosTarefa>, resposta: Resposta) => {
    const tarefa = await this.servico.alterar(identificarUsuario(requisicao), requisicao.params.tarefaId, lerAlteracoes(requisicao.body));
    resposta.json(tarefa);
  };

  excluir = async (requisicao: Requisicao<ParametrosTarefa>, resposta: Resposta) => {
    await this.servico.excluir(identificarUsuario(requisicao), requisicao.params.tarefaId);
    resposta.status(204).end();
  };

  adicionarSubtarefa = async (requisicao: Requisicao<ParametrosTarefa>, resposta: Resposta) => {
    const { dados, paiId } = lerNovaSubtarefa(requisicao.body);
    const tarefa = await this.servico.adicionarSubtarefa(identificarUsuario(requisicao), requisicao.params.tarefaId, dados, paiId);
    resposta.status(201).json(tarefa);
  };

  buscarSubtarefa = async (requisicao: Requisicao<ParametrosSubtarefa>, resposta: Resposta) => {
    const { tarefaId, subtarefaId } = requisicao.params;
    const subtarefa = await this.servico.buscarSubtarefa(identificarUsuario(requisicao), tarefaId, subtarefaId.toLowerCase());
    resposta.json(subtarefa);
  };

  alterarSubtarefa = async (requisicao: Requisicao<ParametrosSubtarefa>, resposta: Resposta) => {
    const { tarefaId, subtarefaId } = requisicao.params;
    const tarefa = await this.servico.alterarSubtarefa(
      identificarUsuario(requisicao), tarefaId, subtarefaId.toLowerCase(), lerAlteracoes(requisicao.body)
    );
    resposta.json(tarefa);
  };

  excluirSubtarefa = async (requisicao: Requisicao<ParametrosSubtarefa>, resposta: Resposta) => {
    const { tarefaId, subtarefaId } = requisicao.params;
    const tarefa = await this.servico.excluirSubtarefa(identificarUsuario(requisicao), tarefaId, subtarefaId.toLowerCase());
    resposta.json(tarefa);
  };
}
