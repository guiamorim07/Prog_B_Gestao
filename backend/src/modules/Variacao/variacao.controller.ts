import type { Request, Response } from "express";
import * as service from "./variacao.repository.js";
import * as repository from "./variacao.repository.js";
import { AppError } from "../../errors/AppError.js";
import type { CriarVariacaoDados, FiltroVariacaoDados } from "./variacao.repository.js";

function lerInteiro(valor: unknown): number | undefined | null {
  if (valor === undefined) return undefined;
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : null;
}

function lerNumero(valor: unknown): number | undefined | null {
  if (valor === undefined) return undefined;
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function lerTexto(valor: unknown): string | undefined | null {
  if (valor === undefined) return undefined;
  if (typeof valor !== "string" || valor === "") return null;
  return valor;
}

function lerBooleano(valor: unknown): boolean | undefined | null {
  if (valor === undefined) return undefined;
  if (valor === "true") return true;
  if (valor === "false") return false;
  return null;
}

function lerFiltros(query: Request["query"]): FiltroVariacaoDados | null {
  const filtros: FiltroVariacaoDados = {};

  const id = lerInteiro(query.id);
  if (id === null) return null;
  if (id !== undefined) filtros.id = id;

  const produtoId = lerInteiro(query.produtoId);
  if (produtoId === null) return null;
  if (produtoId !== undefined) filtros.produtoId = produtoId;

  const sku = lerTexto(query.sku);
  if (sku === null) return null;
  if (sku !== undefined) filtros.sku = sku;

  const tamanho = lerTexto(query.tamanho);
  if (tamanho === null) return null;
  if (tamanho !== undefined) filtros.tamanho = tamanho;

  const cor = lerTexto(query.cor);
  if (cor === null) return null;
  if (cor !== undefined) filtros.cor = cor;

  const preco = lerNumero(query.preco);
  if (preco === null) return null;
  if (preco !== undefined) filtros.preco = preco;

  const estoqueMinimo = lerInteiro(query.estoqueMinimo);
  if (estoqueMinimo === null) return null;
  if (estoqueMinimo !== undefined) filtros.estoqueMinimo = estoqueMinimo;

  const quantidadeEstoque = lerInteiro(query.quantidadeEstoque);
  if (quantidadeEstoque === null) return null;
  if (quantidadeEstoque !== undefined) filtros.quantidadeEstoque = quantidadeEstoque;

  const ativo = lerBooleano(query.ativo);
  if (ativo === null) return null;
  if (ativo !== undefined) filtros.ativo = ativo;

  return filtros;
}

function lerDadosCriacao(corpo: unknown): CriarVariacaoDados | null {
  if (typeof corpo !== "object" || corpo === null) return null;
  const { sku, tamanho, cor, preco, estoqueMinimo, quantidadeEstoque, ativo } =
    corpo as Record<string, unknown>;

  if (typeof sku !== "string" || sku === "") return null;
  if (typeof tamanho !== "string" || tamanho === "") return null;
  if (typeof cor !== "string" || cor === "") return null;
  if (typeof preco !== "number" || !Number.isFinite(preco)) return null;
  if (typeof estoqueMinimo !== "number" || !Number.isInteger(estoqueMinimo)) return null;
  if (typeof quantidadeEstoque !== "number" || !Number.isInteger(quantidadeEstoque)) return null;
  if (typeof ativo !== "boolean") return null;

  return { sku, tamanho, cor, preco, estoqueMinimo, quantidadeEstoque, ativo };
}

function lerDadosAtualizacao(corpo: unknown): Partial<CriarVariacaoDados> | null {
  if (typeof corpo !== "object" || corpo === null) return null;
  const { sku, tamanho, cor, preco, estoqueMinimo, quantidadeEstoque, ativo } =
    corpo as Record<string, unknown>;
  const dados: Partial<CriarVariacaoDados> = {};

  if (sku !== undefined) {
    if (typeof sku !== "string" || sku === "") return null;
    dados.sku = sku;
  }
  if (tamanho !== undefined) {
    if (typeof tamanho !== "string" || tamanho === "") return null;
    dados.tamanho = tamanho;
  }
  if (cor !== undefined) {
    if (typeof cor !== "string" || cor === "") return null;
    dados.cor = cor;
  }
  if (preco !== undefined) {
    if (typeof preco !== "number" || !Number.isFinite(preco)) return null;
    dados.preco = preco;
  }
  if (estoqueMinimo !== undefined) {
    if (typeof estoqueMinimo !== "number" || !Number.isInteger(estoqueMinimo)) return null;
    dados.estoqueMinimo = estoqueMinimo;
  }
  if (quantidadeEstoque !== undefined) {
    if (typeof quantidadeEstoque !== "number" || !Number.isInteger(quantidadeEstoque)) return null;
    dados.quantidadeEstoque = quantidadeEstoque;
  }
  if (ativo !== undefined) {
    if (typeof ativo !== "boolean") return null;
    dados.ativo = ativo;
  }

  if (Object.keys(dados).length === 0) return null;
  return dados;
}

function codigoPrisma(erro: unknown): string | undefined {
  if (typeof erro === "object" && erro !== null && "code" in erro) {
    const codigo = (erro as { code: unknown }).code;
    return typeof codigo === "string" ? codigo : undefined;
  }
  return undefined;
}

function tratarErro(erro: unknown, res: Response) {
  if (erro instanceof AppError) {
    return res.status(erro.statusCode).json({ mensagem: erro.message });
  }

  const codigo = codigoPrisma(erro);
  if (codigo === "P2025") {
    return res.status(404).json({ mensagem: "variação não encontrada" });
  }
  if (codigo === "P2002") {
    return res.status(409).json({ mensagem: "sku já está em uso" });
  }

  throw erro;
}

export async function criarVariacao(req: Request, res: Response) {
  const produtoId = Number(req.params.produtoId);
  if (!Number.isInteger(produtoId)) {
    return res.status(400).json({ mensagem: "O ID do produto deve ser um número inteiro." });
  }

  const dados = lerDadosCriacao(req.body);
  if (!dados) {
    return res.status(400).json({
      mensagem:
        "sku, tamanho, cor, preco, estoqueMinimo, quantidadeEstoque e ativo são obrigatórios e devem ter o tipo correto",
    });
  }

  try {
    const variacao = await service.criarVariacao(produtoId, dados);
    return res.status(201).json(variacao);
  } catch (erro) {
    return tratarErro(erro, res);
  }
}

export async function listarTodasVariacao(req: Request, res: Response) {
  const variacoes = await repository.listarTodasVariacao();
  return res.status(200).json(variacoes);
}

export async function listarVariacao(req: Request, res: Response) {
  const filtros = lerFiltros(req.query);
  if (!filtros) {
    return res.status(400).json({ mensagem: "um ou mais filtros têm valor inválido" });
  }

  const variacoes = await repository.listarVariacao(filtros);
  return res.status(200).json(variacoes);
}

export async function atualizarVariacao(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: "O ID da variação deve ser um número inteiro." });
  }

  const dados = lerDadosAtualizacao(req.body);
  if (!dados) {
    return res.status(400).json({
      mensagem: "envie ao menos um campo válido para atualizar",
    });
  }

  try {
    const variacao = await repository.atualizarVariacao(id, dados);
    return res.status(200).json(variacao);
  } catch (erro) {
    return tratarErro(erro, res);
  }
}

export async function deletarVariacao(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: "O ID da variação deve ser um número inteiro." });
  }

  try {
    await repository.deletarVariacao(id);
    return res.status(204).send();
  } catch (erro) {
    return tratarErro(erro, res);
  }
}
