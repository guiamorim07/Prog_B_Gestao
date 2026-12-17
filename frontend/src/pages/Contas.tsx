import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  criarConta,
  desativarConta,
  listarContas,
  removerConta,
  type Conta,
} from "../services/contas";
import {
  extrairIsoData,
  extrairMensagemErro,
  formatarData,
  formatarDataSimples,
  formatarPreco,
  obterDataHojeIso,
} from "../components/produtos/produtosUtils";
import "./Produtos.css";

type ModalModo = "fechado" | "criar" | "visualizar" | "excluir";
type FiltroSituacao = "" | "aberta" | "vencida" | "paga" | "desativada";
type ContaSituacao = "aberta" | "vencida" | "paga" | "desativada";

function obterSituacaoConta(conta: Conta, hojeIso: string): ContaSituacao {
  if (conta.ativo === false) return "desativada";
  if (conta.dataPagamento) return "paga";
  const vencIso = extrairIsoData(conta.dataVencimento);
  if (vencIso && vencIso < hojeIso) return "vencida";
  return "aberta";
}

function rotuloSituacao(situacao: ContaSituacao): string {
  switch (situacao) {
    case "paga":
      return "Paga";
    case "vencida":
      return "Vencida";
    case "desativada":
      return "Desativada";
    default:
      return "Em aberto";
  }
}

function classeSituacao(situacao: ContaSituacao): string {
  switch (situacao) {
    case "paga":
      return "ativo";
    case "vencida":
      return "vencida";
    case "desativada":
      return "inativo";
    default:
      return "pendente";
  }
}

