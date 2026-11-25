import { Router as Roteador } from "express";
import type { AutenticacaoController } from "../controladores/AutenticacaoController";
import { garantirAutenticacao } from "../intermediarios/garantirAutenticacao";

export function criarRotasAutenticacao(controlador: AutenticacaoController, segredo: string) {
  const rotas = Roteador();
  rotas.post("/registrar", controlador.registrar);
  rotas.post("/login", controlador.autenticar);
  rotas.get("/eu", garantirAutenticacao(segredo), controlador.perfil);
  return rotas;
}
