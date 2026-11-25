import { Prisma, PrismaClient as ClientePrisma } from "@prisma/client";
import type { DadosCriacaoUsuario, IUsuarioRepositorio } from "../interfaces/IUsuarioRepositorio";
import { EmailJaCadastrado } from "../../servicos/ErroAutenticacao";

export class PostgresUsuarioRepositorio implements IUsuarioRepositorio {
  constructor(private readonly banco: ClientePrisma) {}

  buscarPorEmail(email: string) {
    return this.banco.usuario.findUnique({ where: { email } });
  }

  buscarPorId(id: string) {
    return this.banco.usuario.findUnique({ where: { id } });
  }

  async criar(dados: DadosCriacaoUsuario) {
    try {
      return await this.banco.usuario.create({ data: dados });
    } catch (erro) {
      if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002"
          && Array.isArray(erro.meta?.target) && erro.meta.target.includes("email")) {
        throw new EmailJaCadastrado();
      }
      throw erro;
    }
  }
}
