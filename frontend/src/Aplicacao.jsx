import { useCallback as usarRetorno, useEffect as usarEfeito, useState as usarEstado } from "react";
import { Apresentacao } from "./Apresentacao";
import { FormularioAutenticacao } from "./FormularioAutenticacao";
import { PainelUsuario } from "./PainelUsuario";
import { consultarPerfil } from "./autenticacaoApi";

const chaveToken = "token";

export function Aplicacao() {
  const [token, definirToken] = usarEstado(() => sessionStorage.getItem(chaveToken));
  const [perfil, definirPerfil] = usarEstado(null);
  const [mensagem, definirMensagem] = usarEstado(null);

  const encerrarSessao = usarRetorno(aviso => {
    sessionStorage.removeItem(chaveToken);
    definirToken(null);
    definirPerfil(null);
    definirMensagem(aviso);
  }, []);

  const expirarSessao = usarRetorno(() => {
    encerrarSessao({ texto: "Sua sessão terminou. Entre novamente para continuar.", tipo: "erro" });
  }, [encerrarSessao]);

  usarEfeito(() => {
    if (!token) return;

    const consulta = new AbortController();
    consultarPerfil(token, consulta.signal)
      .then(dados => {
        if (!consulta.signal.aborted) definirPerfil(dados);
      })
      .catch(erro => {
        if (consulta.signal.aborted) return;
        if (erro.status === 401 || erro.status === 404) expirarSessao();
        else encerrarSessao({ texto: "Não foi possível validar sua sessão. Entre novamente.", tipo: "erro" });
      });

    return () => consulta.abort();
  }, [token, encerrarSessao, expirarSessao]);

  function iniciarSessao(novoToken) {
    sessionStorage.setItem(chaveToken, novoToken);
    definirToken(novoToken);
  }

  function sairDaConta() {
    encerrarSessao({ texto: "Você saiu da sua conta.", tipo: "sucesso" });
  }

  if (perfil) {
    return <PainelUsuario perfil={perfil} token={token} aoExpirarSessao={expirarSessao} aoSair={sairDaConta} />;
  }

  return (
    <div className="mesa-caderno">
      <svg className="rabiscos-mesa" viewBox="0 0 1000 740" preserveAspectRatio="none"
        aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m24 15 5 9 10 2-8 6 1 10-8-6-9 5 2-10-7-7 10-1zM51 17l6-8m-1 14 10-2" />
        <path d="M951 14q23 1 19 21m-6-6 6 7 8-7M20 712q10-8 20 0t20 0M932 719q18-25 42-19-4 22-32 22m-12 5 34-22" />
      </svg>
      <span className="anotacao-mesa" aria-hidden="true">comece aqui</span>
      <main className="pagina">
        <div className="espiral-caderno" aria-hidden="true">
          {Array.from({ length: 12 }, (_, indice) => <span key={indice} />)}
        </div>
      <Apresentacao />
      {token
        ? <div className="cartao" role="status">Verificando sua sessão…</div>
        : <FormularioAutenticacao aoEntrar={iniciarSessao} mensagem={mensagem} definirMensagem={definirMensagem} />}
      </main>
    </div>
  );
}


