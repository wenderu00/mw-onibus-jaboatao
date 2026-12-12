import type { Page } from "@playwright/test";

/**
 * Faz a página valer a CSP de docker/csp.conf em modo que bloqueia, mesmo enquanto produção estiver em Report-Only:
 * com o cookie csp=aplicar, scripts/serve-out.mjs manda a mesma política como Content-Security-Policy.
 * Um pedido barrado pela CSP nunca chega ao page.route, então "o stub recebeu o pedido" prova que a política deixou.
 * Devolve a lista de violações (evento securitypolicyviolation e mensagens de CSP no console da página e dos workers).
 */
export async function aplicarCsp(page: Page, baseURL: string | undefined) {
  if (!baseURL) throw new Error("sem baseURL");
  const violacoes: string[] = [];
  await page.context().addCookies([{ name: "csp", value: "aplicar", url: baseURL }]);

  await page.exposeFunction("__violacaoCsp", (texto: string) => violacoes.push(texto));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      (window as Window & { __violacaoCsp?: (t: string) => void }).__violacaoCsp?.(`${e.effectiveDirective} ${e.blockedURI} (${e.disposition})`);
    });
  });
  const doConsole = (texto: string) => {
    if (/Content Security Policy/i.test(texto)) violacoes.push(texto);
  };
  page.on("console", (m) => doConsole(m.text()));
  page.on("worker", (w) => w.on("console", (m) => doConsole(m.text())));

  // Confere que o documento veio mesmo com a política que bloqueia.
  page.on("response", async (r) => {
    if (r.request().resourceType() === "document" && r.url().startsWith(baseURL) && !(await r.headerValue("content-security-policy")))
      violacoes.push(`sem Content-Security-Policy em ${r.url()}`);
  });

  return violacoes;
}

// PNG 1x1 transparente, para tiles raster e sprite.
export const png1x1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
