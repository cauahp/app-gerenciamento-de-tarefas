import { pedirJson } from "./api";

export function registrarUsuario(dados) {
  return pedirJson("/autenticacao/registrar", { metodo: "POST", dados });
}

export async function autenticarUsuario(dados) {
  const sessao = await pedirJson("/autenticacao/login", { metodo: "POST", dados });
  if (typeof sessao.token !== "string" || !sessao.token) {
    throw new Error("A API não retornou um token válido.");
  }
  return sessao.token;
}

export function consultarPerfil(token, sinal) {
  return pedirJson("/autenticacao/eu", { token, sinal });
}
