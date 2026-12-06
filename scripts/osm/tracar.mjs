// Traça as linhas sobre o mapa real a partir dos nomes de rua do documento.
//
// 1. Casa cada rua do itinerário com vias do OpenStreetMap pelo nome (ou pela referência, na BR).
// 2. Quando o nome existe em vários lugares, escolhe o lugar pela sequência: ruas seguidas no
//    itinerário precisam ficar perto uma da outra (programação dinâmica por sentido).
// 3. Liga as ruas pelo caminho mais curto na malha viária, preferindo andar pela própria rua.
//
// Resultado (versionado; o build não acessa a internet):
//   content/tracado.geojson        linhas desenhadas, com `estimado` nos trechos que pulam rua não achada
//   content/tracado-resumo.json    quantas ruas de cada linha foram localizadas e quais faltaram
//   content/ruas-osm.json          como cada rua foi casada, para revisão
//
// Uso: node --no-warnings scripts/osm/tracar.mjs   (antes: node scripts/osm/baixar.mjs)
import { readFileSync, writeFileSync } from "node:fs";
import { chaveRua, slug } from "../../lib/texto.ts";

const raiz = new URL("../../", import.meta.url);
const ler = (caminho) => JSON.parse(readFileSync(new URL(caminho, raiz), "utf8"));
const dados = ler("content/linhas.json");
const manual = ler("content/ruas-osm-manual.json");
const cache = ler("scripts/osm/cache/vias.json");
const vias = cache.elements;

// ---------- geometria ----------
const coord = new Map(); // nó → [lon, lat]
for (const via of vias) via.nodes.forEach((no, i) => coord.set(no, [via.geometry[i].lon, via.geometry[i].lat]));
const metros = (a, b) => {
  const x = (a[0] - b[0]) * 111_320 * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  const y = (a[1] - b[1]) * 110_574;
  return Math.hypot(x, y);
};

// ---------- nomes ----------
const ordinais = { primeira: 1, primeiro: 1, segunda: 2, segundo: 2, terceira: 3, terceiro: 3, quarta: 4, quarto: 4, quinta: 5, quinto: 5, sexta: 6, sexto: 6, setima: 7, oitava: 8, nona: 9, decima: 10, dezesseis: 16 };
const titulos = new Set(["doutor", "doutora", "coronel", "professor", "professora", "desembargador", "ministro", "engenheiro", "general", "capitao", "padre", "senador", "deputado", "vereador", "governador", "presidente", "sargento", "tenente", "major", "comendador", "monsenhor", "maestro", "dona", "dom"]);
const ligacoes = new Set(["de", "da", "do", "das", "dos", "e", "a", "o"]);
const tipos = /^(rua|avenida|travessa|estrada|praca|rodovia|alameda|ladeira|via|beco|largo|vila|passagem) /;

/** Palavras que identificam o nome, sem tipo, títulos, ligações e com ordinais em número. */
function nucleo(nome) {
  let s = chaveRua(nome)
    .replace(/\s+esquina\b.*$/, "")
    .replace(/\s+retorno\b.*$/, "")
    .replace(/^alca de acesso a\s+/, "")
    .replace(/^cruzamento\s+/, "")
    .replace(/(\d+)\s*(ª|º|°|a\b|o\b)\.?/g, "$1")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  while (tipos.test(s)) s = s.replace(tipos, "");
  return s
    .split(" ")
    .map((p) => (ordinais[p] ? String(ordinais[p]) : p.replace(/^0+(\d)/, "$1")))
    .filter((p) => p && !titulos.has(p) && !ligacoes.has(p));
}

const refBr = (nome) => chaveRua(nome).match(/\bbr\s*-?\s*(\d{3})\b/)?.[1];

const porNome = new Map(); // núcleo → vias
const porRef = new Map();
for (const via of vias) {
  for (const k of ["name", "alt_name", "old_name", "official_name", "short_name"]) {
    const nome = via.tags[k];
    if (!nome) continue;
    const chave = nucleo(nome).join(" ");
    if (chave) (porNome.get(chave) ?? porNome.set(chave, new Set()).get(chave)).add(via);
  }
  for (const ref of (via.tags.ref ?? "").split(";")) {
    const n = ref.match(/BR\s*-?\s*(\d{3})/i)?.[1];
    if (n) (porRef.get(n) ?? porRef.set(n, new Set()).get(n)).add(via);
  }
}

function levenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Vias candidatas para um nome do documento e o modo como foram achadas. */
function candidatas(nome) {
  const config = manual[slug(chaveRua(nome))];
  if (config?.modo === "cruzamento") return { modo: "cruzamento", vias: [] };
  if (config?.modo === "nao-achada") return { modo: "nao-achada", vias: [], motivo: config.motivo };
  if (config?.nomeOsm) {
    const lista = [...(porNome.get(nucleo(config.nomeOsm).join(" ")) ?? [])];
    if (!lista.length) throw new Error(`manual: "${config.nomeOsm}" não existe no OSM baixado`);
    return { modo: "manual", vias: lista };
  }
  const br = refBr(nome);
  if (br && porRef.has(br)) return { modo: "ref", vias: [...porRef.get(br)] };
  const palavras = nucleo(nome);
  const chave = palavras.join(" ");
  if (!chave) return { modo: "nao-achada", vias: [] };
  if (porNome.has(chave)) return { modo: "nome", vias: [...porNome.get(chave)] };

  // Todas as palavras do documento aparecem no nome do OSM; iniciais ("João M. da Cunha") valem como prefixo.
  const comLetras = palavras.filter((p) => /[a-z]/.test(p));
  if (comLetras.length >= 2) {
    const achadas = [];
    for (const [outra, lista] of porNome) {
      const ps = outra.split(" ");
      if (ps.length > palavras.length + 3) continue;
      if (palavras.every((p) => ps.some((q) => q === p || (p.length === 1 && q.startsWith(p))))) achadas.push(...lista);
    }
    if (achadas.length) return { modo: "parcial", vias: achadas };
  }
  // Erro de grafia de até 2 letras em nomes longos ("Dolores Durant").
  if (chave.length > 7) {
    const achadas = [];
    for (const [outra, lista] of porNome) if (Math.abs(outra.length - chave.length) <= 2 && levenshtein(chave, outra) <= 2) achadas.push(...lista);
    if (achadas.length) return { modo: "aproximado", vias: achadas };
  }
  return { modo: "nao-achada", vias: [] };
}

// ---------- lugares: grupos de vias com o mesmo nome que se tocam ou ficam a menos de 300 m ----------
function amostra(nos, max = 160) {
  if (nos.length <= max) return nos.map((n) => coord.get(n));
  const passo = nos.length / max;
  return Array.from({ length: max }, (_, i) => coord.get(nos[Math.floor(i * passo)]));
}
function distanciaPontos(a, b) {
  let min = Infinity;
  for (const p of a) for (const q of b) min = Math.min(min, metros(p, q));
  return min;
}

function lugares(lista) {
  const grupos = [];
  for (const via of lista) {
    const g = { vias: new Set([via.id]), nos: new Set(via.nodes) };
    grupos.push(g);
  }
  // une grupos que compartilham nó ou ficam perto
  let mudou = true;
  while (mudou) {
    mudou = false;
    outer: for (let i = 0; i < grupos.length; i++)
      for (let j = i + 1; j < grupos.length; j++) {
        const [a, b] = [grupos[i], grupos[j]];
        const tocam = [...a.nos].some((n) => b.nos.has(n));
        if (tocam || distanciaPontos(amostra([...a.nos], 40), amostra([...b.nos], 40)) < 300) {
          for (const v of b.vias) a.vias.add(v);
          for (const n of b.nos) a.nos.add(n);
          grupos.splice(j, 1);
          mudou = true;
          break outer;
        }
      }
  }
  return grupos.map((g) => ({ ...g, pontos: amostra([...g.nos]) }));
}

const memoLugares = new Map();
const lugaresDaRua = (nome) => {
  const chave = chaveRua(nome);
  if (!memoLugares.has(chave)) {
    const c = candidatas(nome);
    memoLugares.set(chave, { ...c, lugares: c.vias.length ? lugares(c.vias) : [] });
  }
  return memoLugares.get(chave);
};

const memoDist = new Map();
let idLugar = 0;
const idDe = new WeakMap();
function distanciaLugares(a, b) {
  if (!idDe.has(a)) idDe.set(a, idLugar++);
  if (!idDe.has(b)) idDe.set(b, idLugar++);
  const k = idDe.get(a) < idDe.get(b) ? `${idDe.get(a)}|${idDe.get(b)}` : `${idDe.get(b)}|${idDe.get(a)}`;
  if (!memoDist.has(k)) {
    const tocam = a.nos.size < b.nos.size ? [...a.nos].some((n) => b.nos.has(n)) : [...b.nos].some((n) => a.nos.has(n));
    memoDist.set(k, tocam ? 0 : distanciaPontos(a.pontos, b.pontos));
  }
  return memoDist.get(k);
}

