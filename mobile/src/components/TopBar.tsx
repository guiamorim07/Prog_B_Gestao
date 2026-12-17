import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../contexts/ThemeContext";

interface TopBarProps {
  titulo?: string;
  mostrarSair?: boolean;
  onSair?: () => void;
}

export function TopBar({
  titulo = "SISTEMA DE GESTÃO",
  mostrarSair = false,
  onSair,
}: TopBarProps) {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View
      style={[
        styles.topbar,
        {
          backgroundColor: colors.topbarBg,
          borderBottomColor: colors.topbarBorder,
        },
      ]}
    >
      <Text style={styles.brand} numberOfLines={1}>
        {titulo}
      </Text>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.btnAction}
          onPress={toggleTheme}
          accessibilityLabel={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
        >
          <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={15} color="#ffffff" />
          <Text style={styles.btnText}>{isDark ? "Claro" : "Escuro"}</Text>
        </TouchableOpacity>

        {mostrarSair && onSair && (
          <TouchableOpacity
            style={[styles.btnAction, styles.btnLogout]}
            onPress={onSair}
            accessibilityLabel="Sair do sistema"
          >
            <Ionicons name="log-out-outline" size={15} color="#fecaca" />
            <Text style={[styles.btnText, styles.btnLogoutText]}>Sair</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: {
    height: 58,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  brand: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.8,
    flexShrink: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  btnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  btnLogout: {
    borderColor: "rgba(254, 202, 202, 0.45)",
    backgroundColor: "rgba(220, 38, 38, 0.22)",
  },
  btnLogoutText: {
    color: "#fecaca",
  },
});
