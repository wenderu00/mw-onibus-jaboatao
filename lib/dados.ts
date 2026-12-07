import bruto from "@/content/linhas.json";
import { chaveRua, nomeSemTipo, slug } from "@/lib/texto";

export type TipoDia = "uteis" | "sabados" | "domingos";
export type Marcador = "terminal" | "retorno" | null;
export type PorDia = Record<TipoDia, number>;

export const tiposDia: { id: TipoDia; nome: string; curto: string }[] = [
  { id: "uteis", nome: "Dias úteis", curto: "úteis" },
  { id: "sabados", nome: "Sábados", curto: "sáb." },
  { id: "domingos", nome: "Domingos e feriados", curto: "dom." },
];

export type Trecho = {
  ordem: number;
  /** Nome revisado na transcrição. */
  logradouro: string;
  /** Texto como está no PDF. */
  original: string;
  marcador: Marcador;
  rua: string;
};

export type Sentido = {
  nome: string;
  origem: string;
  destino: string;
  trechos: Trecho[];
};

export type Linha = {
  codigo: string;
  nome: string;
  nomeOriginal: string;
  frota: PorDia;
  viagens: PorDia;
  passaPorBarra: boolean;
  sentidos: Sentido[];
};

export type Passagem = {
  linha: string;
  sentido: number;
  ordem: number;
  texto: string;
  marcador: Marcador;
};

export type Rua = {
  slug: string;
  nome: string;
  chave: string;
  /** Grafias diferentes encontradas no documento (sem a usada em `nome`). */
  variantes: string[];
  /** Referências entre parênteses, como "Rapidão Cometa" na BR-101. */
  referencias: string[];
  passagens: Passagem[];
  linhas: string[];
  terminal: boolean;
  retorno: boolean;
};

type TrechoBruto = { ordem: number; logradouro: string; original: string; marcador: string | null };
type LinhaBruta = {
  codigo_exibicao: string;
  nome: string;
  frota: PorDia;
  viagens: PorDia;
  passa_por_barra_de_jangada: boolean;
  sentidos?: { sentido: string; logradouros: TrechoBruto[] }[];
};

export const fonte = {
  descricao: bruto.fonte,
  transcritoEm: bruto.transcrito_em,
  notas: bruto.notas,
};

