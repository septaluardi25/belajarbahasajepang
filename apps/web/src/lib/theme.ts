export type ThemeMode = "light" | "dark";

const PREF_STORAGE_KEY = "samido_ui_preferences";

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      "content",
      theme === "dark" ? "#171411" : "#F5F0E6",
    );
  }
}

export function initThemeFromStorage(): ThemeMode {
  let theme: ThemeMode = "light";
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: { theme?: unknown } };
      if (parsed?.state?.theme === "dark") {
        theme = "dark";
      }
    }
  } catch {
    theme = "light";
  }
  applyThemeToDocument(theme);
  return theme;
}
