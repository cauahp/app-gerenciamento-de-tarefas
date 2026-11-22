import "dotenv/config";
import { PrismaClient as ClientePrisma } from "@prisma/client";
import { PostgresUsuarioRepositorio } from "./repositorios/postgres/PostgresUsuarioRepositorio";
import { AutenticacaoService } from "./servicos/AutenticacaoService";
import { AutenticacaoController } from "./controladores/AutenticacaoController";
import { criarAplicacao } from "./aplicacao";

const segredo = process.env.SEGREDO_JWT;
if (!segredo?.trim()) throw new Error("Defina SEGREDO_JWT no ambiente.");
const porta = Number(process.env.PORTA ?? 3333);
const banco = new ClientePrisma();
const usuarios = new PostgresUsuarioRepositorio(banco);
const controlador = new AutenticacaoController(new AutenticacaoService(usuarios, segredo));
const aplicacao = criarAplicacao(controlador, segredo);
aplicacao.listen(porta, "127.0.0.1", () => console.log(`Servidor disponível em http://127.0.0.1:${porta}`));
