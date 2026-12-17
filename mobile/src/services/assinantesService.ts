import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { Assinante } from "../types/api";

export interface CriarAssinantePayload {
  nome: string;
  email?: string | null;
  telefone?: string | null;
  dataInicio: string;
  dataFim?: string | null;
}

export async function listarAssinantes(nome?: string): Promise<Assinante[]> {
  const busca = nome?.trim();
  if (busca) {
    const response = await api.get<Assinante[]>(ENDPOINTS.assinantes.base, {
      params: { nome: busca },
    });
    return response.data;
  }

  const response = await api.get<Assinante[]>(ENDPOINTS.assinantes.todos);
  return response.data;
}

export async function criarAssinante(payload: CriarAssinantePayload): Promise<Assinante> {
  const response = await api.post<Assinante>(ENDPOINTS.assinantes.base, payload);
  return response.data;
}

export async function deletarAssinante(id: number): Promise<void> {
  await api.delete(ENDPOINTS.assinantes.porId(id));
}
