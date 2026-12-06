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
];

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