export function Contas() {
  const [contas, setContas] = useState<Conta[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState<FiltroSituacao>("");

  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [erroAcao, setErroAcao] = useState("");
  const [feedback, setFeedback] = useState("");

  const [modalModo, setModalModo] = useState<ModalModo>("fechado");
  const [selecionada, setSelecionada] = useState<Conta | null>(null);

  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dataVencimento, setDataVencimento] = useState(obterDataHojeIso);
  const [dataPagamento, setDataPagamento] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erroModal, setErroModal] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [desativandoId, setDesativandoId] = useState<number | null>(null);

  const listaReqIdRef = useRef(0);
  const hojeIso = obterDataHojeIso();

  const carregarContas = useCallback(async () => {
    const reqId = ++listaReqIdRef.current;
    setCarregando(true);
    setErroLista("");

    try {
      const lista = await listarContas();
      if (listaReqIdRef.current !== reqId) return;
      setContas(Array.isArray(lista) ? lista : []);
    } catch (err) {
      if (listaReqIdRef.current !== reqId) return;
      setErroLista(extrairMensagemErro(err, "Erro ao carregar contas."));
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
        const lista = await listarContas();
        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setContas(Array.isArray(lista) ? lista : []);
        setErroLista("");
      } catch (err) {
        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setErroLista(extrairMensagemErro(err, "Erro ao carregar contas."));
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

  const ocupado = salvando || desativandoId !== null;

  const fecharModal = useCallback(() => {
    if (ocupado) return;
    setModalModo("fechado");
    setErroModal("");
  }, [ocupado]);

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

  const contasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return contas.filter((conta) => {
      const situacao = obterSituacaoConta(conta, hojeIso);
      if (filtroSituacao && situacao !== filtroSituacao) return false;
      if (termo && !conta.descricao.toLowerCase().includes(termo)) {
        return false;
      }
      return true;
    });
  }, [contas, busca, filtroSituacao, hojeIso]);

  const resumo = useMemo(() => {
    let valorEmAberto = 0;
    let qtdEmAberto = 0;
    let valorVencidas = 0;
    let qtdVencidas = 0;
    let valorPagas = 0;
    let qtdPagas = 0;

    for (const c of contas) {
      const val = Number(c.valor) || 0;
      const sit = obterSituacaoConta(c, hojeIso);
      if (sit === "aberta") {
        qtdEmAberto += 1;
        valorEmAberto += val;
      } else if (sit === "vencida") {
        qtdVencidas += 1;
        valorVencidas += val;
      } else if (sit === "paga") {
        qtdPagas += 1;
        valorPagas += val;
      }
    }

    return {
      total: contas.length,
      qtdEmAberto,
      valorEmAberto,
      qtdVencidas,
      valorVencidas,
      qtdPagas,
      valorPagas,
    };
  }, [contas, hojeIso]);

  const totalFiltradoValor = useMemo(
    () =>
      contasFiltradas.reduce(
        (soma, item) => soma + (Number(item.valor) || 0),
        0
      ),
    [contasFiltradas]
  );

  const temFiltros = Boolean(busca.trim() || filtroSituacao !== "");

  function limparFiltros() {
    setBusca("");
    setFiltroSituacao("");
  }

  function abrirCriar() {
    setSelecionada(null);
    setDescricao("");
    setValor("");
    setDataVencimento(obterDataHojeIso());
    setDataPagamento("");
    setAtivo(true);
    setErroModal("");
    setModalModo("criar");
  }

  function abrirVisualizar(conta: Conta) {
    setSelecionada(conta);
    setErroModal("");
    setModalModo("visualizar");
  }

  function abrirExcluir(conta: Conta) {
    setSelecionada(conta);
    setErroModal("");
    setModalModo("excluir");
  }

  async function handleSalvar(event: FormEvent) {
    event.preventDefault();
    const descLimpa = descricao.trim();

    if (!descLimpa) {
      setErroModal("A descrição da conta é obrigatória.");
      return;
    }

    if (valor.trim() === "") {
      setErroModal("Informe o valor da conta.");
      return;
    }

    const valorNum = Number(valor.trim().replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setErroModal("O valor deve ser um número válido maior que zero.");
      return;
    }

    if (!dataVencimento) {
      setErroModal("A data de vencimento é obrigatória.");
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      const criada = await criarConta({
        descricao: descLimpa,
        valor: valorNum,
        ativo,
        dataVencimento: `${dataVencimento}T00:00:00.000Z`,
        dataPagamento: dataPagamento
          ? `${dataPagamento}T00:00:00.000Z`
          : undefined,
      });

      setContas((prev) => [criada, ...prev]);
      setModalModo("fechado");
      setFeedback("Conta lançada com sucesso.");
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao cadastrar conta."));
    } finally {
      setSalvando(false);
    }
  }

  async function handleDesativar(conta: Conta) {
    setDesativandoId(conta.id);
    setErroAcao("");
    setErroModal("");

    try {
      const atualizada = await desativarConta(conta.id);
      setContas((prev) =>
        prev.map((c) => (c.id === atualizada.id ? atualizada : c))
      );
      if (selecionada?.id === atualizada.id) {
        setSelecionada(atualizada);
      }
      setFeedback(`Conta #${atualizada.id} desativada.`);
    } catch (err) {
      const mensagem = extrairMensagemErro(err, "Erro ao desativar conta.");
      if (modalModo === "visualizar") {
        setErroModal(mensagem);
      } else {
        setErroAcao(mensagem);
      }
    } finally {
      setDesativandoId(null);
    }
  }

  async function handleConfirmarExclusao() {
    if (!selecionada) return;
    setSalvando(true);
    setErroModal("");

    try {
      await removerConta(selecionada.id);
      const idRemovido = selecionada.id;
      setContas((prev) => prev.filter((c) => c.id !== idRemovido));
      setModalModo("fechado");
      setFeedback("Conta removida com sucesso.");
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao apagar conta."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="dash-view">
      <div className="view-header">
        <div>
          <h2>Contas</h2>
          <p>Controle de vencimentos e pagamentos</p>
        </div>
        <button type="button" className="btn-primary" onClick={abrirCriar}>
          + Nova Conta
        </button>
      </div>

      <div className="variacoes-resumo">
        <div className="resumo-card">
          <span className="resumo-label">Total de contas</span>
          <strong className="resumo-valor">{resumo.total}</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Em aberto ({resumo.qtdEmAberto})</span>
          <strong className="resumo-valor">
            {formatarPreco(resumo.valorEmAberto)}
          </strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Vencidas ({resumo.qtdVencidas})</span>
          <strong
            className={`resumo-valor ${
              resumo.qtdVencidas > 0 ? "texto-alerta" : ""
            }`}
          >
            {formatarPreco(resumo.valorVencidas)}
          </strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Pagas ({resumo.qtdPagas})</span>
          <strong className="resumo-valor">
            {formatarPreco(resumo.valorPagas)}
          </strong>
        </div>
      </div>

      {feedback && <div className="produtos-feedback">{feedback}</div>}
      {erroAcao && <div className="produtos-alert">{erroAcao}</div>}

      <div className="produtos-toolbar">
        <div className="produtos-filtros">
          <input
            type="search"
            className="produtos-search"
            placeholder="Buscar pela descrição..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar contas pela descrição"
          />
          <select
            className="produtos-select"
            value={filtroSituacao}
            onChange={(e) =>
              setFiltroSituacao(e.target.value as FiltroSituacao)
            }
            aria-label="Filtrar contas por status"
          >
            <option value="">Todos os status</option>
            <option value="aberta">Em aberto</option>
            <option value="vencida">Vencidas</option>
            <option value="paga">Pagas</option>
            <option value="desativada">Desativadas</option>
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
          {contasFiltradas.length}{" "}
          {contasFiltradas.length === 1 ? "conta" : "contas"} ·{" "}
          {formatarPreco(totalFiltradoValor)}
        </span>
      </div>

      {erroLista && (
        <div className="produtos-alert">
          <span>{erroLista}</span>
          <button
            type="button"
            className="btn-action"
            onClick={() => void carregarContas()}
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
              <th>Descrição</th>
              <th>Vencimento</th>
              <th>Pagamento</th>
              <th>Valor</th>
              <th>Status</th>
              <th className="col-acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  Carregando contas...
                </td>
              </tr>
            ) : contasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  {temFiltros
                    ? "Nenhuma conta corresponde aos filtros aplicados."
                    : 'Nenhuma conta lançada. Clique em "+ Nova Conta" para começar.'}
                </td>
              </tr>
            ) : (
              contasFiltradas.map((conta) => {
                const situacao = obterSituacaoConta(conta, hojeIso);
                const desativandoEsta = desativandoId === conta.id;

                return (
                  <tr key={conta.id}>
                    <td className="col-id">#{conta.id}</td>
                    <td>
                      <div className="produto-nome">{conta.descricao}</div>
                    </td>
                    <td>{formatarDataSimples(conta.dataVencimento)}</td>
                    <td>{formatarDataSimples(conta.dataPagamento)}</td>
                    <td className="col-sku">{formatarPreco(conta.valor)}</td>
                    <td>
                      <span
                        className={`status-badge ${classeSituacao(situacao)}`}
                      >
                        {rotuloSituacao(situacao)}
                      </span>
                    </td>
                    <td className="col-acoes">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn-action"
                          onClick={() => abrirVisualizar(conta)}
                          disabled={ocupado}
                        >
                          Ver
                        </button>
                        {conta.ativo !== false && (
                          <button
                            type="button"
                            className="btn-action"
                            onClick={() => void handleDesativar(conta)}
                            disabled={ocupado}
                          >
                            {desativandoEsta ? "..." : "Desativar"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-action danger"
                          onClick={() => abrirExcluir(conta)}
                          disabled={ocupado}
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
            aria-labelledby="modal-conta-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-conta-titulo">Nova Conta</h3>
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
                <label htmlFor="conta-descricao">Descrição *</label>
                <input
                  id="conta-descricao"
                  type="text"
                  placeholder="Ex.: Aluguel da loja"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  required
                  autoFocus
                  disabled={salvando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="conta-valor">Valor (R$) *</label>
                <input
                  id="conta-valor"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  required
                  disabled={salvando}
                />
              </div>

              <div className="form-grid-dois">
                <div className="form-field">
                  <label htmlFor="conta-vencimento">Vencimento *</label>
                  <input
                    id="conta-vencimento"
                    type="date"
                    value={dataVencimento}
                    onChange={(e) => setDataVencimento(e.target.value)}
                    required
                    disabled={salvando}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="conta-pagamento">Pagamento</label>
                  <input
                    id="conta-pagamento"
                    type="date"
                    value={dataPagamento}
                    onChange={(e) => setDataPagamento(e.target.value)}
                    disabled={salvando}
                  />
                </div>
              </div>

              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                  disabled={salvando}
                />
                <span>Conta ativa</span>
              </label>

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
                  {salvando ? "Salvando..." : "Lançar conta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalModo === "visualizar" && selecionada && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-conta-ver-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-conta-ver-titulo">Conta #{selecionada.id}</h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
                disabled={ocupado}
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              {erroModal && <div className="produtos-alert">{erroModal}</div>}
              <dl className="detalhe-grid">
                <div className="detalhe-full">
                  <dt>Descrição</dt>
                  <dd>{selecionada.descricao}</dd>
                </div>
                <div>
                  <dt>Valor</dt>
                  <dd>{formatarPreco(selecionada.valor)}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    {(() => {
                      const sit = obterSituacaoConta(selecionada, hojeIso);
                      return (
                        <span className={`status-badge ${classeSituacao(sit)}`}>
                          {rotuloSituacao(sit)}
                        </span>
                      );
                    })()}
                  </dd>
                </div>
                <div>
                  <dt>Vencimento</dt>
                  <dd>{formatarDataSimples(selecionada.dataVencimento)}</dd>
                </div>
                <div>
                  <dt>Pagamento</dt>
                  <dd>{formatarDataSimples(selecionada.dataPagamento)}</dd>
                </div>
                <div>
                  <dt>Criado em</dt>
                  <dd>{formatarData(selecionada.criadoEm)}</dd>
                </div>
                <div>
                  <dt>Atualizado em</dt>
                  <dd>{formatarData(selecionada.atualizadoEm)}</dd>
                </div>
              </dl>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={fecharModal}
                disabled={ocupado}
              >
                Fechar
              </button>
              {selecionada.ativo !== false && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void handleDesativar(selecionada)}
                  disabled={ocupado}
                >
                  {desativandoId === selecionada.id
                    ? "Desativando..."
                    : "Desativar conta"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {modalModo === "excluir" && selecionada && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-conta-excluir-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-conta-excluir-titulo">Apagar conta</h3>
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
                Tem certeza de que deseja apagar a conta{" "}
                <strong>{selecionada.descricao}</strong> (#{selecionada.id})?
                Esta ação não pode ser desfeita.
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
