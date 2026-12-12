import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";




export interface CriarVariacaoDados {
  sku: string;
  tamanho: string;
  cor: string;
  preco: number;
  estoqueMinimo: number;
  quantidadeEstoque: number;
  ativo: boolean;
}

export interface FiltroVariacaoDados {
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


export function criarVariacao(produtoId: number, dados: CriarVariacaoDados) {
  return prisma.variacao.create({ data: { ...dados, produtoId } });
}

export function listarTodasVariacao() {
  return prisma.variacao.findMany();
}

export function listarVariacao(filtros: FiltroVariacaoDados) {
  return prisma.variacao.findMany({ where: filtros });
}

export function atualizarVariacao(id: number, dados: Partial<CriarVariacaoDados>) {
  return prisma.variacao.update({ where: { id }, data: dados });
}

export function deletarVariacao(id: number) {
  return prisma.variacao.delete({ where: { id } });
}