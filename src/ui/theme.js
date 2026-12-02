import { t } from "../i18n/i18n.js";

const THEME_STORAGE_KEY = "formline-theme";
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

export const THEME_OPTIONS = [
  { value: "system", label: t("theme.system") },
  { value: "light", label: t("theme.light") },
  { value: "dark", label: t("theme.dark") },
];

function isThemePreference(value) {
  return THEME_OPTIONS.some((option) => option.value === value);
}

export function themePreference() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function resolvedTheme(preference) {
  if (preference !== "system") return preference;
  return systemDark.matches ? "dark" : "light";
}

function applyTheme(preference = themePreference()) {
  const theme = resolvedTheme(preference);
  document.documentElement.dataset.theme = theme;
  const background = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
}

/** Stores the preference and applies it. Returns false if the browser blocks storage. */
export function setThemePreference(preference) {
  if (!isThemePreference(preference)) return false;
  let isStored = true;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    isStored = false;
  }
  applyTheme(preference);
  return isStored;
}

export function followSystemTheme() {
  systemDark.addEventListener("change", () => applyTheme());
}
