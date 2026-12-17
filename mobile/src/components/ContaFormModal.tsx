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
import { criarConta } from "../services/contasService";
import type { Conta } from "../types/api";
import { dataHojeBR, parseDataParaIso } from "../utils/formatters";

interface ContaFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: (conta: Conta) => void;
}

export function ContaFormModal({ visible, onClose, onSaved }: ContaFormModalProps) {
  const { colors } = useTheme();

  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dataVencimento, setDataVencimento] = useState(dataHojeBR());
  const [dataPagamento, setDataPagamento] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // O modal continua montado entre aberturas; limpe o rascunho ao abrir novamente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErro("");
    setDescricao("");
    setValor("");
    setDataVencimento(dataHojeBR());
    setDataPagamento("");
    setAtivo(true);
  }, [visible]);

  async function handleSalvar() {
    setErro("");

    if (!descricao.trim()) {
      setErro("A descrição da conta é obrigatória.");
      return;
    }

    const valorNumero = Number(valor.replace(",", ".").trim());
    if (!Number.isFinite(valorNumero) || valorNumero <= 0) {
      setErro("Informe um valor válido maior que zero (ex.: 150.00).");
      return;
    }

    const vencimentoIso = parseDataParaIso(dataVencimento);
    if (!vencimentoIso) {
      setErro("Data de vencimento inválida. Use o formato DD/MM/AAAA.");
      return;
    }

    let pagamentoIso: string | undefined;
    if (dataPagamento.trim()) {
      const parsed = parseDataParaIso(dataPagamento);
      if (!parsed) {
        setErro("Data de pagamento inválida. Use DD/MM/AAAA ou deixe em branco.");
        return;
      }
      pagamentoIso = parsed;
    }

    setSalvando(true);
    try {
      const criada = await criarConta({
        descricao: descricao.trim(),
        valor: valorNumero,
        ativo,
        dataVencimento: vencimentoIso,
        ...(pagamentoIso ? { dataPagamento: pagamentoIso } : {}),
      });
      onSaved(criada);
      onClose();
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao lançar conta."));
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
            <Text style={[styles.title, { color: colors.textTitle }]}>Nova Conta</Text>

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
              <Text style={[styles.label, { color: colors.textPrimary }]}>Descrição *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: Aluguel de dezembro"
                placeholderTextColor={colors.textMuted}
                value={descricao}
                onChangeText={setDescricao}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Valor (R$) *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Ex.: 1200.00"
                placeholderTextColor={colors.textMuted}
                value={valor}
                onChangeText={setValor}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Vencimento *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor={colors.textMuted}
                  value={dataVencimento}
                  onChangeText={setDataVencimento}
                />
              </View>

              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Pagamento</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="Opcional"
                  placeholderTextColor={colors.textMuted}
                  value={dataPagamento}
                  onChangeText={setDataPagamento}
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Conta ativa</Text>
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
