import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from "d3-force";
import { getRua, linhas, type Linha } from "@/lib/dados";

/**
 * Mapa esquemático da rede: a ordem das ruas e onde as linhas se cruzam, sem geografia.
 * Usa o sentido de ida de cada linha (a volta repete quase as mesmas ruas ao contrário).
 */

export type NoMapa = {
  rua: string;
  nome: string;
  x: number;
  y: number;
  linhas: string[];
  terminal: boolean;
  retorno: boolean;
};

export type ArestaMapa = {
  de: string;
  para: string;
  linhas: string[];
  /** Ruas que ficam no meio do trecho e não viraram ponto no mapa. */
  ruasNoMeio: number;
};

export type Mapa = { largura: number; altura: number; nos: NoMapa[]; arestas: ArestaMapa[]; percursos: Record<string, string[]> };

type No = SimulationNodeDatum & { id: string };
type Ligacao = SimulationLinkDatum<No> & { meio: number };

const comItinerario = (lista: Linha[]) => lista.filter((l) => l.sentidos.length);

export function montarGrafo(lista: Linha[] = linhas) {
  const rede = comItinerario(lista);
  const linhasPorRua = new Map<string, Set<string>>();
  for (const l of rede) for (const t of l.sentidos[0].trechos) (linhasPorRua.get(t.rua) ?? linhasPorRua.set(t.rua, new Set()).get(t.rua)!).add(l.codigo);

  const nos = new Map<string, { linhas: Set<string>; terminal: boolean; retorno: boolean }>();
  const arestas = new Map<string, ArestaMapa>();
  const percursos: Record<string, string[]> = {};

  for (const linha of rede) {
    const trechos = linha.sentidos[0].trechos;
    const ultimo = trechos.length - 1;
    const percurso: string[] = [];
    let anterior: string | null = null;
    let meio = 0;
    trechos.forEach((t, i) => {
      // Ponto no mapa: as pontas, terminal ou retorno, e toda rua onde passa mais de uma linha.
      const ponto = i === 0 || i === ultimo || t.marcador !== null || linhasPorRua.get(t.rua)!.size >= 2;
      if (!ponto) {
        meio++;
        return;
      }
      const no = nos.get(t.rua) ?? { linhas: new Set<string>(), terminal: false, retorno: false };
      no.linhas.add(linha.codigo);
      if (t.marcador === "terminal") no.terminal = true;
      if (t.marcador === "retorno" || (i === ultimo && t.marcador !== "terminal")) no.retorno = true;
      nos.set(t.rua, no);
      if (anterior && anterior !== t.rua) {
        const chave = [anterior, t.rua].sort().join("|");
        const aresta = arestas.get(chave) ?? { de: anterior, para: t.rua, linhas: [], ruasNoMeio: meio };
        if (!aresta.linhas.includes(linha.codigo)) aresta.linhas.push(linha.codigo);
        aresta.ruasNoMeio = Math.min(aresta.ruasNoMeio, meio);
        arestas.set(chave, aresta);
      }
      if (anterior !== t.rua) percurso.push(t.rua);
      anterior = t.rua;
      meio = 0;
    });
    percursos[linha.codigo] = percurso;
  }
  return { nos, arestas: [...arestas.values()], percursos };
}

