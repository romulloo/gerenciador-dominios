const URL_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const CHAVE_TOKEN = "gd_token";

export function salvarToken(token) {
  sessionStorage.setItem(CHAVE_TOKEN, token);
}

export function obterToken() {
  if (typeof window == "undefined") return null;
  return sessionStorage.getItem(CHAVE_TOKEN);
}

export function limparToken(){
    sessionStorage.removeItem(CHAVE_TOKEN);
}

export async function requisicaoApi(caminho, opcoes = {}) {
  const { metodo = "GET", corpo = null, autenticado = false } = opcoes;
  const cabecalhos = { "Content-Type": "application/json" };

  if (autenticado) {
    const token = obterToken();
    if (!token) {
      throw new Error("Sessão não encontrada. Faça login novamente.");
    }
    cabecalhos.Authorization = `Bearer ${token}`;
  }


const resposta = await fetch(`${URL_API}${caminho}`, {
  method: metodo,
  headers: cabecalhos,
  body: corpo ? JSON.stringify(corpo) : undefined,
});

if (resposta.status === 204) {
  return null;
}

const dados = await resposta.json().catch(() => ({}));

if (!resposta.ok) {
  const mensagem =
    typeof dados.detail == "string"
      ? dados.detail
      : "Erro ao processar a solicitação.";
  const erro = new Error(mensagem);
  erro.status = resposta.status;
  throw erro;
}
return dados;
}
