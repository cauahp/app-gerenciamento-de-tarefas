export async function pedirJson(caminho, { metodo = "GET", dados, token, sinal } = {}) {
  let resposta;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      signal: sinal,
      headers: {
        Accept: "application/json",
        ...(dados !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: dados === undefined ? undefined : JSON.stringify(dados)
    });
  } catch (erro) {
    if (sinal?.aborted) throw erro;
    throw new Error("Não foi possível conectar à API.");
  }

  if (resposta.status === 204) return;
  const conteudo = await resposta.json().catch(() => null);
  if (resposta.ok && conteudo !== null) return conteudo;

  const erro = new Error(conteudo?.mensagem || "Não foi possível concluir a solicitação.");
  erro.status = resposta.status;
  throw erro;
}
