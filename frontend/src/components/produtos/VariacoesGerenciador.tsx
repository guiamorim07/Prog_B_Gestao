import { useMemo, useState } from "react";
import type { Produto, Variacao } from "../../services/produtos";
import {
  atualizarVariacao,
  criarVariacao,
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

type FiltroVarStatus = "" | "true" | "false";

interface VariacoesGerenciadorProps {
  produto: Produto;
  variacoes: Variacao[];
  abrirFormularioInicial?: boolean;
  ocupadoExterno?: boolean;
  onOcupadoChange?: (ocupado: boolean) => void;
  onVariacaoCriada: (nova: Variacao) => void;
  onVariacaoAtualizada: (atualizada: Variacao) => void;
  onVariacaoRemovida: (variacaoId: number) => void;
  onFeedback?: (mensagem: string) => void;
}

export function VariacoesGerenciador({
  produto,
  variacoes,
  abrirFormularioInicial = false,
  ocupadoExterno = false,
  onOcupadoChange,
  onVariacaoCriada,
  onVariacaoAtualizada,
  onVariacaoRemovida,
  onFeedback,
}: VariacoesGerenciadorProps) {
  const [formAberto, setFormAberto] = useState(abrirFormularioInicial);
  const [editando, setEditando] = useState<Variacao | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmarExcluirId, setConfirmarExcluirId] = useState<number | null>(
    null
  );
  const [removendoId, setRemovendoId] = useState<number | null>(null);
  const [atualizandoRapidoId, setAtualizandoRapidoId] = useState<number | null>(
    null
  );

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<FiltroVarStatus>("");
  const [somenteEstoqueBaixo, setSomenteEstoqueBaixo] = useState(false);

  const ocupado =
    ocupadoExterno ||
    salvando ||
    removendoId !== null ||
    atualizandoRapidoId !== null;

  function definirOcupado(estado: boolean) {
    onOcupadoChange?.(estado);
  }

  function abrirCriar() {
    setEditando(null);
    setErro("");
    setConfirmarExcluirId(null);
    setFormAberto(true);
  }

  function abrirEditar(variacao: Variacao) {
    setEditando(variacao);
    setErro("");
    setConfirmarExcluirId(null);
    setFormAberto(true);
  }

  function fecharForm() {
    setFormAberto(false);
    setEditando(null);
    setErro("");
  }

  async function handleSalvar(
    payload: VariacaoCriarPayload,
    criarOutra: boolean
  ): Promise<boolean> {
    setSalvando(true);
    definirOcupado(true);
    setErro("");

    try {
      if (!editando) {
        const criada = await criarVariacao(produto.id, payload);
        onVariacaoCriada(criada);
        onFeedback?.("Variação adicionada com sucesso.");
        if (!criarOutra) {
          setFormAberto(false);
        }
      } else {
        const atualizada = await atualizarVariacao(editando.id, payload);
        onVariacaoAtualizada(atualizada);
        onFeedback?.("Variação atualizada com sucesso.");
        setFormAberto(false);
        setEditando(null);
      }
      return true;
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao salvar variação."));
      return false;
    } finally {
      setSalvando(false);
      definirOcupado(false);
    }
  }

  async function handleAjustarEstoque(variacao: Variacao, delta: number) {
    const atual = Number(variacao.quantidadeEstoque) || 0;
    const novoEstoque = Math.max(0, atual + delta);
    if (novoEstoque === atual) return;

    setAtualizandoRapidoId(variacao.id);
    definirOcupado(true);
    setErro("");

    try {
      const atualizada = await atualizarVariacao(variacao.id, {
        quantidadeEstoque: novoEstoque,
      });
      onVariacaoAtualizada(atualizada);
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao atualizar estoque."));
    } finally {
      setAtualizandoRapidoId(null);
      definirOcupado(false);
    }
  }

  async function handleAlternarStatus(variacao: Variacao) {
    const proximoAtivo = variacao.ativo === false;
    setAtualizandoRapidoId(variacao.id);
    definirOcupado(true);
    setErro("");

    try {
      const atualizada = await atualizarVariacao(variacao.id, {
        ativo: proximoAtivo,
      });
      onVariacaoAtualizada(atualizada);
      onFeedback?.(
        proximoAtivo
          ? `Variação ${atualizada.sku} ativada.`
          : `Variação ${atualizada.sku} desativada.`
      );
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao alterar status da variação."));
    } finally {
      setAtualizandoRapidoId(null);
      definirOcupado(false);
    }
  }

  async function handleConfirmarExclusao(variacaoId: number) {
    setRemovendoId(variacaoId);
    definirOcupado(true);
    setErro("");

    try {
      await removerVariacao(variacaoId);
      onVariacaoRemovida(variacaoId);
      setConfirmarExcluirId(null);
      if (editando?.id === variacaoId) {
        fecharForm();
      }
      onFeedback?.("Variação removida com sucesso.");
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao apagar variação."));
      setConfirmarExcluirId(null);
    } finally {
      setRemovendoId(null);
      definirOcupado(false);
    }
  }

  const variacoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return variacoes.filter((v) => {
      if (termo) {
        const matchSku = v.sku.toLowerCase().includes(termo);
        const matchTam = (v.tamanho ?? "").toLowerCase().includes(termo);
        const matchCor = (v.cor ?? "").toLowerCase().includes(termo);
        if (!matchSku && !matchTam && !matchCor) return false;
      }
      if (filtroStatus === "true" && v.ativo === false) return false;
      if (filtroStatus === "false" && v.ativo !== false) return false;
      if (somenteEstoqueBaixo && !variacaoComEstoqueBaixo(v)) return false;
      return true;
    });
  }, [variacoes, busca, filtroStatus, somenteEstoqueBaixo]);

  const totalAtivas = variacoes.filter((v) => v.ativo !== false).length;
  const estoqueTotal = calcularEstoque(variacoes);
  const qtdEstoqueBaixo = contarEstoqueBaixo(variacoes);
  const temFiltrosLocais = Boolean(
    busca.trim() || filtroStatus !== "" || somenteEstoqueBaixo
  );

  return (
    <div className="variacoes-section">
      <div className="variacoes-resumo">
        <div className="resumo-card">
          <span className="resumo-label">Variações</span>
          <strong className="resumo-valor">{variacoes.length}</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Ativas</span>
          <strong className="resumo-valor">{totalAtivas}</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Estoque total</span>
          <strong className="resumo-valor">{estoqueTotal} un.</strong>
        </div>
        <div className="resumo-card">
          <span className="resumo-label">Estoque baixo</span>
          <strong
            className={`resumo-valor ${
              qtdEstoqueBaixo > 0 ? "estoque-baixo" : ""
            }`}
          >
            {qtdEstoqueBaixo}
          </strong>
        </div>
      </div>

      <div className="variacoes-header">
        <h4>Variações ({variacoes.length})</h4>
        {!formAberto && (
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={abrirCriar}
            disabled={ocupado}
          >
            + Nova variação
          </button>
        )}
      </div>

      {erro && !formAberto && <div className="produtos-alert">{erro}</div>}

      {formAberto && (
        <VariacaoForm
          key={editando ? `edit-${editando.id}` : "nova"}
          titulo={
            editando ? `Editar variação #${editando.id}` : "Nova variação"
          }
          produtoNome={produto.nome}
          variacaoInicial={editando}
          salvando={salvando}
          erro={erro}
          permitirCriarOutra={!editando}
          onSubmit={handleSalvar}
          onCancelar={fecharForm}
        />
      )}

      {variacoes.length > 0 && (
        <div className="variacoes-filtros">
          <input
            type="search"
            className="produtos-search"
            placeholder="Filtrar por SKU, tamanho ou cor..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Filtrar variações do produto"
          />
          <select
            className="produtos-select"
            value={filtroStatus}
            onChange={(e) =>
              setFiltroStatus(e.target.value as FiltroVarStatus)
            }
            aria-label="Filtrar variações por status"
          >
            <option value="">Todos os status</option>
            <option value="true">Ativas</option>
            <option value="false">Inativas</option>
          </select>
          <label className="form-checkbox variacao-check-filtro">
            <input
              type="checkbox"
              checked={somenteEstoqueBaixo}
              onChange={(e) => setSomenteEstoqueBaixo(e.target.checked)}
            />
            <span>Estoque baixo</span>
          </label>
          {temFiltrosLocais && (
            <button
              type="button"
              className="btn-action"
              onClick={() => {
                setBusca("");
                setFiltroStatus("");
                setSomenteEstoqueBaixo(false);
              }}
            >
              Limpar
            </button>
          )}
        </div>
      )}

      {variacoes.length === 0 ? (
        <p className="variacoes-empty">
          Nenhuma variação cadastrada para este produto. Clique em &quot;+ Nova
          variação&quot; para adicionar.
        </p>
      ) : variacoesFiltradas.length === 0 ? (
        <p className="variacoes-empty">
          Nenhuma variação corresponde aos filtros aplicados.
        </p>
      ) : (
        <div className="table-wrapper">
          <table className="data-table variacoes-table">
            <thead>
              <tr>
                <th>SKU</th>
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
              {variacoesFiltradas.map((v) => {
                const estoqueBaixo = variacaoComEstoqueBaixo(v);
                const estaAtiva = v.ativo !== false;
                const confirmando = confirmarExcluirId === v.id;
                const removendoEsta = removendoId === v.id;
                const atualizandoEsta = atualizandoRapidoId === v.id;

                return (
                  <tr key={v.id}>
                    <td className="col-sku">{v.sku}</td>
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
                              onClick={() => abrirEditar(v)}
                              disabled={ocupado}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-action danger"
                              onClick={() => {
                                setErro("");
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
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
