export interface ThemeColors {
  isDark: boolean;
  bgPage: string;
  bgSurface: string;
  bgHover: string;
  bgActive: string;
  borderColor: string;
  textTitle: string;
  textPrimary: string;
  textMuted: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  brandNavy: string;
  brandNavyHover: string;
  topbarBg: string;
  topbarBorder: string;
  danger: string;
  successBg: string;
  successText: string;
  errorBg: string;
  errorBorder: string;
  errorText: string;
  warningBg: string;
  warningText: string;
}

export const LIGHT_THEME: ThemeColors = {
  isDark: false,
  bgPage: "#eef1f5",
  bgSurface: "#ffffff",
  bgHover: "#f1f5f9",
  bgActive: "#e8eefc",
  borderColor: "#d5dce4",
  textTitle: "#000c7a",
  textPrimary: "#0f172a",
  textMuted: "#64748b",
  inputBg: "#f8fafc",
  inputBorder: "#cbd5e1",
  inputText: "#0f172a",
  brandNavy: "#000c7a",
  brandNavyHover: "#000857",
  topbarBg: "#000c7a",
  topbarBorder: "#000857",
  danger: "#dc2626",
  successBg: "#dcfce7",
  successText: "#166534",
  errorBg: "#fef2f2",
  errorBorder: "#fecaca",
  errorText: "#b91c1c",
  warningBg: "#fef3c7",
  warningText: "#92400e",
};

export const DARK_THEME: ThemeColors = {
  isDark: true,
  bgPage: "#0f141c",
  bgSurface: "#161d27",
  bgHover: "#1e2736",
  bgActive: "#1c2947",
  borderColor: "#283241",
  textTitle: "#e2e8f0",
  textPrimary: "#f1f5f9",
  textMuted: "#94a3b8",
  inputBg: "#0f141c",
  inputBorder: "#334155",
  inputText: "#f1f5f9",
  brandNavy: "#1d35b8",
  brandNavyHover: "#2743db",
  topbarBg: "#000c7a",
  topbarBorder: "#000857",
  danger: "#ef4444",
  successBg: "#14532d",
  successText: "#bbf7d0",
  errorBg: "#450a0a",
  errorBorder: "#7f1d1d",
  errorText: "#fecaca",
  warningBg: "#451a03",
  warningText: "#fde68a",
};

export const COLORS = LIGHT_THEME;
