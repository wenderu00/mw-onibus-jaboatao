import { describe, expect, it } from "vitest";
import { linhas } from "@/lib/dados";
import { montarMapa } from "@/lib/mapa";

const mapa = montarMapa();
const temAresta = (a: string, b: string) => mapa.arestas.some((x) => (x.de === a && x.para === b) || (x.de === b && x.para === a));

describe("mapa esquemático", () => {
  it("tem um percurso para cada linha com itinerário", () => {
    expect(Object.keys(mapa.percursos).sort()).toEqual(linhas.filter((l) => l.sentidos.length).map((l) => l.codigo).sort());
  });

  it("cada percurso anda só por arestas do mapa, na ordem do itinerário", () => {
    for (const [codigo, ruas] of Object.entries(mapa.percursos)) {
      const linha = linhas.find((l) => l.codigo === codigo)!;
      expect(ruas[0]).toBe(linha.sentidos[0].trechos[0].rua);
      expect(ruas.at(-1)).toBe(linha.sentidos[0].trechos.at(-1)!.rua);
      for (let i = 1; i < ruas.length; i++) expect(temAresta(ruas[i - 1], ruas[i]), `${codigo}: ${ruas[i - 1]} → ${ruas[i]}`).toBe(true);
    }
  });

  it("marca terminais e põe todo ponto dentro do desenho", () => {
    expect(mapa.nos.filter((n) => n.terminal).length).toBeGreaterThanOrEqual(13);
    for (const n of mapa.nos) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(mapa.largura);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(mapa.altura);
    }
  });

  it("é determinístico", () => {
    expect(montarMapa()).toEqual(mapa);
  });

  it("tem tamanho legível", () => {
    expect(mapa.nos.length).toBeLessThan(100);
    expect(mapa.nos.length).toBeGreaterThan(20);
  });
});
