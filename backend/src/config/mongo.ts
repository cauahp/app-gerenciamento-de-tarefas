import { createConnection as criarConexao, type Connection as ConexaoMongo } from "mongoose";

export async function conectarMongo(url: string | undefined): Promise<ConexaoMongo> {
  const endereco = url?.trim();
  if (!endereco) throw new Error("Defina MONGO_URL no ambiente.");

  const conexao = criarConexao();
  try {
    await conexao.openUri(endereco, { serverSelectionTimeoutMS: 5000, bufferCommands: false });
    return conexao;
  } catch {
    await conexao.destroy().catch(() => undefined);
    throw new Error("Não foi possível conectar ao MongoDB. Verifique o serviço e a configuração de MONGO_URL.");
  }
}
