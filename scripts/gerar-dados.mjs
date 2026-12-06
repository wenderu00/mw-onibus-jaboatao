// Gera em public/dados/ as cópias para download a partir de content/linhas.json, a fonte única.
// Roda antes do dev e do build. O PDF original fica versionado em public/dados/.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const texto = readFileSync(new URL("content/linhas.json", raiz), "utf8");
const dados = JSON.parse(texto);
const destino = new URL("public/dados/", raiz);
mkdirSync(destino, { recursive: true });

const celula = (valor) => {
  const s = valor === null || valor === undefined ? "" : String(valor);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const csv = (linhas) => linhas.map((l) => l.map(celula).join(",")).join("\r\n") + "\r\n";
const bool = (v) => (v ? "True" : "False");

const linhas = [
  ["codigo", "nome", "frota_uteis", "frota_sabados", "frota_domingos", "viagens_uteis", "viagens_sabados", "viagens_domingos", "passa_por_barra_de_jangada", "itinerario_disponivel"],
  ...dados.linhas.map((l) => [
    l.codigo_exibicao,
    l.nome,
    l.frota.uteis,
    l.frota.sabados,
    l.frota.domingos,
    l.viagens.uteis,
    l.viagens.sabados,
    l.viagens.domingos,
    bool(l.passa_por_barra_de_jangada),
    bool(l.itinerario_disponivel),
  ]),
];

const itinerarios = [
  ["codigo", "sentido", "ordem", "logradouro", "marcador", "original"],
  ...dados.linhas.flatMap((l) =>
    (l.sentidos ?? []).flatMap((s) => s.logradouros.map((t) => [l.codigo_exibicao, s.sentido, t.ordem, t.logradouro, t.marcador, t.original])),
  ),
];

writeFileSync(new URL("linhas.json", destino), texto);
writeFileSync(new URL("linhas.csv", destino), csv(linhas));
writeFileSync(new URL("itinerarios.csv", destino), csv(itinerarios));
console.log(`public/dados: ${dados.linhas.length} linhas, ${itinerarios.length - 1} trechos`);

// Traçado das linhas sobre o mapa real (gerado à mão por scripts/osm/tracar.mjs) e o worker do
// MapLibre, servido do próprio site com a versão no nome para o cache não guardar um velho.
writeFileSync(new URL("tracado.geojson", destino), readFileSync(new URL("content/tracado.geojson", raiz)));
const maplibre = JSON.parse(readFileSync(new URL("node_modules/maplibre-gl/package.json", raiz), "utf8"));
const vendor = new URL("public/vendor/", raiz);
rmSync(vendor, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
copyFileSync(new URL("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", raiz), new URL(`maplibre-gl-worker-${maplibre.version}.js`, vendor));
