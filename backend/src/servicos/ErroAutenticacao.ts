export class ErroAutenticacao extends Error {
  constructor(public readonly codigoHttp: number, mensagem: string) {
    super(mensagem);
  }
}

export class EmailJaCadastrado extends ErroAutenticacao {
  constructor() {
    super(409, "E-mail já cadastrado.");
  }
}
