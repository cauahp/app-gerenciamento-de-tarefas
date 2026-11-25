import { useId as usarId } from "react";
import { rotulosPrioridade } from "./prioridades";

export function FormularioTarefa({ nome, item, textoBotao, bloqueado, aoSalvar, aoCancelar }) {
  const id = usarId();

  async function enviar(evento) {
    evento.preventDefault();
    if (bloqueado) return;
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const dados = { titulo: campos.get("titulo").trim(), prioridade: campos.get("prioridade") };
    if (await aoSalvar(dados)) formulario.reset();
  }

  return (
    <form className="formulario-tarefa" aria-label={nome} method="post" onSubmit={enviar}>
      <div className="campo-tarefa">
        <label htmlFor={`${id}-titulo`}>Título</label>
        <input id={`${id}-titulo`} name="titulo" defaultValue={item?.titulo ?? ""} required maxLength={160}
          pattern={".*\\S.*"} placeholder="O que você precisa fazer?" disabled={bloqueado} />
      </div>
      <div className="campo-tarefa">
        <label htmlFor={`${id}-prioridade`}>Prioridade</label>
        <select id={`${id}-prioridade`} name="prioridade" defaultValue={item?.prioridade ?? "media"} disabled={bloqueado}>
          {Object.entries(rotulosPrioridade).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
        </select>
      </div>
      <div className="acoes-formulario-tarefa">
        <button className="botao-tarefa botao-tarefa-primario" type="submit" disabled={bloqueado}>{textoBotao}</button>
        {aoCancelar && <button className="botao-tarefa" type="button" onClick={aoCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}
