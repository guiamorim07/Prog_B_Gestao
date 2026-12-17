import { useRef, useState, type FormEvent } from "react";
import type { Produto, Variacao } from "../../services/produtos";
import type { VariacaoCriarPayload } from "../../services/variacoes";
import { sugerirSku } from "./produtosUtils";

interface VariacaoFormProps {
  titulo: string;
  produtoNome?: string;
  produtosOpcoes?: Produto[];
  produtoIdSelecionado?: number | "";
  onProdutoIdChange?: (id: number | "") => void;
  variacaoInicial?: Variacao | null;
  salvando: boolean;
  erro: string;
  permitirCriarOutra?: boolean;
  autoFocus?: boolean;
  onSubmit: (
    payload: VariacaoCriarPayload,
    criarOutra: boolean
  ) => Promise<boolean>;
  onCancelar: () => void;
}

export function VariacaoForm({
  titulo,
  produtoNome = "",
  produtosOpcoes,
  produtoIdSelecionado = "",
  onProdutoIdChange,
  variacaoInicial,
  salvando,
  erro,
  permitirCriarOutra = false,
  autoFocus = true,
  onSubmit,
  onCancelar,
}: VariacaoFormProps) {
  const editando = Boolean(variacaoInicial);
  const precoInicial = variacaoInicial ? Number(variacaoInicial.preco) : NaN;

  const [sku, setSku] = useState(variacaoInicial?.sku ?? "");
  const [tamanho, setTamanho] = useState(variacaoInicial?.tamanho ?? "");
  const [cor, setCor] = useState(variacaoInicial?.cor ?? "");
  const [preco, setPreco] = useState(
    Number.isFinite(precoInicial) ? String(precoInicial) : ""
  );
  const [estoque, setEstoque] = useState(
    variacaoInicial ? String(variacaoInicial.quantidadeEstoque ?? 0) : "0"
  );
  const [estoqueMin, setEstoqueMin] = useState(
    variacaoInicial ? String(variacaoInicial.estoqueMinimo ?? 0) : "0"
  );
  const [ativo, setAtivo] = useState(
    variacaoInicial ? variacaoInicial.ativo !== false : true
  );
  const [erroLocal, setErroLocal] = useState("");
  const skuInputRef = useRef<HTMLInputElement | null>(null);
  const tamanhoInputRef = useRef<HTMLInputElement | null>(null);

  const nomeParaSku =
    produtosOpcoes && typeof produtoIdSelecionado === "number"
      ? produtosOpcoes.find((p) => p.id === produtoIdSelecionado)?.nome ?? ""
      : produtoNome;

  async function enviar(criarOutra: boolean) {
    setErroLocal("");

    if (produtosOpcoes && typeof produtoIdSelecionado !== "number") {
      setErroLocal("Selecione o produto para esta variação.");
      return;
    }

    const skuLimpo = sku.trim();
    const tamanhoLimpo = tamanho.trim();
    const corLimpa = cor.trim();

    if (!skuLimpo || !tamanhoLimpo || !corLimpa) {
      setErroLocal("SKU, tamanho e cor são obrigatórios.");
      return;
    }

    if (preco.trim() === "") {
      setErroLocal("Informe o preço.");
      return;
    }
    const precoNum = Number(preco.trim().replace(",", "."));
    if (!Number.isFinite(precoNum) || precoNum < 0) {
      setErroLocal("O preço deve ser um número válido maior ou igual a zero.");
      return;
    }

    if (estoque.trim() === "" || estoqueMin.trim() === "") {
      setErroLocal("Informe o estoque atual e o estoque mínimo.");
      return;
    }
    const estoqueNum = Number(estoque);
    const estoqueMinNum = Number(estoqueMin);
    if (
      !Number.isInteger(estoqueNum) ||
      estoqueNum < 0 ||
      !Number.isInteger(estoqueMinNum) ||
      estoqueMinNum < 0
    ) {
      setErroLocal(
        "Estoque atual e estoque mínimo devem ser números inteiros não negativos."
      );
      return;
    }

    const sucesso = await onSubmit(
      {
        sku: skuLimpo,
        tamanho: tamanhoLimpo,
        cor: corLimpa,
        preco: precoNum,
        quantidadeEstoque: estoqueNum,
        estoqueMinimo: estoqueMinNum,
        ativo,
      },
      criarOutra
    );

    if (sucesso && criarOutra && !editando) {
      // Mantém cor, preço, estoque mínimo e status para agilizar cadastro em sequência (ex.: P, M, G)
      setSku("");
      setTamanho("");
      setEstoque("0");
      window.requestAnimationFrame(() => {
        if (cor.trim()) {
          tamanhoInputRef.current?.focus();
        } else {
          skuInputRef.current?.focus();
        }
      });
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void enviar(false);
  }

  const mensagemErro = erroLocal || erro;

  return (
    <form className="variacao-form" onSubmit={handleSubmit}>
      <div className="variacao-form-head">
        <h5 className="variacao-form-title">{titulo}</h5>
        {nomeParaSku && (
          <button
            type="button"
            className="btn-action"
            onClick={() => setSku(sugerirSku(nomeParaSku, cor, tamanho))}
            disabled={salvando}
            title="Gerar sugestão de SKU a partir do produto, cor e tamanho"
          >
            Sugerir SKU
          </button>
        )}
      </div>

      {mensagemErro && <div className="produtos-alert">{mensagemErro}</div>}

      {produtosOpcoes && (
        <div className="form-field">
          <label htmlFor="var-produto-id">Produto *</label>
          <select
            id="var-produto-id"
            className="form-select"
            value={produtoIdSelecionado}
            onChange={(e) => {
              const val = e.target.value;
              onProdutoIdChange?.(val ? Number(val) : "");
            }}
            required
            disabled={salvando}
          >
            <option value="">Selecione um produto...</option>
            {produtosOpcoes.map((prod) => (
              <option key={prod.id} value={prod.id}>
                #{prod.id} — {prod.nome} ({prod.categoria})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="variacao-form-grid">
        <div className="form-field">
          <label htmlFor="var-sku">SKU *</label>
          <input
            ref={skuInputRef}
            id="var-sku"
            type="text"
            placeholder="Ex.: POLO-BRA-M"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            required
            autoFocus={autoFocus}
            disabled={salvando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="var-tamanho">Tamanho *</label>
          <input
            ref={tamanhoInputRef}
            id="var-tamanho"
            type="text"
            placeholder="Ex.: P, M, G, 42"
            value={tamanho}
            onChange={(e) => setTamanho(e.target.value)}
            required
            disabled={salvando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="var-cor">Cor *</label>
          <input
            id="var-cor"
            type="text"
            placeholder="Ex.: Branco"
            value={cor}
            onChange={(e) => setCor(e.target.value)}
            required
            disabled={salvando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="var-preco">Preço (R$) *</label>
          <input
            id="var-preco"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            required
            disabled={salvando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="var-estoque">Estoque atual *</label>
          <input
            id="var-estoque"
            type="number"
            step="1"
            min="0"
            value={estoque}
            onChange={(e) => setEstoque(e.target.value)}
            required
            disabled={salvando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="var-estoque-min">Estoque mínimo *</label>
          <input
            id="var-estoque-min"
            type="number"
            step="1"
            min="0"
            value={estoqueMin}
            onChange={(e) => setEstoqueMin(e.target.value)}
            required
            disabled={salvando}
          />
        </div>
      </div>

      <div className="variacao-form-footer">
        <label className="form-checkbox">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(e) => setAtivo(e.target.checked)}
            disabled={salvando}
          />
          <span>Variação ativa</span>
        </label>

        <div className="variacao-form-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancelar}
            disabled={salvando}
          >
            Cancelar
          </button>

          {!editando && permitirCriarOutra && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void enviar(true)}
              disabled={salvando}
            >
              {salvando ? "Salvando..." : "Salvar e adicionar outra"}
            </button>
          )}

          <button type="submit" className="btn-primary" disabled={salvando}>
            {salvando
              ? "Salvando..."
              : editando
              ? "Salvar variação"
              : "Adicionar variação"}
          </button>
        </div>
      </div>
    </form>
  );
}
