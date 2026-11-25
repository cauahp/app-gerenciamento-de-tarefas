export interface DadosCriacaoUsuario {
  nome: string;
  email: string;
  senhaHash: string;
}

export interface Usuario extends DadosCriacaoUsuario {
  id: string;
  criadoEm: Date;
}

export interface IUsuarioRepositorio {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  criar(dados: DadosCriacaoUsuario): Promise<Usuario>;
}
