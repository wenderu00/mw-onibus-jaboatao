import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const paginas = [
  "/",
  "/linhas/",
  "/linhas/041/",
  "/linhas/202/",
  "/ruas/",
  "/ruas/rua-cruz-alta/",
  "/barra-de-jangada/",
  "/trajeto/",
  "/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta",
  "/sobre/",
  "/mapa/",
  "/mapa/?linha=041",
];

// O mapa de fundo vem do OpenFreeMap: no teste fica sem rede, para não depender de serviço externo.
test.beforeEach(async ({ page }) => {
  await page.route(/tiles\.openfreemap\.org/, (rota) => rota.abort());
});

async function abrir(page: Page, caminho: string) {
  await page.goto(caminho, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

for (const caminho of paginas) {
  test(`${caminho} não rola na horizontal e passa no axe`, async ({ page }) => {
    await abrir(page, caminho);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, "a página não pode rolar na horizontal").toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => ({ regra: v.id, alvos: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }))).toEqual([]);
  });
}

test("a busca da início acha linha e rua", async ({ page }) => {
  await abrir(page, "/");
  await page.getByLabel("Buscar linha, bairro ou rua").fill("cruz alta");
  await expect(page.getByRole("link", { name: /R\. Cruz Alta/ }).first()).toBeVisible();
  await page.getByLabel("Buscar linha, bairro ou rua").fill("041");
  await expect(page.getByRole("link", { name: /Vila Rica \/ Barra de Jangada/ }).first()).toBeVisible();
});

test("o trajeto pela URL mostra a 041 como linha direta", async ({ page }) => {
  await abrir(page, "/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta");
  await expect(page.getByRole("heading", { name: /linhas? diretas?/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Vila Rica \/ Barra de Jangada/ }).first()).toBeVisible();
});

test("salvar uma linha a mostra em minhas linhas", async ({ page }) => {
  await abrir(page, "/linhas/125/");
  await page.getByRole("button", { name: "Salvar nas minhas linhas" }).click();
  await expect(page.getByRole("button", { name: "Nas minhas linhas" })).toHaveAttribute("aria-pressed", "true");
  await abrir(page, "/");
  await expect(page.getByRole("heading", { name: /minhas linhas/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /UR-11/ }).first()).toBeVisible();
});

test("a busca tolera erro de digitação", async ({ page }) => {
  await abrir(page, "/");
  await page.getByLabel("Buscar linha, bairro ou rua").fill("kenedy");
  await expect(page.getByRole("link", { name: /Presidente Kennedy/ }).first()).toBeVisible();
});

test("o trajeto mostra as ruas do caminho", async ({ page }) => {
  await abrir(page, "/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta");
  const detalhe = page.locator("details").first();
  await detalhe.locator("summary").click();
  await expect(detalhe.getByText("desça aqui")).toBeVisible();
  await expect(detalhe.getByRole("link", { name: "R. Cruz Alta" })).toBeVisible();
});

test("o mapa desenha as linhas e destaca a escolhida", async ({ page }) => {
  await abrir(page, "/mapa/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.getByText("O mapa de fundo precisa de internet.")).toBeVisible();
  await page.getByRole("button", { name: /Linha 041/ }).click();
  await expect(page).toHaveURL(/linha=041/);
  await expect(page.getByRole("heading", { name: /Vila Rica → Barra de Jangada/ })).toBeVisible();
  await expect(page.getByText(/das ruas do itinerário foram localizadas/)).toBeVisible();
  await expect(page.getByText("Av. 03 Cohab II").first()).toBeVisible();
});

test("avisos antes de divulgar: não oficial, erro, linha fora do mapa", async ({ page }) => {
  await abrir(page, "/");
  await expect(page.getByText("site independente · não é da prefeitura")).toBeVisible();
  const rodape = page.getByRole("contentinfo").getByRole("link", { name: "Encontrou um erro?" });
  await expect(rodape).toHaveAttribute("href", /github\.com\/wenderu00\/mw-onibus-jaboatao\/issues\/new\?template=dado-errado\.yml/);

  await abrir(page, "/linhas/041/");
  const erroLinha = page.getByRole("link", { name: "encontrou um erro nesta linha?" });
  await expect(erroLinha).toHaveAttribute("href", /title=Linha\+041/);
  await expect(page.getByText(/^dados de \d+ de \w+ de \d{4}/)).toBeVisible();

  await abrir(page, "/sobre/");
  await expect(page.getByText(/não tem mapa/)).toHaveCount(0);
  await expect(page.getByText(/antes de publicar/)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Privacidade" })).toBeVisible();

  await abrir(page, "/mapa/");
  await expect(page.getByText("A linha 202 não aparece no mapa", { exact: false })).toBeVisible();
});

test("sitemap, robots, manifest e imagem de compartilhamento", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain("/linhas/041/");
  expect((await request.get("/robots.txt")).ok()).toBe(true);
  const manifest = await request.get("/manifest.webmanifest");
  expect((await manifest.json()).display).toBe("standalone");
  const imagem = await request.get("/linhas/041/opengraph-image");
  expect(imagem.headers()["content-type"]).toBe("image/png");
});

test("abre sem internet depois da primeira visita", async ({ page, context }) => {
  await abrir(page, "/");
  await page.evaluate(async () => {
    const registro = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }));
    return registro.active?.state;
  });
  await context.setOffline(true);
  await page.goto("/linhas/041/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Vila Rica");
  await page.goto("/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta");
  await expect(page.getByRole("heading", { name: /linhas? diretas?/ })).toBeVisible();
  await context.setOffline(false);
});
