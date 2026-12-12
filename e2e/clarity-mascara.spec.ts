import { expect, test, type Locator, type Page } from "@playwright/test";

// O que a pessoa digita (e as ruas escolhidas) precisa estar dentro de um [data-clarity-mask="true"], para não
// aparecer nas gravações do Microsoft Clarity. O Clarity não carrega aqui: o teste confere só a marcação.
const mascarado = (alvo: Locator) => alvo.evaluate((el) => el.closest('[data-clarity-mask="true"]') !== null);

test.beforeEach(async ({ page }) => {
  await page.route(/tiles\.openfreemap\.org/, (rota) => rota.abort());
});

async function abrir(page: Page, caminho: string) {
  await page.goto(caminho, { waitUntil: "networkidle" });
}

test("a busca da início e os resultados ficam mascarados", async ({ page }) => {
  await abrir(page, "/");
  const campo = page.getByLabel("Buscar linha, bairro ou rua");
  await campo.fill("cruz alta");
  expect(await mascarado(campo)).toBe(true);
  expect(await mascarado(page.getByRole("link", { name: /Cruz Alta/ }).first())).toBe(true);
});

test("o filtro do índice de ruas fica mascarado", async ({ page }) => {
  await abrir(page, "/ruas/");
  const campo = page.getByLabel("Filtrar ruas");
  await campo.fill("cruz");
  expect(await mascarado(campo)).toBe(true);
  expect(await mascarado(page.getByRole("link", { name: /Cruz Alta/ }).first())).toBe(true);
});

test("as ruas do trajeto e a busca dentro do combobox ficam mascaradas", async ({ page }) => {
  await abrir(page, "/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta");
  const saida = page.getByRole("combobox", { name: "Saindo de" });
  expect(await mascarado(saida)).toBe(true);
  expect(await mascarado(page.getByRole("heading", { name: /linha(s)? direta/ }))).toBe(true);
  await saida.click();
  const busca = page.getByPlaceholder("Digite o nome da rua");
  await busca.fill("cruz");
  expect(await mascarado(busca)).toBe(true);
  expect(await mascarado(page.getByRole("option", { name: /Cruz Alta/ }).first())).toBe(true);
});

test("a busca do cabeçalho (Ctrl K) fica mascarada", async ({ page, isMobile }) => {
  test.skip(isMobile, "o atalho e o botão Buscar do cabeçalho são do desktop");
  await abrir(page, "/");
  await page.getByRole("button", { name: "Buscar" }).first().click();
  const campo = page.getByRole("dialog").getByRole("combobox");
  await campo.fill("cruz");
  expect(await mascarado(campo)).toBe(true);
  expect(await mascarado(page.getByRole("option", { name: /Cruz Alta/ }).first())).toBe(true);
});
