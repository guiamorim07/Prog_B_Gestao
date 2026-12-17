import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { AssinantesScreen } from "../screens/AssinantesScreen";
import { ContasScreen } from "../screens/ContasScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { ProdutoDetalheScreen } from "../screens/ProdutoDetalheScreen";
import { ProdutosScreen } from "../screens/ProdutosScreen";
import type {
  AppTabParamList,
  AuthStackParamList,
  ProdutosStackParamList,
} from "./types";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const ProdutosStack = createNativeStackNavigator<ProdutosStackParamList>();
const AppTab = createBottomTabNavigator<AppTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
    </AuthStack.Navigator>
  );
}

function ProdutosNavigator() {
  return (
    <ProdutosStack.Navigator screenOptions={{ headerShown: false }}>
      <ProdutosStack.Screen name="ProdutosLista" component={ProdutosScreen} />
      <ProdutosStack.Screen name="ProdutoDetalhe" component={ProdutoDetalheScreen} />
    </ProdutosStack.Navigator>
  );
}

function AppNavigator() {
  const { colors } = useTheme();

  return (
    <AppTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.isDark ? "#93c5fd" : colors.brandNavy,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.bgSurface,
          borderTopColor: colors.borderColor,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<keyof AppTabParamList, keyof typeof Ionicons.glyphMap> = {
            Produtos: "shirt-outline",
            Assinantes: "people-outline",
            Contas: "receipt-outline",
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <AppTab.Screen name="Produtos" component={ProdutosNavigator} />
      <AppTab.Screen name="Assinantes" component={AssinantesScreen} />
      <AppTab.Screen name="Contas" component={ContasScreen} />
    </AppTab.Navigator>
  );
}

export function RootNavigator() {
  const { token, carregandoSessao } = useAuth();
  const { colors } = useTheme();

  if (carregandoSessao) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.bgPage }]}>
        <ActivityIndicator size="large" color={colors.brandNavy} />
      </View>
    );
  }

  return (
    <NavigationContainer>{token ? <AppNavigator /> : <AuthNavigator />}</NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
