import { hash as gerarHash, compare as compararSenha } from "bcryptjs";
import { emitirToken } from "../config/token";
import type { IUsuarioRepositorio } from "../repositorios/interfaces/IUsuarioRepositorio";
import { EmailJaCadastrado, ErroAutenticacao } from "./ErroAutenticacao";

function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class AutenticacaoService {
  constructor(private readonly usuarios: IUsuarioRepositorio, private readonly segredo: string) {}

  async registrar(nome: string, email: string, senha: string) {
    const nomeLimpo = nome.trim();
    const emailLimpo = normalizarEmail(email);
    if (!nomeLimpo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      throw new ErroAutenticacao(400, "Informe um nome e um e-mail válido.");
    }
    if (!senha.trim() || Buffer.byteLength(senha, "utf8") > 72) {
      throw new ErroAutenticacao(400, "Informe uma senha de até 72 bytes.");
    }
    if (await this.usuarios.buscarPorEmail(emailLimpo)) throw new EmailJaCadastrado();

    const senhaHash = await gerarHash(senha, 12);
    const usuario = await this.usuarios.criar({ nome: nomeLimpo, email: emailLimpo, senhaHash });
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, criadoEm: usuario.criadoEm };
  }

  async autenticar(email: string, senha: string) {
    const usuario = await this.usuarios.buscarPorEmail(normalizarEmail(email));
    if (!usuario || Buffer.byteLength(senha, "utf8") > 72 || !(await compararSenha(senha, usuario.senhaHash))) {
      throw new ErroAutenticacao(401, "E-mail ou senha inválidos.");
    }
    return { token: emitirToken(usuario.id, this.segredo) };
  }

  async obterPerfil(usuarioId: string) {
    const usuario = await this.usuarios.buscarPorId(usuarioId);
    if (!usuario) throw new ErroAutenticacao(404, "Usuário não encontrado.");
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, criadoEm: usuario.criadoEm };
  }
}
