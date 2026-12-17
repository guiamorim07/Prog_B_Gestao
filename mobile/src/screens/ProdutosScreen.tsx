import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProdutoFormModal } from "../components/ProdutoFormModal";
import { TopBar } from "../components/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import type { ProdutosStackParamList } from "../navigation/types";
import { extrairMensagemErro } from "../services/api";
import { listarProdutos, listarTodasVariacoes } from "../services/produtosService";
import type { Produto, Variacao } from "../types/api";

type Props = NativeStackScreenProps<ProdutosStackParamList, "ProdutosLista">;
type FiltroAtivo = "todos" | "ativos" | "inativos";

export function ProdutosScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { signOut } = useAuth();

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [variacoes, setVariacoes] = useState<Variacao[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState<FiltroAtivo>("todos");

  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalItens, setTotalItens] = useState(0);

  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erro, setErro] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  const carregarDados = useCallback(
    async (paginaAlvo = 1, juntar = false, silencioso = false) => {
      if (!silencioso && !juntar) setCarregando(true);
      setErro("");

      try {
        const ativoParam =
          filtroAtivo === "ativos" ? true : filtroAtivo === "inativos" ? false : undefined;

        const [respProdutos, respVariacoes] = await Promise.all([
          listarProdutos({
            pagina: paginaAlvo,
            limite: 15,
            busca,
            ativo: ativoParam,
          }),
          paginaAlvo === 1 ? listarTodasVariacoes() : Promise.resolve(null),
        ]);

        setProdutos((prev) =>
          juntar ? [...prev, ...respProdutos.itens] : respProdutos.itens
        );
        setPagina(respProdutos.paginacao.pagina);
        setTotalPaginas(respProdutos.paginacao.totalPaginas);
        setTotalItens(respProdutos.paginacao.total);

        if (respVariacoes) {
          setVariacoes(respVariacoes);
        }
      } catch (err) {
        setErro(extrairMensagemErro(err, "Erro ao carregar produtos."));
      } finally {
        setCarregando(false);
        setAtualizando(false);
        setCarregandoMais(false);
      }
    },
    [busca, filtroAtivo]
  );

  useFocusEffect(
    useCallback(() => {
      carregarDados(1, false, produtos.length > 0);
    }, [carregarDados, produtos.length])
  );

  const resumoPorProduto = useMemo(() => {
    const mapa = new Map<
      number,
      { qtdVariacoes: number; estoqueTotal: number; estoqueBaixo: boolean }
    >();

    for (const v of variacoes) {
      const atual = mapa.get(v.produtoId) ?? {
        qtdVariacoes: 0,
        estoqueTotal: 0,
        estoqueBaixo: false,
      };
      atual.qtdVariacoes += 1;
      atual.estoqueTotal += v.quantidadeEstoque;
      if (v.ativo && v.quantidadeEstoque <= v.estoqueMinimo) {
        atual.estoqueBaixo = true;
      }
      mapa.set(v.produtoId, atual);
    }
    return mapa;
  }, [variacoes]);

  function handleRefresh() {
    setAtualizando(true);
    carregarDados(1, false, true);
  }

  function handleCarregarMais() {
    if (carregandoMais || pagina >= totalPaginas) return;
    setCarregandoMais(true);
    carregarDados(pagina + 1, true, true);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]} edges={["top"]}>
      <TopBar mostrarSair onSair={signOut} />

      <View style={styles.wrapper}>
        <View style={[styles.inner, { maxWidth: 760 }]}>
          <View style={[styles.viewHeader, { borderBottomColor: colors.borderColor }]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Produtos</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {totalItens} {totalItens === 1 ? "item cadastrado" : "itens cadastrados"}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { backgroundColor: colors.brandNavy }]}
              onPress={() => setModalAberto(true)}
            >
              <Text style={styles.btnPrimaryText}>+ Novo Produto</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.inputText }]}
                placeholder="Buscar produto por nome..."
                placeholderTextColor={colors.textMuted}
                value={busca}
                onChangeText={setBusca}
                returnKeyType="search"
                onSubmitEditing={() => carregarDados(1, false)}
              />
              {busca !== "" && (
                <TouchableOpacity onPress={() => setBusca("")}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.btnSearch, { backgroundColor: colors.brandNavy }]}
              onPress={() => carregarDados(1, false)}
            >
              <Text style={styles.btnSearchText}>Buscar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterRow}>
            {(["todos", "ativos", "inativos"] as FiltroAtivo[]).map((item) => {
              const ativo = filtroAtivo === item;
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
                  onPress={() => setFiltroAtivo(item)}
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
                    {item === "todos" ? "Todos" : item === "ativos" ? "Ativos" : "Inativos"}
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
              data={produtos}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl refreshing={atualizando} onRefresh={handleRefresh} />
              }
              onEndReached={handleCarregarMais}
              onEndReachedThreshold={0.3}
              ListEmptyComponent={
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                  ]}
                >
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    Nenhum produto encontrado. Toque em Novo Produto para cadastrar.
                  </Text>
                </View>
              }
              ListFooterComponent={
                carregandoMais ? (
                  <ActivityIndicator style={{ paddingVertical: 14 }} color={colors.brandNavy} />
                ) : undefined
              }
              renderItem={({ item }) => {
                const resumo = resumoPorProduto.get(item.id);
                return (
                  <TouchableOpacity
                    style={[
                      styles.card,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                    ]}
                    onPress={() =>
                      navigation.navigate("ProdutoDetalhe", {
                        produtoId: item.id,
                        nomeInicial: item.nome,
                      })
                    }
                  >
                    <View style={styles.cardTop}>
                      <View style={styles.cardInfo}>
                        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                          {item.nome}
                        </Text>
                        <Text style={[styles.cardCategory, { color: colors.textMuted }]}>
                          Categoria: {item.categoria}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: item.ativo ? colors.successBg : colors.errorBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: item.ativo ? colors.successText : colors.errorText },
                          ]}
                        >
                          {item.ativo ? "Ativo" : "Inativo"}
                        </Text>
                      </View>
                    </View>

                    {item.descricao ? (
                      <Text
                        style={[styles.cardDesc, { color: colors.textMuted }]}
                        numberOfLines={2}
                      >
                        {item.descricao}
                      </Text>
                    ) : null}

                    <View style={[styles.cardFooter, { borderTopColor: colors.borderColor }]}>
                      <Text style={[styles.footerMeta, { color: colors.textMuted }]}>
                        {resumo
                          ? `${resumo.qtdVariacoes} ${
                              resumo.qtdVariacoes === 1 ? "variação" : "variações"
                            } • Estoque total: ${resumo.estoqueTotal}`
                          : "Sem variações cadastradas"}
                      </Text>

                      <View style={styles.footerRight}>
                        {resumo?.estoqueBaixo && (
                          <View style={[styles.lowBadge, { backgroundColor: colors.warningBg }]}>
                            <Text style={[styles.lowBadgeText, { color: colors.warningText }]}>
                              Estoque baixo
                            </Text>
                          </View>
                        )}
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>

      <ProdutoFormModal
        visible={modalAberto}
        onClose={() => setModalAberto(false)}
        onSaved={() => carregarDados(1, false)}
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
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  btnPrimary: {
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  btnPrimaryText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
  },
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
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  btnSearch: {
    height: 42,
    borderRadius: 5,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  btnSearchText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  alert: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
  },
  alertText: {
    fontSize: 13,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingBottom: 24,
    gap: 10,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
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
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  cardCategory: {
    fontSize: 13,
  },
  badge: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  footerMeta: {
    fontSize: 12,
    flex: 1,
  },
  footerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lowBadge: {
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  lowBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
});