/** Escolhe um lugar para cada rua da sequência minimizando a soma das distâncias entre vizinhas. */
function escolherLugares(itens) {
  if (!itens.length) return [];
  let custo = itens[0].lugares.map(() => 0);
  const volta = [];
  for (let i = 1; i < itens.length; i++) {
    const novo = [];
    const de = [];
    for (const b of itens[i].lugares) {
      let melhor = Infinity;
      let arg = 0;
      itens[i - 1].lugares.forEach((a, k) => {
        const c = custo[k] + distanciaLugares(a, b);
        if (c < melhor) [melhor, arg] = [c, k];
      });
      novo.push(melhor);
      de.push(arg);
    }
    custo = novo;
    volta.push(de);
  }
  let k = custo.indexOf(Math.min(...custo));
  const escolha = [k];
  for (let i = volta.length - 1; i >= 0; i--) escolha.unshift((k = volta[i][k]));
  return escolha.map((k, i) => itens[i].lugares[k]);
}

// ---------- grafo viário ----------
const vizinhos = new Map(); // nó → [destino, custo, via]
const ligar = (a, b, custo, via) => (vizinhos.get(a) ?? vizinhos.set(a, []).get(a)).push([b, custo, via]);
for (const via of vias) {
  const mao = via.tags.oneway === "yes" || via.tags.oneway === "1" || via.tags.junction === "roundabout" ? 1 : via.tags.oneway === "-1" ? -1 : 0;
  for (let i = 1; i < via.nodes.length; i++) {
    const [a, b] = [via.nodes[i - 1], via.nodes[i]];
    const d = metros(coord.get(a), coord.get(b));
    // Contramão não é proibida (o OSM pode estar errado), só sai muito mais cara.
    ligar(a, b, mao === -1 ? d * 4 : d, via.id);
    ligar(b, a, mao === 1 ? d * 4 : d, via.id);
  }
}

class Fila {
  itens = [];
  push(no, p) {
    const h = this.itens;
    h.push([p, no]);
    let i = h.length - 1;
    while (i > 0) {
      const pai = (i - 1) >> 1;
      if (h[pai][0] <= h[i][0]) break;
      [h[pai], h[i]] = [h[i], h[pai]];
      i = pai;
    }
  }
  pop() {
    const h = this.itens;
    const topo = h[0];
    const ultimo = h.pop();
    if (h.length) {
      h[0] = ultimo;
      let i = 0;
      for (;;) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let m = i;
        if (l < h.length && h[l][0] < h[m][0]) m = l;
        if (r < h.length && h[r][0] < h[m][0]) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]];
        i = m;
      }
    }
    return topo;
  }
  get size() {
    return this.itens.length;
  }
}

/** Caminho mais curto de `origem` até `destino`; vias em `preferidas` custam um quarto. */
function caminho(origem, destino, preferidas = new Set()) {
  if (origem === destino) return [origem];
  const dist = new Map([[origem, 0]]);
  const anterior = new Map();
  const fila = new Fila();
  fila.push(origem, 0);
  while (fila.size) {
    const [d, no] = fila.pop();
    if (no === destino) break;
    if (d > dist.get(no)) continue;
    if (d > 40_000) return null;
    for (const [prox, custo, via] of vizinhos.get(no) ?? []) {
      const nd = d + (preferidas.has(via) ? custo * 0.25 : custo);
      if (nd < (dist.get(prox) ?? Infinity)) {
        dist.set(prox, nd);
        anterior.set(prox, no);
        fila.push(prox, nd);
      }
    }
  }
  if (!anterior.has(destino)) return null;
  const nos = [destino];
  while (nos[0] !== origem) nos.unshift(anterior.get(nos[0]));
  return nos;
}

const maisPerto = (nos, alvo) => nos.reduce((m, n) => (metros(coord.get(n), alvo) < metros(coord.get(m), alvo) ? n : m));
function parMaisPerto(a, b) {
  let melhor = [null, null, Infinity];
  const nb = [...b.nos].filter((n) => vizinhos.has(n));
  for (const x of a.nos) {
    if (!vizinhos.has(x)) continue;
    for (const y of nb) {
      const d = metros(coord.get(x), coord.get(y));
      if (d < melhor[2]) melhor = [x, y, d];
    }
  }
  return melhor;
}

