import type { RequestHandler as Intermediario } from "express";
import { verificarToken } from "../config/token";

declare global {
  namespace Express {
    interface Request {
      usuarioId?: string;
    }
  }
}

export function garantirAutenticacao(segredo: string): Intermediario {
  return (requisicao, resposta, proximo) => {
    const token = /^Bearer ([^\s]+)$/i.exec(requisicao.get("Authorization") ?? "")?.[1];
    if (!token) {
      resposta.status(401).json({ mensagem: "Informe o token de autenticação." });
      return;
    }
    try {
      requisicao.usuarioId = verificarToken(token, segredo);
    } catch {
      resposta.status(401).json({ mensagem: "Token inválido ou expirado." });
      return;
    }
    proximo();
  };
}
