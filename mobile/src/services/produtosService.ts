import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { Produto, ProdutosPaginados, Variacao } from "../types/api";

export interface ListarProdutosParams {
  pagina?: number;
  limite?: number;
  categoria?: string;
  busca?: string;
  ativo?: boolean;
}

export interface SalvarProdutoPayload {
  nome: string;
  categoria: string;
  descricao?: string | null;
  ativo?: boolean;
}

export interface SalvarVariacaoPayload {
  sku: string;
  tamanho: string;
  cor: string;
  preco: number;
  estoqueMinimo: number;
  quantidadeEstoque: number;
  ativo: boolean;
}

export async function listarProdutos(params: ListarProdutosParams = {}) {
  const query: Record<string, string | number> = {
    pagina: params.pagina ?? 1,
    limite: params.limite ?? 20,
  };
  if (params.categoria?.trim()) query.categoria = params.categoria.trim();
  if (params.busca?.trim()) query.busca = params.busca.trim();
  if (params.ativo !== undefined) query.ativo = String(params.ativo);

  const response = await api.get<ProdutosPaginados>(ENDPOINTS.produtos.base, { params: query });
  return response.data;
}

export async function buscarProdutoPorId(id: number) {
  const response = await api.get<Produto>(ENDPOINTS.produtos.porId(id));
  return response.data;
}

export async function criarProduto(payload: {
  nome: string;
  categoria: string;
  descricao?: string | null;
}) {
  const response = await api.post<Produto>(ENDPOINTS.produtos.base, payload);
  return response.data;
}

export async function atualizarProduto(id: number, payload: Partial<SalvarProdutoPayload>) {
  const response = await api.patch<Produto>(ENDPOINTS.produtos.porId(id), payload);
  return response.data;
}

export async function deletarProduto(id: number) {
  await api.delete(ENDPOINTS.produtos.porId(id));
}

export async function listarTodasVariacoes() {
  const response = await api.get<Variacao[]>(ENDPOINTS.variacoes.todas);
  return response.data;
}

export async function listarVariacoesPorProduto(produtoId: number) {
  const response = await api.get<Variacao[]>(ENDPOINTS.variacoes.filtrar, {
    params: { produtoId },
  });
  return response.data;
}

export async function criarVariacao(produtoId: number, payload: SalvarVariacaoPayload) {
  const response = await api.post<Variacao>(
    ENDPOINTS.variacoes.criarPorProduto(produtoId),
    payload
  );
  return response.data;
}

export async function atualizarVariacao(id: number, payload: Partial<SalvarVariacaoPayload>) {
  const response = await api.patch<Variacao>(ENDPOINTS.variacoes.porId(id), payload);
  return response.data;
}

export async function deletarVariacao(id: number) {
  await api.delete(ENDPOINTS.variacoes.porId(id));
}
