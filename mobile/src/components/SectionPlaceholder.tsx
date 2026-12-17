import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopBar } from "../components/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

interface SectionShellProps {
  titulo: string;
  subtitulo: string;
  proximoBloco: string;
}

export function SectionPlaceholder({ titulo, subtitulo, proximoBloco }: SectionShellProps) {
  const { colors } = useTheme();
  const { usuario, signOut } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]} edges={["top"]}>
      <TopBar mostrarSair onSair={signOut} />

      <View style={styles.container}>
        <View style={[styles.content, { maxWidth: 720 }]}>
          <View style={[styles.header, { borderBottomColor: colors.borderColor }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{titulo}</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitulo}</Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderColor,
              },
            ]}
          >
            <Text style={[styles.badge, { color: colors.textTitle }]}>Sessão ativa</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>
              Logado como <Text style={{ fontWeight: "700" }}>{usuario?.nome}</Text> (
              {usuario?.email}).
            </Text>
            <Text style={[styles.mutedText, { color: colors.textMuted }]}>{proximoBloco}</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    alignItems: "center",
    padding: 20,
  },
  content: {
    width: "100%",
    gap: 16,
  },
  header: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 18,
    gap: 8,
  },
  badge: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 21,
  },
  mutedText: {
    fontSize: 13,
    lineHeight: 19,
  },
});
