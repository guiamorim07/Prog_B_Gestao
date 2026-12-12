import * as repository from "./variacao.repository.js";
import * as produtosRepository from "../Produtos/produtos.repository.js";
import { AppError } from "../../errors/AppError.js";
import type { CriarVariacaoDados } from "./variacao.repository.js";

export async function criarVariacao(produtoId: number, dados: CriarVariacaoDados) {
  const produto = await produtosRepository.buscarPorId(produtoId);
  if (!produto) {
    throw new AppError("produto não encontrado", 404);
  }

  const variacoesComSku = await repository.listarVariacao({ sku: dados.sku });
  if (variacoesComSku.length > 0) {
    throw new AppError("sku já está em uso", 409);
  }

  return repository.criarVariacao(produtoId, dados);
}