/** Data em que a prefeitura entregou o documento, por extenso ("6 de dezembro de 2026"). */
export const dataDosDados = new Date(`${fonte.transcritoEm}T12:00:00-03:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

const minusculas = new Set(["de", "da", "do", "das", "dos", "e"]);

/** "CONJ. MARCOS FREIRE/BARRA DE JANGADA" → "Conj. Marcos Freire / Barra de Jangada". */
export function nomeLinha(nome: string) {
  return nome
    .toLocaleLowerCase("pt-BR")
    .split("/")
    .map((parte) =>
      parte
        .trim()
        .split(" ")
        .map((palavra, i) => {
          if (/\d/.test(palavra)) return palavra.toLocaleUpperCase("pt-BR");
          if (i > 0 && minusculas.has(palavra)) return palavra;
          return palavra.replace(/^(\(?)(\p{L})/u, (_, abre: string, letra: string) => abre + letra.toLocaleUpperCase("pt-BR"));
        })
        .join(" "),
    )
    .join(" / ");
}

const semReferencia = (nome: string) => nome.replace(/\s*\(.*?\)\s*/g, " ").trim();

function montar() {
  const linhasBrutas = bruto.linhas as LinhaBruta[];
  const grupos = new Map<string, { textos: Map<string, number>; passagens: Passagem[]; referencias: Set<string> }>();

  for (const linha of linhasBrutas) {
    (linha.sentidos ?? []).forEach((sentido, indice) => {
      for (const trecho of sentido.logradouros) {
        const chave = chaveRua(trecho.logradouro);
        const grupo = grupos.get(chave) ?? { textos: new Map<string, number>(), passagens: [] as Passagem[], referencias: new Set<string>() };
        const texto = semReferencia(trecho.logradouro);
        grupo.textos.set(texto, (grupo.textos.get(texto) ?? 0) + 1);
        for (const ref of trecho.logradouro.matchAll(/\((.*?)\)/g)) grupo.referencias.add(ref[1]);
        grupo.passagens.push({
          linha: linha.codigo_exibicao,
          sentido: indice,
          ordem: trecho.ordem,
          texto: trecho.logradouro,
          marcador: trecho.marcador as Marcador,
        });
        grupos.set(chave, grupo);
      }
    });
  }

  const slugPorChave = new Map<string, string>();
  const ruas: Rua[] = [];
  for (const [chave, grupo] of grupos) {
    // Nome exibido: a grafia mais frequente; no empate, a mais longa (menos abreviada).
    const [nome, ...variantes] = [...grupo.textos.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).map(([texto]) => texto);
    const s = slug(chave);
    slugPorChave.set(chave, s);
    ruas.push({
      slug: s,
      nome,
      chave,
      variantes,
      referencias: [...grupo.referencias],
      passagens: grupo.passagens,
      linhas: [...new Set(grupo.passagens.map((p) => p.linha))],
      terminal: grupo.passagens.some((p) => p.marcador === "terminal"),
      retorno: grupo.passagens.some((p) => p.marcador === "retorno"),
    });
  }
  ruas.sort((a, b) => a.chave.localeCompare(b.chave, "pt-BR", { numeric: true }));

  const linhas: Linha[] = linhasBrutas.map((linha) => ({
    codigo: linha.codigo_exibicao,
    nome: nomeLinha(linha.nome),
    nomeOriginal: linha.nome,
    frota: linha.frota,
    viagens: linha.viagens,
    passaPorBarra: linha.passa_por_barra_de_jangada,
    sentidos: (linha.sentidos ?? []).map((sentido) => {
      const [origem, destino] = sentido.sentido.split("→").map((parte) => parte.trim());
      return {
        nome: sentido.sentido,
        origem,
        destino,
        trechos: sentido.logradouros.map((t) => ({
          ordem: t.ordem,
          logradouro: t.logradouro,
          original: t.original,
          marcador: t.marcador as Marcador,
          rua: slugPorChave.get(chaveRua(t.logradouro))!,
        })),
      };
    }),
  }));

  return { linhas, ruas };
}

const { linhas, ruas } = montar();
export { linhas, ruas };

const linhaPorCodigo = new Map(linhas.map((l) => [l.codigo, l]));
const ruaPorSlug = new Map(ruas.map((r) => [r.slug, r]));

export const getLinha = (codigo: string) => linhaPorCodigo.get(codigo);
export const getRua = (s: string) => ruaPorSlug.get(s);

/** Ruas de outro tipo com o mesmo nome (Rua × Avenida Barão de Moreno), que podem ser a mesma via. */
export function ruasParecidas(rua: Rua) {
  const base = nomeSemTipo(rua.chave);
  return ruas.filter((r) => r.slug !== rua.slug && nomeSemTipo(r.chave) === base);
}

export const linhasBarra = linhas.filter((l) => l.passaPorBarra);

export const totais = {
  linhas: linhas.length,
  comItinerario: linhas.filter((l) => l.sentidos.length).length,
  ruas: ruas.length,
  frota: Object.fromEntries(tiposDia.map(({ id }) => [id, linhas.reduce((s, l) => s + l.frota[id], 0)])) as PorDia,
  viagens: Object.fromEntries(tiposDia.map(({ id }) => [id, linhas.reduce((s, l) => s + l.viagens[id], 0)])) as PorDia,
};

/** Outras linhas com itinerário que atendem uma das pontas do nome desta ("Beira Rio / Jaboatão" → Jaboatão). */
export function linhasComMesmaPonta(linha: Linha) {
  const pontas = new Set(linha.nome.split(" / ").map(chaveRua));
  return linhas.filter((l) => l.codigo !== linha.codigo && l.sentidos.length && l.nome.split(" / ").some((p) => pontas.has(chaveRua(p))));
}

export const hrefLinha = (codigo: string) => `/linhas/${codigo}/`;
export const hrefRua = (s: string) => `/ruas/${s}/`;
