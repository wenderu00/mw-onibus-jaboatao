import { describe, expect, it } from "vitest";
import { type Linha, getLinha, getRua, linhas, linhasBarra, nomeLinha, ruas, ruasParecidas, totais } from "@/lib/dados";
import { baldeacoes, viagemNaLinha, viagensDiretas } from "@/lib/trajeto";

const slugDe = (nome: string) => ruas.find((r) => r.nome === nome || r.variantes.includes(nome))!.slug;

describe("dados", () => {
  it("tem as 14 linhas, com todos os trechos do documento", () => {
    expect(linhas).toHaveLength(14);
    const trechos = linhas.flatMap((l) => l.sentidos.flatMap((s) => s.trechos));
    expect(trechos).toHaveLength(382);
    expect(trechos.every((t) => getRua(t.rua))).toBe(true);
    expect(ruas.reduce((s, r) => s + r.passagens.length, 0)).toBe(382);
  });

  it("a 202 não tem itinerário, mas tem dados de operação", () => {
    const l = getLinha("202")!;
    expect(l.sentidos).toHaveLength(0);
    expect(l.frota.uteis).toBe(2);
  });

  it("7 linhas passam por Barra de Jangada", () => {
    expect(linhasBarra.map((l) => l.codigo)).toEqual(["041", "101", "107", "108", "109", "118", "125"]);
  });

  it("soma frota e viagens", () => {
    expect(totais.frota.uteis).toBe(206);
    expect(totais.viagens.domingos).toBe(539);
  });

  it("formata o nome das linhas", () => {
    expect(nomeLinha("CONJ. MARCOS FREIRE/BARRA DE JANGADA")).toBe("Conj. Marcos Freire / Barra de Jangada");
    expect(nomeLinha("CURCURANA/GUARARAPES (CAJÁ)")).toBe("Curcurana / Guararapes (Cajá)");
    expect(nomeLinha("UR-11/BARRA DE JANGADA")).toBe("UR-11 / Barra de Jangada");
  });

  it("junta grafias da mesma rua e separa tipos diferentes", () => {
    const rabelo = ruas.filter((r) => r.chave.includes("manoel rabelo"));
    expect(rabelo).toHaveLength(1);
    expect(ruas.filter((r) => r.chave.includes("arao lins"))).toHaveLength(1);
    expect(ruas.filter((r) => r.chave.includes("mostarda"))).toHaveLength(1);
    const br101 = getRua("br-101")!;
    expect(br101.referencias).toEqual(expect.arrayContaining(["Rapidão Cometa", "Vitarela"]));
    const moreno = ruas.find((r) => r.chave === "rua barao de moreno")!;
    expect(ruasParecidas(moreno).map((r) => r.chave)).toEqual(["avenida barao de moreno"]);
  });

  it("slugs únicos", () => {
    expect(new Set(ruas.map((r) => r.slug)).size).toBe(ruas.length);
  });
});

describe("trajeto", () => {
  it("acha a 041 de Barreto de Menezes até a Cruz Alta", () => {
    const de = slugDe("Av. Barreto de Menezes");
    const para = slugDe("R. Cruz Alta");
    const v = viagemNaLinha(getLinha("041")!, de, para)!;
    expect(v.passaPeloRetorno).toBe(false);
    expect(v.de.sentido).toBe(0);
    expect(viagensDiretas(linhas, de, para).map((x) => x.linha.codigo)).toContain("041");
  });

  it("segue pelo retorno quando o destino só aparece na volta", () => {
    const l = getLinha("041")!;
    const de = l.sentidos[0].trechos[2].rua;
    const para = l.sentidos[1].trechos.at(-2)!.rua;
    const v = viagemNaLinha(l, de, para);
    expect(v).not.toBeNull();
  });

  it("não volta no percurso", () => {
    const trecho = (rua: string, ordem: number) => ({ ordem, logradouro: rua, original: rua, marcador: null, rua });
    const linha: Linha = {
      codigo: "999",
      nome: "Teste",
      nomeOriginal: "TESTE",
      frota: { uteis: 1, sabados: 1, domingos: 1 },
      viagens: { uteis: 1, sabados: 1, domingos: 1 },
      passaPorBarra: false,
      sentidos: [
        { nome: "A → C", origem: "A", destino: "C", trechos: [trecho("a", 1), trecho("b", 2), trecho("c", 3)] },
        { nome: "C → A", origem: "C", destino: "A", trechos: [trecho("c", 1), trecho("d", 2), trecho("a", 3)] },
      ],
    };
    expect(viagemNaLinha(linha, "d", "b")).toBeNull();
    const pelaVolta = viagemNaLinha(linha, "b", "d")!;
    expect(pelaVolta.passaPeloRetorno).toBe(true);
    expect(pelaVolta.retorno?.rua).toBe("c");
    expect(pelaVolta.ruas).toBe(3);
  });

  it("sugere baldeação com troca numa rua em comum", () => {
    const de = getLinha("201")!.sentidos[0].trechos[0].rua;
    const para = getLinha("125")!.sentidos[0].trechos[0].rua;
    expect(viagensDiretas(linhas, de, para)).toHaveLength(0);
    const opcoes = baldeacoes(linhas, de, para);
    for (const o of opcoes) expect(o.primeira.para.rua).toBe(o.segunda.de.rua);
  });
});
