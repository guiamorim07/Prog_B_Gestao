import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * IP local do PC na rede Wi-Fi para o Expo Go no celular conseguir falar com o back-end.
 * Observação: no celular físico, "localhost" aponta para o próprio celular, não para o PC.
 * Se mudar de rede (ex.: na faculdade no dia da apresentação), você pode alterar pela tela do app.
 */
export const DEFAULT_API_BASE_URL = "http://192.168.0.9:3000";

const API_URL_STORAGE_KEY = "@ProgBGestao:apiBaseUrl";

export async function getApiBaseUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    return saved?.trim() || DEFAULT_API_BASE_URL;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = url.trim().replace(/\/+$/, "") || DEFAULT_API_BASE_URL;
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized);
  return normalized;
}

/**
 * Mapa centralizado de rotas do back-end.
 * Mantemos todas as URLs aqui para facilitar manutenção caso alguma rota do servidor mude.
 */
export const ENDPOINTS = {
  health: "/health",
  auth: {
    login: "/login",
  },
  produtos: {
    base: "/produtos",
    porId: (id: number) => `/produtos/${id}`,
  },
  variacoes: {
    // Montado em app.use("/variacao", variacoesRouter)
    todas: "/variacao/variacoes/todas",
    filtrar: "/variacao/variacoes",
    criarPorProduto: (produtoId: number) => `/variacao/produtos/${produtoId}/variacoes`,
    porId: (id: number) => `/variacao/variacoes/${id}`,
  },
  assinantes: {
    // Montado em app.use("/assinantes", assinantesRouter) com prefixo interno /assinantes
    todos: "/assinantes/assinantes/todos",
    base: "/assinantes/assinantes",
    porId: (id: number) => `/assinantes/assinantes/${id}`,
  },
  contas: {
    base: "/contas",
    desativar: (id: number) => `/contas/${id}/desativar`,
    porId: (id: number) => `/contas/${id}`,
  },
} as const;
