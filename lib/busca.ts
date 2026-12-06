import { semAcento } from "@/lib/texto";

/** Forma comparável de uma palavra: sem acento, y vira i, letras dobradas viram uma ("Kennedy" → "kenedi"). */
export function normalizar(texto: string) {
  return semAcento(texto)
    .replace(/y/g, "i")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distância de edição, parando cedo: só interessa saber se é 0 ou 1. */
function noMaximoUmaDiferenca(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diferencas = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++diferencas > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return diferencas + (a.length - i) + (b.length - j) <= 1;
}

/** Uma palavra digitada casa com uma do texto por prefixo ou, a partir de 4 letras, com até um erro. */
function casaPalavra(digitada: string, palavra: string) {
  if (palavra.startsWith(digitada)) return true;
  if (digitada.length < 4) return false;
  return noMaximoUmaDiferenca(digitada, palavra) || noMaximoUmaDiferenca(digitada, palavra.slice(0, digitada.length));
}

export type Indexado<T> = { item: T; palavras: string[] };

export function indexar<T>(itens: T[], textos: (item: T) => string[]): Indexado<T>[] {
  return itens.map((item) => ({ item, palavras: normalizar(textos(item).join(" ")).split(" ") }));
}

/** Itens em que toda palavra digitada casa com alguma palavra do item. */
export function buscar<T>(indice: Indexado<T>[], consulta: string): T[] {
  const digitadas = normalizar(consulta).split(" ").filter(Boolean);
  if (!digitadas.length) return [];
  return indice.filter(({ palavras }) => digitadas.every((d) => palavras.some((p) => casaPalavra(d, p)))).map(({ item }) => item);
}
