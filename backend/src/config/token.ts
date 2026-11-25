import jwt from "jsonwebtoken";

export function emitirToken(usuarioId: string, segredo: string): string {
  return jwt.sign({ usuarioId }, segredo, { algorithm: "HS256", expiresIn: "1h" });
}

export function verificarToken(token: string, segredo: string): string {
  const dados = jwt.verify(token, segredo, { algorithms: ["HS256"] });
  if (typeof dados === "string" || typeof dados.usuarioId !== "string" || !dados.usuarioId) {
    throw new Error("Token sem identificador de usuário.");
  }
  return dados.usuarioId;
}
