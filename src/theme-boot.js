(() => {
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
  const background = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
})();
