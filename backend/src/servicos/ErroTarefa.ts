export class ErroTarefa extends Error {
  constructor(public readonly codigoHttp: number, mensagem: string) {
    super(mensagem);
  }
}
