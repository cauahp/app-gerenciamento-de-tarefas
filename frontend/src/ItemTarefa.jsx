import { useId as usarId, useState as usarEstado } from "react";
import { FormularioTarefa } from "./FormularioTarefa";
import { rotulosPrioridade } from "./prioridades";

export function ItemTarefa({ item, tarefaId = item.id, nivel = 0, acoes, bloqueado, indice = 8, saindo = false, retornando = false }) {
  const [modo, definirModo] = usarEstado(null);
  const [expandida, definirExpandida] = usarEstado(false);
  const idArvore = usarId();
  const subtarefaId = nivel === 0 ? undefined : item.id;
  const filhos = item.subtarefas;
  const progresso = contarSubtarefas(filhos);

  function alternarModo(novoModo) {
    definirModo(modo === novoModo ? null : novoModo);
  }

  async function fecharAoSalvar(operacao) {
    const salvou = await operacao;
    if (salvou) definirModo(null);
    return salvou;
  }

  return (
    <li inert={saindo} className={[nivel === 0 ? "tarefa-principal" : "tarefa-filha", indice < 8 && "entrada-tarefa", saindo && "saida-tarefa", retornando && "retorno-tarefa"].filter(Boolean).join(" ")} style={{ "--indice": indice }}>
      <article className={item.concluida ? "item-tarefa tarefa-concluida" : "item-tarefa"} aria-label={item.titulo}>
        <div className="linha-tarefa">
          <label className="conclusao-tarefa">
            <span className="controle-check"><input type="checkbox" checked={item.concluida} disabled={bloqueado}
              aria-label={`${item.concluida ? "Reabrir" : "Concluir"} ${item.titulo}`}
              onChange={evento => acoes.alterar(tarefaId, subtarefaId, { concluida: evento.target.checked })} />
            <svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m5 12 4 4L19 7" /></svg></span>
            <span className={item.concluida ? "titulo-tarefa titulo-tarefa-concluida" : "titulo-tarefa"}>{item.titulo}</span>
          </label>
          <span className={`prioridade-tarefa prioridade-${item.prioridade}`}>
            <span className="prioridade-ponto" aria-hidden="true" />
            <span className="somente-leitores">Prioridade </span>{rotulosPrioridade[item.prioridade]}
          </span>
        </div>

        <div className="acoes-item-tarefa">
          <button type="button" aria-label={`Editar ${item.titulo}`} aria-expanded={modo === "editar"}
            onClick={() => alternarModo("editar")} disabled={bloqueado}>Editar</button>
          {nivel < 10 && (
            <button type="button" aria-label={`Adicionar subtarefa a ${item.titulo}`} aria-expanded={modo === "adicionar"}
              onClick={() => alternarModo("adicionar")} disabled={bloqueado}>Adicionar subtarefa</button>
          )}
          <button type="button" className="acao-excluir" aria-label={`Excluir ${item.titulo}`} aria-expanded={modo === "excluir"}
            onClick={() => alternarModo("excluir")} disabled={bloqueado}>Excluir</button>
        </div>

        {modo === "editar" && (
          <FormularioTarefa nome="Editar tarefa" item={item} textoBotao="Salvar alterações" bloqueado={bloqueado}
            aoCancelar={() => definirModo(null)} aoSalvar={dados => fecharAoSalvar(acoes.alterar(tarefaId, subtarefaId, dados))} />
        )}
        {modo === "adicionar" && (
          <FormularioTarefa nome="Nova subtarefa" textoBotao="Criar subtarefa" bloqueado={bloqueado}
            aoCancelar={() => definirModo(null)} aoSalvar={dados => fecharAoSalvar(acoes.criarSubtarefa(tarefaId, subtarefaId, dados))} />
        )}
        {modo === "excluir" && (
          <div className="confirmacao-tarefa" role="group" aria-label="Confirmar exclusão">
            <p>Excluir <strong>{item.titulo}</strong>{filhos.length > 0 ? " e suas subtarefas?" : "?"}</p>
            <div className="acoes-formulario-tarefa">
              <button className="botao-tarefa botao-tarefa-perigo" type="button" disabled={bloqueado}
                onClick={() => fecharAoSalvar(acoes.excluir(tarefaId, subtarefaId))}>Confirmar exclusão</button>
              <button className="botao-tarefa" type="button" onClick={() => definirModo(null)}>Cancelar exclusão</button>
            </div>
          </div>
        )}
      </article>

      {filhos.length > 0 && (
        <div className="arvore-tarefa" data-expandida={expandida}>
          <button type="button" className="alternar-arvore" aria-expanded={expandida} aria-controls={idArvore}
            onClick={() => definirExpandida(!expandida)}>
            <span className="seta-arvore" aria-hidden="true">›</span>
            Subtarefas · {progresso.concluidas}/{progresso.total} concluídas
          </button>
          <div className="trilho-subtarefas" role="progressbar" aria-label={'Progresso das subtarefas de ' + item.titulo}
            aria-valuenow={progresso.concluidas} aria-valuemax={progresso.total}>
            <span style={{ transform: 'scaleX(' + progresso.concluidas / progresso.total + ')' }} />
          </div>
          <div className="expansao-arvore" id={idArvore} inert={!expandida}><div>
          <ul className="lista-subtarefas" role="list" aria-label={`Subtarefas de ${item.titulo}`}>
          {filhos.map(filho => (
            <ItemTarefa key={filho.id} item={filho} tarefaId={tarefaId} nivel={nivel + 1} acoes={acoes} bloqueado={bloqueado} />
          ))}
          </ul>
        </div></div></div>
      )}
    </li>
  );
}

function contarSubtarefas(filhos) {
  let total = filhos.length;
  let concluidas = 0;
  for (const filho of filhos) {
    const descendentes = contarSubtarefas(filho.subtarefas);
    total += descendentes.total;
    concluidas += Number(filho.concluida) + descendentes.concluidas;
  }
  return { total, concluidas };
}