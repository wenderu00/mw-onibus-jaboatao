import type { Linha, Trecho } from "@/lib/dados";

/** Um ponto do percurso contínuo da linha: ida e depois volta, como o ônibus roda. */
export type Ponto = Trecho & { sentido: number };

export type Viagem = {
  linha: Linha;
  de: Ponto;
  para: Ponto;
  /** Ruas percorridas entre embarque e desembarque (inclusive a de destino). */
  ruas: number;
  /** O caminho passa pelo ponto de retorno e segue no outro sentido. */
  passaPeloRetorno: boolean;
  /** Onde o ônibus faz o retorno, se passaPeloRetorno. */
  retorno?: Ponto;
};

export type Baldeacao = { primeira: Viagem; segunda: Viagem; ruas: number };

export function percurso(linha: Linha): Ponto[] {
  return linha.sentidos.flatMap((sentido, indice) => sentido.trechos.map((t) => ({ ...t, sentido: indice })));
}

/** Melhor viagem numa linha de `de` até `para` (menor número de ruas), seguindo a ordem do itinerário. */
export function viagemNaLinha(linha: Linha, de: string, para: string): Viagem | null {
  if (de === para) return null;
  const pontos = percurso(linha);
  let melhor: Viagem | null = null;
  pontos.forEach((ponto, i) => {
    if (ponto.rua !== de) return;
    const j = pontos.findIndex((p, k) => k > i && p.rua === para);
    if (j === -1) return;
    const ruas = j - i;
    if (melhor && melhor.ruas <= ruas) return;
    const destino = pontos[j];
    const passaPeloRetorno = destino.sentido !== ponto.sentido;
    melhor = {
      linha,
      de: ponto,
      para: destino,
      ruas,
      passaPeloRetorno,
      retorno: passaPeloRetorno ? pontos.slice(i, j).findLast((p) => p.sentido === ponto.sentido) : undefined,
    };
  });
  return melhor;
}

export function viagensDiretas(linhas: Linha[], de: string, para: string): Viagem[] {
  return linhas
    .map((linha) => viagemNaLinha(linha, de, para))
    .filter((v): v is Viagem => v !== null)
    .sort((a, b) => Number(a.passaPeloRetorno) - Number(b.passaPeloRetorno) || a.ruas - b.ruas);
}

/**
 * Uma troca de linha numa rua em comum. A rua da troca é só um ponto que as duas linhas
 * percorrem: o documento não diz onde ficam as paradas.
 */
export function baldeacoes(linhas: Linha[], de: string, para: string, limite = 5): Baldeacao[] {
  const melhoresPorPar = new Map<string, Baldeacao>();
  for (const primeiraLinha of linhas) {
    const pontos = percurso(primeiraLinha);
    const embarques = pontos.map((p, i) => (p.rua === de ? i : -1)).filter((i) => i >= 0);
    if (!embarques.length) continue;
    const ruasDaTroca = new Set(pontos.filter((_, k) => k > embarques[0]).map((p) => p.rua));
    for (const troca of ruasDaTroca) {
      if (troca === de || troca === para) continue;
      const primeira = viagemNaLinha(primeiraLinha, de, troca);
      if (!primeira) continue;
      for (const segundaLinha of linhas) {
        if (segundaLinha.codigo === primeiraLinha.codigo) continue;
        const segunda = viagemNaLinha(segundaLinha, troca, para);
        if (!segunda) continue;
        const opcao = { primeira, segunda, ruas: primeira.ruas + segunda.ruas };
        const par = `${primeiraLinha.codigo}>${segundaLinha.codigo}`;
        const atual = melhoresPorPar.get(par);
        if (!atual || opcao.ruas < atual.ruas) melhoresPorPar.set(par, opcao);
      }
    }
  }
  return [...melhoresPorPar.values()].sort((a, b) => a.ruas - b.ruas).slice(0, limite);
}
