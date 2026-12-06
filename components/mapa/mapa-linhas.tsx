"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { FilterSpecification, Map as MapaLibre, Popup, StyleSpecification } from "maplibre-gl";
import { Placa } from "@/components/linha/placa";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/paths";

export type ResumoSentido = { sentido: string; total: number; localizadas: number; naoLocalizadas: string[] };
export type LinhaMapa = { codigo: string; nome: string; origem: string; destino: string; sentidos: ResumoSentido[] };

type Colecao = GeoJSON.FeatureCollection<GeoJSON.LineString, { linha: string; sentido: number; estimado: boolean }>;

const estilos = { claro: "https://tiles.openfreemap.org/styles/positron", escuro: "https://tiles.openfreemap.org/styles/dark" };

// ---------- tema efetivo: data-theme do site, senão a preferência do sistema ----------
function temaAtual(): "claro" | "escuro" {
  const forcado = document.documentElement.dataset.theme;
  if (forcado === "dark") return "escuro";
  if (forcado === "light") return "claro";
  return matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "escuro";
}
function assinarTema(aviso: () => void) {
  const observador = new MutationObserver(aviso);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  const consulta = matchMedia("(prefers-color-scheme: light)");
  consulta.addEventListener("change", aviso);
  return () => {
    observador.disconnect();
    consulta.removeEventListener("change", aviso);
  };
}
const useTema = () => useSyncExternalStore(assinarTema, temaAtual, () => "escuro" as const);

/** Cor de um token do site em rgb(), que o MapLibre entende (os tokens podem estar em oklch). */
function corDoToken(nome: string, reserva: string) {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  if (!valor) return reserva;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return reserva;
  ctx.fillStyle = valor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

// Textos dos controles do MapLibre em português.
const textos = {
  "AttributionControl.ToggleAttribution": "Mostrar créditos do mapa",
  "AttributionControl.MapFeedback": "Corrigir o mapa",
  "LogoControl.Title": "Logo do MapLibre",
  "Map.Title": "Mapa",
  "NavigationControl.ResetBearing": "Arraste para girar; clique para voltar ao norte",
  "NavigationControl.ZoomIn": "Aproximar",
  "NavigationControl.ZoomOut": "Afastar",
  "Popup.Close": "Fechar",
  "GeolocateControl.FindMyLocation": "Mostrar onde estou",
  "GeolocateControl.LocationNotAvailable": "Localização indisponível",
  "CooperativeGesturesHandler.WindowsHelpText": "Use Ctrl + rolagem para aproximar o mapa",
  "CooperativeGesturesHandler.MacHelpText": "Use ⌘ + rolagem para aproximar o mapa",
  "CooperativeGesturesHandler.MobileHelpText": "Use dois dedos para mover o mapa",
};

const estiloSemFundo = (fundo: string): StyleSpecification => ({ version: 8, sources: {}, layers: [{ id: "fundo", type: "background", paint: { "background-color": fundo } }] });

function limites(colecao: Colecao, linha: string | null): [[number, number], [number, number]] | null {
  let [oeste, sul, leste, norte] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const f of colecao.features) {
    if (linha && f.properties.linha !== linha) continue;
    for (const [lon, lat] of f.geometry.coordinates) {
      oeste = Math.min(oeste, lon);
      leste = Math.max(leste, lon);
      sul = Math.min(sul, lat);
      norte = Math.max(norte, lat);
    }
  }
  return Number.isFinite(oeste) ? [[oeste, sul], [leste, norte]] : null;
}

// Folga em cima para o aviso "sem internet" e à direita para os botões do mapa.
const folga = { top: 72, bottom: 24, left: 24, right: 56 };

const filtroAtiva = (codigo: string, estimado: boolean): FilterSpecification => ["all", ["==", ["get", "linha"], codigo], ["==", ["get", "estimado"], estimado]];

