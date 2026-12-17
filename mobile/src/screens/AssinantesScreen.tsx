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
import { AssinanteFormModal } from "../components/AssinanteFormModal";
import { TopBar } from "../components/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { extrairMensagemErro } from "../services/api";
import { deletarAssinante, listarAssinantes } from "../services/assinantesService";
import type { Assinante } from "../types/api";
import { formatarDataBR } from "../utils/formatters";

type FiltroAssinante = "todos" | "ativas" | "encerradas";

function isAssinaturaAtiva(item: Assinante): boolean {
  if (!item.dataFim) return true;
  const hoje = new Date();
  hoje.setUTCHours(0, 0, 0, 0);
  return new Date(item.dataFim).getTime() >= hoje.getTime();
}

export function AssinantesScreen() {
  const { colors } = useTheme();
  const { signOut } = useAuth();

  const [assinantes, setAssinantes] = useState<Assinante[]>([]);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroAssinante>("todos");
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true);
    setErro("");
    try {
      const lista = await listarAssinantes(busca);
      setAssinantes(lista);
    } catch (err) {
      setErro(extrairMensagemErro(err, "Erro ao carregar assinantes."));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [busca]);

  useFocusEffect(
    useCallback(() => {
      carregar(assinantes.length > 0);
    }, [assinantes.length, carregar])
  );

  const filtrados = useMemo(() => {
    if (filtro === "todos") return assinantes;
    return assinantes.filter((item) =>
      filtro === "ativas" ? isAssinaturaAtiva(item) : !isAssinaturaAtiva(item)
    );
  }, [assinantes, filtro]);

  function confirmarExcluir(item: Assinante) {
    Alert.alert("Remover assinante", `Deseja remover "${item.nome}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: async () => {
          try {
            await deletarAssinante(item.id);
            setAssinantes((prev) => prev.filter((a) => a.id !== item.id));
          } catch (err) {
            Alert.alert("Erro ao remover assinante", extrairMensagemErro(err));
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]} edges={["top"]}>
      <TopBar mostrarSair onSair={signOut} />

      <View style={styles.wrapper}>
        <View style={[styles.inner, { maxWidth: 760 }]}>
          <View style={[styles.viewHeader, { borderBottomColor: colors.borderColor }]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Assinantes</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {filtrados.length} {filtrados.length === 1 ? "assinante" : "assinantes"}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { backgroundColor: colors.brandNavy }]}
              onPress={() => setModalAberto(true)}
            >
              <Text style={styles.btnPrimaryText}>+ Novo Assinante</Text>
            </TouchableOpacity>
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
                placeholder="Buscar assinante por nome..."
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
            {(["todos", "ativas", "encerradas"] as FiltroAssinante[]).map((item) => {
              const ativo = filtro === item;
              return (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: ativo ? colors.bgActive : colors.bgSurface,
                      borderColor: ativo ? colors.brandNavy : colors.borderColor,
                    },
                  ]}
                  onPress={() => setFiltro(item)}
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
                    {item === "todos" ? "Todos" : item === "ativas" ? "Ativas" : "Encerradas"}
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
              data={filtrados}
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
                    Nenhum assinante encontrado. Toque em Novo Assinante para cadastrar.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const ativa = isAssinaturaAtiva(item);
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
                          {item.nome}
                        </Text>
                        {item.email ? (
                          <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                            {item.email}
                          </Text>
                        ) : null}
                        {item.telefone ? (
                          <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                            {item.telefone}
                          </Text>
                        ) : null}
                      </View>

                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: ativa ? colors.successBg : colors.errorBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: ativa ? colors.successText : colors.errorText },
                          ]}
                        >
                          {ativa ? "Ativa" : "Encerrada"}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.cardFooter, { borderTopColor: colors.borderColor }]}>
                      <Text style={[styles.footerMeta, { color: colors.textMuted }]}>
                        Início: {formatarDataBR(item.dataInicio)} • Fim:{" "}
                        {item.dataFim ? formatarDataBR(item.dataFim) : "Em aberto"}
                      </Text>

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

      <AssinanteFormModal
        visible={modalAberto}
        onClose={() => setModalAberto(false)}
        onSaved={(novo) => setAssinantes((prev) => [novo, ...prev])}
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
  filterRow: { flexDirection: "row", gap: 8 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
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
  cardMeta: { fontSize: 13 },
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
  footerMeta: { fontSize: 12, flex: 1 },
  trashBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
});
