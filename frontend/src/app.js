(() => {
  const chaveToken = "token";
  const areaAutenticacao = document.querySelector("#area-autenticacao");
  const painelUsuario = document.querySelector("#painel-usuario");
  const formularioLogin = document.querySelector("#form-login");
  const formularioCadastro = document.querySelector("#form-cadastro");
  const botaoLogin = document.querySelector("#selecionar-login");
  const botaoCadastro = document.querySelector("#selecionar-cadastro");
  const titulo = document.querySelector("#titulo-auth");
  const descricao = document.querySelector("#descricao-auth");
  const mensagem = document.querySelector("#mensagem");
  const campoEmailLogin = document.querySelector("#email-login");
  const botaoSair = document.querySelector("#botao-sair");

  function mostrarMensagem(texto, tipo = "") {
    mensagem.textContent = texto;
    mensagem.className = `mensagem${tipo ? ` ${tipo}` : ""}`;
    mensagem.hidden = !texto;
  }

  function selecionarModo(modo) {
    const cadastro = modo === "cadastro";
    formularioLogin.hidden = cadastro;
    formularioCadastro.hidden = !cadastro;
    botaoLogin.classList.toggle("ativo", !cadastro);
    botaoCadastro.classList.toggle("ativo", cadastro);
    botaoLogin.setAttribute("aria-pressed", String(!cadastro));
    botaoCadastro.setAttribute("aria-pressed", String(cadastro));
    titulo.textContent = cadastro ? "Vamos criar seu espaço" : "Bom ter você de volta";
    descricao.textContent = cadastro
      ? "Preencha seus dados para começar."
      : "Entre com seus dados para acessar seu espaço.";
    mostrarMensagem("");
  }

  async function pedirJson(caminho, opcoes) {
    const resposta = await fetch(caminho, {
      ...opcoes,
      headers: { Accept: "application/json", ...opcoes.headers }
    });
    const conteudo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      const erro = new Error(conteudo.mensagem || "Não foi possível concluir a solicitação.");
      erro.status = resposta.status;
      throw erro;
    }
    return conteudo;
  }

  function apresentarPerfil(perfil) {
    areaAutenticacao.hidden = true;
    painelUsuario.hidden = false;
    document.querySelector("#nome-usuario").textContent = perfil.nome;
    document.querySelector("#email-usuario").textContent = perfil.email;
  }

  function apresentarLogin() {
    painelUsuario.hidden = true;
    areaAutenticacao.hidden = false;
    selecionarModo("login");
  }

  async function carregarPerfil(token) {
    areaAutenticacao.hidden = true;
    painelUsuario.hidden = false;
    document.querySelector("#nome-usuario").textContent = "Verificando sua sessão…";
    document.querySelector("#email-usuario").textContent = "";
    try {
      const perfil = await pedirJson("/autenticacao/eu", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (sessionStorage.getItem(chaveToken) !== token) return;
      apresentarPerfil(perfil);
    } catch (erro) {
      if (sessionStorage.getItem(chaveToken) === token) sessionStorage.removeItem(chaveToken);
      apresentarLogin();
      mostrarMensagem(
        erro.status === 401 || erro.status === 404
          ? "Sua sessão terminou. Entre novamente para continuar."
          : "Não foi possível validar sua sessão. Entre novamente."
      );
    }
  }

  async function enviarFormulario(evento, formulario, caminho, aoConcluir) {
    evento.preventDefault();
    const botao = formulario.querySelector("button[type=submit]");
    botao.disabled = true;
    const textoOriginal = botao.querySelector("span").textContent;
    botao.querySelector("span").textContent = "Aguarde…";
    mostrarMensagem("");
    try {
      const dados = Object.fromEntries(new FormData(formulario).entries());
      await aoConcluir(await pedirJson(caminho, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados)
      }), dados);
    } catch (erro) {
      mostrarMensagem(erro.message || "Não foi possível conectar à API.", "erro");
    } finally {
      botao.disabled = false;
      botao.querySelector("span").textContent = textoOriginal;
    }
  }

  botaoLogin.addEventListener("click", () => selecionarModo("login"));
  botaoCadastro.addEventListener("click", () => selecionarModo("cadastro"));

  formularioLogin.addEventListener("submit", evento => {
    void enviarFormulario(evento, formularioLogin, "/autenticacao/login", async (sessao) => {
      if (typeof sessao.token !== "string" || !sessao.token) {
        throw new Error("A API não retornou um token válido.");
      }
      sessionStorage.setItem(chaveToken, sessao.token);
      await carregarPerfil(sessao.token);
    });
  });

  formularioCadastro.addEventListener("submit", evento => {
    void enviarFormulario(evento, formularioCadastro, "/autenticacao/registrar", (_perfil, dados) => {
      formularioCadastro.reset();
      campoEmailLogin.value = dados.email;
      apresentarLogin();
      mostrarMensagem("Conta criada. Agora entre com seu e-mail e senha.", "sucesso");
    });
  });

  botaoSair.addEventListener("click", () => {
    sessionStorage.removeItem(chaveToken);
    apresentarLogin();
    mostrarMensagem("Você saiu da sua conta.", "sucesso");
  });

  const tokenAtual = sessionStorage.getItem(chaveToken);
  if (tokenAtual) void carregarPerfil(tokenAtual);
  else selecionarModo("login");
})();
