import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import resumo from "@/content/tracado-resumo.json";
import { linhas, linhasBarra } from "@/lib/dados";

type Feature = { properties: { linha: string; sentido: number; estimado: boolean }; geometry: { coordinates: [number, number][] } };
const features = (JSON.parse(readFileSync(new URL("../content/tracado.geojson", import.meta.url), "utf8")) as { features: Feature[] }).features;
const metros = (a: [number, number], b: [number, number]) =>
  Math.hypot((a[0] - b[0]) * 111_320 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 110_574);
const comItinerario = linhas.filter((l) => l.sentidos.length);

describe("traçado sobre o mapa real", () => {
  it("desenha os dois sentidos de toda linha com itinerário", () => {
    for (const linha of comItinerario)
      linha.sentidos.forEach((_, sentido) => {
        expect(features.some((f) => f.properties.linha === linha.codigo && f.properties.sentido === sentido), `${linha.codigo}/${sentido}`).toBe(true);
      });
  });

  it("não tem saltos: pontos seguidos a menos de 3 km e pedaços emendados", () => {
    for (const f of features) {
      const cs = f.geometry.coordinates;
      for (let i = 1; i < cs.length; i++) expect(metros(cs[i - 1], cs[i])).toBeLessThan(3000);
    }
    for (const linha of comItinerario)
      linha.sentidos.forEach((_, sentido) => {
        const partes = features.filter((f) => f.properties.linha === linha.codigo && f.properties.sentido === sentido);
        for (let i = 1; i < partes.length; i++) expect(metros(partes[i - 1].geometry.coordinates.at(-1)!, partes[i].geometry.coordinates[0])).toBeLessThan(5);
      });
  });

  it("as linhas da Barra chegam a Barra de Jangada", () => {
    const barra = { sul: -8.25, norte: -8.2, oeste: -34.96, leste: -34.91 };
    for (const linha of linhasBarra.filter((l) => l.sentidos.length)) {
      const pontos = features.filter((f) => f.properties.linha === linha.codigo).flatMap((f) => f.geometry.coordinates);
      const chega = pontos.some(([lon, lat]) => lat > barra.sul && lat < barra.norte && lon > barra.oeste && lon < barra.leste);
      expect(chega, linha.codigo).toBe(true);
    }
  });

  it("o resumo bate com o itinerário e localiza a maior parte das ruas", () => {
    const porLinha = resumo.linhas as Record<string, { total: number; localizadas: number }[]>;
    for (const linha of comItinerario) expect(porLinha[linha.codigo]).toHaveLength(linha.sentidos.length);
    const todos = Object.values(porLinha).flat();
    const fracao = todos.reduce((s, x) => s + x.localizadas, 0) / todos.reduce((s, x) => s + x.total, 0);
    expect(fracao).toBeGreaterThan(0.85);
  });
});
