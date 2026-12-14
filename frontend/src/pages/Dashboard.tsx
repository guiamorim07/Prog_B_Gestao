import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

type Secao = "produtos" | "assinantes" | "contas";

export function Dashboard() {
  const navigate = useNavigate();
  const [secaoAtiva, setSecaoAtiva] = useState<Secao>("produtos");
  const [modoEscuro, setModoEscuro] = useState(false);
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
            onClick={() => setModoEscuro((prev) => !prev)}
            aria-label={modoEscuro ? "Ativar modo claro" : "Ativar modo escuro"}
          >
            <span>{modoEscuro ? "☀" : "☾"}</span>
            <span className="btn-label">{modoEscuro ? "Modo claro" : "Modo escuro"}</span>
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
          {secaoAtiva === "produtos" && (
            <section key="produtos" className="dash-view">
              <div className="view-header">
                <div>
                  <h2>Produtos</h2>
                  <p>Cadastro de itens, categorias e controle de variações</p>
                </div>
                <button type="button" className="btn-primary">
                  + Novo Produto
                </button>
              </div>

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Código / SKU</th>
                      <th>Nome</th>
                      <th>Categoria</th>
                      <th>Estoque</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="empty-row">
                        Nenhum produto cadastrado. Clique em "+ Novo Produto" ou conecte a rota GET /produtos.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {secaoAtiva === "assinantes" && (
            <section key="assinantes" className="dash-view">
              <div className="view-header">
                <div>
                  <h2>Assinantes</h2>
                  <p>Gerenciamento de clientes com assinatura ativa</p>
                </div>
                <button type="button" className="btn-primary">
                  + Novo Assinante
                </button>
              </div>

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Contato / E-mail</th>
                      <th>Plano</th>
                      <th>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="empty-row">
                        Nenhum assinante registrado. Conecte a rota GET /assinantes para listar.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {secaoAtiva === "contas" && (
            <section key="contas" className="dash-view">
              <div className="view-header">
                <div>
                  <h2>Contas</h2>
                  <p>Controle de vencimentos e pagamentos</p>
                </div>
                <button type="button" className="btn-primary">
                  + Nova Conta
                </button>
              </div>

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Descrição</th>
                      <th>Vencimento</th>
                      <th>Valor</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="empty-row">
                        Nenhuma conta lançada. Conecte a rota GET /contas para listar.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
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