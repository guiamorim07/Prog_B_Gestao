import { api } from "./api";

export interface Variacao {
  id: number;
  produtoId: number;
  sku: string;
  tamanho?: string | null;
  cor?: string | null;
  preco: number | string;
  quantidadeEstoque: number;
  estoqueMinimo?: number | null;
  ativo?: boolean;
}

export interface Produto {
  id: number;
  nome: string;
  descricao?: string | null;
  categoria: string;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
  variacoes?: Variacao[];
}

export interface Paginacao {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface ProdutosResposta {
  itens: Produto[];
  paginacao: Paginacao;
}

export interface ProdutoFiltros {
  pagina?: number;
  limite?: number;
  categoria?: string;
  busca?: string;
  ativo?: boolean;
}

export interface ProdutoCriarPayload {
  nome: string;
  categoria: string;
  descricao?: string | null;
}

export interface ProdutoAtualizarPayload {
  nome?: string;
  categoria?: string;
  descricao?: string | null;
  ativo?: boolean;
}

export async function listarProdutos(
  filtros: ProdutoFiltros = {}
): Promise<ProdutosResposta> {
  const params: Record<string, string | number | boolean> = {
    pagina: filtros.pagina ?? 1,
    limite: filtros.limite ?? 10,
  };

  if (filtros.busca) params.busca = filtros.busca;
  if (filtros.categoria) params.categoria = filtros.categoria;
  if (typeof filtros.ativo === "boolean") params.ativo = filtros.ativo;

  const { data } = await api.get<ProdutosResposta>("/produtos", { params });
  return data;
}

export async function listarTodosProdutos(): Promise<Produto[]> {
  const primeira = await listarProdutos({ pagina: 1, limite: 100 });
  const itens = [...(primeira.itens ?? [])];
  const totalPaginas = primeira.paginacao?.totalPaginas ?? 1;

  for (let pagina = 2; pagina <= totalPaginas; pagina += 1) {
    const proxima = await listarProdutos({ pagina, limite: 100 });
    itens.push(...(proxima.itens ?? []));
  }

  return itens;
}

export async function buscarProduto(id: number): Promise<Produto> {
  const { data } = await api.get<Produto>(`/produtos/${id}`);
  return data;
}

export async function criarProduto(
  payload: ProdutoCriarPayload
): Promise<Produto> {
  const { data } = await api.post<Produto>("/produtos", payload);
  return data;
}

export async function atualizarProduto(
  id: number,
  payload: ProdutoAtualizarPayload
): Promise<Produto> {
  const { data } = await api.patch<Produto>(`/produtos/${id}`, payload);
  return data;
}

export async function removerProduto(id: number): Promise<void> {
  await api.delete(`/produtos/${id}`);
}
