import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ContaFormModal } from "../components/ContaFormModal";
import { TopBar } from "../components/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { extrairMensagemErro } from "../services/api";
import { deletarConta, desativarConta, listarContas } from "../services/contasService";
import type { Conta } from "../types/api";
import { formatarDataBR, formatarMoeda } from "../utils/formatters";

type FiltroConta = "todas" | "abertas" | "pagas" | "desativadas";

export function ContasScreen() {
  const { colors } = useTheme();
  const { signOut } = useAuth();

  const [contas, setContas] = useState<Conta[]>([]);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroConta>("todas");
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true);
    setErro("");
    try {
      const lista = await listarContas(busca);
      setContas(lista);
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao carregar contas."));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [busca]);

  useFocusEffect(
    useCallback(() => {
      carregar(contas.length > 0);
    }, [contas.length, carregar])
  );

  const resumo = useMemo(() => {
    let totalEmAberto = 0;
    let qtdEmAberto = 0;
    for (const c of contas) {
      if (c.ativo && !c.dataPagamento) {
        totalEmAberto += Number(c.valor) || 0;
        qtdEmAberto += 1;
      }
    }
    return { totalEmAberto, qtdEmAberto };
  }, [contas]);

  const filtradas = useMemo(() => {
    return contas.filter((c) => {
      if (filtro === "abertas") return c.ativo && !c.dataPagamento;
      if (filtro === "pagas") return Boolean(c.dataPagamento);
      if (filtro === "desativadas") return !c.ativo;
      return true;
    });
  }, [contas, filtro]);

  function confirmarDesativar(conta: Conta) {
    Alert.alert("Desativar conta", `Desativar a conta "${conta.descricao}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Desativar",
        onPress: async () => {
          try {
            const atualizada = await desativarConta(conta.id);
            setContas((prev) => prev.map((c) => (c.id === atualizada.id ? atualizada : c)));
          } catch (err) {
            Alert.alert("Erro ao desativar conta", extrairMensagemErro(err));
          }
        },
      },
    ]);
  }

  function confirmarExcluir(conta: Conta) {
    Alert.alert("Excluir conta", `Excluir permanentemente "${conta.descricao}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: async () => {
          try {
            await deletarConta(conta.id);
            setContas((prev) => prev.filter((c) => c.id !== conta.id));
          } catch (err) {
            Alert.alert("Erro ao excluir conta", extrairMensagemErro(err));
          }
        },
      },
    ]);
  }

  function getStatusConta(conta: Conta) {
    if (!conta.ativo) {
      return {
        label: "Desativada",
        bg: colors.errorBg,
        text: colors.errorText,
      };
    }
    if (conta.dataPagamento) {
      return {
        label: "Paga",
        bg: colors.successBg,
        text: colors.successText,
      };
    }
    return {
      label: "Em aberto",
      bg: colors.warningBg,
      text: colors.warningText,
    };
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]} edges={["top"]}>
      <TopBar mostrarSair onSair={signOut} />

      <View style={styles.wrapper}>
        <View style={[styles.inner, { maxWidth: 760 }]}>
          <View style={[styles.viewHeader, { borderBottomColor: colors.borderColor }]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Contas</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Controle de vencimentos e pagamentos
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { backgroundColor: colors.brandNavy }]}
              onPress={() => setModalAberto(true)}
            >
              <Text style={styles.btnPrimaryText}>+ Nova Conta</Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.summaryCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
            ]}
          >
            <View>
              <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                Total em aberto ({resumo.qtdEmAberto}{" "}
                {resumo.qtdEmAberto === 1 ? "conta" : "contas"})
              </Text>
              <Text style={[styles.summaryValue, { color: colors.textTitle }]}>
                {formatarMoeda(resumo.totalEmAberto)}
              </Text>
            </View>
            <Ionicons name="wallet-outline" size={26} color={colors.textTitle} />
          </View>

          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.bgSurface, borderColor: colors.inputBorder },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.inputText }]}
                placeholder="Buscar conta por descrição..."
                placeholderTextColor={colors.textMuted}
                value={busca}
                onChangeText={setBusca}
                returnKeyType="search"
                onSubmitEditing={() => carregar()}
              />
              {busca !== "" && (
                <TouchableOpacity onPress={() => setBusca("")}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.btnSearch, { backgroundColor: colors.brandNavy }]}
              onPress={() => carregar()}
            >
              <Text style={styles.btnSearchText}>Buscar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterRow}>
            {(
              [
                ["todas", "Todas"],
                ["abertas", "Em aberto"],
                ["pagas", "Pagas"],
                ["desativadas", "Desativadas"],
              ] as [FiltroConta, string][]
            ).map(([chave, rotulo]) => {
              const ativo = filtro === chave;
              return (
                <TouchableOpacity
                  key={chave}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: ativo ? colors.bgActive : colors.bgSurface,
                      borderColor: ativo ? colors.brandNavy : colors.borderColor,
                    },
                  ]}
                  onPress={() => setFiltro(chave)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: ativo
                          ? colors.isDark
                            ? "#93c5fd"
                            : colors.brandNavy
                          : colors.textMuted,
                      },
                    ]}
                  >
                    {rotulo}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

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

          {carregando ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.brandNavy} />
            </View>
          ) : (
            <FlatList
              data={filtradas}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={atualizando}
                  onRefresh={() => {
                    setAtualizando(true);
                    carregar(true);
                  }}
                />
              }
              ListEmptyComponent={
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                  ]}
                >
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    Nenhuma conta encontrada. Toque em Nova Conta para lançar.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const status = getStatusConta(item);
                return (
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={styles.cardInfo}>
                        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                          {item.descricao}
                        </Text>
                        <Text style={[styles.cardValue, { color: colors.textTitle }]}>
                          {formatarMoeda(item.valor)}
                        </Text>
                      </View>

                      <View style={[styles.badge, { backgroundColor: status.bg }]}>
                        <Text style={[styles.badgeText, { color: status.text }]}>
                          {status.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                      Vencimento: {formatarDataBR(item.dataVencimento)}
                      {item.dataPagamento
                        ? ` • Pago em: ${formatarDataBR(item.dataPagamento)}`
                        : ""}
                    </Text>

                    <View style={[styles.cardFooter, { borderTopColor: colors.borderColor }]}>
                      {item.ativo ? (
                        <TouchableOpacity
                          style={[styles.btnOutline, { borderColor: colors.borderColor }]}
                          onPress={() => confirmarDesativar(item)}
                        >
                          <Ionicons
                            name="pause-circle-outline"
                            size={15}
                            color={colors.textPrimary}
                          />
                          <Text style={[styles.btnOutlineText, { color: colors.textPrimary }]}>
                            Desativar
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <View />
                      )}

                      <TouchableOpacity
                        style={[styles.trashBtn, { borderColor: colors.danger }]}
                        onPress={() => confirmarExcluir(item)}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </View>
      </View>

      <ContaFormModal
        visible={modalAberto}
        onClose={() => setModalAberto(false)}
        onSaved={(nova) => setContas((prev) => [nova, ...prev])}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  wrapper: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  inner: {
    flex: 1,
    width: "100%",
    gap: 12,
  },
  viewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerText: { flex: 1 },
  title: { fontSize: 21, fontWeight: "700" },
  subtitle: { fontSize: 13, marginTop: 2 },
  btnPrimary: {
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  btnPrimaryText: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  summaryCard: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: { fontSize: 12, fontWeight: "600" },
  summaryValue: { fontSize: 20, fontWeight: "700", marginTop: 2 },
  searchRow: { flexDirection: "row", gap: 8 },
  searchBox: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  btnSearch: {
    height: 42,
    borderRadius: 5,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  btnSearchText: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  filterChipText: { fontSize: 12, fontWeight: "600" },
  alert: { borderWidth: 1, borderRadius: 5, padding: 10 },
  alertText: { fontSize: 13 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { paddingBottom: 24, gap: 10 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 20,
    alignItems: "center",
  },
  emptyText: { fontSize: 14, textAlign: "center" },
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  cardInfo: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardValue: { fontSize: 16, fontWeight: "700" },
  cardMeta: { fontSize: 12 },
  badge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  btnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  btnOutlineText: { fontSize: 12, fontWeight: "600" },
  trashBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
});
