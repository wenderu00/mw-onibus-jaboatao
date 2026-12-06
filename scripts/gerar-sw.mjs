// Escreve out/sw.js depois do next build. Guarda na instalação as páginas principais e os
// arquivos de _next/static que elas usam; as páginas de rua entram no cache quando visitadas,
// para não baixar ~150 páginas de uma vez em plano de dados pré-pago.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const out = new URL("../out/", import.meta.url);
const linhas = JSON.parse(readFileSync(new URL("../content/linhas.json", import.meta.url), "utf8")).linhas;

const paginas = [
  "/",
  "/linhas/",
  "/trajeto/",
  "/mapa/",
  "/ruas/",
  "/barra-de-jangada/",
  "/sobre/",
  ...linhas.map((l) => `/linhas/${l.codigo_exibicao}/`),
];
const arquivoDe = (pagina) => new URL(`.${pagina}index.html`, out);

const estaticos = new Set();
for (const pagina of paginas) {
  if (!existsSync(arquivoDe(pagina))) throw new Error(`sw: ${pagina} não está em out/`);
  const html = readFileSync(arquivoDe(pagina), "utf8");
  for (const [, caminho] of html.matchAll(/["'(](\/_next\/static\/[^"'()\s\\]+)/g)) estaticos.add(caminho);
}
const extras = ["/404.html", "/manifest.webmanifest", "/icon.svg", "/icones/icone-192.png", "/dados/tracado.geojson"].filter((p) => existsSync(new URL(`.${p}`, out)));
const lista = [...paginas, ...extras, ...[...estaticos].sort()];

// A versão muda quando qualquer arquivo guardado muda.
const hash = createHash("sha1");
for (const caminho of lista) {
  const arquivo = caminho.endsWith("/") ? arquivoDe(caminho) : new URL(`.${caminho}`, out);
  if (existsSync(arquivo)) hash.update(readFileSync(arquivo));
}
const versao = hash.digest("hex").slice(0, 12);

const sw = `// Gerado por scripts/gerar-sw.mjs. Não edite.
const VERSAO = ${JSON.stringify(versao)};
const PRINCIPAL = "principal-" + VERSAO;
const VISITADAS = "visitadas-" + VERSAO;
const GUARDAR = ${JSON.stringify(lista)};

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(PRINCIPAL).then((cache) => cache.addAll(GUARDAR)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== PRINCIPAL && n !== VISITADAS).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function guardar(pedido, resposta) {
  if (resposta.ok && resposta.type === "basic") {
    const cache = await caches.open(VISITADAS);
    await cache.put(pedido, resposta.clone());
  }
  return resposta;
}

// Página: rede primeiro (dados novos quando houver sinal), cache sem rede.
async function pagina(pedido) {
  try {
    return await guardar(pedido, await fetch(pedido));
  } catch {
    const salva = (await caches.match(pedido)) || (await caches.match(pedido, { ignoreSearch: true }));
    return salva || (await caches.match("/404.html")) || Response.error();
  }
}

// _next/static: o nome tem hash, então o que está no cache nunca fica velho.
async function estatico(pedido) {
  return (await caches.match(pedido)) || guardar(pedido, await fetch(pedido));
}

async function outro(pedido) {
  try {
    return await guardar(pedido, await fetch(pedido));
  } catch {
    return (await caches.match(pedido)) || Response.error();
  }
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  const url = new URL(pedido.url);
  if (pedido.method !== "GET" || url.origin !== self.location.origin) return;
  if (pedido.mode === "navigate") evento.respondWith(pagina(pedido));
  else if (url.pathname.startsWith("/_next/static/")) evento.respondWith(estatico(pedido));
  else evento.respondWith(outro(pedido));
});
`;
writeFileSync(new URL("sw.js", out), sw);
console.log(`sw.js ${versao}: ${paginas.length} páginas e ${lista.length - paginas.length} arquivos guardados na instalação`);
