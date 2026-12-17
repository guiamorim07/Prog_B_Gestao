import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  atualizarProduto,
  buscarProduto,
  criarProduto,
  listarProdutos,
  listarTodosProdutos,
  removerProduto,
  type Produto,
  type Variacao,
} from "../services/produtos";
import {
  criarVariacao,
  listarTodasVariacoes,
  listarVariacoes,
  type VariacaoCriarPayload,
} from "../services/variacoes";
import { VariacaoForm } from "../components/produtos/VariacaoForm";
import { VariacoesGerenciador } from "../components/produtos/VariacoesGerenciador";
import { VariacoesVisaoGeral } from "../components/produtos/VariacoesVisaoGeral";
import {
  agruparPorProduto,
  calcularEstoque,
  contarEstoqueBaixo,
  extrairMensagemErro,
  formatarData,
  formatarFaixaPreco,
} from "../components/produtos/produtosUtils";
import "./Produtos.css";

type AbaAtiva = "produtos" | "variacoes";
type ModalModo =
  | "fechado"
  | "criar"
  | "editar"
  | "visualizar"
  | "variacoes"
  | "criar-variacao"
  | "excluir";
type EtapaCriacao = "produto" | "variacoes";
type FiltroAtivo = "" | "true" | "false";

const LIMITE_POR_PAGINA = 10;

