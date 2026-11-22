import testar from "node:test";
import verificar from "node:assert/strict";
import { randomBytes as gerarBytes, randomUUID as gerarId } from "node:crypto";
import { compare as comparar } from "bcryptjs";
import { AutenticacaoService } from "../src/servicos/AutenticacaoService";
import { verificarToken } from "../src/config/token";
import type { IUsuarioRepositorio, Usuario } from "../src/repositorios/interfaces/IUsuarioRepositorio";

testar("cadastro guarda o hash, impede e-mail repetido e permite login", async () => {
  const usuarios: Usuario[] = [];
  const repositorio: IUsuarioRepositorio = {
    async buscarPorEmail(email) { return usuarios.find(usuario => usuario.email === email) ?? null; },
    async buscarPorId(id) { return usuarios.find(usuario => usuario.id === id) ?? null; },
    async criar(dados) {
      const usuario = { ...dados, id: gerarId(), criadoEm: new Date() };
      usuarios.push(usuario);
      return usuario;
    }
  };
  const segredo = gerarBytes(32).toString("hex");
  const servico = new AutenticacaoService(repositorio, segredo);
  const senha = "uma senha de teste";
  const perfil = await servico.registrar("Ana", " ANA@exemplo.com ", senha);
  verificar.equal(perfil.email, "ana@exemplo.com");
  verificar.equal("senhaHash" in perfil, false);
  verificar.ok(await comparar(senha, usuarios[0].senhaHash));
  await verificar.rejects(servico.registrar("Ana", perfil.email, senha), /já cadastrado/);
  await verificar.rejects(servico.autenticar(perfil.email, "incorreta"), /inválidos/);
  const { token } = await servico.autenticar(perfil.email, senha);
  verificar.equal(verificarToken(token, segredo), perfil.id);
  verificar.throws(() => verificarToken(token, segredo + "x"));
});
