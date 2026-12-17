import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TopBar } from "../components/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { extrairMensagemErro } from "../services/api";
import { DEFAULT_API_BASE_URL, getApiBaseUrl, setApiBaseUrl } from "../services/endpoints";
import type { AuthStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen(_: Props) {
  const { colors } = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const [mostrarConfigApi, setMostrarConfigApi] = useState(false);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_BASE_URL);
  const [avisoUrl, setAvisoUrl] = useState("");

  useEffect(() => {
    getApiBaseUrl().then(setApiUrl);
  }, []);

  async function handleSalvarUrl() {
    const salva = await setApiBaseUrl(apiUrl);
    setApiUrl(salva);
    setAvisoUrl(`Servidor salvo: ${salva}`);
  }

  async function handleSubmit() {
    setErro("");

    if (!email.trim() || !senha) {
      setErro("Informe e-mail e senha para entrar.");
      return;
    }

    setCarregando(true);
    try {
      await setApiBaseUrl(apiUrl);
      await signIn(email, senha);
    } catch (err) {
      setErro(extrairMensagemErro(err, "Credenciais inválidas. Verifique e-mail e senha."));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <TopBar />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderColor,
              },
            ]}
          >
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.textTitle }]}>Acessar o Sistema</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Informe suas credenciais para continuar
              </Text>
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

            <View style={styles.fieldGroup}>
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
                placeholder="Digite seu e-mail"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>Senha</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="Digite sua senha"
                  placeholderTextColor={colors.textMuted}
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry={!mostrarSenha}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setMostrarSenha((prev) => !prev)}
                  accessibilityLabel={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  <Ionicons
                    name={mostrarSenha ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.btnSubmit,
                { backgroundColor: colors.brandNavy },
                carregando && styles.btnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={carregando}
            >
              {carregando ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.btnSubmitText}>Entrar</Text>
              )}
            </TouchableOpacity>

            

            <TouchableOpacity
              style={[styles.serverToggle, { borderTopColor: colors.borderColor }]}
              onPress={() => setMostrarConfigApi((prev) => !prev)}
            >
              <Ionicons name="server-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.serverToggleText, { color: colors.textMuted }]}>
                {mostrarConfigApi ? "Ocultar endereço da API" : "Configurar endereço da API"}
              </Text>
            </TouchableOpacity>

            {mostrarConfigApi && (
              <View style={styles.serverBox}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  value={apiUrl}
                  onChangeText={(txt) => {
                    setApiUrl(txt);
                    setAvisoUrl("");
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  placeholder={DEFAULT_API_BASE_URL}
                  placeholderTextColor={colors.textMuted}
                />
                <TouchableOpacity
                  style={[styles.btnSaveUrl, { borderColor: colors.brandNavy }]}
                  onPress={handleSalvarUrl}
                >
                  <Text style={[styles.btnSaveUrlText, { color: colors.textTitle }]}>
                    Salvar URL
                  </Text>
                </TouchableOpacity>
                {avisoUrl !== "" && (
                  <Text style={[styles.avisoUrl, { color: colors.successText }]}>{avisoUrl}</Text>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 8,
    padding: 24,
    gap: 14,
  },
  header: {
    alignItems: "center",
    marginBottom: 4,
    gap: 4,
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
  },
  alert: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  alertText: {
    fontSize: 13,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    height: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 5,
    fontSize: 14,
  },
  passwordWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  passwordInput: {
    paddingRight: 42,
  },
  eyeButton: {
    position: "absolute",
    right: 10,
    padding: 4,
  },
  btnSubmit: {
    marginTop: 4,
    height: 44,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnSubmitText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },

  serverToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  serverToggleText: {
    fontSize: 12,
  },
  serverBox: {
    gap: 8,
  },
  btnSaveUrl: {
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 8,
    alignItems: "center",
  },
  btnSaveUrlText: {
    fontSize: 13,
    fontWeight: "600",
  },
  avisoUrl: {
    fontSize: 12,
    textAlign: "center",
  },
});
