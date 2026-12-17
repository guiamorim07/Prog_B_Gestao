import AsyncStorage from "@react-native-async-storage/async-storage";
import { create, isAxiosError } from "axios";
import { DEFAULT_API_BASE_URL, getApiBaseUrl } from "./endpoints";

export const TOKEN_STORAGE_KEY = "@ProgBGestao:token";
export const USER_STORAGE_KEY = "@ProgBGestao:user";

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export const api = create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Antes de cada requisição, aplica a URL salva e injeta o token JWT (se existir).
api.interceptors.request.use(async (config) => {
  const baseUrl = await getApiBaseUrl();
  config.baseURL = baseUrl;

  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Se o token expirar (401 em rotas protegidas), encerra a sessão automaticamente.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? "";
      if (!requestUrl.includes("/login")) {
        unauthorizedHandler?.();
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Normaliza os 3 formatos de resposta de erro presentes no back-end:
 * 1) { error: { code, message } }  (AppError / auth / usuarios / variacao)
 * 2) { error: "mensagem" }         (Produtos)
 * 3) { mensagem: "mensagem" }      (Contas)
 */
export function extrairMensagemErro(err: unknown, fallback = "Erro ao comunicar com o servidor."): string {
  if (!isAxiosError(err)) {
    return fallback;
  }

  if (err.code === "ECONNABORTED") {
    return "Tempo limite esgotado. Verifique se o back-end está rodando e na mesma rede Wi-Fi.";
  }

  if (!err.response) {
    return "Não foi possível conectar ao back-end. Confira o IP, a porta 3000 e o firewall do Windows.";
  }

  const data = err.response.data as
    | { error?: string | { message?: string }; mensagem?: string; message?: string }
    | undefined;

  if (typeof data?.error === "string") return data.error;
  if (typeof data?.error === "object" && data.error?.message) return data.error.message;
  if (typeof data?.mensagem === "string") return data.mensagem;
  if (typeof data?.message === "string") return data.message;

  return fallback;
}
