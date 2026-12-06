import { describe, expect, it } from "vitest";
import { buscar, indexar, normalizar } from "@/lib/busca";
import { linhas, ruas } from "@/lib/dados";

const indiceRuas = indexar(ruas, (r) => [r.nome, ...r.variantes]);
const nomes = (consulta: string) => buscar(indiceRuas, consulta).map((r) => r.nome);

describe("busca", () => {
  it("normaliza acento, y e letras dobradas", () => {
    expect(normalizar("Av. Presidente Kennedy")).toBe("av presidente kenedi");
    expect(normalizar("Criciúma")).toBe("criciuma");
  });

  it("tolera erro de digitação", () => {
    expect(nomes("kenedy")).toContain("Av. Presidente Kennedy");
    expect(nomes("kenedi")).toContain("Av. Presidente Kennedy");
    expect(nomes("cricuma")).toContain("Av. Criciúma");
    expect(nomes("barao lucna")).toContain("Av. Barão de Lucena");
  });

  it("casa por prefixo e exige todas as palavras", () => {
    expect(nomes("cruz al")).toEqual(["R. Cruz Alta"]);
    expect(nomes("cruz kennedy")).toEqual([]);
  });

  it("palavras curtas não aceitam erro", () => {
    expect(nomes("rua 9")).toContain("Rua 9");
    expect(nomes("rua 9")).not.toContain("Rua 10");
  });

  it("acha linha pelo número sem zero à esquerda e pelo bairro", () => {
    const indice = indexar(linhas, (l) => [l.codigo, String(Number(l.codigo)), l.nome]);
    expect(buscar(indice, "41").map((l) => l.codigo)).toEqual(["041"]);
    expect(buscar(indice, "jangada").length).toBe(6);
  });
});
