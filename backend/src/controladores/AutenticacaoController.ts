import type { Request as Requisicao, Response as Resposta } from "express";
import type { AutenticacaoService } from "../servicos/AutenticacaoService";
import { ErroAutenticacao } from "../servicos/ErroAutenticacao";

function lerCampo(corpo: unknown, campo: string): string {
  const valor = corpo && typeof corpo === "object" && (corpo as Record<string, unknown>)[campo];
  if (typeof valor !== "string") throw new ErroAutenticacao(400, `Informe o campo ${campo} como texto.`);
  return valor;
}

export class AutenticacaoController {
  constructor(private readonly servico: AutenticacaoService) {}

  registrar = async (requisicao: Requisicao, resposta: Resposta) => {
    const corpo: unknown = requisicao.body;
    const usuario = await this.servico.registrar(lerCampo(corpo, "nome"), lerCampo(corpo, "email"), lerCampo(corpo, "senha"));
    resposta.status(201).json(usuario);
  };

  autenticar = async (requisicao: Requisicao, resposta: Resposta) => {
    const corpo: unknown = requisicao.body;
    const sessao = await this.servico.autenticar(lerCampo(corpo, "email"), lerCampo(corpo, "senha"));
    resposta.set("Cache-Control", "no-store").json(sessao);
  };

  perfil = async (requisicao: Requisicao, resposta: Resposta) => {
    const usuarioId = requisicao.usuarioId;
    if (!usuarioId) throw new ErroAutenticacao(401, "Informe o token de autenticação.");
    const perfil = await this.servico.obterPerfil(usuarioId);
    resposta.set("Cache-Control", "no-store").json(perfil);
  };
}
