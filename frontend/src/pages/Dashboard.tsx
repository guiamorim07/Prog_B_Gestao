import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Produtos } from "./Produtos";
import { Assinantes } from "./Assinantes";
import { Contas } from "./Contas";
import "./Dashboard.css";

type Secao = "produtos" | "assinantes" | "contas";

export function Dashboard() {
  const navigate = useNavigate();
  const [secaoAtiva, setSecaoAtiva] = useState<Secao>("produtos");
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
  const [menuAberto, setMenuAberto] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth > 768 : true
  );

  function handleLogout() {
    localStorage.removeItem("@ProgBGestao:token");
    navigate("/");
  }

  function selecionarSecao(secao: Secao) {
    setSecaoAtiva(secao);
    if (window.innerWidth <= 768) {
      setMenuAberto(false);
    }
  }

  return (
    <div className={`dash-page ${modoEscuro ? "dark" : ""}`}>
      <header className="dash-topbar">
        <span className="dash-brand">SISTEMA DE GESTÃO</span>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn-theme"
            onClick={alternarTema}
            aria-label={modoEscuro ? "Ativar modo claro" : "Ativar modo escuro"}
          >
            <span>{modoEscuro ? "☀" : "☾"}</span>
            <span className="btn-label">
              {modoEscuro ? "Modo claro" : "Modo escuro"}
            </span>
          </button>

          <button
            type="button"
            className="btn-theme btn-menu-toggle"
            onClick={() => setMenuAberto((prev) => !prev)}
            aria-expanded={menuAberto}
            aria-label={menuAberto ? "Fechar menu lateral" : "Abrir menu lateral"}
          >
            {menuAberto ? (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span className="btn-label">Fechar menu</span>
              </>
            ) : (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
                <span className="btn-label">Menu</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className="dash-body">
        <main className="dash-main">
          {secaoAtiva === "produtos" && <Produtos />}

          {secaoAtiva === "assinantes" && <Assinantes />}

          {secaoAtiva === "contas" && <Contas />}
        </main>

        {menuAberto && (
          <div
            className="sidebar-backdrop"
            onClick={() => setMenuAberto(false)}
            aria-hidden="true"
          />
        )}

        <aside className={`dash-sidebar ${menuAberto ? "" : "collapsed"}`}>
          <div className="sidebar-inner">
            <nav className="sidebar-nav">
              <button
                type="button"
                className={`sidebar-item ${secaoAtiva === "produtos" ? "active" : ""}`}
                onClick={() => selecionarSecao("produtos")}
              >
                Produtos
              </button>

              <button
                type="button"
                className={`sidebar-item ${secaoAtiva === "assinantes" ? "active" : ""}`}
                onClick={() => selecionarSecao("assinantes")}
              >
                Assinantes
              </button>

              <button
                type="button"
                className={`sidebar-item ${secaoAtiva === "contas" ? "active" : ""}`}
                onClick={() => selecionarSecao("contas")}
              >
                Contas
              </button>
            </nav>

            <div className="sidebar-footer">
              <button type="button" className="sidebar-logout" onClick={handleLogout}>
                Sair
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
