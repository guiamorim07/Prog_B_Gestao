import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  api,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from "../services/api";
import { ENDPOINTS } from "../services/endpoints";
import type { LoginResponse, Usuario } from "../types/api";

interface AuthContextData {
  usuario: Usuario | null;
  token: string | null;
  carregandoSessao: boolean;
  signIn: (email: string, senha: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({
  usuario: null,
  token: null,
  carregandoSessao: true,
  signIn: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);

  const signOut = useCallback(async () => {
    await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      signOut().catch(() => {});
    });
    return () => registerUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    async function restaurarSessao() {
      try {
        const [[, savedToken], [, savedUser]] = await AsyncStorage.multiGet([
          TOKEN_STORAGE_KEY,
          USER_STORAGE_KEY,
        ]);

        if (savedToken && savedUser) {
          setToken(savedToken);
          setUsuario(JSON.parse(savedUser) as Usuario);
        }
      } catch {
        await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
      } finally {
        setCarregandoSessao(false);
      }
    }

    restaurarSessao();
  }, []);

  const signIn = useCallback(async (email: string, senha: string) => {
    const response = await api.post<LoginResponse>(ENDPOINTS.auth.login, {
      email: email.trim().toLowerCase(),
      senha,
    });

    const { token: novoToken, usuario: novoUsuario } = response.data;
    await AsyncStorage.multiSet([
      [TOKEN_STORAGE_KEY, novoToken],
      [USER_STORAGE_KEY, JSON.stringify(novoUsuario)],
    ]);

    setToken(novoToken);
    setUsuario(novoUsuario);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        carregandoSessao,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
