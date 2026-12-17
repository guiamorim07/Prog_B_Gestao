import axios from "axios";
import type { Variacao } from "../../services/produtos";

export function extrairMensagemErro(err: unknown, padrao: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (typeof data?.mensagem === "string") return data.mensagem;
    if (typeof data?.error?.message === "string") return data.error.message;
    if (typeof data?.message === "string") return data.message;
    if (typeof data?.error === "string") return data.error;
    if (err.response?.status === 400) {
      return "Dados inválidos. Verifique os campos informados.";
    }
    if (err.response?.status === 401) {
      return "Sessão expirada ou não autorizada. Faça login novamente.";
    }
    if (err.response?.status === 404) {
      return "Registro ou rota não encontrada no backend.";
    }
    if (err.response?.status === 409) {
      return "Conflito de dados. Verifique se há registros vinculados ou duplicados.";
    }
    if (err.code === "ECONNABORTED") {
      return "O servidor demorou muito para responder.";
    }
    if (!err.response) {
      return "Não foi possível conectar ao servidor na porta 3000.";
    }
  }
  return padrao;
}

export function formatarData(valor?: string | null): string {
  if (!valor) return "—";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "—";
  return data.toLocaleString("pt-BR");
}

export function extrairIsoData(valor?: string | null): string {
  if (!valor) return "";
  const match = valor.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : "";
}

export function formatarDataSimples(valor?: string | null): string {
  const iso = extrairIsoData(valor);
  if (!iso) return "—";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function obterDataHojeIso(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

export function formatarPreco(valor: number | string): string {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "—";
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatarFaixaPreco(variacoes: Variacao[]): string {
  const precos = variacoes
    .map((v) => Number(v.preco))
    .filter((n) => Number.isFinite(n));

  if (precos.length === 0) return "";
  const min = Math.min(...precos);
  const max = Math.max(...precos);
  if (min === max) return formatarPreco(min);
  return `${formatarPreco(min)} – ${formatarPreco(max)}`;
}

export function agruparPorProduto(lista: Variacao[]): Record<number, Variacao[]> {
  const mapa: Record<number, Variacao[]> = {};
  for (const item of lista) {
    if (!mapa[item.produtoId]) mapa[item.produtoId] = [];
    mapa[item.produtoId].push(item);
  }
  return mapa;
}

export function calcularEstoque(variacoes: Variacao[]): number {
  return variacoes.reduce(
    (soma, item) => soma + (Number(item.quantidadeEstoque) || 0),
    0
  );
}

export function variacaoComEstoqueBaixo(variacao: Variacao): boolean {
  return (
    variacao.estoqueMinimo != null &&
    Number(variacao.quantidadeEstoque) <= Number(variacao.estoqueMinimo)
  );
}

export function contarEstoqueBaixo(variacoes: Variacao[]): number {
  return variacoes.filter(variacaoComEstoqueBaixo).length;
}

function normalizarParteSku(texto: string, maxLen: number): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .toUpperCase()
    .slice(0, maxLen);
}

export function sugerirSku(
  nomeProduto: string,
  cor: string,
  tamanho: string
): string {
  const partes = [
    normalizarParteSku(nomeProduto, 4) || "PROD",
    normalizarParteSku(cor, 3),
    normalizarParteSku(tamanho, 4),
  ].filter(Boolean);

  return partes.join("-");
}