/** Grafo com posições. Determinístico: mesmas entradas, mesmo desenho (sem aleatoriedade no d3-force). */
export function montarMapa(lista: Linha[] = linhas, largura = 1000, altura = 760, margem = 56): Mapa {
  const { nos, arestas, percursos } = montarGrafo(lista);
  const ids = [...nos.keys()].sort();
  const simNos: No[] = ids.map((id, i) => {
    // Posição inicial em espiral, fixa pela ordem alfabética: o d3 não sorteia nada.
    const angulo = i * 2.399963;
    const raio = 12 * Math.sqrt(i + 0.5);
    return { id, x: Math.cos(angulo) * raio, y: Math.sin(angulo) * raio };
  });
  const ligacoes: Ligacao[] = arestas.map((a) => ({ source: a.de, target: a.para, meio: a.ruasNoMeio }));

  const simulacao = forceSimulation(simNos)
    .randomSource(() => 0.5)
    .force(
      "link",
      forceLink<No, Ligacao>(ligacoes)
        .id((n) => n.id)
        .distance((l) => 44 + l.meio * 10)
        .strength(0.9),
    )
    .force("carga", forceManyBody().strength(-320))
    .force("colisao", forceCollide(30))
    .force("x", forceX(0).strength(0.04))
    .force("y", forceY(0).strength(0.06))
    .stop();
  for (let i = 0; i < 600; i++) simulacao.tick();

  const xs = simNos.map((n) => n.x!);
  const ys = simNos.map((n) => n.y!);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const escala = Math.min((largura - 2 * margem) / (maxX - minX || 1), (altura - 2 * margem) / (maxY - minY || 1));
  const desvioX = (largura - (maxX - minX) * escala) / 2;
  const desvioY = (altura - (maxY - minY) * escala) / 2;

  return {
    largura,
    altura,
    nos: simNos.map((n) => {
      const info = nos.get(n.id)!;
      return {
        rua: n.id,
        nome: getRua(n.id)?.nome ?? n.id,
        x: Math.round(((n.x! - minX) * escala + desvioX) * 10) / 10,
        y: Math.round(((n.y! - minY) * escala + desvioY) * 10) / 10,
        linhas: [...info.linhas].sort(),
        terminal: info.terminal,
        retorno: info.retorno,
      };
    }),
    arestas,
    percursos,
  };
}

export type Rotulo = { x: number; y: number; ancora: "start" | "end" | "middle" };

type Caixa = { x1: number; y1: number; x2: number; y2: number };
const colide = (a: Caixa, b: Caixa) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

/**
 * Posição de cada rótulo visível: tenta direita, esquerda, acima e abaixo do ponto e fica com a
 * primeira que não cobre outro rótulo nem outro ponto. Pontos mais importantes escolhem primeiro.
 */
export function posicionarRotulos(mapa: Mapa, visiveis: string[], raio: (n: NoMapa) => number, tamanhoFonte = 14): Map<string, Rotulo> {
  const largura = (texto: string) => texto.length * tamanhoFonte * 0.56;
  const ocupadas: Caixa[] = mapa.nos.map((n) => ({ x1: n.x - raio(n) - 2, y1: n.y - raio(n) - 2, x2: n.x + raio(n) + 2, y2: n.y + raio(n) + 2 }));
  const peso = (n: NoMapa) => (n.terminal ? 100 : 0) + (n.retorno ? 50 : 0) + n.linhas.length;
  const ordem = mapa.nos.filter((n) => visiveis.includes(n.rua)).sort((a, b) => peso(b) - peso(a) || a.rua.localeCompare(b.rua));
  const resultado = new Map<string, Rotulo>();
  for (const n of ordem) {
    const r = raio(n);
    const l = largura(n.nome);
    const a = tamanhoFonte;
    const opcoes: (Rotulo & { caixa: Caixa })[] = [
      { x: n.x + r + 6, y: n.y + a * 0.35, ancora: "start", caixa: { x1: n.x + r + 4, y1: n.y - a * 0.6, x2: n.x + r + 8 + l, y2: n.y + a * 0.6 } },
      { x: n.x - r - 6, y: n.y + a * 0.35, ancora: "end", caixa: { x1: n.x - r - 8 - l, y1: n.y - a * 0.6, x2: n.x - r - 4, y2: n.y + a * 0.6 } },
      { x: n.x, y: n.y - r - 7, ancora: "middle", caixa: { x1: n.x - l / 2, y1: n.y - r - 8 - a, x2: n.x + l / 2, y2: n.y - r - 5 } },
      { x: n.x, y: n.y + r + a + 3, ancora: "middle", caixa: { x1: n.x - l / 2, y1: n.y + r + 3, x2: n.x + l / 2, y2: n.y + r + a + 6 } },
    ];
    const dentro = (c: Caixa) => c.x1 >= 0 && c.x2 <= mapa.largura && c.y1 >= 0 && c.y2 <= mapa.altura;
    const proprio = ocupadas[mapa.nos.indexOf(n)];
    const livre = opcoes.find((o) => dentro(o.caixa) && !ocupadas.some((c) => c !== proprio && colide(c, o.caixa))) ?? opcoes.find((o) => dentro(o.caixa)) ?? opcoes[0];
    ocupadas.push(livre.caixa);
    resultado.set(n.rua, { x: livre.x, y: livre.y, ancora: livre.ancora });
  }
  return resultado;
}
