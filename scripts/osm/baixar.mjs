// Baixa do OpenStreetMap (Overpass) a malha viária da região das linhas, com ids dos nós,
// para casar nomes de rua e traçar as linhas. Roda à mão: o build não acessa a internet.
// Uso: node scripts/osm/baixar.mjs
import { mkdirSync, writeFileSync } from "node:fs";

// Retângulo de Jaboatão dos Guararapes (sul, oeste, norte, leste), em 4 partes: o Overpass público
// recusa consultas grandes quando está cheio.
const [sul, oeste, norte, leste] = [-8.27, -35.12, -8.05, -34.9];
const meioLat = (sul + norte) / 2;
const meioLon = (oeste + leste) / 2;
const partes = [
  [sul, oeste, meioLat, meioLon],
  [sul, meioLon, meioLat, leste],
  [meioLat, oeste, norte, meioLon],
  [meioLat, meioLon, norte, leste],
];
const tipos = "motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link";
const servidores = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

const destino = new URL("./cache/", import.meta.url);
mkdirSync(destino, { recursive: true });

async function baixar(caixa) {
  const consulta = `[out:json][timeout:120];way["highway"~"^(${tipos})$"](${caixa.join(",")});out body geom qt;`;
  for (let tentativa = 0; tentativa < 12; tentativa++) {
    const url = servidores[tentativa % servidores.length];
    try {
      const resposta = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "onibus-jaboatao-mapa/1.0" },
        body: new URLSearchParams({ data: consulta }),
        signal: AbortSignal.timeout(180_000),
      });
      const dados = JSON.parse(await resposta.text());
      console.log(`  ${dados.elements.length} vias de ${url}`);
      return dados.elements;
    } catch (erro) {
      const espera = Math.min(120, 10 * 2 ** Math.floor(tentativa / servidores.length));
      console.warn(`  falhou em ${url} (${erro.message.slice(0, 60)}); de novo em ${espera}s`);
      await new Promise((ok) => setTimeout(ok, espera * 1000));
    }
  }
  throw new Error("Overpass indisponível");
}

const vias = new Map();
for (const [i, caixa] of partes.entries()) {
  console.log(`parte ${i + 1} de 4`);
  for (const via of await baixar(caixa)) vias.set(via.id, via);
}
writeFileSync(new URL("vias.json", destino), JSON.stringify({ baixado: new Date().toISOString(), elements: [...vias.values()] }));
console.log(`${vias.size} vias em scripts/osm/cache/vias.json`);
