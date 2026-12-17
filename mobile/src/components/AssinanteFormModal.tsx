import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../contexts/ThemeContext";
import { extrairMensagemErro } from "../services/api";
import { criarAssinante } from "../services/assinantesService";
import type { Assinante } from "../types/api";
import { dataHojeBR, parseDataParaIso } from "../utils/formatters";

interface AssinanteFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: (assinante: Assinante) => void;
}

export function AssinanteFormModal({ visible, onClose, onSaved }: AssinanteFormModalProps) {
  const { colors } = useTheme();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataInicio, setDataInicio] = useState(dataHojeBR());
  const [dataFim, setDataFim] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // O modal continua montado entre aberturas; limpe o rascunho ao abrir novamente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErro("");
    setNome("");
    setEmail("");
    setTelefone("");
    setDataInicio(dataHojeBR());
    setDataFim("");
  }, [visible]);

  async function handleSalvar() {
    setErro("");

    if (!nome.trim()) {
      setErro("Informe o nome do assinante.");
      return;
    }

    const inicioIso = parseDataParaIso(dataInicio);
    if (!inicioIso) {
      setErro("Data de início inválida. Use o formato DD/MM/AAAA.");
      return;
    }

    let fimIso: string | null = null;
    if (dataFim.trim()) {
      fimIso = parseDataParaIso(dataFim);
      if (!fimIso) {
        setErro("Data de término inválida. Use o formato DD/MM/AAAA ou deixe vazio.");
        return;
      }
      if (fimIso < inicioIso) {
        setErro("A data de término não pode ser anterior à data de início.");
        return;
      }
    }

    setSalvando(true);
    try {
      const criado = await criarAssinante({
        nome: nome.trim(),
        email: email.trim() ? email.trim().toLowerCase() : null,
        telefone: telefone.trim() ? telefone.trim() : null,
        dataInicio: inicioIso,
        dataFim: fimIso,
      });
      onSaved(criado);
      onClose();
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao cadastrar assinante."));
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
            <Text style={[styles.title, { color: colors.textTitle }]}>Novo Assinante</Text>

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
                placeholder="Ex.: Maria Oliveira"
                placeholderTextColor={colors.textMuted}
                value={nome}
                onChangeText={setNome}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>E-mail</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="maria@email.com (opcional)"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Telefone</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="(11) 99999-9999 (opcional)"
                placeholderTextColor={colors.textMuted}
                value={telefone}
                onChangeText={setTelefone}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Data início *</Text>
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
                  value={dataInicio}
                  onChangeText={setDataInicio}
                />
              </View>

              <View style={[styles.field, styles.half]}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Data fim</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="DD/MM/AAAA (opc.)"
                  placeholderTextColor={colors.textMuted}
                  value={dataFim}
                  onChangeText={setDataFim}
                />
              </View>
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
