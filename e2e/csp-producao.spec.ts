import { expect, test } from "@playwright/test";
import { aplicarCsp, png1x1 } from "./csp";

// Roda no projeto "producao", onde o Clarity carrega. Nada sai para a Microsoft: os stubs repetem o caminho do
// script real (tag em www.clarity.ms → clarity.js em scripts.clarity.ms → envio em a.clarity.ms/collect e pixel
// em c.clarity.ms), e um pedido barrado pela CSP nunca chegaria a eles.
const tag = `(function(){var s=document.createElement("script");s.async=true;s.src="https://scripts.clarity.ms/0.8.78/clarity.js";document.head.appendChild(s);})();`;
const clarityJs = `
fetch("https://a.clarity.ms/collect", { method: "POST", body: "x", keepalive: true });
navigator.sendBeacon("https://a.clarity.ms/collect", "x");
new Image().src = "https://c.clarity.ms/c.gif";
`;

test("o Clarity carrega e envia sob a CSP", async ({ page, baseURL }) => {
  const violacoes = await aplicarCsp(page, baseURL);
  const pedidos = new Set<string>();
  await page.route(/clarity\.ms/, (rota) => {
    const url = new URL(rota.request().url());
    pedidos.add(`${url.host}${url.pathname.replace(/\/\d+\.\d+\.\d+\//, "/v/")}`);
    if (url.pathname.startsWith("/tag/")) return rota.fulfill({ contentType: "text/javascript", body: tag });
    if (url.pathname.endsWith("clarity.js")) return rota.fulfill({ contentType: "text/javascript", body: clarityJs });
    if (url.pathname.endsWith(".gif")) return rota.fulfill({ contentType: "image/gif", body: png1x1 });
    return rota.fulfill({ status: 204 });
  });
  await page.goto("/");
  await expect
    .poll(() => [...pedidos].sort())
    .toEqual(["a.clarity.ms/collect", "c.clarity.ms/c.gif", "scripts.clarity.ms/v/clarity.js", "www.clarity.ms/tag/zpeavbfwtv"]);
  expect(violacoes).toEqual([]);
});
