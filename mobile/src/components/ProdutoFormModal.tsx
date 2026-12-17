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
import { atualizarProduto, criarProduto } from "../services/produtosService";
import type { Produto } from "../types/api";

interface ProdutoFormModalProps {
  visible: boolean;
  produtoEdicao?: Produto | null;
  onClose: () => void;
  onSaved: (produto: Produto) => void;
}

export function ProdutoFormModal({
  visible,
  produtoEdicao,
  onClose,
  onSaved,
}: ProdutoFormModalProps) {
  const { colors } = useTheme();
  const editando = Boolean(produtoEdicao);

  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [descricao, setDescricao] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // O modal continua montado entre aberturas; sincronize o rascunho com o produto selecionado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErro("");
    if (produtoEdicao) {
      setNome(produtoEdicao.nome);
      setCategoria(produtoEdicao.categoria);
      setDescricao(produtoEdicao.descricao ?? "");
      setAtivo(produtoEdicao.ativo);
    } else {
      setNome("");
      setCategoria("");
      setDescricao("");
      setAtivo(true);
    }
  }, [visible, produtoEdicao]);

  async function handleSalvar() {
    setErro("");
    if (!nome.trim() || !categoria.trim()) {
      setErro("Nome e categoria são obrigatórios.");
      return;
    }

    setSalvando(true);
    try {
      const descLimpa = descricao.trim() ? descricao.trim() : null;
      const salvo = produtoEdicao
        ? await atualizarProduto(produtoEdicao.id, {
            nome: nome.trim(),
            categoria: categoria.trim(),
            descricao: descLimpa,
            ativo,
          })
        : await criarProduto({
            nome: nome.trim(),
            categoria: categoria.trim(),
            descricao: descLimpa,
          });

      onSaved(salvo);
      onClose();
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao salvar produto."));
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
              {editando ? "Editar Produto" : "Novo Produto"}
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
              <Text style={[styles.label, { color: colors.textPrimary }]}>Nome *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: Camiseta Básica"
                placeholderTextColor={colors.textMuted}
                value={nome}
                onChangeText={setNome}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Categoria *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: Camisas, Calças, Acessórios"
                placeholderTextColor={colors.textMuted}
                value={categoria}
                onChangeText={setCategoria}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Descrição</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Detalhes do produto (opcional)"
                placeholderTextColor={colors.textMuted}
                value={descricao}
                onChangeText={setDescricao}
                multiline
              />
            </View>

            {editando && (
              <View style={styles.switchRow}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Produto ativo</Text>
                <Switch
                  value={ativo}
                  onValueChange={setAtivo}
                  trackColor={{ false: colors.inputBorder, true: colors.brandNavy }}
                />
              </View>
            )}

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
  field: {
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  textArea: {
    minHeight: 74,
    textAlignVertical: "top",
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
