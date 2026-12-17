import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  criarAssinante,
  listarTodosAssinantes,
  removerAssinante,
  type Assinante,
} from "../services/assinantes";
import {
  extrairIsoData,
  extrairMensagemErro,
  formatarData,
  formatarDataSimples,
  obterDataHojeIso,
} from "../components/produtos/produtosUtils";
import "./Produtos.css";

type ModalModo = "fechado" | "criar" | "visualizar" | "excluir";
type FiltroSituacao = "" | "ativa" | "encerrada";

function assinanteEstaAtivo(assinante: Assinante, hojeIso: string): boolean {
  const fimIso = extrairIsoData(assinante.dataFim);
  if (!fimIso) return true;
  return fimIso >= hojeIso;
}

export function Assinantes() {
  const [assinantes, setAssinantes] = useState<Assinante[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState<FiltroSituacao>("");

  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [feedback, setFeedback] = useState("");

  const [modalModo, setModalModo] = useState<ModalModo>("fechado");
  const [selecionado, setSelecionado] = useState<Assinante | null>(null);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataInicio, setDataInicio] = useState(obterDataHojeIso);
  const [dataFim, setDataFim] = useState("");
  const [erroModal, setErroModal] = useState("");
  const [salvando, setSalvando] = useState(false);

  const listaReqIdRef = useRef(0);
  const hojeIso = obterDataHojeIso();

  const carregarAssinantes = useCallback(async () => {
    const reqId = ++listaReqIdRef.current;
    setCarregando(true);
    setErroLista("");

    try {
      const lista = await listarTodosAssinantes();
      if (listaReqIdRef.current !== reqId) return;
      setAssinantes(Array.isArray(lista) ? lista : []);
    } catch (err) {
      if (listaReqIdRef.current !== reqId) return;
      setErroLista(extrairMensagemErro(err, "Erro ao carregar assinantes."));
    } finally {
      if (listaReqIdRef.current === reqId) {
        setCarregando(false);
      }
    }
  }, []);

  useEffect(() => {
    let ativoEffect = true;
    const reqId = ++listaReqIdRef.current;

    async function buscarInicial() {
      try {
        const lista = await listarTodosAssinantes();
        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setAssinantes(Array.isArray(lista) ? lista : []);
        setErroLista("");
      } catch (err) {
        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setErroLista(extrairMensagemErro(err, "Erro ao carregar assinantes."));
      } finally {
        if (ativoEffect && listaReqIdRef.current === reqId) {
          setCarregando(false);
        }
      }
    }

    void buscarInicial();
    return () => {
      ativoEffect = false;
    };
  }, []);

  const fecharModal = useCallback(() => {
    if (salvando) return;
    setModalModo("fechado");
    setErroModal("");
  }, [salvando]);

  useEffect(() => {
    if (modalModo === "fechado") return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        fecharModal();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalModo, fecharModal]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const assinantesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return assinantes.filter((item) => {
      const ativo = assinanteEstaAtivo(item, hojeIso);
      if (filtroSituacao === "ativa" && !ativo) return false;
      if (filtroSituacao === "encerrada" && ativo) return false;

      if (termo) {
        const matchNome = item.nome.toLowerCase().includes(termo);
        const matchEmail = (item.email ?? "").toLowerCase().includes(termo);
        const matchTel = (item.telefone ?? "").toLowerCase().includes(termo);
        if (!matchNome && !matchEmail && !matchTel) return false;
      }

      return true;
    });
  }, [assinantes, busca, filtroSituacao, hojeIso]);

  const totalAtivas = useMemo(
    () => assinantes.filter((a) => assinanteEstaAtivo(a, hojeIso)).length,
    [assinantes, hojeIso]
  );
  const totalEncerradas = assinantes.length - totalAtivas;
  const temFiltros = Boolean(busca.trim() || filtroSituacao !== "");

  function limparFiltros() {
    setBusca("");
    setFiltroSituacao("");
  }

  function abrirCriar() {
    setSelecionado(null);
    setNome("");
    setEmail("");
    setTelefone("");
    setDataInicio(obterDataHojeIso());
    setDataFim("");
    setErroModal("");
    setModalModo("criar");
  }

  function abrirVisualizar(assinante: Assinante) {
    setSelecionado(assinante);
    setErroModal("");
    setModalModo("visualizar");
  }

  function abrirExcluir(assinante: Assinante) {
    setSelecionado(assinante);
    setErroModal("");
    setModalModo("excluir");
  }

  async function handleSalvar(event: FormEvent) {
    event.preventDefault();
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();
    const telefoneLimpo = telefone.trim();

    if (!nomeLimpo) {
      setErroModal("O nome do assinante é obrigatório.");
      return;
    }

    if (!dataInicio) {
      setErroModal("A data de início é obrigatória.");
      return;
    }

    if (dataFim && dataFim < dataInicio) {
      setErroModal(
        "A data de término não pode ser anterior à data de início."
      );
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      const criado = await criarAssinante({
        nome: nomeLimpo,
        email: emailLimpo ? emailLimpo.toLowerCase() : null,
        telefone: telefoneLimpo || null,
        dataInicio: `${dataInicio}T00:00:00.000Z`,
        dataFim: dataFim ? `${dataFim}T00:00:00.000Z` : null,
      });

      setAssinantes((prev) => [criado, ...prev]);
      setModalModo("fechado");
      setFeedback("Assinante cadastrado com sucesso.");
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao cadastrar assinante."));
    } finally {
      setSalvando(false);
    }
  }

  async function handleConfirmarExclusao() {
    if (!selecionado) return;
    setSalvando(true);
    setErroModal("");

    try {
      await removerAssinante(selecionado.id);
      const idRemovido = selecionado.id;
      setAssinantes((prev) => prev.filter((a) => a.id !== idRemovido));
      setModalModo("fechado");
      setFeedback("Assinante removido com sucesso.");
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao apagar assinante."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="dash-view">
      <div className="view-header">
        <div>
          <h2>Assinantes</h2>
          <p>Gerenciamento de clientes com assinatura ativa</p>
        </div>
        <button type="button" className="btn-primary" onClick={abrirCriar}>
          + Novo Assinante
        </button>
      </div>

      <div className="variacoes-resumo resumo-tres">
        <div className="resumo-card">
          <span className="resumo-label">Total de assinantes</span>
          <strong className="resumo-valor">{assinantes.length}</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Assinaturas ativas</span>
          <strong className="resumo-valor">{totalAtivas}</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Encerradas</span>
          <strong className="resumo-valor">{totalEncerradas}</strong>
        </div>
      </div>

      {feedback && <div className="produtos-feedback">{feedback}</div>}

      <div className="produtos-toolbar">
        <div className="produtos-filtros">
          <input
            type="search"
            className="produtos-search"
            placeholder="Buscar por nome, e-mail ou telefone..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar assinantes"
          />
          <select
            className="produtos-select"
            value={filtroSituacao}
            onChange={(e) =>
              setFiltroSituacao(e.target.value as FiltroSituacao)
            }
            aria-label="Filtrar por situação"
          >
            <option value="">Todas as situações</option>
            <option value="ativa">Ativas</option>
            <option value="encerrada">Encerradas</option>
          </select>
          {temFiltros && (
            <button
              type="button"
              className="btn-action"
              onClick={limparFiltros}
            >
              Limpar
            </button>
          )}
        </div>

        <span className="produtos-count">
          {assinantesFiltrados.length}{" "}
          {assinantesFiltrados.length === 1 ? "assinante" : "assinantes"}
        </span>
      </div>

      {erroLista && (
        <div className="produtos-alert">
          <span>{erroLista}</span>
          <button
            type="button"
            className="btn-action"
            onClick={() => void carregarAssinantes()}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nome</th>
              <th>Contato / E-mail</th>
              <th>Início</th>
              <th>Término</th>
              <th>Situação</th>
              <th className="col-acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  Carregando assinantes...
                </td>
              </tr>
            ) : assinantesFiltrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  {temFiltros
                    ? "Nenhum assinante corresponde aos filtros aplicados."
                    : 'Nenhum assinante registrado. Clique em "+ Novo Assinante" para começar.'}
                </td>
              </tr>
            ) : (
              assinantesFiltrados.map((assinante) => {
                const ativa = assinanteEstaAtivo(assinante, hojeIso);

                return (
                  <tr key={assinante.id}>
                    <td className="col-id">#{assinante.id}</td>
                    <td>
                      <div className="produto-nome">{assinante.nome}</div>
                    </td>
                    <td>
                      {assinante.email || assinante.telefone ? (
                        <>
                          {assinante.email && <div>{assinante.email}</div>}
                          {assinante.telefone && (
                            <div className="produto-desc">
                              {assinante.telefone}
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="col-id">Não informado</span>
                      )}
                    </td>
                    <td>{formatarDataSimples(assinante.dataInicio)}</td>
                    <td>{formatarDataSimples(assinante.dataFim)}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          ativa ? "ativo" : "inativo"
                        }`}
                      >
                        {ativa ? "Ativa" : "Encerrada"}
                      </span>
                    </td>
                    <td className="col-acoes">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn-action"
                          onClick={() => abrirVisualizar(assinante)}
                        >
                          Ver
                        </button>
                        <button
                          type="button"
                          className="btn-action danger"
                          onClick={() => abrirExcluir(assinante)}
                        >
                          Apagar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalModo === "criar" && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-assinante-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-assinante-titulo">Novo Assinante</h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
                disabled={salvando}
              >
                ✕
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSalvar}>
              {erroModal && <div className="produtos-alert">{erroModal}</div>}

              <div className="form-field">
                <label htmlFor="assinante-nome">Nome *</label>
                <input
                  id="assinante-nome"
                  type="text"
                  placeholder="Ex.: Maria Oliveira"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  autoFocus
                  disabled={salvando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="assinante-email">E-mail</label>
                <input
                  id="assinante-email"
                  type="email"
                  placeholder="Ex.: maria@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={salvando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="assinante-telefone">Telefone</label>
                <input
                  id="assinante-telefone"
                  type="tel"
                  placeholder="Ex.: (11) 99999-9999"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  disabled={salvando}
                />
              </div>

              <div className="form-grid-dois">
                <div className="form-field">
                  <label htmlFor="assinante-inicio">Data de início *</label>
                  <input
                    id="assinante-inicio"
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    required
                    disabled={salvando}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="assinante-fim">Data de término</label>
                  <input
                    id="assinante-fim"
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    disabled={salvando}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={salvando}
                >
                  {salvando ? "Salvando..." : "Cadastrar assinante"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalModo === "visualizar" && selecionado && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-assinante-ver-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-assinante-ver-titulo">
                Assinante #{selecionado.id} — {selecionado.nome}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              <dl className="detalhe-grid">
                <div>
                  <dt>Situação</dt>
                  <dd>
                    <span
                      className={`status-badge ${
                        assinanteEstaAtivo(selecionado, hojeIso)
                          ? "ativo"
                          : "inativo"
                      }`}
                    >
                      {assinanteEstaAtivo(selecionado, hojeIso)
                        ? "Ativa"
                        : "Encerrada"}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Telefone</dt>
                  <dd>{selecionado.telefone || "—"}</dd>
                </div>
                <div className="detalhe-full">
                  <dt>E-mail</dt>
                  <dd>{selecionado.email || "—"}</dd>
                </div>
                <div>
                  <dt>Data de início</dt>
                  <dd>{formatarDataSimples(selecionado.dataInicio)}</dd>
                </div>
                <div>
                  <dt>Data de término</dt>
                  <dd>{formatarDataSimples(selecionado.dataFim)}</dd>
                </div>
                <div>
                  <dt>Criado em</dt>
                  <dd>{formatarData(selecionado.criadoEm)}</dd>
                </div>
                <div>
                  <dt>Atualizado em</dt>
                  <dd>{formatarData(selecionado.atualizadoEm)}</dd>
                </div>
              </dl>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={fecharModal}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {modalModo === "excluir" && selecionado && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-assinante-excluir-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-assinante-excluir-titulo">Apagar assinante</h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
                disabled={salvando}
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              {erroModal && <div className="produtos-alert">{erroModal}</div>}
              <p className="delete-message">
                Tem certeza de que deseja remover o assinante{" "}
                <strong>{selecionado.nome}</strong> (#{selecionado.id})? Esta
                ação não pode ser desfeita.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={fecharModal}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => void handleConfirmarExclusao()}
                disabled={salvando}
              >
                {salvando ? "Apagando..." : "Sim, apagar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
