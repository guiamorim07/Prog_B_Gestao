export interface Usuario {
  id: number;
  nome: string;
  email: string;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}

export interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  categoria: string;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Paginacao {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface ProdutosPaginados {
  itens: Produto[];
  paginacao: Paginacao;
}

export interface Variacao {
  id: number;
  produtoId: number;
  sku: string;
  tamanho: string;
  cor: string;
  preco: string | number;
  quantidadeEstoque: number;
  estoqueMinimo: number;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Assinante {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  dataInicio: string;
  dataFim: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Conta {
  id: number;
  descricao: string;
  valor: string | number;
  ativo: boolean;
  dataVencimento: string;
  dataPagamento: string | null;
  criadoEm: string;
  atualizadoEm: string;
}
