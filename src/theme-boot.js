(() => {
  const THEME_COLORS = { light: "#e9e6df", dark: "#0f1011" };

  function storedPreference() {
    try {
      return localStorage.getItem("formline-theme") ?? "system";
    } catch {
      return "system";
    }
  }

  const preference = storedPreference();
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = preference === "light" || preference === "dark" ? preference : prefersDark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
})();