export function MapaLinhas({ linhas }: { linhas: LinhaMapa[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const ativa = linhas.find((l) => l.codigo === params.get("linha")) ?? null;
  const codigoAtivo = ativa?.codigo ?? null;
  const tema = useTema();

  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLibre | null>(null);
  const dados = useRef<Colecao | null>(null);
  const ativaRef = useRef(codigoAtivo);
  const [semFundo, setSemFundo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [pronto, setPronto] = useState(false);

  const escolher = (codigo: string | null) => router.replace(codigo ? `/mapa/?linha=${codigo}` : "/mapa/", { scroll: false });
  const escolherRef = useRef(escolher);
  useEffect(() => {
    ativaRef.current = codigoAtivo;
    escolherRef.current = escolher;
  });

  // Cria o mapa (de novo quando o tema muda: o fundo claro e o escuro são estilos diferentes).
  useEffect(() => {
    let cancelado = false;
    let popup: Popup | null = null;
    (async () => {
      const maplibre = await import("maplibre-gl");
      maplibre.setWorkerUrl(withBase(`/vendor/maplibre-gl-worker-${maplibre.getVersion()}.js`));
      const cores = {
        linha: corDoToken("--color-accent-line", "#ECE41F"),
        neutra: corDoToken(tema === "escuro" ? "--color-ink-soft" : "--color-ink-muted", "#888"),
        contorno: corDoToken("--color-ground", tema === "escuro" ? "#000" : "#fff"),
      };
      const [estilo, colecao] = await Promise.all([
        fetch(estilos[tema])
          .then((r) => (r.ok ? (r.json() as Promise<StyleSpecification>) : Promise.reject()))
          .then((s) => {
            setSemFundo(false);
            return s;
          })
          .catch(() => {
            setSemFundo(true);
            return estiloSemFundo(corDoToken("--color-surface", tema === "escuro" ? "#111" : "#f4f4f4"));
          }),
        dados.current ? Promise.resolve(dados.current) : fetch(withBase("/dados/tracado.geojson")).then((r) => r.json() as Promise<Colecao>),
      ]);
      dados.current = colecao;
      if (cancelado || !caixa.current) return;

      const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const area = limites(colecao, ativaRef.current) ?? limites(colecao, null)!;
      const instancia = new maplibre.Map({
        container: caixa.current,
        style: estilo,
        bounds: area,
        fitBoundsOptions: { padding: folga },
        cooperativeGestures: true,
        attributionControl: { compact: true },
        maxZoom: 18,
        fadeDuration: reduzir ? 0 : 300,
        locale: textos,
      });
      mapa.current = instancia;
      instancia.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      instancia.addControl(new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 15 } }), "top-right");
      instancia.on("error", (e) => {
        // Tiles que não carregam (sem internet): avisa, mas as linhas continuam no mapa.
        if ((e as { sourceId?: string }).sourceId !== "linhas") setSemFundo(true);
      });

      instancia.on("load", () => {
        if (cancelado) return;
        const ativo = ativaRef.current ?? "";
        instancia.addSource("linhas", { type: "geojson", data: colecao });
        const largura = (base: number) => ["interpolate", ["linear"], ["zoom"], 11, base * 0.6, 14, base, 17, base * 1.8] as unknown as number;
        const comum = { type: "line" as const, source: "linhas", layout: { "line-join": "round" as const, "line-cap": "round" as const } };
        instancia.addLayer({ ...comum, id: "todas", filter: ["==", ["get", "estimado"], false], paint: { "line-color": cores.neutra, "line-width": largura(2.5), "line-opacity": 0.75 } });
        instancia.addLayer({ ...comum, id: "todas-estimado", filter: ["==", ["get", "estimado"], true], paint: { "line-color": cores.neutra, "line-width": largura(2), "line-opacity": 0.75, "line-dasharray": [1.5, 2] } });
        instancia.addLayer({ ...comum, id: "ativa-contorno", filter: ["==", ["get", "linha"], ativo], paint: { "line-color": cores.contorno, "line-width": largura(9) } });
        instancia.addLayer({ ...comum, id: "ativa", filter: filtroAtiva(ativo, false), paint: { "line-color": cores.linha, "line-width": largura(5) } });
        instancia.addLayer({ ...comum, id: "ativa-estimado", filter: filtroAtiva(ativo, true), paint: { "line-color": cores.linha, "line-width": largura(4), "line-dasharray": [1.2, 1.6] } });
        // Faixa invisível e larga: alvo de toque maior que o traço.
        instancia.addLayer({ ...comum, id: "alvo", paint: { "line-color": "#000", "line-opacity": 0, "line-width": 22 } });

        popup = new maplibre.Popup({ closeButton: false, closeOnClick: false, offset: 10, className: "mapa-dica" });
        instancia.on("mousemove", "alvo", (e) => {
          instancia.getCanvas().style.cursor = "pointer";
          const codigos = [...new Set((e.features ?? []).map((f) => String(f.properties.linha)))].sort();
          popup!
            .setLngLat(e.lngLat)
            .setText(`${codigos.length > 1 ? "Linhas" : "Linha"} ${codigos.join(", ")}`)
            .addTo(instancia);
        });
        instancia.on("mouseleave", "alvo", () => {
          instancia.getCanvas().style.cursor = "";
          popup?.remove();
        });
        instancia.on("click", "alvo", (e) => {
          const codigos = [...new Set((e.features ?? []).map((f) => String(f.properties.linha)))].sort();
          if (!codigos.length) return;
          // Vários traços no mesmo ponto: cada toque passa para a próxima linha.
          const atual = codigos.indexOf(ativaRef.current ?? "");
          escolherRef.current(codigos[(atual + 1) % codigos.length]);
        });
        setPronto(true);
      });
    })().catch(() => !cancelado && setFalhou(true));
    return () => {
      cancelado = true;
      setPronto(false);
      popup?.remove();
      mapa.current?.remove();
      mapa.current = null;
    };
  }, [tema]);

  // Troca de linha: acende a escolhida e enquadra o percurso dela.
  useEffect(() => {
    const instancia = mapa.current;
    if (!pronto || !instancia || !dados.current) return;
    const codigo = codigoAtivo ?? "";
    instancia.setFilter("ativa-contorno", ["==", ["get", "linha"], codigo]);
    instancia.setFilter("ativa", filtroAtiva(codigo, false));
    instancia.setFilter("ativa-estimado", filtroAtiva(codigo, true));
    instancia.setPaintProperty("todas", "line-opacity", codigoAtivo ? 0.45 : 0.75);
    instancia.setPaintProperty("todas-estimado", "line-opacity", codigoAtivo ? 0.45 : 0.75);
    const area = limites(dados.current, codigoAtivo);
    if (area) instancia.fitBounds(area, { padding: folga, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600 });
  }, [codigoAtivo, pronto]);

  const total = linhas.flatMap((l) => l.sentidos);
  const porcento = (ss: ResumoSentido[]) => Math.round((100 * ss.reduce((s, x) => s + x.localizadas, 0)) / ss.reduce((s, x) => s + x.total, 0));

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Destacar uma linha" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button
          type="button"
          aria-pressed={!ativa}
          onClick={() => escolher(null)}
          className={cn(
            "h-9 shrink-0 cursor-pointer rounded-control border px-3 font-mono text-sm transition-colors duration-base",
            !ativa ? "border-accent-line bg-accent-soft text-ink" : "border-line-control text-ink-soft hover:border-accent-line",
          )}
        >
          todas
        </button>
        {linhas.map((l) => (
          <button
            key={l.codigo}
            type="button"
            aria-pressed={ativa?.codigo === l.codigo}
            aria-label={`Linha ${l.codigo} ${l.nome}`}
            onClick={() => escolher(ativa?.codigo === l.codigo ? null : l.codigo)}
            className={cn("shrink-0 cursor-pointer rounded-control p-0.5", ativa?.codigo === l.codigo && "ring-2 ring-accent-line ring-offset-2 ring-offset-ground")}
          >
            <Placa codigo={l.codigo} tamanho="sm" />
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-card border border-line bg-surface">
        <div
          ref={caixa}
          role="region"
          aria-label={ativa ? `Mapa com o traçado da linha ${ativa.codigo}` : "Mapa com o traçado das linhas"}
          className="h-[68svh] min-h-[420px] w-full sm:h-[600px]"
        />
        {(semFundo || falhou) && (
          <p role="status" className="absolute top-3 left-3 max-w-[calc(100%-5rem)] rounded-control border border-line bg-ground/90 px-3 py-2 text-sm text-ink-soft">
            {falhou ? "Não foi possível abrir o mapa neste aparelho. Os itinerários continuam nas páginas das linhas." : "O mapa de fundo precisa de internet. As linhas aparecem sem as ruas por baixo."}
          </p>
        )}
      </div>

      <ul aria-label="Legenda" className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-mono-xs text-ink-soft">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-1.5 w-7 rounded-full bg-accent-line" /> pelas ruas do itinerário
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="w-7 border-t-[3px] border-dashed border-accent-line" /> ligação estimada: rua não encontrada no mapa
        </li>
        {!ativa && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-7 rounded-full bg-ink-muted" /> toque numa linha para destacar
          </li>
        )}
      </ul>

      {ativa ? (
        <section aria-labelledby="linha-no-mapa" className="flex flex-col gap-4 rounded-card border border-line p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Placa codigo={ativa.codigo} />
            <h2 id="linha-no-mapa" className="font-display text-lg font-bold text-ink">
              {ativa.origem} → {ativa.destino}
            </h2>
            <a href={withBase(`/linhas/${ativa.codigo}/`)} className="ml-auto font-mono text-mono-xs">
              itinerário completo →
            </a>
          </div>
          <p className="text-sm text-ink-soft">
            {porcento(ativa.sentidos)}% das ruas do itinerário foram localizadas no mapa. O traçado liga essas ruas pelo caminho mais curto; confira o
            itinerário antes de sair.
          </p>
          {ativa.sentidos.some((s) => s.naoLocalizadas.length) && (
            <div className="flex flex-col gap-2">
              <h3 className="font-mono text-mono-xs text-ink-soft uppercase">ruas que não achamos no mapa</h3>
              <ul className="flex flex-col gap-1 text-sm">
                {ativa.sentidos.map((s) =>
                  s.naoLocalizadas.length ? (
                    <li key={s.sentido}>
                      <span className="text-ink-soft">{s.sentido}:</span> {s.naoLocalizadas.join(", ")}
                    </li>
                  ) : null,
                )}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <p className="text-sm text-ink-soft">
          {porcento(total)}% das ruas dos itinerários foram localizadas no mapa. Escolha uma linha para ver quais ficaram de fora.
        </p>
      )}
    </div>
  );
}
