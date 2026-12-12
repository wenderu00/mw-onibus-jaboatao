import { expect, test, type Page } from "@playwright/test";
import { aplicarCsp, png1x1 } from "./csp";

// A CSP de docker/csp.conf aplicada em modo que bloqueia: nenhuma página pode gerar violação, e o mapa de fundo
// precisa continuar abrindo. O OpenFreeMap é respondido por stubs com a mesma forma do estilo real (estilo, TileJSON,
// tiles vetoriais e PNG, sprite e glifos, tudo em tiles.openfreemap.org), sem sair para a rede.

const host = "https://tiles.openfreemap.org";

function estilo(tema: string) {
  return {
    version: 8,
    name: tema,
    sprite: `${host}/sprites/ofm_f384/ofm`,
    glyphs: `${host}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      openmaptiles: { type: "vector", url: `${host}/planet` },
      ne2_shaded: { type: "raster", tiles: [`${host}/natural_earth/ne2sr/{z}/{x}/{y}.png`], tileSize: 256, maxzoom: 6 },
      // Um ponto com texto, para o MapLibre pedir glifos (os tiles do stub vêm vazios).
      rotulo: { type: "geojson", data: { type: "Feature", properties: { nome: "Jaboatão" }, geometry: { type: "Point", coordinates: [-34.97, -8.16] } } },
    },
    layers: [
      { id: "fundo", type: "background", paint: { "background-color": tema === "dark" ? "#000" : "#fff" } },
      { id: "relevo", type: "raster", source: "ne2_shaded" },
      { id: "agua", type: "fill", source: "openmaptiles", "source-layer": "water" },
      { id: "nome", type: "symbol", source: "rotulo", layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Regular"], "icon-image": "circle" } },
    ],
  };
}

type Tipo = "estilo" | "tilejson" | "tile vetorial" | "tile png" | "sprite json" | "sprite png" | "glifos";

async function stubOpenFreeMap(page: Page) {
  const pedidos = new Set<Tipo>();
  await page.route(/tiles\.openfreemap\.org/, (rota) => {
    const { pathname } = new URL(rota.request().url());
    const json = (tipo: Tipo, corpo: unknown) => (pedidos.add(tipo), rota.fulfill({ contentType: "application/json", body: JSON.stringify(corpo) }));
    const bin = (tipo: Tipo, contentType: string, body: Buffer) => (pedidos.add(tipo), rota.fulfill({ contentType, body }));
    const tema = pathname.match(/^\/styles\/(\w+)$/)?.[1];
    if (tema) return json("estilo", estilo(tema));
    if (pathname === "/planet") return json("tilejson", { tilejson: "3.0.0", tiles: [`${host}/planet/teste/{z}/{x}/{y}.pbf`], minzoom: 0, maxzoom: 14 });
    if (pathname.startsWith("/planet/")) return bin("tile vetorial", "application/x-protobuf", Buffer.alloc(0));
    if (pathname.startsWith("/natural_earth/")) return bin("tile png", "image/png", png1x1);
    if (pathname.startsWith("/sprites/") && pathname.endsWith(".json")) return json("sprite json", { circle: { x: 0, y: 0, width: 1, height: 1, pixelRatio: 1 } });
    if (pathname.startsWith("/sprites/") && pathname.endsWith(".png")) return bin("sprite png", "image/png", png1x1);
    if (pathname.startsWith("/fonts/")) return bin("glifos", "application/x-protobuf", Buffer.alloc(0));
    return rota.abort();
  });
  return pedidos;
}

test("o mapa abre com o fundo do OpenFreeMap sob a CSP", async ({ page, baseURL }) => {
  const violacoes = await aplicarCsp(page, baseURL);
  const pedidos = await stubOpenFreeMap(page);
  await page.goto("/mapa/?linha=041");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect.poll(() => [...pedidos].sort(), { timeout: 15_000 }).toEqual(
    (["estilo", "tilejson", "tile vetorial", "tile png", "sprite json", "sprite png", "glifos"] as const).slice().sort(),
  );
  await expect(page.getByText("O mapa de fundo precisa de internet.")).toHaveCount(0);
  await expect(page.getByText("Não foi possível abrir o mapa neste aparelho.")).toHaveCount(0);
  await expect(page.getByText(/das ruas do itinerário foram localizadas/)).toBeVisible();
  expect(violacoes).toEqual([]);
});

const paginas = ["/", "/linhas/", "/linhas/041/", "/ruas/", "/ruas/rua-cruz-alta/", "/barra-de-jangada/", "/trajeto/?de=avenida-barreto-de-menezes&para=rua-cruz-alta", "/sobre/", "/nao-existe/"];

for (const caminho of paginas) {
  test(`${caminho} não viola a CSP`, async ({ page, baseURL }) => {
    const violacoes = await aplicarCsp(page, baseURL);
    await page.route(/tiles\.openfreemap\.org/, (rota) => rota.abort());
    await page.goto(caminho, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    expect(violacoes).toEqual([]);
  });
}

test("o service worker e as fontes funcionam sob a CSP", async ({ page, baseURL }) => {
  const violacoes = await aplicarCsp(page, baseURL);
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL)).toMatch(/\/sw\.js$/);
  // Fontes do next/font, servidas pelo próprio site.
  expect(await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].some((f) => f.status === "loaded")))).toBe(true);
  expect(violacoes).toEqual([]);
});
