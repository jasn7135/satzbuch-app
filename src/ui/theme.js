const THEME_STORAGE_KEY = "formline-theme";
const THEME_COLORS = { light: "#e9e6df", dark: "#0f1011" };
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

export const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Hell" },
  { value: "dark", label: "Dunkel" },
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
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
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
