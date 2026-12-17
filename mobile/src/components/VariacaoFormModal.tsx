import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../contexts/ThemeContext";
import { extrairMensagemErro } from "../services/api";
import { atualizarVariacao, criarVariacao } from "../services/produtosService";
import type { Variacao } from "../types/api";

interface VariacaoFormModalProps {
  visible: boolean;
  produtoId: number;
  variacaoEdicao?: Variacao | null;
  onClose: () => void;
  onSaved: (variacao: Variacao) => void;
}

export function VariacaoFormModal({
  visible,
  produtoId,
  variacaoEdicao,
  onClose,
  onSaved,
}: VariacaoFormModalProps) {
  const { colors } = useTheme();
  const editando = Boolean(variacaoEdicao);

  const [sku, setSku] = useState("");
  const [tamanho, setTamanho] = useState("");
  const [cor, setCor] = useState("");
  const [preco, setPreco] = useState("");
  const [quantidadeEstoque, setQuantidadeEstoque] = useState("0");
  const [estoqueMinimo, setEstoqueMinimo] = useState("1");
  const [ativo, setAtivo] = useState(true);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // O modal continua montado entre aberturas; sincronize o rascunho com a variação selecionada.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErro("");
    if (variacaoEdicao) {
      setSku(variacaoEdicao.sku);
      setTamanho(variacaoEdicao.tamanho);
      setCor(variacaoEdicao.cor);
      setPreco(String(variacaoEdicao.preco));
      setQuantidadeEstoque(String(variacaoEdicao.quantidadeEstoque));
      setEstoqueMinimo(String(variacaoEdicao.estoqueMinimo));
      setAtivo(variacaoEdicao.ativo);
    } else {
      setSku("");
      setTamanho("");
      setCor("");
      setPreco("");
      setQuantidadeEstoque("0");
      setEstoqueMinimo("1");
      setAtivo(true);
    }
  }, [visible, variacaoEdicao]);

  async function handleSalvar() {
    setErro("");

    const precoNumero = Number(preco.replace(",", ".").trim());
    const estoqueNumero = Number(quantidadeEstoque.trim());
    const minimoNumero = Number(estoqueMinimo.trim());

    if (!sku.trim() || !tamanho.trim() || !cor.trim()) {
      setErro("SKU, tamanho e cor são obrigatórios.");
      return;
    }
    if (!Number.isFinite(precoNumero) || precoNumero < 0) {
      setErro("Informe um preço válido (ex.: 59.90).");
      return;
    }
    if (!Number.isInteger(estoqueNumero) || estoqueNumero < 0) {
      setErro("Quantidade em estoque deve ser um número inteiro maior ou igual a zero.");
      return;
    }
    if (!Number.isInteger(minimoNumero) || minimoNumero < 0) {
      setErro("Estoque mínimo deve ser um número inteiro maior ou igual a zero.");
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        sku: sku.trim(),
        tamanho: tamanho.trim(),
        cor: cor.trim(),
        preco: precoNumero,
        quantidadeEstoque: estoqueNumero,
        estoqueMinimo: minimoNumero,
        ativo,
      };

      const salva = variacaoEdicao
        ? await atualizarVariacao(variacaoEdicao.id, payload)
        : await criarVariacao(produtoId, payload);

      onSaved(salva);
      onClose();
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao salvar variação."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
          ]}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <Text style={[styles.title, { color: colors.textTitle }]}>
              {editando ? "Editar Variação" : "Nova Variação"}
            </Text>

            {erro !== "" && (
              <View
                style={[
                  styles.alert,
                  { backgroundColor: colors.errorBg, borderColor: colors.errorBorder },
                ]}
              >
                <Text style={[styles.alertText, { color: colors.errorText }]}>{erro}</Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>SKU (código único) *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: CAM-PRT-M"
                placeholderTextColor={colors.textMuted}
                value={sku}
                onChangeText={setSku}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Tamanho *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="Ex.: P, M, G"
                  placeholderTextColor={colors.textMuted}
                  value={tamanho}
                  onChangeText={setTamanho}
                />
              </View>

              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Cor *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="Ex.: Preta"
                  placeholderTextColor={colors.textMuted}
                  value={cor}
                  onChangeText={setCor}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Preço (R$) *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: 79.90"
                placeholderTextColor={colors.textMuted}
                value={preco}
                onChangeText={setPreco}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Estoque atual *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  value={quantidadeEstoque}
                  onChangeText={setQuantidadeEstoque}
                  keyboardType="number-pad"
                />
              </View>

              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Estoque mínimo *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  value={estoqueMinimo}
                  onChangeText={setEstoqueMinimo}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Variação ativa</Text>
              <Switch
                value={ativo}
                onValueChange={setAtivo}
                trackColor={{ false: colors.inputBorder, true: colors.brandNavy }}
              />
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btnSecondary, { borderColor: colors.borderColor }]}
                onPress={onClose}
                disabled={salvando}
              >
                <Text style={[styles.btnSecondaryText, { color: colors.textPrimary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnPrimary, { backgroundColor: colors.brandNavy }]}
                onPress={handleSalvar}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.btnPrimaryText}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "90%",
    borderRadius: 8,
    borderWidth: 1,
    padding: 20,
  },
  form: {
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
  },
  alert: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  alertText: {
    fontSize: 13,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 6,
  },
  btnSecondary: {
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  btnPrimary: {
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 18,
    minWidth: 96,
    alignItems: "center",
  },
  btnPrimaryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
});
