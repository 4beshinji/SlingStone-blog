(() => {
  const primaryColorScheme = "";
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function savedTheme() {
    return localStorage.getItem("theme");
  }

  function preferredTheme() {
    return (
      savedTheme() ||
      primaryColorScheme ||
      (mediaQuery.matches ? "dark" : "light")
    );
  }

  function reflectPreference(theme = preferredTheme()) {
    document.documentElement.setAttribute("data-theme", theme);
    document
      .querySelector("#theme-btn")
      ?.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );

    if (document.body) {
      const background = window.getComputedStyle(document.body).backgroundColor;
      document
        .querySelector("meta[name='theme-color']")
        ?.setAttribute("content", background);
    }
  }

  reflectPreference();

  if (window.__slingstoneThemeInitialized) return;
  window.__slingstoneThemeInitialized = true;

  document.addEventListener("click", event => {
    const button = event.target.closest("#theme-btn");
    if (!button) return;

    const theme =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    localStorage.setItem("theme", theme);
    reflectPreference(theme);
  });

  document.addEventListener("astro:page-load", () => reflectPreference());

  document.addEventListener("astro:before-swap", event => {
    const background = document
      .querySelector("meta[name='theme-color']")
      ?.getAttribute("content");
    if (background) {
      event.newDocument
        .querySelector("meta[name='theme-color']")
        ?.setAttribute("content", background);
    }
  });

  mediaQuery.addEventListener("change", () => {
    if (!savedTheme()) reflectPreference();
  });
})();
