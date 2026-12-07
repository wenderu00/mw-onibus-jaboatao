import { expect, test, type Page } from "@playwright/test";

// Roda no projeto "producao": o domínio real aponta para o servidor local. O clarity.ms é interceptado e
// respondido com um stub, então nada sai para a Microsoft.
const stub = "window.__clarityStub = (window.__clarityStub || 0) + 1;";

async function preparar(page: Page) {
  const chamadas: string[] = [];
  await page.route(/tiles\.openfreemap\.org/, (rota) => rota.abort());
  await page.route(/clarity\.ms/, (rota) => {
    chamadas.push(rota.request().url());
    return rota.fulfill({ contentType: "text/javascript", body: stub });
  });
  // Cada documento novo ganha um número; navegação interna mantém o mesmo.
  await page.addInitScript(() => {
    (window as Window & { __documento?: number }).__documento = Math.random();
  });
  return chamadas;
}

const documento = (page: Page) => page.evaluate(() => (window as Window & { __documento?: number }).__documento);
const clarityAtivo = (page: Page) => page.evaluate(() => Boolean((window as Window & { __clarityStub?: number }).__clarityStub));

test("a home carrega o Clarity do projeto", async ({ page }) => {
  const chamadas = await preparar(page);
  await page.goto("/");
  await expect.poll(() => clarityAtivo(page)).toBe(true);
  expect(chamadas).toEqual(["https://www.clarity.ms/tag/zpeavbfwtv"]);
});

test("abrir /mapa direto não carrega o Clarity", async ({ page }) => {
  const chamadas = await preparar(page);
  await page.goto("/mapa/?linha=041");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.waitForTimeout(500);
  expect(chamadas).toEqual([]);
  expect(await clarityAtivo(page)).toBe(false);
});

test("o link do cabeçalho para o mapa recarrega a página sem o Clarity", async ({ page }) => {
  const chamadas = await preparar(page);
  await page.goto("/");
  await expect.poll(() => clarityAtivo(page)).toBe(true);
  const antes = await documento(page);

  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Mapa" }).click();
  await expect(page).toHaveURL(/\/mapa\/$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(await documento(page)).not.toBe(antes);
  expect(await clarityAtivo(page)).toBe(false);
  expect(chamadas).toHaveLength(1);
});

test("o link “ver no mapa” da linha também recarrega", async ({ page }) => {
  const chamadas = await preparar(page);
  await page.goto("/linhas/041/");
  await expect.poll(() => clarityAtivo(page)).toBe(true);
  const antes = await documento(page);

  await page.getByRole("link", { name: "ver no mapa →" }).click();
  await expect(page).toHaveURL(/\/mapa\/\?linha=041$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(await documento(page)).not.toBe(antes);
  expect(await clarityAtivo(page)).toBe(false);
  expect(chamadas).toHaveLength(1);
});

// Os links do site são <a> comuns (carregamento completo). A navegação interna que cria histórico é a da busca
// (router.push): é ela que deixa uma entrada de /mapa no mesmo documento em que o Clarity já carregou.
test("voltar e avançar até o mapa recarregam a página sem o Clarity", async ({ page }) => {
  const chamadas = await preparar(page);
  await page.goto("/mapa/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  const noMapa = await documento(page);

  await page.getByRole("button", { name: /Buscar/ }).click();
  await page.getByRole("combobox").fill("041");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/linhas\/041\/$/);
  expect(await documento(page)).toBe(noMapa);
  await expect.poll(() => clarityAtivo(page)).toBe(true);
  expect(chamadas).toHaveLength(1);
  const naLinha = await documento(page);

  await page.goBack();
  await expect(page).toHaveURL(/\/mapa\/$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect.poll(() => documento(page)).not.toBe(naLinha);
  expect(await clarityAtivo(page)).toBe(false);

  await page.goForward();
  await expect(page).toHaveURL(/\/linhas\/041\/$/);
  await expect.poll(() => clarityAtivo(page)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/mapa\/$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect.poll(() => clarityAtivo(page)).toBe(false);
});

test("trocar de linha dentro do mapa não recarrega", async ({ page }) => {
  await preparar(page);
  await page.goto("/mapa/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  const antes = await documento(page);
  await page.getByRole("button", { name: /Linha 041/ }).click();
  await expect(page).toHaveURL(/linha=041/);
  expect(await documento(page)).toBe(antes);
});