// ---------- simplificação (Douglas-Peucker, em metros) ----------
function simplificar(pontos, tolerancia = 4) {
  if (pontos.length < 3) return pontos;
  const distSeg = (p, a, b) => {
    const kx = 111_320 * Math.cos(p[1] * (Math.PI / 180));
    const ky = 110_574;
    const [px, py, ax, ay, bx, by] = [p[0] * kx, p[1] * ky, a[0] * kx, a[1] * ky, b[0] * kx, b[1] * ky];
    const [dx, dy] = [bx - ax, by - ay];
    const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const manter = new Uint8Array(pontos.length);
  manter[0] = manter[pontos.length - 1] = 1;
  const pilha = [[0, pontos.length - 1]];
  while (pilha.length) {
    const [i, j] = pilha.pop();
    let [maior, k] = [0, -1];
    for (let m = i + 1; m < j; m++) {
      const d = distSeg(pontos[m], pontos[i], pontos[j]);
      if (d > maior) [maior, k] = [d, m];
    }
    if (maior > tolerancia) {
      manter[k] = 1;
      pilha.push([i, k], [k, j]);
    }
  }
  return pontos.filter((_, i) => manter[i]);
}
const arredondar = ([lon, lat]) => [Math.round(lon * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];

// ---------- traçado ----------
const features = [];
const resumo = {};
const usoRuas = new Map();
const avisos = [];

for (const linha of dados.linhas) {
  if (!linha.sentidos?.length) continue;
  const codigo = linha.codigo_exibicao;
  resumo[codigo] = [];
  linha.sentidos.forEach((sentido, indiceSentido) => {
    const trechos = sentido.logradouros;
    const naoLocalizadas = [];
    // Ruas achadas, na ordem, sem repetição seguida; `pulou` marca rua não achada antes desta.
    let itens = [];
    let pulou = false;
    for (const t of trechos) {
      const info = lugaresDaRua(t.logradouro);
      const registro = usoRuas.get(chaveRua(t.logradouro)) ?? { nome: t.logradouro, modo: info.modo, vias: new Set(), linhas: new Set() };
      registro.linhas.add(codigo);
      usoRuas.set(chaveRua(t.logradouro), registro);
      if (info.modo === "cruzamento") continue;
      if (!info.lugares.length) {
        naoLocalizadas.push(t.logradouro);
        pulou = true;
        continue;
      }
      if (itens.at(-1)?.chave === chaveRua(t.logradouro)) continue;
      itens.push({ chave: chaveRua(t.logradouro), nome: t.logradouro, lugares: info.lugares, pulou });
      pulou = false;
    }

    // Escolhe os lugares; rua escolhida a mais de 2 km das duas vizinhas foi casada errado: sai e recalcula.
    let escolha;
    for (;;) {
      escolha = escolherLugares(itens);
      const longe = escolha.findIndex((l, i) => {
        const antes = i > 0 ? distanciaLugares(escolha[i - 1], l) : Infinity;
        const depois = i < escolha.length - 1 ? distanciaLugares(l, escolha[i + 1]) : Infinity;
        return Math.min(antes, depois) > 2000 && itens.length > 2;
      });
      if (longe === -1) break;
      naoLocalizadas.push(itens[longe].nome);
      avisos.push(`${codigo}/${indiceSentido}: "${itens[longe].nome}" casou longe das vizinhas, ignorada`);
      if (itens[longe + 1]) itens[longe + 1].pulou = true;
      itens = itens.filter((_, i) => i !== longe);
    }
    escolha.forEach((l, i) => {
      const r = usoRuas.get(itens[i].chave);
      for (const v of l.vias) r.vias.add(v);
    });

    // Pontos de entrada e saída de cada rua e as ligações entre elas.
    const entrada = [];
    const saida = [];
    const ligacao = []; // ligação entre a rua i e a i+1: nós e se é estimada
    for (let i = 0; i < escolha.length - 1; i++) {
      const [a, b] = [escolha[i], escolha[i + 1]];
      const comuns = [...a.nos].filter((n) => b.nos.has(n) && vizinhos.has(n));
      if (comuns.length) {
        const ref = entrada[i] !== undefined ? coord.get(entrada[i]) : b.pontos[Math.floor(b.pontos.length / 2)];
        const j = maisPerto(comuns, ref);
        saida[i] = entrada[i + 1] = j;
        ligacao[i] = { nos: [j], estimado: itens[i + 1].pulou };
      } else {
        const [x, y, d] = parMaisPerto(a, b);
        saida[i] = x;
        entrada[i + 1] = y;
        ligacao[i] = { nos: caminho(x, y) ?? [x, y], estimado: itens[i + 1].pulou || d > 150 };
      }
    }
    const pontaDe = (lugar, referencia) => {
      const ref = coord.get(referencia);
      const nos = [...lugar.nos].filter((n) => vizinhos.has(n) && metros(coord.get(n), ref) <= 800);
      return nos.reduce((m, n) => (metros(coord.get(n), ref) > metros(coord.get(m), ref) ? n : m), referencia);
    };
    if (escolha.length === 1) {
      const nos = [...escolha[0].nos].filter((n) => vizinhos.has(n));
      entrada[0] = nos[0];
      saida[0] = pontaDe(escolha[0], nos[0]);
    } else {
      entrada[0] = pontaDe(escolha[0], saida[0]);
      const u = escolha.length - 1;
      saida[u] = pontaDe(escolha[u], entrada[u]);
    }

    // Monta a linha: rua, ligação, rua... juntando pedaços com o mesmo `estimado`.
    const pedacos = [];
    escolha.forEach((lugar, i) => {
      const nos = caminho(entrada[i], saida[i], lugar.vias) ?? [entrada[i], saida[i]];
      const comprimento = nos.slice(1).reduce((s, n, k) => s + metros(coord.get(nos[k]), coord.get(n)), 0);
      const reta = metros(coord.get(entrada[i]), coord.get(saida[i]));
      if (comprimento > reta * 3 + 600) avisos.push(`${codigo}/${indiceSentido}: "${itens[i].nome}" com volta longa (${Math.round(comprimento)} m para ${Math.round(reta)} m em linha reta)`);
      pedacos.push({ nos, estimado: false });
      if (ligacao[i]) pedacos.push(ligacao[i]);
    });
    const partes = [];
    for (const p of pedacos) {
      const pontos = p.nos.map((n) => coord.get(n));
      const ultima = partes.at(-1);
      if (ultima && ultima.estimado === p.estimado) ultima.pontos.push(...pontos.slice(ultima.pontos.length && pontos.length ? 1 : 0));
      else partes.push({ estimado: p.estimado, pontos: ultima ? [ultima.pontos.at(-1), ...pontos] : pontos });
    }
    for (const parte of partes) {
      const pontos = simplificar(parte.pontos).map(arredondar);
      if (pontos.length < 2) continue;
      features.push({ type: "Feature", properties: { linha: codigo, sentido: indiceSentido, estimado: parte.estimado }, geometry: { type: "LineString", coordinates: pontos } });
    }

    const total = trechos.filter((t) => lugaresDaRua(t.logradouro).modo !== "cruzamento").length;
    resumo[codigo].push({ sentido: sentido.sentido, total, localizadas: total - naoLocalizadas.length, naoLocalizadas: [...new Set(naoLocalizadas)] });
  });
}

const geojson = {
  type: "FeatureCollection",
  properties: { fonte: "Traçado inferido a partir dos nomes de rua do documento da prefeitura, sobre dados do OpenStreetMap (ODbL)", osm: cache.baixado },
  features,
};
writeFileSync(new URL("content/tracado.geojson", raiz), JSON.stringify(geojson));
writeFileSync(new URL("content/tracado-resumo.json", raiz), JSON.stringify({ osm: cache.baixado, linhas: resumo }, null, 2) + "\n");
const ruas = Object.fromEntries(
  [...usoRuas.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([chave, r]) => [slug(chave), { nome: r.nome, modo: r.vias.size ? r.modo : r.modo === "cruzamento" ? "cruzamento" : "nao-achada", linhas: [...r.linhas].sort(), vias: [...r.vias].sort((a, b) => a - b) }]),
);
writeFileSync(new URL("content/ruas-osm.json", raiz), JSON.stringify(ruas, null, 2) + "\n");

const todos = Object.values(resumo).flat();
const [loc, tot] = [todos.reduce((s, x) => s + x.localizadas, 0), todos.reduce((s, x) => s + x.total, 0)];
const modos = Object.values(ruas).reduce((m, r) => ((m[r.modo] = (m[r.modo] ?? 0) + 1), m), {});
console.log(`trechos localizados: ${loc} de ${tot} (${Math.round((100 * loc) / tot)}%)`);
console.log("ruas por modo:", modos);
for (const [codigo, sentidos] of Object.entries(resumo)) console.log(`  ${codigo}: ${sentidos.map((s) => `${s.localizadas}/${s.total}`).join("  ")}`);
if (avisos.length) console.log("avisos:\n  " + avisos.join("\n  "));
console.log(`${features.length} trechos desenhados, ${(JSON.stringify(geojson).length / 1024).toFixed(0)} KB`);
