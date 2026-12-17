import { api } from "./api";

export interface Assinante {
  id: number;
  nome: string;
  email?: string | null;
  telefone?: string | null;
  dataInicio: string;
  dataFim?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AssinanteFiltros {
  nome?: string;
  email?: string;
  telefone?: string;
}

export interface AssinanteCriarPayload {
  nome: string;
  email?: string | null;
  telefone?: string | null;
  dataInicio: string;
  dataFim?: string | null;
}

export async function listarTodosAssinantes(): Promise<Assinante[]> {
  const { data } = await api.get<Assinante[]>("/assinantes/todos");
  return data;
}

export async function listarAssinantes(
  filtros: AssinanteFiltros = {}
): Promise<Assinante[]> {
  const params: Record<string, string> = {};
  if (filtros.nome?.trim()) params.nome = filtros.nome.trim();
  if (filtros.email?.trim()) params.email = filtros.email.trim();
  if (filtros.telefone?.trim()) params.telefone = filtros.telefone.trim();

  const { data } = await api.get<Assinante[]>("/assinantes", { params });
  return data;
}

export async function criarAssinante(
  payload: AssinanteCriarPayload
): Promise<Assinante> {
  const { data } = await api.post<Assinante>("/assinantes", payload);
  return data;
}

export async function removerAssinante(id: number): Promise<void> {
  await api.delete(`/assinantes/${id}`);
}
