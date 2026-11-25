import { isObjectIdOrHexString as validarIdMongo, type Model as Modelo } from "mongoose";
import type { DadosTarefa, ITarefaRepositorio, Subtarefa, Tarefa } from "../interfaces/ITarefaRepositorio";
import type { RegistroSubtarefaMongo, RegistroTarefaMongo } from "./modeloTarefa";

interface CamposGravacao {
  titulo: string;
  prioridade: DadosTarefa["prioridade"];
  concluida: boolean;
  subtarefas: (CamposGravacao & { _id?: string })[];
}

function montarCampos(dados: DadosTarefa): CamposGravacao {
  return {
    titulo: dados.titulo,
    prioridade: dados.prioridade,
    concluida: dados.concluida ?? false,
    subtarefas: (dados.subtarefas ?? []).map(subtarefa => ({
      ...montarCampos(subtarefa),
      ...(subtarefa.id !== undefined && { _id: subtarefa.id })
    }))
  };
}

function converterSubtarefa(registro: RegistroSubtarefaMongo): Subtarefa {
  return {
    id: registro._id.toHexString(),
    titulo: registro.titulo,
    prioridade: registro.prioridade,
    concluida: registro.concluida,
    subtarefas: registro.subtarefas.map(converterSubtarefa)
  };
}

function converterTarefa(registro: RegistroTarefaMongo): Tarefa {
  return {
    ...converterSubtarefa(registro),
    usuarioId: registro.usuarioId,
    criadaEm: registro.criadaEm,
    atualizadaEm: registro.atualizadaEm,
    versao: registro.versao
  };
}

export class MongoTarefaRepositorio implements ITarefaRepositorio {
  constructor(private readonly modelo: Modelo<RegistroTarefaMongo>) {}

  async criar(usuarioId: string, dados: DadosTarefa): Promise<Tarefa> {
    const criada = await this.modelo.create({ usuarioId, ...montarCampos(dados) });
    return converterTarefa(criada);
  }

  async listarPorUsuario(usuarioId: string): Promise<Tarefa[]> {
    const registros = await this.modelo.find({ usuarioId })
      .sort({ criadaEm: -1, _id: -1 }).lean<RegistroTarefaMongo[]>().exec();
    return registros.map(converterTarefa);
  }

  async buscarPorId(usuarioId: string, tarefaId: string): Promise<Tarefa | null> {
    if (!validarIdMongo(tarefaId)) return null;
    const registro = await this.modelo.findOne({ usuarioId, _id: tarefaId }).lean<RegistroTarefaMongo>().exec();
    return registro ? converterTarefa(registro) : null;
  }

  async atualizar(usuarioId: string, tarefaId: string, versao: number, dados: DadosTarefa): Promise<Tarefa | null> {
    if (!validarIdMongo(tarefaId)) return null;
    const registro = await this.modelo.findOneAndUpdate(
      { usuarioId, _id: tarefaId, versao },
      { $set: montarCampos(dados), $inc: { versao: 1 } },
      { returnDocument: "after", runValidators: true }
    ).lean<RegistroTarefaMongo>().exec();
    return registro ? converterTarefa(registro) : null;
  }

  async excluir(usuarioId: string, tarefaId: string): Promise<boolean> {
    if (!validarIdMongo(tarefaId)) return false;
    const resultado = await this.modelo.deleteOne({ usuarioId, _id: tarefaId }).exec();
    return resultado.deletedCount === 1;
  }
}
