import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { api } from "../services/api";
import "./Login.css";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [modoEscuro, setModoEscuro] = useState(
    () => localStorage.getItem("@ProgBGestao:tema") === "dark"
  );

  function alternarTema() {
    setModoEscuro((prev) => {
      const proximo = !prev;
      localStorage.setItem("@ProgBGestao:tema", proximo ? "dark" : "light");
      return proximo;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      const response = await api.post("/login", { email, senha });
      const token = response.data.token ?? response.data.accessToken;

      if (token) {
        localStorage.setItem("@ProgBGestao:token", token);
      }

      navigate("/dashboard");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const mensagemApi =
          err.response?.data?.error?.message ?? err.response?.data?.message;

        if (err.code === "ECONNABORTED") {
          setErro("O servidor demorou muito para responder. Verifique a rota /login no backend.");
        } else if (mensagemApi) {
          setErro(mensagemApi);
        } else if (!err.response) {
          setErro("Não foi possível conectar ao servidor na porta 3000.");
        } else {
          setErro("Credenciais inválidas. Verifique e-mail e senha.");
        }
      } else {
        setErro("Erro inesperado ao iniciar sessão.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className={`login-page ${modoEscuro ? "dark" : ""}`}>
      <header className="login-topbar">
        <div className="topbar-left" />
        <h1 className="topbar-title">SISTEMA DE GESTÃO</h1>
        <div className="topbar-right">
          <button
            type="button"
            className="btn-theme"
            onClick={alternarTema}
          >
            {modoEscuro ? "☀ Modo claro" : "☾ Modo escuro"}
          </button>
        </div>
      </header>

      <main className="login-content">
        <form className="login-box" onSubmit={handleSubmit}>
          <div className="login-header">
            <h2>Acessar o Sistema</h2>
            <p>Informe suas credenciais para continuar</p>
          </div>

          {erro && <div className="login-alert">{erro}</div>}

          <div className="field-group">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="senha">Senha</label>
            <div className="password-wrapper">
              <input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setMostrarSenha((prev) => !prev)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenha ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-submit" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </main>
    </div>
  );
}