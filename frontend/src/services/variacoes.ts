import { api } from "./api";
import type { Variacao } from "./produtos";

export interface VariacaoFiltros {
  id?: number;
  produtoId?: number;
  sku?: string;
  tamanho?: string;
  cor?: string;
  preco?: number;
  estoqueMinimo?: number;
  quantidadeEstoque?: number;
  ativo?: boolean;
}

export interface VariacaoCriarPayload {
  sku: string;
  tamanho: string;
  cor: string;
  preco: number;
  estoqueMinimo: number;
  quantidadeEstoque: number;
  ativo: boolean;
}

export type VariacaoAtualizarPayload = Partial<VariacaoCriarPayload>;

export async function listarTodasVariacoes(): Promise<Variacao[]> {
  const { data } = await api.get<Variacao[]>("/variacoes/todas");
  return data;
}

export async function listarVariacoes(
  filtros: VariacaoFiltros = {}
): Promise<Variacao[]> {
  const params: Record<string, string | number | boolean> = {};

  if (typeof filtros.id === "number") params.id = filtros.id;
  if (typeof filtros.produtoId === "number") params.produtoId = filtros.produtoId;
  if (filtros.sku?.trim()) params.sku = filtros.sku.trim();
  if (filtros.tamanho?.trim()) params.tamanho = filtros.tamanho.trim();
  if (filtros.cor?.trim()) params.cor = filtros.cor.trim();
  if (typeof filtros.preco === "number") params.preco = filtros.preco;
  if (typeof filtros.estoqueMinimo === "number") {
    params.estoqueMinimo = filtros.estoqueMinimo;
  }
  if (typeof filtros.quantidadeEstoque === "number") {
    params.quantidadeEstoque = filtros.quantidadeEstoque;
  }
  if (typeof filtros.ativo === "boolean") params.ativo = filtros.ativo;

  const { data } = await api.get<Variacao[]>("/variacoes", { params });
  return data;
}

export async function criarVariacao(
  produtoId: number,
  payload: VariacaoCriarPayload
): Promise<Variacao> {
  const { data } = await api.post<Variacao>(
    `/produtos/${produtoId}/variacoes`,
    payload
  );
  return data;
}

export async function atualizarVariacao(
  id: number,
  payload: VariacaoAtualizarPayload
): Promise<Variacao> {
  const { data } = await api.patch<Variacao>(`/variacoes/${id}`, payload);
  return data;
}

export async function removerVariacao(id: number): Promise<void> {
  await api.delete(`/variacoes/${id}`);
}
