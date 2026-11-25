import { Schema as Esquema, type Connection as ConexaoMongo, type Model as Modelo, type Types as Tipos } from "mongoose";
import { prioridadesTarefa, type PrioridadeTarefa } from "../interfaces/ITarefaRepositorio";

export interface RegistroSubtarefaMongo {
  _id: Tipos.ObjectId;
  titulo: string;
  prioridade: PrioridadeTarefa;
  concluida: boolean;
  subtarefas: RegistroSubtarefaMongo[];
}

export interface RegistroTarefaMongo extends RegistroSubtarefaMongo {
  usuarioId: string;
  criadaEm: Date;
  atualizadaEm: Date;
  versao: number;
}

const camposTarefa = {
  titulo: { type: String, trim: true, required: true, maxlength: 160 },
  prioridade: { type: String, enum: prioridadesTarefa, required: true },
  concluida: { type: Boolean, default: false, required: true }
};

const esquemaSubtarefa = new Esquema<RegistroSubtarefaMongo>(camposTarefa);
esquemaSubtarefa.add({ subtarefas: { type: [esquemaSubtarefa], default: [] } });

const esquemaTarefa = new Esquema<RegistroTarefaMongo>({
  ...camposTarefa,
  usuarioId: { type: String, required: true, immutable: true },
  subtarefas: { type: [esquemaSubtarefa], default: [] }
}, {
  collection: "tarefas",
  timestamps: { createdAt: "criadaEm", updatedAt: "atualizadaEm" },
  versionKey: "versao"
});

esquemaTarefa.index({ usuarioId: 1, criadaEm: -1, _id: -1 });

export function obterModeloTarefa(conexao: ConexaoMongo): Modelo<RegistroTarefaMongo> {
  const nome = "Tarefa";
  return conexao.models[nome]
    ? conexao.model<RegistroTarefaMongo>(nome)
    : conexao.model<RegistroTarefaMongo>(nome, esquemaTarefa);
}
