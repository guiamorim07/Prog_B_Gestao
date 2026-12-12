import type { Request, Response } from "express";


import {
  AdicionarAssinanteDados,
  deletarAssinanteDados,
  filtroAssinanteDados,
  criarAssinante as criarAssinanteRepo,
  listarTodosAssinantes as listarTodosAssinantesRepo,
  listarAssinantes as listarAssinantesRepo,
  deletarAssinante as deletarAssinanteRepo,
} from './assinantes.repository.js';

export async function criarAssinante(req: Request, res: Response) {
  try {
    const dados: AdicionarAssinanteDados = {
      nome: req.body.nome,
      email: req.body.email ?? null,
      telefone: req.body.telefone ?? null,
      dataInicio: new Date(req.body.dataInicio),
      dataFim: req.body.dataFim ? new Date(req.body.dataFim) : null,
    };

    const assinante = await criarAssinanteRepo(dados);
    return res.status(201).json(assinante);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao criar assinante.' });
  }
}

export async function listarTodosAssinantes(req: Request, res: Response) {
  try {
    const assinantes = await listarTodosAssinantesRepo();
    return res.status(200).json(assinantes);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao listar assinantes.' });
  }
}


  
export async function deletarAssinante(req: Request, res: Response) {
  try {
    const dados: deletarAssinanteDados = {
      id: Number(req.params.id),
    };

    const assinante = await deletarAssinanteRepo(dados.id);
    return res.status(200).json(assinante);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao deletar assinante.' });
  }
}



export async function listarAssinantes(req: Request, res: Response) {
  try {
    const filtros: filtroAssinanteDados = {
      id: typeof req.query.id === 'string' && req.query.id !== '' ? Number(req.query.id) : undefined,
      nome: typeof req.query.nome === 'string' ? req.query.nome : undefined,
      email: typeof req.query.email === 'string' ? req.query.email : undefined,
      telefone: typeof req.query.telefone === 'string' ? req.query.telefone : undefined,
      datainicio: typeof req.query.datainicio === 'string' ? req.query.datainicio : undefined,
      datafim: typeof req.query.datafim === 'string' ? req.query.datafim : undefined,
    };

    const assinantes = await listarAssinantesRepo(filtros);
    return res.status(200).json(assinantes);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao buscar assinantes.' });
  }
}

