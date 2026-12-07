// Marca a página quando ela está rodando dentro do app gerado na webtoapp.design.
// O CSS de src/index.css usa a classe "in-app" para esconder o que o app já tem de nativo.
export function initWebToApp() {
  try {
    const platform = typeof window.getAppPlatform === "function" ? window.getAppPlatform() : null;
    if (!platform) return null;
    document.documentElement.classList.add("in-app");
    return platform;
  } catch {
    return null;
  }
}