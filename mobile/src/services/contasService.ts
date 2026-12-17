import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { Conta } from "../types/api";

export interface CriarContaPayload {
  descricao: string;
  valor: number;
  ativo: boolean;
  dataVencimento: string;
  dataPagamento?: string;
}

export async function listarContas(descricao?: string): Promise<Conta[]> {
  const params: Record<string, string> = {};
  if (descricao?.trim()) {
    params.descricao = descricao.trim();
  }
  const response = await api.get<Conta[]>(ENDPOINTS.contas.base, { params });
  return response.data;
}

export async function criarConta(payload: CriarContaPayload): Promise<Conta> {
  const response = await api.post<Conta>(ENDPOINTS.contas.base, payload);
  return response.data;
}

export async function desativarConta(id: number): Promise<Conta> {
  const response = await api.patch<Conta>(ENDPOINTS.contas.desativar(id));
  return response.data;
}

export async function deletarConta(id: number): Promise<void> {
  await api.delete(ENDPOINTS.contas.porId(id));
}