export function Produtos() {
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>("produtos");

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [todosProdutos, setTodosProdutos] = useState<Produto[]>([]);
  const [todasVariacoes, setTodasVariacoes] = useState<Variacao[]>([]);
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);

  const [buscaInput, setBuscaInput] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [categoriaInput, setCategoriaInput] = useState("");
  const [categoriaAplicada, setCategoriaAplicada] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState<FiltroAtivo>("");

  const [carregando, setCarregando] = useState(true);
  const [carregandoVariacoes, setCarregandoVariacoes] = useState(true);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroLista, setErroLista] = useState("");
  const [erroResumoVariacoes, setErroResumoVariacoes] = useState("");
  const [feedback, setFeedback] = useState("");

  const [modalModo, setModalModo] = useState<ModalModo>("fechado");
  const [etapaCriacao, setEtapaCriacao] = useState<EtapaCriacao>("produto");
  const [selecionado, setSelecionado] = useState<Produto | null>(null);

  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [descricao, setDescricao] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erroModal, setErroModal] = useState("");
  const [feedbackModal, setFeedbackModal] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [ocupadoGerenciador, setOcupadoGerenciador] = useState(false);

  const [varProdutoId, setVarProdutoId] = useState<number | "">("");
  const [erroCriarVarModal, setErroCriarVarModal] = useState("");
  const [salvandoCriarVarModal, setSalvandoCriarVarModal] = useState(false);

  const listaReqIdRef = useRef(0);
  const resumoReqIdRef = useRef(0);
  const lookupReqIdRef = useRef(0);
  const detalheReqIdRef = useRef(0);

  const carregarProdutos = useCallback(async () => {
    const reqId = ++listaReqIdRef.current;
    setCarregando(true);
    setErroLista("");

    try {
      const resultado = await listarProdutos({
        pagina,
        limite: LIMITE_POR_PAGINA,
        busca: buscaAplicada || undefined,
        categoria: categoriaAplicada || undefined,
        ativo: filtroAtivo === "" ? undefined : filtroAtivo === "true",
      });

      if (listaReqIdRef.current !== reqId) return;
      setProdutos(resultado.itens ?? []);
      setTotal(resultado.paginacao?.total ?? 0);
      setTotalPaginas(Math.max(1, resultado.paginacao?.totalPaginas ?? 1));
    } catch (err) {
      if (listaReqIdRef.current !== reqId) return;
      setErroLista(extrairMensagemErro(err, "Erro ao carregar produtos."));
    } finally {
      if (listaReqIdRef.current === reqId) {
        setCarregando(false);
      }
    }
  }, [pagina, buscaAplicada, categoriaAplicada, filtroAtivo]);

  const carregarVariacoesResumo = useCallback(async () => {
    const reqId = ++resumoReqIdRef.current;
    setCarregandoVariacoes(true);
    setErroResumoVariacoes("");

    try {
      const lista = await listarTodasVariacoes();
      if (resumoReqIdRef.current !== reqId) return;
      setTodasVariacoes(Array.isArray(lista) ? lista : []);
    } catch (err) {
      if (resumoReqIdRef.current !== reqId) return;
      setErroResumoVariacoes(
        extrairMensagemErro(
          err,
          "Não foi possível carregar o resumo de variações."
        )
      );
    } finally {
      if (resumoReqIdRef.current === reqId) {
        setCarregandoVariacoes(false);
      }
    }
  }, []);

  const carregarTodosProdutosLookup = useCallback(async () => {
    const reqId = ++lookupReqIdRef.current;
    try {
      const lista = await listarTodosProdutos();
      if (lookupReqIdRef.current !== reqId) return;
      setTodosProdutos(lista);
    } catch {
      // Falha silenciosa no lookup secundário; a lista paginada já exibe erros principais
    }
  }, []);

  useEffect(() => {
    let ativoEffect = true;
    const reqId = ++listaReqIdRef.current;

    async function buscarInicial() {
      try {
        const resultado = await listarProdutos({
          pagina,
          limite: LIMITE_POR_PAGINA,
          busca: buscaAplicada || undefined,
          categoria: categoriaAplicada || undefined,
          ativo: filtroAtivo === "" ? undefined : filtroAtivo === "true",
        });

        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setProdutos(resultado.itens ?? []);
        setTotal(resultado.paginacao?.total ?? 0);
        setTotalPaginas(Math.max(1, resultado.paginacao?.totalPaginas ?? 1));
        setErroLista("");
      } catch (err) {
        if (!ativoEffect || listaReqIdRef.current !== reqId) return;
        setErroLista(extrairMensagemErro(err, "Erro ao carregar produtos."));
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
  }, [pagina, buscaAplicada, categoriaAplicada, filtroAtivo]);

  useEffect(() => {
    let ativoEffect = true;
    const resumoId = ++resumoReqIdRef.current;
    const lookupId = ++lookupReqIdRef.current;

    async function buscarVariacoesELookup() {
      try {
        const lista = await listarTodasVariacoes();
        if (!ativoEffect || resumoReqIdRef.current !== resumoId) return;
        setTodasVariacoes(Array.isArray(lista) ? lista : []);
        setErroResumoVariacoes("");
      } catch (err) {
        if (!ativoEffect || resumoReqIdRef.current !== resumoId) return;
        setErroResumoVariacoes(
          extrairMensagemErro(
            err,
            "Não foi possível carregar o resumo de variações."
          )
        );
      } finally {
        if (ativoEffect && resumoReqIdRef.current === resumoId) {
          setCarregandoVariacoes(false);
        }
      }

      try {
        const listaProdutos = await listarTodosProdutos();
        if (!ativoEffect || lookupReqIdRef.current !== lookupId) return;
        setTodosProdutos(listaProdutos);
      } catch {
        // Ignorado; erros principais são exibidos na tabela
      }
    }

    void buscarVariacoesELookup();
    return () => {
      ativoEffect = false;
    };
  }, []);

  useEffect(() => {
    const proximaBusca = buscaInput.trim();
    const proximaCategoria = categoriaInput.trim();
    if (
      proximaBusca === buscaAplicada &&
      proximaCategoria === categoriaAplicada
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCarregando(true);
      setBuscaAplicada(proximaBusca);
      setCategoriaAplicada(proximaCategoria);
      setPagina(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [buscaInput, categoriaInput, buscaAplicada, categoriaAplicada]);

  const ocupadoModal =
    salvando || ocupadoGerenciador || salvandoCriarVarModal;

  const fecharModal = useCallback(() => {
    if (ocupadoModal) return;
    detalheReqIdRef.current += 1;
    setCarregandoDetalhe(false);
    setModalModo("fechado");
    setEtapaCriacao("produto");
    setErroModal("");
    setFeedbackModal("");
    setErroCriarVarModal("");
  }, [ocupadoModal]);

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

  const variacoesPorProduto = useMemo(
    () => agruparPorProduto(todasVariacoes),
    [todasVariacoes]
  );

  const totalVariacoesEstoqueBaixo = useMemo(
    () => contarEstoqueBaixo(todasVariacoes),
    [todasVariacoes]
  );

  const produtosParaSelect = useMemo(() => {
    if (todosProdutos.length > 0) return todosProdutos;
    return produtos;
  }, [todosProdutos, produtos]);

  const handleVariacaoCriada = useCallback((nova: Variacao) => {
    setTodasVariacoes((prev) => [...prev, nova]);
  }, []);

  const handleVariacaoAtualizada = useCallback((atualizada: Variacao) => {
    setTodasVariacoes((prev) =>
      prev.map((v) => (v.id === atualizada.id ? atualizada : v))
    );
  }, []);

  const handleVariacaoRemovida = useCallback((variacaoId: number) => {
    setTodasVariacoes((prev) => prev.filter((v) => v.id !== variacaoId));
  }, []);

  function substituirVariacoesDoProduto(
    produtoId: number,
    listaProduto: Variacao[]
  ) {
    setTodasVariacoes((prev) => [
      ...prev.filter((v) => v.produtoId !== produtoId),
      ...listaProduto,
    ]);
  }

  function handleAlterarFiltroAtivo(valor: FiltroAtivo) {
    if (valor !== filtroAtivo || pagina !== 1) {
      setCarregando(true);
    }
    setFiltroAtivo(valor);
    setPagina(1);
  }

  function limparFiltros() {
    const consultaMudou =
      buscaAplicada !== "" ||
      categoriaAplicada !== "" ||
      filtroAtivo !== "" ||
      pagina !== 1;
    if (consultaMudou) {
      setCarregando(true);
    }
    setBuscaInput("");
    setBuscaAplicada("");
    setCategoriaInput("");
    setCategoriaAplicada("");
    setFiltroAtivo("");
    setPagina(1);
  }

  function abrirCriar() {
    detalheReqIdRef.current += 1;
    setCarregandoDetalhe(false);
    setSelecionado(null);
    setNome("");
    setCategoria("");
    setDescricao("");
    setAtivo(true);
    setErroModal("");
    setFeedbackModal("");
    setEtapaCriacao("produto");
    setModalModo("criar");
  }

  function abrirCriarVariacaoGlobal() {
    detalheReqIdRef.current += 1;
    setCarregandoDetalhe(false);
    setErroCriarVarModal("");
    setFeedbackModal("");
    setVarProdutoId(produtosParaSelect[0]?.id ?? "");
    setModalModo("criar-variacao");
  }

  function abrirEditar(produto: Produto) {
    detalheReqIdRef.current += 1;
    setCarregandoDetalhe(false);
    setSelecionado(produto);
    setNome(produto.nome ?? "");
    setCategoria(produto.categoria ?? "");
    setDescricao(produto.descricao ?? "");
    setAtivo(produto.ativo !== false);
    setErroModal("");
    setFeedbackModal("");
    setModalModo("editar");
  }

  async function carregarDetalheProduto(
    produto: Produto,
    modoDestino: "visualizar" | "variacoes"
  ) {
    const reqId = ++detalheReqIdRef.current;
    setSelecionado(produto);
    setErroModal("");
    setFeedbackModal("");
    setModalModo(modoDestino);
    setCarregandoDetalhe(true);

    const [produtoRes, variacoesRes] = await Promise.allSettled([
      buscarProduto(produto.id),
      listarVariacoes({ produtoId: produto.id }),
    ]);

    if (detalheReqIdRef.current !== reqId) return;

    if (produtoRes.status === "fulfilled") {
      setSelecionado(produtoRes.value);
    }

    if (variacoesRes.status === "fulfilled") {
      const lista = Array.isArray(variacoesRes.value)
        ? variacoesRes.value
        : [];
      substituirVariacoesDoProduto(produto.id, lista);
    }

    if (
      produtoRes.status === "rejected" ||
      variacoesRes.status === "rejected"
    ) {
      const erroBase =
        produtoRes.status === "rejected"
          ? produtoRes.reason
          : variacoesRes.status === "rejected"
          ? variacoesRes.reason
          : null;
      setErroModal(
        extrairMensagemErro(
          erroBase,
          "Não foi possível atualizar todos os detalhes do produto."
        )
      );
    }

    setCarregandoDetalhe(false);
  }

  function abrirVisualizar(produto: Produto) {
    void carregarDetalheProduto(produto, "visualizar");
  }

  function abrirVariacoes(produto: Produto) {
    void carregarDetalheProduto(produto, "variacoes");
  }

  function abrirExcluir(produto: Produto) {
    detalheReqIdRef.current += 1;
    setCarregandoDetalhe(false);
    setSelecionado(produto);
    setErroModal("");
    setFeedbackModal("");
    setModalModo("excluir");
  }

  async function salvarProduto(irParaVariacoes: boolean) {
    const nomeLimpo = nome.trim();
    const categoriaLimpa = categoria.trim();

    if (!nomeLimpo || !categoriaLimpa) {
      setErroModal("Nome e categoria são obrigatórios.");
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      if (modalModo === "criar") {
        const criado = await criarProduto({
          nome: nomeLimpo,
          categoria: categoriaLimpa,
          descricao: descricao.trim() || undefined,
        });

        await Promise.all([
          carregarProdutos(),
          carregarTodosProdutosLookup(),
        ]);

        if (irParaVariacoes) {
          setSelecionado(criado);
          setEtapaCriacao("variacoes");
          setFeedbackModal(
            `Produto "${criado.nome}" (#${criado.id}) cadastrado! Adicione as variações abaixo.`
          );
        } else {
          setModalModo("fechado");
          setFeedback("Produto cadastrado com sucesso.");
        }
      } else if (modalModo === "editar" && selecionado) {
        await atualizarProduto(selecionado.id, {
          nome: nomeLimpo,
          categoria: categoriaLimpa,
          descricao: descricao.trim() ? descricao.trim() : null,
          ativo,
        });
        setModalModo("fechado");
        setFeedback("Produto atualizado com sucesso.");
        await Promise.all([
          carregarProdutos(),
          carregarTodosProdutosLookup(),
        ]);
      }
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao salvar produto."));
    } finally {
      setSalvando(false);
    }
  }

  function handleSubmitProduto(event: FormEvent) {
    event.preventDefault();
    void salvarProduto(false);
  }

  async function handleSalvarNovaVariacaoGlobal(
    payload: VariacaoCriarPayload,
    criarOutra: boolean
  ): Promise<boolean> {
    if (typeof varProdutoId !== "number") {
      setErroCriarVarModal("Selecione um produto.");
      return false;
    }

    setSalvandoCriarVarModal(true);
    setErroCriarVarModal("");

    try {
      const criada = await criarVariacao(varProdutoId, payload);
      handleVariacaoCriada(criada);
      if (criarOutra) {
        setFeedbackModal(
          `Variação ${criada.sku} adicionada! Preencha a próxima variação.`
        );
      } else {
        setModalModo("fechado");
        setFeedback("Variação cadastrada com sucesso.");
      }
      return true;
    } catch (err) {
      setErroCriarVarModal(
        extrairMensagemErro(err, "Erro ao cadastrar variação.")
      );
      return false;
    } finally {
      setSalvandoCriarVarModal(false);
    }
  }

  async function handleConfirmarExclusao() {
    if (!selecionado) return;
    setSalvando(true);
    setErroModal("");

    try {
      await removerProduto(selecionado.id);
      const voltarPagina = produtos.length === 1 && pagina > 1;
      const idRemovido = selecionado.id;
      detalheReqIdRef.current += 1;
      setModalModo("fechado");
      setTodasVariacoes((prev) =>
        prev.filter((v) => v.produtoId !== idRemovido)
      );
      setFeedback("Produto removido com sucesso.");

      if (voltarPagina) {
        setCarregando(true);
        setPagina((prev) => Math.max(1, prev - 1));
      } else {
        await carregarProdutos();
      }
      await carregarTodosProdutosLookup();
    } catch (err) {
      setErroModal(extrairMensagemErro(err, "Erro ao apagar produto."));
    } finally {
      setSalvando(false);
    }
  }

  const temFiltros = Boolean(
    buscaInput.trim() || categoriaInput.trim() || filtroAtivo !== ""
  );

  const variacoesSelecionado = selecionado
    ? variacoesPorProduto[selecionado.id] ?? selecionado.variacoes ?? []
    : [];

  return (
    <section className="dash-view">
      <div className="view-header">
        <div>
          <h2>Produtos</h2>
          <p>Cadastro de itens, categorias e controle de variações</p>
        </div>

        {abaAtiva === "produtos" ? (
          <button type="button" className="btn-primary" onClick={abrirCriar}>
            + Novo Produto
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary"
            onClick={abrirCriarVariacaoGlobal}
            disabled={produtosParaSelect.length === 0}
            title={
              produtosParaSelect.length === 0
                ? "Cadastre um produto antes de criar variações"
                : undefined
            }
          >
            + Nova Variação
          </button>
        )}
      </div>

      <div
        className="produtos-tabs"
        role="tablist"
        aria-label="Módulos de produtos e variações"
      >
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === "produtos"}
          className={`produtos-tab ${abaAtiva === "produtos" ? "active" : ""}`}
          onClick={() => setAbaAtiva("produtos")}
        >
          <span>Produtos</span>
          <span className="tab-count">{total}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === "variacoes"}
          className={`produtos-tab ${
            abaAtiva === "variacoes" ? "active" : ""
          }`}
          onClick={() => setAbaAtiva("variacoes")}
        >
          <span>Variações</span>
          <span className="tab-count">{todasVariacoes.length}</span>
          {totalVariacoesEstoqueBaixo > 0 && (
            <span
              className="tab-alert"
              title="Variações com estoque igual ou abaixo do mínimo"
            >
              {totalVariacoesEstoqueBaixo} em baixa
            </span>
          )}
        </button>
      </div>

      {feedback && <div className="produtos-feedback">{feedback}</div>}

      {abaAtiva === "produtos" ? (
        <>
          <div className="produtos-toolbar">
            <div className="produtos-filtros">
              <input
                type="search"
                className="produtos-search"
                placeholder="Buscar pelo nome..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                aria-label="Buscar produtos pelo nome"
              />
              <input
                type="text"
                className="produtos-categoria"
                placeholder="Categoria"
                value={categoriaInput}
                onChange={(e) => setCategoriaInput(e.target.value)}
                aria-label="Filtrar por categoria"
              />
              <select
                className="produtos-select"
                value={filtroAtivo}
                onChange={(e) =>
                  handleAlterarFiltroAtivo(e.target.value as FiltroAtivo)
                }
                aria-label="Filtrar por status"
              >
                <option value="">Todos os status</option>
                <option value="true">Ativos</option>
                <option value="false">Inativos</option>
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
              {total} {total === 1 ? "item" : "itens"}
            </span>
          </div>

          {erroLista && (
            <div className="produtos-alert">
              <span>{erroLista}</span>
              <button
                type="button"
                className="btn-action"
                onClick={() => {
                  void carregarProdutos();
                  void carregarVariacoesResumo();
                  void carregarTodosProdutosLookup();
                }}
              >
                Tentar novamente
              </button>
            </div>
          )}

          {!erroLista && erroResumoVariacoes && (
            <div className="produtos-warning">
              <span>{erroResumoVariacoes}</span>
              <button
                type="button"
                className="btn-action"
                onClick={() => void carregarVariacoesResumo()}
              >
                Recarregar variações
              </button>
            </div>
          )}

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Estoque / Var.</th>
                  <th>Status</th>
                  <th className="col-acoes">Ações</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  <tr>
                    <td colSpan={6} className="empty-row">
                      Carregando produtos...
                    </td>
                  </tr>
                ) : produtos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-row">
                      {temFiltros
                        ? "Nenhum produto corresponde aos filtros aplicados."
                        : 'Nenhum produto cadastrado. Clique em "+ Novo Produto" para começar.'}
                    </td>
                  </tr>
                ) : (
                  produtos.map((produto) => {
                    const vars =
                      variacoesPorProduto[produto.id] ??
                      produto.variacoes ??
                      [];
                    const qtdVariacoes = vars.length;
                    const estoqueTotal = calcularEstoque(vars);
                    const qtdBaixo = contarEstoqueBaixo(vars);
                    const faixaPreco = formatarFaixaPreco(vars);
                    const estaAtivo = produto.ativo !== false;

                    return (
                      <tr key={produto.id}>
                        <td className="col-id">#{produto.id}</td>
                        <td>
                          <div className="produto-nome">{produto.nome}</div>
                          {produto.descricao && (
                            <div className="produto-desc">
                              {produto.descricao}
                            </div>
                          )}
                        </td>
                        <td>{produto.categoria || "—"}</td>
                        <td>
                          <div className="produto-var-resumo">
                            <span>
                              {qtdVariacoes > 0
                                ? `${estoqueTotal} un. (${qtdVariacoes} var.)`
                                : "0 var."}
                            </span>
                            {qtdBaixo > 0 && (
                              <span
                                className="estoque-baixo-tag"
                                title={`${qtdBaixo} variação(ões) com estoque baixo`}
                              >
                                {qtdBaixo} em baixa
                              </span>
                            )}
                          </div>
                          {faixaPreco && (
                            <div className="produto-desc">{faixaPreco}</div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              estaAtivo ? "ativo" : "inativo"
                            }`}
                          >
                            {estaAtivo ? "Ativo" : "Inativo"}
                          </span>
                        </td>
                        <td className="col-acoes">
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn-action btn-action-navy"
                              onClick={() => abrirVariacoes(produto)}
                            >
                              Variações ({qtdVariacoes})
                            </button>
                            <button
                              type="button"
                              className="btn-action"
                              onClick={() => abrirVisualizar(produto)}
                            >
                              Ver
                            </button>
                            <button
                              type="button"
                              className="btn-action"
                              onClick={() => abrirEditar(produto)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-action danger"
                              onClick={() => abrirExcluir(produto)}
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

          {!carregando && total > 0 && (
            <div className="produtos-paginacao">
              <span className="paginacao-info">
                Página {pagina} de {totalPaginas}
              </span>
              <div className="paginacao-actions">
                <button
                  type="button"
                  className="btn-action"
                  onClick={() => {
                    setCarregando(true);
                    setPagina((prev) => Math.max(1, prev - 1));
                  }}
                  disabled={pagina <= 1}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="btn-action"
                  onClick={() => {
                    setCarregando(true);
                    setPagina((prev) => Math.min(totalPaginas, prev + 1));
                  }}
                  disabled={pagina >= totalPaginas}
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <VariacoesVisaoGeral
          produtos={produtosParaSelect}
          variacoes={todasVariacoes}
          carregando={carregandoVariacoes}
          erro={erroResumoVariacoes}
          onRecarregar={() => {
            void carregarVariacoesResumo();
            void carregarTodosProdutosLookup();
          }}
          onAbrirVariacoesProduto={abrirVariacoes}
          onVariacaoAtualizada={handleVariacaoAtualizada}
          onVariacaoRemovida={handleVariacaoRemovida}
          onFeedback={setFeedback}
        />
      )}

      {(modalModo === "criar" || modalModo === "editar") && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className={`modal-panel ${
              modalModo === "criar" && etapaCriacao === "variacoes"
                ? "modal-wide"
                : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-produto-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-produto-titulo">
                {modalModo === "criar"
                  ? etapaCriacao === "produto"
                    ? "Novo Produto"
                    : `Novo Produto — Variações de ${selecionado?.nome}`
                  : `Editar Produto #${selecionado?.id}`}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
                disabled={ocupadoModal}
              >
                ✕
              </button>
            </div>

            {modalModo === "criar" && (
              <div className="criacao-steps" aria-label="Etapas do cadastro">
                <span
                  className={`criacao-step ${
                    etapaCriacao === "produto" ? "active" : "done"
                  }`}
                >
                  1. Dados do produto
                </span>
                <span className="criacao-step-sep" aria-hidden="true">
                  →
                </span>
                <span
                  className={`criacao-step ${
                    etapaCriacao === "variacoes" ? "active" : ""
                  }`}
                >
                  2. Variações do produto
                </span>
              </div>
            )}

            {modalModo === "criar" &&
            etapaCriacao === "variacoes" &&
            selecionado ? (
              <>
                <div className="modal-content">
                  {feedbackModal && (
                    <div className="produtos-feedback">{feedbackModal}</div>
                  )}

                  <VariacoesGerenciador
                    produto={selecionado}
                    variacoes={variacoesSelecionado}
                    abrirFormularioInicial={true}
                    ocupadoExterno={salvando}
                    onOcupadoChange={setOcupadoGerenciador}
                    onVariacaoCriada={handleVariacaoCriada}
                    onVariacaoAtualizada={handleVariacaoAtualizada}
                    onVariacaoRemovida={handleVariacaoRemovida}
                    onFeedback={setFeedbackModal}
                  />
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setModalModo("fechado");
                      setEtapaCriacao("produto");
                      setFeedbackModal("");
                      setFeedback(
                        variacoesSelecionado.length > 0
                          ? `Produto "${selecionado.nome}" salvo com ${variacoesSelecionado.length} variação(ões).`
                          : `Produto "${selecionado.nome}" cadastrado com sucesso.`
                      );
                    }}
                    disabled={ocupadoModal}
                  >
                    Concluir
                  </button>
                </div>
              </>
            ) : (
              <form className="modal-form" onSubmit={handleSubmitProduto}>
                {erroModal && <div className="produtos-alert">{erroModal}</div>}

                <div className="form-field">
                  <label htmlFor="produto-nome">Nome *</label>
                  <input
                    id="produto-nome"
                    type="text"
                    placeholder="Ex.: Camiseta Básica"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="produto-categoria">Categoria *</label>
                  <input
                    id="produto-categoria"
                    type="text"
                    placeholder="Ex.: Vestuário"
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="produto-descricao">Descrição</label>
                  <textarea
                    id="produto-descricao"
                    rows={3}
                    placeholder="Detalhes do produto (opcional)"
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                  />
                </div>

                {modalModo === "editar" && (
                  <label className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={ativo}
                      onChange={(e) => setAtivo(e.target.checked)}
                    />
                    <span>Produto ativo</span>
                  </label>
                )}

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={fecharModal}
                    disabled={salvando}
                  >
                    Cancelar
                  </button>
                  {modalModo === "criar" ? (
                    <>
                      <button
                        type="submit"
                        className="btn-secondary"
                        disabled={salvando}
                      >
                        {salvando ? "Salvando..." : "Salvar produto"}
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void salvarProduto(true)}
                        disabled={salvando}
                      >
                        {salvando
                          ? "Salvando..."
                          : "Salvar e adicionar variações"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={salvando}
                    >
                      {salvando ? "Salvando..." : "Salvar alterações"}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {modalModo === "criar-variacao" && (
        <div className="modal-backdrop" onClick={fecharModal}>
          <div
            className="modal-panel modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-criar-variacao-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-criar-variacao-titulo">Nova Variação</h3>
              <button
                type="button"
                className="modal-close"
                onClick={fecharModal}
                aria-label="Fechar"
                disabled={salvandoCriarVarModal}
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              {feedbackModal && (
                <div className="produtos-feedback">{feedbackModal}</div>
              )}

              <VariacaoForm
                titulo="Cadastrar variação de produto"
                produtosOpcoes={produtosParaSelect}
                produtoIdSelecionado={varProdutoId}
                onProdutoIdChange={setVarProdutoId}
                salvando={salvandoCriarVarModal}
                erro={erroCriarVarModal}
                permitirCriarOutra={true}
                onSubmit={handleSalvarNovaVariacaoGlobal}
                onCancelar={fecharModal}
              />
            </div>
          </div>
        </div>
      )}

      {(modalModo === "visualizar" || modalModo === "variacoes") &&
        selecionado && (
          <div className="modal-backdrop" onClick={fecharModal}>
            <div
              className="modal-panel modal-wide"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-ver-titulo"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3 id="modal-ver-titulo">
                  {modalModo === "variacoes"
                    ? `Variações — ${selecionado.nome} (#${selecionado.id})`
                    : `Produto #${selecionado.id} — ${selecionado.nome}`}
                </h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={fecharModal}
                  aria-label="Fechar"
                  disabled={ocupadoModal}
                >
                  ✕
                </button>
              </div>

              <div className="modal-content">
                {feedbackModal && (
                  <div className="produtos-feedback">{feedbackModal}</div>
                )}
                {erroModal && <div className="produtos-alert">{erroModal}</div>}
                {carregandoDetalhe && (
                  <p className="detalhe-status">
                    Atualizando dados do produto...
                  </p>
                )}

                {modalModo === "visualizar" ? (
                  <dl className="detalhe-grid">
                    <div>
                      <dt>Categoria</dt>
                      <dd>{selecionado.categoria || "—"}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>
                        <span
                          className={`status-badge ${
                            selecionado.ativo !== false ? "ativo" : "inativo"
                          }`}
                        >
                          {selecionado.ativo !== false ? "Ativo" : "Inativo"}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt>Criado em</dt>
                      <dd>{formatarData(selecionado.criadoEm)}</dd>
                    </div>
                    <div>
                      <dt>Atualizado em</dt>
                      <dd>{formatarData(selecionado.atualizadoEm)}</dd>
                    </div>
                    <div className="detalhe-full">
                      <dt>Descrição</dt>
                      <dd>{selecionado.descricao || "Sem descrição."}</dd>
                    </div>
                  </dl>
                ) : (
                  <div className="produto-meta-strip">
                    <span>
                      Categoria:{" "}
                      <strong>{selecionado.categoria || "—"}</strong>
                    </span>
                    <span
                      className={`status-badge ${
                        selecionado.ativo !== false ? "ativo" : "inativo"
                      }`}
                    >
                      {selecionado.ativo !== false ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                )}

                <VariacoesGerenciador
                  key={selecionado.id}
                  produto={selecionado}
                  variacoes={variacoesSelecionado}
                  ocupadoExterno={salvando}
                  onOcupadoChange={setOcupadoGerenciador}
                  onVariacaoCriada={handleVariacaoCriada}
                  onVariacaoAtualizada={handleVariacaoAtualizada}
                  onVariacaoRemovida={handleVariacaoRemovida}
                  onFeedback={setFeedbackModal}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={fecharModal}
                  disabled={ocupadoModal}
                >
                  Fechar
                </button>
                {modalModo === "variacoes" ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setModalModo("visualizar")}
                    disabled={ocupadoModal}
                  >
                    Ver detalhes do produto
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => abrirEditar(selecionado)}
                    disabled={ocupadoModal}
                  >
                    Editar produto
                  </button>
                )}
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
            aria-labelledby="modal-excluir-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-excluir-titulo">Apagar produto</h3>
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
                Tem certeza de que deseja apagar{" "}
                <strong>{selecionado.nome}</strong> (#{selecionado.id})? Esta
                ação não pode ser desfeita.
              </p>
              {variacoesSelecionado.length > 0 && (
                <div className="delete-warning delete-warning-row">
                  <span>
                    Este produto possui {variacoesSelecionado.length}{" "}
                    {variacoesSelecionado.length === 1
                      ? "variação vinculada"
                      : "variações vinculadas"}
                    . Remova as variações antes de apagar o produto.
                  </span>
                  <button
                    type="button"
                    className="btn-action"
                    onClick={() => abrirVariacoes(selecionado)}
                    disabled={salvando}
                  >
                    Gerenciar variações
                  </button>
                </div>
              )}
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
