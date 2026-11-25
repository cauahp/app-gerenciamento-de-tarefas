import { useEffect as usarEfeito, useState as usarEstado } from "react";
import { FormularioTarefa } from "./FormularioTarefa";
import { ItemTarefa } from "./ItemTarefa";
import { usarTarefas } from "./usarTarefas";
import "./painel.css";

export function PainelUsuario({ perfil, token, aoExpirarSessao, aoSair }) {
  const { tarefas, carregando, erro, mensagem, salvando, ordenacao, selecionarOrdenacao, atualizarLista, acoes } = usarTarefas(token, aoExpirarSessao);
  const [exclusao, definirExclusao] = usarEstado(null);
  const [restaurada, definirRestaurada] = usarEstado(null);
  const visiveis = tarefas.filter(tarefa => tarefa.id !== exclusao?.id);
  const bloqueado = carregando || salvando;
  const concluidas = visiveis.filter(tarefa => tarefa.concluida).length;
  const pendentes = visiveis.length - concluidas;
  const agora = new Date();
  const hora = agora.getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const primeiroNome = perfil.nome.trim().split(/\s+/)[0];
  const excluir = acoes.excluir;

  usarEfeito(() => {
    if (!exclusao || bloqueado) return;
    const prazo = window.setTimeout(async () => {
      definirExclusao(null);
      await excluir(exclusao.id);
    }, Math.max(0, exclusao.ate - Date.now()));
    return () => window.clearTimeout(prazo);
  }, [exclusao, bloqueado, excluir]);

  async function agendarExclusao(tarefaId, subtarefaId) {
    if (subtarefaId) return excluir(tarefaId, subtarefaId);
    if (exclusao) {
      const excluiu = await excluir(exclusao.id);
      if (!excluiu) return false;
    }
    definirExclusao({ id: tarefaId, ate: Date.now() + 10000 });
    return true;
  }

  const iniciais = perfil.nome.trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join("").toLocaleUpperCase("pt-BR");

  return (
    <main id="painel-usuario" className="painel-tarefas" aria-labelledby="titulo-painel">
      <header className="barra-painel">
        <a className="marca marca-painel" href="/" aria-label="WeekPlan, início">
          <span className="marca-painel-icone" aria-hidden="true">✓</span> WeekPlan
        </a>
        <div className="conta-painel">
          <span className="iniciais-perfil" aria-hidden="true">{iniciais}</span>
          <div className="dados-perfil">
            <span id="nome-usuario">{perfil.nome}</span>
            <span id="email-usuario">{perfil.email}</span>
          </div>
          <button id="botao-sair" className="botao-tarefa" type="button" onClick={aoSair}>Sair da conta</button>
        </div>
      </header>

      <div className="cabecalho-painel">
        <div>
          <p className="data-painel">{agora.toLocaleDateString("pt-BR", { dateStyle: "full" })}</p>
          <h1 id="titulo-painel">Minhas tarefas</h1>
          <p className="saudacao-painel">{saudacao}, {primeiroNome}.</p>
        </div>
        <div className="resumo-com-carimbo"><p className="resumo-painel">{pendentes} {pendentes === 1 ? "pendente" : "pendentes"} · {concluidas} {concluidas === 1 ? "concluída" : "concluídas"}</p><div className="espaco-carimbo">{concluidas > 0 && pendentes === 0 && <span className="carimbo-feito" role="status">Feito!</span>}</div></div>
      </div>

      {mensagem && <p className={`aviso-painel ${mensagem.tipo}`} role={mensagem.tipo === "erro" ? "alert" : "status"}>{mensagem.texto}</p>}

      <div className="colunas-painel">
        <section className="cartao-criacao" aria-labelledby="titulo-nova-tarefa">
          <h2 id="titulo-nova-tarefa">Nova tarefa</h2>
          <FormularioTarefa nome="Nova tarefa" textoBotao="Criar tarefa" bloqueado={bloqueado} aoSalvar={acoes.criarTarefa} />
        </section>

        <section className="area-lista-tarefas" aria-labelledby="titulo-lista-tarefas">
          <div className="barra-lista-tarefas">
            <h2 id="titulo-lista-tarefas">Lista de tarefas</h2>
            <label className="ordenacao-tarefas">
              <span>Ordenar por</span>
              <select value={ordenacao} disabled={salvando} onChange={evento => selecionarOrdenacao(evento.target.value)}>
                <option value="recentes">Mais recentes</option>
                <option value="prioridade">Prioridade</option>
              </select>
            </label>
          </div>

          {salvando && <p className="estado-tarefas" role="status">Salvando alterações…</p>}
          {carregando && visiveis.length === 0 && <p className="estado-tarefas" role="status">Carregando tarefas…</p>}
          {erro && (
            <div className="aviso-painel erro">
              <p role="alert">{erro}</p>
              <button className="botao-tarefa" type="button" disabled={salvando} onClick={atualizarLista}>Tentar novamente</button>
            </div>
          )}
          {!carregando && !erro && visiveis.length === 0 && (
            <div className="lista-vazia">
              <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="12" y="7" width="26" height="34" rx="4" />
                <path d="M8 15h8M8 24h8M8 33h8M20 24l4 4 7-9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <h3>Uma página em branco</h3>
              <p>Comece com uma tarefa pequena.</p>
            </div>
          )}
          {tarefas.length > 0 && (
            <ul className="lista-tarefas" role="list" aria-busy={carregando}>
              {tarefas.map((item, indice) => <ItemTarefa key={item.id} item={item} indice={indice} saindo={exclusao?.id === item.id} retornando={restaurada === item.id} acoes={{ ...acoes, excluir: agendarExclusao }} bloqueado={bloqueado} />)}
            </ul>
          )}
        </section>
      </div>
      {exclusao && (
        <div className="toast-exclusao">
          <span role="status">Tarefa removida da lista.</span>
          <button type="button" className="botao-tarefa" disabled={salvando} onClick={() => { definirRestaurada(exclusao.id); definirExclusao(null); }}>Desfazer</button>
        </div>
      )}
    </main>
  );
}

