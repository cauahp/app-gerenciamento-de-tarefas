import { useState as usarEstado } from "react";
import { autenticarUsuario, registrarUsuario } from "./autenticacaoApi";

export function FormularioAutenticacao({ aoEntrar, mensagem, definirMensagem }) {
  const [modo, definirModo] = usarEstado("login");
  const [emailLogin, definirEmailLogin] = usarEstado("");
  const [enviando, definirEnviando] = usarEstado(false);
  const cadastro = modo === "cadastro";
  const rota = cadastro ? "/autenticacao/registrar" : "/autenticacao/login";

  function selecionarModo(novoModo) {
    definirModo(novoModo);
    definirMensagem(null);
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    if (enviando) return;
    const dados = Object.fromEntries(new FormData(evento.currentTarget));
    definirEnviando(true);
    definirMensagem(null);

    try {
      if (cadastro) {
        const perfil = await registrarUsuario(dados);
        definirEmailLogin(perfil.email);
        definirModo("login");
        definirMensagem({ texto: "Conta criada. Agora entre com seu e-mail e senha.", tipo: "sucesso" });
      } else {
        aoEntrar(await autenticarUsuario(dados));
      }
    } catch (erro) {
      definirMensagem({ texto: erro.message, tipo: "erro" });
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <section className="cartao" aria-labelledby="titulo-auth">
      <div id="area-autenticacao">
        <div className="alternador" role="group" aria-label="Acesso à conta">
          <button id="selecionar-login" className={`alternador-botao${cadastro ? "" : " ativo"}`}
            type="button" aria-pressed={!cadastro} disabled={enviando} onClick={() => selecionarModo("login")}>
            Entrar
          </button>
          <button id="selecionar-cadastro" className={`alternador-botao${cadastro ? " ativo" : ""}`}
            type="button" aria-pressed={cadastro} disabled={enviando} onClick={() => selecionarModo("cadastro")}>
            Criar conta
          </button>
        </div>

        <div className="cartao-cabecalho">
          <p className="sobretitulo sobretitulo-claro">Boas-vindas ao WeekPlan</p>
          <h2 id="titulo-auth">{cadastro ? "Vamos criar seu espaço" : "Bom ter você de volta"}</h2>
          <p id="descricao-auth" className="descricao-auth">
            {cadastro ? "Preencha seus dados para começar." : "Entre com seus dados para acessar seu espaço."}
          </p>
        </div>

        <p id="mensagem" className={`mensagem ${mensagem?.tipo ?? ""}`} role="status" hidden={!mensagem}>
          {mensagem?.texto}
        </p>

        <form key={modo} id={`form-${modo}`} className="formulario" method="post" action={rota}
          aria-busy={enviando} onSubmit={enviarFormulario}>
          {cadastro && (
            <>
              <label htmlFor="nome-cadastro">Como podemos te chamar?</label>
              <input id="nome-cadastro" name="nome" type="text" autoComplete="name" placeholder="Seu nome" required />
            </>
          )}

          <label htmlFor={`email-${modo}`}>E-mail</label>
          <input id={`email-${modo}`} name="email" type="email" autoComplete={cadastro ? "email" : "username"}
            defaultValue={cadastro ? "" : emailLogin} placeholder="voce@exemplo.com" required />

          <label htmlFor={`senha-${modo}`}>{cadastro ? "Crie uma senha" : "Senha"}</label>
          <input id={`senha-${modo}`} name="senha" type="password" autoComplete={cadastro ? "new-password" : "current-password"}
            placeholder={cadastro ? "Escolha uma senha" : "Sua senha"} required />

          <button className="botao-principal" type="submit" disabled={enviando}>
            <span>{enviando ? "Aguarde…" : cadastro ? "Criar minha conta" : "Entrar na minha conta"}</span>
            <span className="seta" aria-hidden="true">→</span>
          </button>
        </form>

        <p className="nota-privacidade">Seus dados ficam protegidos e só você acessa suas tarefas.</p>
      </div>
    </section>
  );
}
