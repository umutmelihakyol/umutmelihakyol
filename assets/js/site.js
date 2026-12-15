(() => {
  "use strict";

  const root = document.documentElement;
  const themeKey = "kayit-defteri-theme";
  const savedTheme = (() => {
    try { return localStorage.getItem(themeKey); } catch { return null; }
  })();

  root.dataset.theme = savedTheme === "light" ? "light" : "dark";

  const updateThemeButton = () => {
    const isLight = root.dataset.theme === "light";
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", isLight ? "Koyu temaya geç" : "Açık temaya geç");
      button.setAttribute("title", isLight ? "Koyu tema" : "Açık tema");
    });
  };

  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem(themeKey, root.dataset.theme); } catch { /* Tema bu oturumda kullanılmaya devam eder. */ }
      updateThemeButton();
    });
  });
  updateThemeButton();

  const menuButton = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-site-nav]");
  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const expanded = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!expanded));
      menuButton.setAttribute("aria-label", expanded ? "Menüyü aç" : "Menüyü kapat");
      navigation.classList.toggle("is-open", !expanded);
    });
    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Menüyü aç");
        navigation.classList.remove("is-open");
      });
    });
  }

  const currentPage = document.body.dataset.page;
  if (currentPage) {
    document.querySelectorAll("[data-route]").forEach((link) => {
      if (link.dataset.route === currentPage) link.setAttribute("aria-current", "page");
    });
  }

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
})();