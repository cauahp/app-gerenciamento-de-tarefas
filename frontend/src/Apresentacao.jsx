import "./assinatura.css";

const subtarefas = ["Organizar as ideias", "Revisar os slides", "Ensaiar a apresentação"];

export function Apresentacao() {
  const dataPorExtenso = new Date().toLocaleDateString("pt-BR", {
    day: "numeric", month: "long", year: "numeric"
  });
  return (
    <section className="apresentacao" aria-labelledby="titulo-apresentacao">
      <div className="assinatura-weekplan">
        <div className="assinatura-marca" role="img" aria-label="WeekPlan">
          <svg className="assinatura-check" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="17" />
            <path d="m12 20 5 5 11-11" />
          </svg>
          <svg className="assinatura-nome" width="218" height="76" viewBox="0 0 218 76"
            aria-hidden="true" focusable="false">
            <text className="assinatura-contorno" x="4" y="51" textLength="204" lengthAdjust="spacingAndGlyphs">Week<tspan>Plan</tspan></text>
            <text className="assinatura-tinta" x="4" y="51" textLength="204" lengthAdjust="spacingAndGlyphs">Week<tspan>Plan</tspan></text>
            <path className="assinatura-sublinhado" pathLength="1" d="M6 65Q70 56 135 63t73-2" />
          </svg>
        </div>
        <p className="assinatura-apoio">Seu planejador semanal</p>
      </div>

      <div className="apresentacao-conteudo">
        <h1 id="titulo-apresentacao">
          <span>Um passo de cada vez.</span>
          <span>Sua semana <span className="trecho-sublinhado">no lugar.
            <svg viewBox="0 0 160 13" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="1" d="M2 9Q70 0 158 6M62 11q48-5 86-2" />
            </svg>
          </span></span>
        </h1>

        <div className="amostra-tarefas" aria-hidden="true">
          <div className="amostra-cabecalho">
            <span>Hoje</span>
            <span className="amostra-data">{dataPorExtenso}</span>
          </div>
          <p className="amostra-tarefa">Preparar a apresentação</p>
          <div className="amostra-progresso"><span /></div>
          <ul className="amostra-subtarefas">
            {subtarefas.map((titulo, indice) => (
              <li key={titulo} style={{ "--indice": indice }}>
                <span className="amostra-check">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path d="m4 8 2.5 2.5L12 5" stroke="currentColor" strokeWidth="1.5"
                      strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="amostra-nome">{titulo}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="apresentacao-texto">Entre para continuar de onde parou ou crie sua conta para começar com calma.</p>
      </div>
    </section>
  );
}



