import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProdutoFormModal } from "../components/ProdutoFormModal";
import { TopBar } from "../components/TopBar";
import { VariacaoFormModal } from "../components/VariacaoFormModal";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import type { ProdutosStackParamList } from "../navigation/types";
import { extrairMensagemErro } from "../services/api";
import {
  atualizarVariacao,
  buscarProdutoPorId,
  deletarProduto,
  deletarVariacao,
  listarVariacoesPorProduto,
} from "../services/produtosService";
import type { Produto, Variacao } from "../types/api";

type Props = NativeStackScreenProps<ProdutosStackParamList, "ProdutoDetalhe">;

function formatarPreco(valor: string | number) {
  const num = Number(valor);
  if (!Number.isFinite(num)) return `R$ ${valor}`;
  return `R$ ${num.toFixed(2).replace(".", ",")}`;
}

export function ProdutoDetalheScreen({ route, navigation }: Props) {
  const { produtoId, nomeInicial } = route.params;
  const { colors } = useTheme();
  const { signOut } = useAuth();

  const [produto, setProduto] = useState<Produto | null>(null);
  const [variacoes, setVariacoes] = useState<Variacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  const [modalProdutoAberto, setModalProdutoAberto] = useState(false);
  const [modalVariacaoAberto, setModalVariacaoAberto] = useState(false);
  const [variacaoEmEdicao, setVariacaoEmEdicao] = useState<Variacao | null>(null);

  const carregarDetalhes = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setCarregando(true);
      setErro("");
      try {
        const [prod, vars] = await Promise.all([
          buscarProdutoPorId(produtoId),
          listarVariacoesPorProduto(produtoId),
        ]);
        setProduto(prod);
        setVariacoes(vars);
      } catch (err) {
        setErro(extrairMensagemErro(err, "Erro ao carregar detalhes do produto."));
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [produtoId]
  );

  useEffect(() => {
    // Busca dados de rede quando a tela de detalhes é aberta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregarDetalhes();
  }, [carregarDetalhes]);

  function confirmarExcluirProduto() {
    Alert.alert(
      "Excluir produto",
      `Deseja remover "${produto?.nome ?? nomeInicial}"? Se o produto tiver variações, exclua as variações primeiro.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              await deletarProduto(produtoId);
              navigation.goBack();
            } catch (err) {
              Alert.alert("Não foi possível excluir", extrairMensagemErro(err));
            }
          },
        },
      ]
    );
  }

  async function ajustarEstoque(variacao: Variacao, delta: number) {
    const novoEstoque = variacao.quantidadeEstoque + delta;
    if (novoEstoque < 0) return;

    try {
      const atualizada = await atualizarVariacao(variacao.id, {
        quantidadeEstoque: novoEstoque,
      });
      setVariacoes((prev) => prev.map((v) => (v.id === atualizada.id ? atualizada : v)));
    } catch (err) {
      Alert.alert("Erro ao ajustar estoque", extrairMensagemErro(err));
    }
  }

  function confirmarExcluirVariacao(variacao: Variacao) {
    Alert.alert(
      "Excluir variação",
      `Remover a variação ${variacao.sku} (${variacao.tamanho} • ${variacao.cor})?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              await deletarVariacao(variacao.id);
              setVariacoes((prev) => prev.filter((v) => v.id !== variacao.id));
            } catch (err) {
              Alert.alert("Erro ao excluir variação", extrairMensagemErro(err));
            }
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]} edges={["top"]}>
      <TopBar mostrarSair onSair={signOut} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => {
              setAtualizando(true);
              carregarDetalhes(true);
            }}
          />
        }
      >
        <View style={[styles.inner, { maxWidth: 760 }]}>
          <TouchableOpacity style={styles.backRow} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={18} color={colors.textTitle} />
            <Text style={[styles.backText, { color: colors.textTitle }]}>
              Voltar para Produtos
            </Text>
          </TouchableOpacity>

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
            <ActivityIndicator size="large" color={colors.brandNavy} style={{ marginTop: 32 }} />
          ) : (
            produto && (
              <>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.cardInfo}>
                      <Text style={[styles.prodTitle, { color: colors.textPrimary }]}>
                        {produto.nome}
                      </Text>
                      <Text style={[styles.prodCategory, { color: colors.textMuted }]}>
                        Categoria: {produto.categoria}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: produto.ativo ? colors.successBg : colors.errorBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: produto.ativo ? colors.successText : colors.errorText },
                        ]}
                      >
                        {produto.ativo ? "Ativo" : "Inativo"}
                      </Text>
                    </View>
                  </View>

                  {produto.descricao ? (
                    <Text style={[styles.prodDesc, { color: colors.textMuted }]}>
                      {produto.descricao}
                    </Text>
                  ) : null}

                  <View style={[styles.prodActions, { borderTopColor: colors.borderColor }]}>
                    <TouchableOpacity
                      style={[styles.btnOutline, { borderColor: colors.brandNavy }]}
                      onPress={() => setModalProdutoAberto(true)}
                    >
                      <Ionicons name="create-outline" size={16} color={colors.textTitle} />
                      <Text style={[styles.btnOutlineText, { color: colors.textTitle }]}>
                        Editar Produto
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.btnOutline, { borderColor: colors.danger }]}
                      onPress={confirmarExcluirProduto}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      <Text style={[styles.btnOutlineText, { color: colors.danger }]}>Excluir</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                      Variações ({variacoes.length})
                    </Text>
                    <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
                      SKU, tamanho, cor, preço e controle de estoque
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.btnPrimary, { backgroundColor: colors.brandNavy }]}
                    onPress={() => {
                      setVariacaoEmEdicao(null);
                      setModalVariacaoAberto(true);
                    }}
                  >
                    <Text style={styles.btnPrimaryText}>+ Nova Variação</Text>
                  </TouchableOpacity>
                </View>

                {variacoes.length === 0 ? (
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                    ]}
                  >
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      Nenhuma variação cadastrada para este produto.
                    </Text>
                  </View>
                ) : (
                  variacoes.map((v) => {
                    const estoqueBaixo = v.ativo && v.quantidadeEstoque <= v.estoqueMinimo;
                    return (
                      <View
                        key={v.id}
                        style={[
                          styles.card,
                          { backgroundColor: colors.bgSurface, borderColor: colors.borderColor },
                        ]}
                      >
                        <View style={styles.cardTop}>
                          <View style={styles.cardInfo}>
                            <Text style={[styles.varSku, { color: colors.textTitle }]}>
                              SKU: {v.sku}
                            </Text>
                            <Text style={[styles.varSpecs, { color: colors.textPrimary }]}>
                              Tamanho {v.tamanho} • Cor {v.cor}
                            </Text>
                            <Text style={[styles.varPrice, { color: colors.textPrimary }]}>
                              {formatarPreco(v.preco)}
                            </Text>
                          </View>

                          <View style={styles.badgesCol}>
                            <View
                              style={[
                                styles.badge,
                                { backgroundColor: v.ativo ? colors.successBg : colors.errorBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.badgeText,
                                  { color: v.ativo ? colors.successText : colors.errorText },
                                ]}
                              >
                                {v.ativo ? "Ativa" : "Inativa"}
                              </Text>
                            </View>

                            {estoqueBaixo && (
                              <View style={[styles.badge, { backgroundColor: colors.warningBg }]}>
                                <Text style={[styles.badgeText, { color: colors.warningText }]}>
                                  Estoque baixo
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>

                        <View style={[styles.stockRow, { borderTopColor: colors.borderColor }]}>
                          <View>
                            <Text style={[styles.stockText, { color: colors.textPrimary }]}>
                              Estoque: <Text style={{ fontWeight: "700" }}>{v.quantidadeEstoque}</Text>
                            </Text>
                            <Text style={[styles.stockMin, { color: colors.textMuted }]}>
                              Mínimo: {v.estoqueMinimo}
                            </Text>
                          </View>

                          <View style={styles.stockControls}>
                            <TouchableOpacity
                              style={[styles.qtyBtn, { borderColor: colors.borderColor }]}
                              onPress={() => ajustarEstoque(v, -1)}
                              disabled={v.quantidadeEstoque <= 0}
                            >
                              <Ionicons name="remove" size={16} color={colors.textPrimary} />
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.qtyBtn, { borderColor: colors.borderColor }]}
                              onPress={() => ajustarEstoque(v, 1)}
                            >
                              <Ionicons name="add" size={16} color={colors.textPrimary} />
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.iconBtn, { borderColor: colors.borderColor }]}
                              onPress={() => {
                                setVariacaoEmEdicao(v);
                                setModalVariacaoAberto(true);
                              }}
                            >
                              <Ionicons name="create-outline" size={16} color={colors.textTitle} />
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.iconBtn, { borderColor: colors.danger }]}
                              onPress={() => confirmarExcluirVariacao(v)}
                            >
                              <Ionicons name="trash-outline" size={16} color={colors.danger} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </>
            )
          )}
        </View>
      </ScrollView>

      <ProdutoFormModal
        visible={modalProdutoAberto}
        produtoEdicao={produto}
        onClose={() => setModalProdutoAberto(false)}
        onSaved={(atualizado) => setProduto(atualizado)}
      />

      <VariacaoFormModal
        visible={modalVariacaoAberto}
        produtoId={produtoId}
        variacaoEdicao={variacaoEmEdicao}
        onClose={() => setModalVariacaoAberto(false)}
        onSaved={(salva) => {
          setVariacoes((prev) => {
            const existe = prev.some((item) => item.id === salva.id);
            return existe ? prev.map((item) => (item.id === salva.id ? salva : item)) : [...prev, salva];
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    alignItems: "center",
    padding: 16,
    paddingBottom: 32,
  },
  inner: {
    width: "100%",
    gap: 14,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 4,
  },
  backText: {
    fontSize: 14,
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
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  prodTitle: {
    fontSize: 19,
    fontWeight: "700",
  },
  prodCategory: {
    fontSize: 13,
  },
  prodDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  prodActions: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: "row",
    gap: 10,
  },
  btnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  btnOutlineText: {
    fontSize: 13,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  sectionSub: {
    fontSize: 12,
  },
  btnPrimary: {
    borderRadius: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  btnPrimaryText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
  varSku: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  varSpecs: {
    fontSize: 15,
    fontWeight: "600",
  },
  varPrice: {
    fontSize: 16,
    fontWeight: "700",
  },
  badgesCol: {
    alignItems: "flex-end",
    gap: 4,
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
  stockRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  stockText: {
    fontSize: 14,
  },
  stockMin: {
    fontSize: 12,
  },
  stockControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
});
