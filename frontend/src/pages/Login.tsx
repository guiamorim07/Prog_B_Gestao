import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { api } from "../services/api";
import "./Login.css";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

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
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setErro(err.response.data.message);
      } else {
        setErro("Não foi possível entrar. Verifique e-mail e senha.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Gestão Loja</h1>
        <p className="login-subtitle">Acesse o painel administrativo</p>

        {erro && <div className="login-error">{erro}</div>}

        <div className="input-group">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            placeholder="••••••••"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={carregando}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>

        <p className="login-footer">
          Não tem uma conta? <Link to="/cadastro">Criar conta</Link>
        </p>
      </form>
    </div>
  );
}