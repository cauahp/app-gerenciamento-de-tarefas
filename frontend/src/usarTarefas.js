import { useEffect, useRef, useState } from "react";
import { alterarItem, criarSubtarefa, criarTarefa, excluirItem, listarTarefas } from "./tarefasApi";

export function usarTarefas(token, aoExpirarSessao) {
  const [lista, definirLista] = useState({ tarefas: [], carregando: true, erro: null });
  const [ordenacao, definirOrdenacao] = useState("recentes");
  const [revisao, definirRevisao] = useState(0);
  const [salvando, definirSalvando] = useState(false);
  const [mensagem, definirMensagem] = useState(null);
  const gravacaoAtual = useRef(null);

  useEffect(() => {
    const consulta = new AbortController();
    listarTarefas(ordenacao, { token, sinal: consulta.signal })
      .then(tarefas => {
        if (!consulta.signal.aborted) definirLista({ tarefas, carregando: false, erro: null });
      })
      .catch(erro => {
        if (consulta.signal.aborted) return;
        if (erro.status === 401) aoExpirarSessao();
        else definirLista(anterior => ({ ...anterior, carregando: false, erro: erro.message }));
      });
    return () => consulta.abort();
  }, [ordenacao, revisao, token, aoExpirarSessao]);

  useEffect(() => () => gravacaoAtual.current?.abort(), []);

  function atualizarLista() {
    definirLista(anterior => ({ ...anterior, carregando: true, erro: null }));
    definirRevisao(anterior => anterior + 1);
  }

  function selecionarOrdenacao(novaOrdenacao) {
    if (ordenacao === novaOrdenacao) return;
    definirOrdenacao(novaOrdenacao);
    atualizarLista();
  }

  async function gravar(operacao, textoSucesso) {
    if (gravacaoAtual.current || lista.carregando) return false;
    const gravacao = new AbortController();
    gravacaoAtual.current = gravacao;
    definirSalvando(true);
    definirMensagem(null);

    try {
      await operacao({ token, sinal: gravacao.signal });
      if (gravacao.signal.aborted) return false;
      definirMensagem({ tipo: "sucesso", texto: textoSucesso });
      atualizarLista();
      return true;
    } catch (erro) {
      if (gravacao.signal.aborted) return false;
      if (erro.status === 401) aoExpirarSessao();
      else {
        definirMensagem({ tipo: "erro", texto: erro.message });
        if (erro.status === 409 || erro.status === 404) atualizarLista();
      }
      return false;
    } finally {
      gravacaoAtual.current = null;
      if (!gravacao.signal.aborted) definirSalvando(false);
    }
  }

  return {
    ...lista, ordenacao, mensagem, salvando, selecionarOrdenacao, atualizarLista,
    acoes: {
      criarTarefa: dados => gravar(opcoes => criarTarefa(dados, opcoes), "Tarefa criada."),
      criarSubtarefa: (tarefaId, paiId, dados) => gravar(opcoes => criarSubtarefa(tarefaId, paiId, dados, opcoes), "Subtarefa criada."),
      alterar: (tarefaId, subtarefaId, dados) => gravar(opcoes => alterarItem(tarefaId, subtarefaId, dados, opcoes), "Alteração salva."),
      excluir: (tarefaId, subtarefaId) => gravar(opcoes => excluirItem(tarefaId, subtarefaId, opcoes), subtarefaId ? "Subtarefa excluída." : "Tarefa excluída.")
    }
  };
}
