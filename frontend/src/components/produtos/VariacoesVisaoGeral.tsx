import { useEffect, useMemo, useState } from "react";
import type { Produto, Variacao } from "../../services/produtos";
import {
  atualizarVariacao,
  removerVariacao,
  type VariacaoCriarPayload,
} from "../../services/variacoes";
import { VariacaoForm } from "./VariacaoForm";
import {
  calcularEstoque,
  contarEstoqueBaixo,
  extrairMensagemErro,
  formatarPreco,
  variacaoComEstoqueBaixo,
} from "./produtosUtils";

type FiltroStatus = "" | "true" | "false";
type FiltroEstoque = "" | "baixo" | "normal";

interface VariacoesVisaoGeralProps {
  produtos: Produto[];
  variacoes: Variacao[];
  carregando: boolean;
  erro: string;
  onRecarregar: () => void;
  onAbrirVariacoesProduto: (produto: Produto) => void;
  onVariacaoAtualizada: (atualizada: Variacao) => void;
  onVariacaoRemovida: (variacaoId: number) => void;
  onFeedback: (mensagem: string) => void;
}

export function VariacoesVisaoGeral({
  produtos,
  variacoes,
  carregando,
  erro,
  onRecarregar,
  onAbrirVariacoesProduto,
  onVariacaoAtualizada,
  onVariacaoRemovida,
  onFeedback,
}: VariacoesVisaoGeralProps) {
  const [busca, setBusca] = useState("");
  const [produtoFiltroId, setProdutoFiltroId] = useState<string>("");
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("");
  const [filtroEstoque, setFiltroEstoque] = useState<FiltroEstoque>("");

  const [editando, setEditando] = useState<Variacao | null>(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [erroEdicao, setErroEdicao] = useState("");

  const [erroAcao, setErroAcao] = useState("");
  const [confirmarExcluirId, setConfirmarExcluirId] = useState<number | null>(
    null
  );
  const [removendoId, setRemovendoId] = useState<number | null>(null);
  const [atualizandoId, setAtualizandoId] = useState<number | null>(null);

  const produtosPorId = useMemo(() => {
    const mapa: Record<number, Produto> = {};
    for (const p of produtos) {
      mapa[p.id] = p;
    }
    return mapa;
  }, [produtos]);

  const variacoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return variacoes.filter((v) => {
      const produto = produtosPorId[v.produtoId];
      if (produtoFiltroId && v.produtoId !== Number(produtoFiltroId)) {
        return false;
      }
      if (filtroStatus === "true" && v.ativo === false) return false;
      if (filtroStatus === "false" && v.ativo !== false) return false;
      if (filtroEstoque === "baixo" && !variacaoComEstoqueBaixo(v)) {
        return false;
      }
      if (filtroEstoque === "normal" && variacaoComEstoqueBaixo(v)) {
        return false;
      }
      if (termo) {
        const matchSku = v.sku.toLowerCase().includes(termo);
        const matchTam = (v.tamanho ?? "").toLowerCase().includes(termo);
        const matchCor = (v.cor ?? "").toLowerCase().includes(termo);
        const matchProd = (produto?.nome ?? "").toLowerCase().includes(termo);
        if (!matchSku && !matchTam && !matchCor && !matchProd) return false;
      }
      return true;
    });
  }, [
    variacoes,
    produtosPorId,
    busca,
    produtoFiltroId,
    filtroStatus,
    filtroEstoque,
  ]);

  const totalEstoque = calcularEstoque(variacoesFiltradas);
  const totalBaixo = contarEstoqueBaixo(variacoesFiltradas);
  const temFiltros = Boolean(
    busca.trim() ||
      produtoFiltroId !== "" ||
      filtroStatus !== "" ||
      filtroEstoque !== ""
  );

  const ocupado =
    salvandoEdicao || removendoId !== null || atualizandoId !== null;

  useEffect(() => {
    if (!editando) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !salvandoEdicao) {
        setEditando(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editando, salvandoEdicao]);

  function limparFiltros() {
    setBusca("");
    setProdutoFiltroId("");
    setFiltroStatus("");
    setFiltroEstoque("");
  }

  async function handleSalvarEdicao(
    payload: VariacaoCriarPayload
  ): Promise<boolean> {
    if (!editando) return false;
    setSalvandoEdicao(true);
    setErroEdicao("");

    try {
      const atualizada = await atualizarVariacao(editando.id, payload);
      onVariacaoAtualizada(atualizada);
      onFeedback("Variação atualizada com sucesso.");
      setEditando(null);
      return true;
    } catch (err) {
      setErroEdicao(extrairMensagemErro(err, "Erro ao salvar variação."));
      return false;
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function handleAjustarEstoque(variacao: Variacao, delta: number) {
    const atual = Number(variacao.quantidadeEstoque) || 0;
    const novoEstoque = Math.max(0, atual + delta);
    if (novoEstoque === atual) return;

    setAtualizandoId(variacao.id);
    setErroAcao("");

    try {
      const atualizada = await atualizarVariacao(variacao.id, {
        quantidadeEstoque: novoEstoque,
      });
      onVariacaoAtualizada(atualizada);
    } catch (err) {
      setErroAcao(extrairMensagemErro(err, "Erro ao atualizar estoque."));
    } finally {
      setAtualizandoId(null);
    }
  }

  async function handleAlternarStatus(variacao: Variacao) {
    const proximoAtivo = variacao.ativo === false;
    setAtualizandoId(variacao.id);
    setErroAcao("");

    try {
      const atualizada = await atualizarVariacao(variacao.id, {
        ativo: proximoAtivo,
      });
      onVariacaoAtualizada(atualizada);
      onFeedback(
        proximoAtivo
          ? `Variação ${atualizada.sku} ativada.`
          : `Variação ${atualizada.sku} desativada.`
      );
    } catch (err) {
      setErroAcao(
        extrairMensagemErro(err, "Erro ao alterar status da variação.")
      );
    } finally {
      setAtualizandoId(null);
    }
  }

  async function handleConfirmarExclusao(variacaoId: number) {
    setRemovendoId(variacaoId);
    setErroAcao("");

    try {
      await removerVariacao(variacaoId);
      onVariacaoRemovida(variacaoId);
      setConfirmarExcluirId(null);
      onFeedback("Variação removida com sucesso.");
    } catch (err) {
      setErroAcao(extrairMensagemErro(err, "Erro ao apagar variação."));
      setConfirmarExcluirId(null);
    } finally {
      setRemovendoId(null);
    }
  }

  return (
    <>
      <div className="produtos-toolbar">
        <div className="produtos-filtros">
          <input
            type="search"
            className="produtos-search"
            placeholder="Buscar SKU, tamanho, cor ou produto..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar variações"
          />
          <select
            className="produtos-select variacoes-select-produto"
            value={produtoFiltroId}
            onChange={(e) => setProdutoFiltroId(e.target.value)}
            aria-label="Filtrar por produto"
          >
            <option value="">Todos os produtos</option>
            {produtos.map((prod) => (
              <option key={prod.id} value={prod.id}>
                #{prod.id} — {prod.nome}
              </option>
            ))}
          </select>
          <select
            className="produtos-select"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as FiltroStatus)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="true">Ativas</option>
            <option value="false">Inativas</option>
          </select>
          <select
            className="produtos-select"
            value={filtroEstoque}
            onChange={(e) => setFiltroEstoque(e.target.value as FiltroEstoque)}
            aria-label="Filtrar por nível de estoque"
          >
            <option value="">Todo estoque</option>
            <option value="baixo">Estoque baixo</option>
            <option value="normal">Estoque adequado</option>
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
          {variacoesFiltradas.length}{" "}
          {variacoesFiltradas.length === 1 ? "variação" : "variações"} ·{" "}
          {totalEstoque} un.
          {totalBaixo > 0 ? ` · ${totalBaixo} em baixa` : ""}
        </span>
      </div>

      {erro && (
        <div className="produtos-alert">
          <span>{erro}</span>
          <button type="button" className="btn-action" onClick={onRecarregar}>
            Tentar novamente
          </button>
        </div>
      )}

      {erroAcao && <div className="produtos-alert">{erroAcao}</div>}

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produto</th>
              <th>Tamanho</th>
              <th>Cor</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Mín.</th>
              <th>Status</th>
              <th className="col-acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr>
                <td colSpan={9} className="empty-row">
                  Carregando variações...
                </td>
              </tr>
            ) : variacoesFiltradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="empty-row">
                  {temFiltros
                    ? "Nenhuma variação corresponde aos filtros aplicados."
                    : 'Nenhuma variação cadastrada. Clique em "+ Nova Variação" para começar.'}
                </td>
              </tr>
            ) : (
              variacoesFiltradas.map((v) => {
                const produto = produtosPorId[v.produtoId];
                const estoqueBaixo = variacaoComEstoqueBaixo(v);
                const estaAtiva = v.ativo !== false;
                const confirmando = confirmarExcluirId === v.id;
                const removendoEsta = removendoId === v.id;
                const atualizandoEsta = atualizandoId === v.id;

                return (
                  <tr key={v.id}>
                    <td className="col-sku">{v.sku}</td>
                    <td>
                      {produto ? (
                        <button
                          type="button"
                          className="link-produto"
                          onClick={() => onAbrirVariacoesProduto(produto)}
                        >
                          <span className="produto-nome">{produto.nome}</span>
                          <span className="produto-desc">
                            #{produto.id} · {produto.categoria}
                          </span>
                        </button>
                      ) : (
                        <span className="col-id">Produto #{v.produtoId}</span>
                      )}
                    </td>
                    <td>{v.tamanho || "—"}</td>
                    <td>{v.cor || "—"}</td>
                    <td>{formatarPreco(v.preco)}</td>
                    <td>
                      <div className="estoque-controle">
                        <button
                          type="button"
                          className="btn-qty"
                          onClick={() => void handleAjustarEstoque(v, -1)}
                          disabled={
                            ocupado || Number(v.quantidadeEstoque) <= 0
                          }
                          title="Diminuir 1 unidade"
                          aria-label={`Diminuir estoque de ${v.sku}`}
                        >
                          −
                        </button>
                        <span
                          className={`estoque-valor ${
                            estoqueBaixo ? "estoque-baixo" : ""
                          }`}
                        >
                          {v.quantidadeEstoque}
                        </span>
                        <button
                          type="button"
                          className="btn-qty"
                          onClick={() => void handleAjustarEstoque(v, 1)}
                          disabled={ocupado}
                          title="Aumentar 1 unidade"
                          aria-label={`Aumentar estoque de ${v.sku}`}
                        >
                          +
                        </button>
                        {estoqueBaixo && (
                          <span className="estoque-baixo-tag">Baixo</span>
                        )}
                      </div>
                    </td>
                    <td>{v.estoqueMinimo ?? "—"}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          estaAtiva ? "ativo" : "inativo"
                        }`}
                      >
                        {estaAtiva ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td className="col-acoes">
                      <div className="row-actions">
                        {confirmando ? (
                          <>
                            <button
                              type="button"
                              className="btn-action"
                              onClick={() => setConfirmarExcluirId(null)}
                              disabled={removendoEsta}
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              className="btn-action danger"
                              onClick={() => void handleConfirmarExclusao(v.id)}
                              disabled={removendoEsta}
                            >
                              {removendoEsta ? "Apagando..." : "Confirmar"}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-action"
                              onClick={() => void handleAlternarStatus(v)}
                              disabled={ocupado || atualizandoEsta}
                            >
                              {atualizandoEsta
                                ? "..."
                                : estaAtiva
                                ? "Desativar"
                                : "Ativar"}
                            </button>
                            <button
                              type="button"
                              className="btn-action"
                              onClick={() => {
                                setErroEdicao("");
                                setEditando(v);
                              }}
                              disabled={ocupado}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-action danger"
                              onClick={() => {
                                setErroAcao("");
                                setConfirmarExcluirId(v.id);
                              }}
                              disabled={ocupado}
                            >
                              Apagar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {editando && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!salvandoEdicao) setEditando(null);
          }}
        >
          <div
            className="modal-panel modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-editar-variacao-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="modal-editar-variacao-titulo">
                Editar Variação #{editando.id}
                {produtosPorId[editando.produtoId]
                  ? ` — ${produtosPorId[editando.produtoId].nome}`
                  : ""}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setEditando(null)}
                aria-label="Fechar"
                disabled={salvandoEdicao}
              >
                ✕
              </button>
            </div>

            <div className="modal-content">
              <VariacaoForm
                key={editando.id}
                titulo={`Dados da variação (${editando.sku})`}
                produtoNome={produtosPorId[editando.produtoId]?.nome ?? ""}
                variacaoInicial={editando}
                salvando={salvandoEdicao}
                erro={erroEdicao}
                onSubmit={handleSalvarEdicao}
                onCancelar={() => setEditando(null)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
