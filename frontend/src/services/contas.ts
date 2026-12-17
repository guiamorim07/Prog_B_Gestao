import { api } from "./api";

export interface Conta {
  id: number;
  descricao: string;
  valor: number | string;
  ativo: boolean;
  dataVencimento: string;
  dataPagamento?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ContaFiltros {
  descricao?: string;
  /** No backend GET /contas, filtra contas em aberto (`true`: sem pagamento) ou pagas (`false`: com pagamento). */
  ativo?: boolean;
  dataVencimento?: string;
  dataPagamento?: string;
}

export interface ContaCriarPayload {
  descricao: string;
  valor: number;
  ativo: boolean;
  dataVencimento: string;
  dataPagamento?: string;
}

export async function listarContas(
  filtros: ContaFiltros = {}
): Promise<Conta[]> {
  const params: Record<string, string | boolean> = {};
  if (filtros.descricao?.trim()) params.descricao = filtros.descricao.trim();
  if (typeof filtros.ativo === "boolean") params.ativo = filtros.ativo;
  if (filtros.dataVencimento) params.dataVencimento = filtros.dataVencimento;
  if (filtros.dataPagamento) params.dataPagamento = filtros.dataPagamento;

  const { data } = await api.get<Conta[]>("/contas", { params });
  return data;
}

export async function criarConta(payload: ContaCriarPayload): Promise<Conta> {
  const { data } = await api.post<Conta>("/contas", payload);
  return data;
}

export async function desativarConta(id: number): Promise<Conta> {
  const { data } = await api.patch<Conta>(`/contas/${id}/desativar`);
  return data;
}

export async function removerConta(id: number): Promise<void> {
  await api.delete(`/contas/${id}`);
}
