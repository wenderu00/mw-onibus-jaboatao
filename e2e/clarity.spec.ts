import { expect, test } from "@playwright/test";

// Em localhost o Clarity nunca carrega: nenhum teste nem desenvolvimento gera dados no painel.
test("em localhost nenhuma página chama o clarity.ms", async ({ page }) => {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    if (/clarity\.ms/.test(requisicao.url())) chamadas.push(requisicao.url());
  });
  await page.route(/clarity\.ms|tiles\.openfreemap\.org/, (rota) => rota.abort());
  for (const caminho of ["/", "/linhas/041/", "/mapa/", "/sobre/"]) {
    await page.goto(caminho, { waitUntil: "load" });
    await page.waitForTimeout(300);
  }
  expect(chamadas).toEqual([]);
});
