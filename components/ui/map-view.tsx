"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ExpressionSpecification, FilterSpecification, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { cn } from "@/lib/utils";
import { watchMwTokens } from "@/lib/mw-tokens";

type Position = number[];
export type MapViewGeometry = { type: "Point"; coordinates: Position } | { type: "LineString"; coordinates: Position[] } | { type: "MultiLineString"; coordinates: Position[][] };
export type MapViewFeature = { type: "Feature"; properties: Record<string, unknown>; geometry: MapViewGeometry };
/** GeoJSON (FeatureCollection) com linhas e pontos. */
export type MapViewData = { type: "FeatureCollection"; features: MapViewFeature[] };

export type MapViewTexts = {
  /** Aviso quando o mapa de fundo não carrega (sem internet ou serviço fora do ar). */
  noBasemap: string;
  /** Aviso quando o aparelho não consegue desenhar o mapa (sem WebGL). */
  failed: string;
};

export type MapViewProps = {
  /** Nome da região do mapa para o leitor de tela, como "Mapa com o traçado das linhas". */
  title: string;
  /** GeoJSON com linhas e pontos. Use `dataUrl` para carregar de um arquivo. */
  data?: MapViewData;
  dataUrl?: string;
  /** Propriedade das features que identifica o grupo (a linha de ônibus, a rota). */
  groupKey?: string;
  /** Grupo destacado em accent-line; os outros ficam neutros. */
  highlight?: string | null;
  /** Toque ou clique num traço. Com vários grupos no mesmo ponto, cada toque passa para o próximo. */
  onSelect?: (group: string) => void;
  /** Texto da dica ao passar o mouse sobre um ou mais grupos. */
  tooltip?: (groups: string[]) => string;
  /** Propriedade booleana que desenha o traço tracejado, para trechos estimados. */
  dashedKey?: string;
  /** Estilos do mapa de fundo para cada tema. null desenha só os dados, sobre fundo liso. */
  basemap?: { light: string; dark: string } | null;
  /** Botão "mostrar onde estou". */
  geolocate?: boolean;
  /** Altura do mapa (px ou CSS). A largura acompanha o contêiner. */
  height?: number | string;
  /** Endereço do worker do MapLibre. O padrão vem do pacote maplibre-gl, resolvido pelo bundler. */
  workerUrl?: string;
  texts?: Partial<MapViewTexts>;
  className?: string;
  /** Alternativa em texto abaixo do mapa (lista de pontos, tabela, link para o itinerário). */
  children?: ReactNode;
};

/** Estilos gratuitos e sem chave do OpenFreeMap, com dados do OpenStreetMap. */
export const openFreeMap = { light: "https://tiles.openfreemap.org/styles/positron", dark: "https://tiles.openfreemap.org/styles/dark" };

const defaultTexts: MapViewTexts = {
  noBasemap: "O mapa de fundo precisa de internet. Os traços aparecem sem as ruas por baixo.",
  failed: "Não foi possível abrir o mapa neste aparelho.",
};
const defaultTooltip = (groups: string[]) => groups.join(", ");

// Textos dos controles do MapLibre em português.
const locale = {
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

// Folga em cima para o aviso de fundo e à direita para os botões.
const padding = { top: 72, bottom: 24, left: 24, right: 56 };

/** Cor de um token em rgb(), lida no próprio elemento (respeita um data-theme local); o MapLibre não entende oklch. */
function tokenColor(element: Element, name: string) {
  const value = getComputedStyle(element).getPropertyValue(`--mw-${name}`).trim();
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx || !value) return { css: value || "gray", luminance: 0.5 };
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return { css: `rgb(${r}, ${g}, ${b})`, luminance: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 };
}

function readColors(element: Element) {
  const ground = tokenColor(element, "ground");
  return {
    dark: ground.luminance < 0.5,
    ground: ground.css,
    surface: tokenColor(element, "surface").css,
    neutral: tokenColor(element, "ink-muted").css,
    accent: tokenColor(element, "accent-line").css,
  };
}

function boundsOf(data: MapViewData, groupKey: string, group: string | null): [[number, number], [number, number]] | null {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = ([lon = 0, lat = 0]: Position) => {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  };
  for (const feature of data.features) {
    if (group !== null && String(feature.properties?.[groupKey]) !== group) continue;
    const g = feature.geometry;
    if (g.type === "Point") add(g.coordinates);
    else if (g.type === "LineString") g.coordinates.forEach(add);
    else g.coordinates.forEach((line) => line.forEach(add));
  }
  return Number.isFinite(west) ? [[west, south], [east, north]] : null;
}

// O bundler publica o worker como .mjs, que muitos servidores (o nginx padrão, por exemplo) mandam
// sem tipo JavaScript, e o navegador recusa worker de módulo assim. Baixar e entregar como blob com o
// tipo certo funciona em qualquer servidor; o blob fica guardado para os próximos workers e mapas.
const workerBlobs = new Map<string, Promise<string>>();
function workerBlob(url: string) {
  if (!workerBlobs.has(url))
    workerBlobs.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`worker: ${r.status}`))))
        .then((code) => URL.createObjectURL(new Blob([code], { type: "text/javascript" }))),
    );
  return workerBlobs.get(url)!;
}

const blankStyle = (color: string): StyleSpecification => ({ version: 8, sources: {}, layers: [{ id: "fundo", type: "background", paint: { "background-color": color } }] });

export function MapView({
  title,
  data,
  dataUrl,
  groupKey = "group",
  highlight = null,
  onSelect,
  tooltip = defaultTooltip,
  dashedKey,
  basemap = openFreeMap,
  geolocate = false,
  height = 480,
  workerUrl,
  texts,
  className,
  children,
}: MapViewProps) {
  const t = { ...defaultTexts, ...texts };
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const loaded = useRef<MapViewData | null>(data ?? null);
  const latest = useRef({ highlight, onSelect, groupKey, dashedKey, tooltip });
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const [ready, setReady] = useState(false);
  const [noBasemap, setNoBasemap] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    latest.current = { highlight, onSelect, groupKey, dashedKey, tooltip };
  });

  // Tema efetivo no ponto onde o mapa está (o site pode ter um data-theme local).
  useEffect(() => {
    const update = () => container.current && setTheme(readColors(container.current).dark ? "dark" : "light");
    update();
    return watchMwTokens(update);
  }, []);

  // Cria o mapa; recria quando o tema muda, porque o fundo claro e o escuro são estilos diferentes.
  useEffect(() => {
    if (!theme || !container.current) return;
    let cancelled = false;
    const element = container.current;
    (async () => {
      const maplibre = await import("maplibre-gl");
      maplibre.setWorkerUrl(await workerBlob(workerUrl ?? new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href));
      const colors = readColors(element);
      const [style, collection] = await Promise.all([
        basemap
          ? fetch(basemap[theme])
              .then((r) => (r.ok ? (r.json() as Promise<StyleSpecification>) : Promise.reject(new Error(String(r.status)))))
              .then((s) => (setNoBasemap(false), s))
              .catch(() => (setNoBasemap(true), blankStyle(colors.surface)))
          : blankStyle(colors.surface),
        loaded.current ?? (dataUrl ? fetch(dataUrl).then((r) => r.json() as Promise<MapViewData>) : Promise.resolve<MapViewData>({ type: "FeatureCollection", features: [] })),
      ]);
      loaded.current = collection;
      if (cancelled) return;

      const { groupKey: key, dashedKey: dashed } = latest.current;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const area = boundsOf(collection, key, latest.current.highlight) ?? boundsOf(collection, key, null);
      const instance = new maplibre.Map({
        container: element,
        style,
        ...(area ? { bounds: area, fitBoundsOptions: { padding } } : { center: [0, 0], zoom: 1 }),
        cooperativeGestures: true,
        attributionControl: { compact: true },
        maxZoom: 18,
        fadeDuration: reduced ? 0 : 300,
        locale,
      });
      map.current = instance;
      instance.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      if (geolocate) instance.addControl(new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 15 } }), "top-right");
      instance.on("error", (e) => {
        if ((e as { sourceId?: string }).sourceId !== "dados") setNoBasemap(true);
      });

      instance.on("load", () => {
        if (cancelled) return;
        const isDashed: ExpressionSpecification = dashed ? ["==", ["get", dashed], true] : ["literal", false];
        const lines: FilterSpecification = ["!=", ["geometry-type"], "Point"];
        const points: FilterSpecification = ["==", ["geometry-type"], "Point"];
        const width = (base: number) => ["interpolate", ["linear"], ["zoom"], 11, base * 0.6, 14, base, 17, base * 1.8] as unknown as number;
        const line = { type: "line" as const, source: "dados", layout: { "line-join": "round" as const, "line-cap": "round" as const } };
        instance.addSource("dados", { type: "geojson", data: collection });
        instance.addLayer({ ...line, id: "neutro", filter: ["all", lines, ["!", isDashed]], paint: { "line-color": colors.neutral, "line-width": width(2.5), "line-opacity": 0.75 } });
        instance.addLayer({ ...line, id: "neutro-tracejado", filter: ["all", lines, isDashed], paint: { "line-color": colors.neutral, "line-width": width(2), "line-opacity": 0.75, "line-dasharray": [1.5, 2] } });
        instance.addLayer({ ...line, id: "destaque-contorno", filter: ["==", ["literal", 0], 1], paint: { "line-color": colors.ground, "line-width": width(9) } });
        instance.addLayer({ ...line, id: "destaque", filter: ["==", ["literal", 0], 1], paint: { "line-color": colors.accent, "line-width": width(5) } });
        instance.addLayer({ ...line, id: "destaque-tracejado", filter: ["==", ["literal", 0], 1], paint: { "line-color": colors.accent, "line-width": width(4), "line-dasharray": [1.2, 1.6] } });
        instance.addLayer({ id: "pontos", type: "circle", source: "dados", filter: points, paint: { "circle-radius": 5, "circle-color": colors.surface, "circle-stroke-color": colors.neutral, "circle-stroke-width": 2 } });
        // Faixa invisível e larga: o alvo de toque é maior que o traço.
        instance.addLayer({ ...line, id: "alvo", filter: lines, paint: { "line-color": colors.ground, "line-opacity": 0, "line-width": 22 } });

        const groupsAt = (features: { properties: Record<string, unknown> }[] | undefined) =>
          [...new Set((features ?? []).map((f) => String(f.properties[latest.current.groupKey])))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
        instance.on("mousemove", "alvo", (e) => {
          instance.getCanvas().style.cursor = latest.current.onSelect ? "pointer" : "";
          setHint({ x: e.point.x, y: e.point.y, text: latest.current.tooltip(groupsAt(e.features)) });
        });
        instance.on("mouseleave", "alvo", () => {
          instance.getCanvas().style.cursor = "";
          setHint(null);
        });
        instance.on("click", "alvo", (e) => {
          const groups = groupsAt(e.features);
          if (!groups.length || !latest.current.onSelect) return;
          const current = groups.indexOf(latest.current.highlight ?? "");
          latest.current.onSelect(groups[(current + 1) % groups.length] ?? groups[0]!);
        });
        setReady(true);
      });
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      setReady(false);
      setHint(null);
      map.current?.remove();
      map.current = null;
    };
    // basemap, dataUrl e workerUrl valem na criação; mudar exige recriar o componente (key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, geolocate]);

  // Dados novos sem recriar o mapa.
  useEffect(() => {
    if (!data || data === loaded.current) return;
    loaded.current = data;
    if (ready) (map.current?.getSource("dados") as { setData?: (d: MapViewData) => void } | undefined)?.setData?.(data);
  }, [data, ready]);

  // Destaque: acende o grupo e enquadra o percurso dele.
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance || !loaded.current) return;
    const group: ExpressionSpecification = ["==", ["to-string", ["get", groupKey]], highlight ?? "\u0000"];
    const isDashed: ExpressionSpecification = dashedKey ? ["==", ["get", dashedKey], true] : ["literal", false];
    const lines: FilterSpecification = ["!=", ["geometry-type"], "Point"];
    instance.setFilter("destaque-contorno", ["all", lines, group]);
    instance.setFilter("destaque", ["all", lines, group, ["!", isDashed]]);
    instance.setFilter("destaque-tracejado", ["all", lines, group, isDashed]);
    for (const id of ["neutro", "neutro-tracejado"]) instance.setPaintProperty(id, "line-opacity", highlight ? 0.45 : 0.75);
    const area = boundsOf(loaded.current, groupKey, highlight);
    if (area) instance.fitBounds(area, { padding, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600 });
  }, [highlight, ready, groupKey, dashedKey]);

  return (
    <div data-slot="map-view" className={cn("flex flex-col gap-4", className)}>
      <div className="relative overflow-hidden rounded-card border border-line bg-surface">
        <div ref={container} role="region" aria-label={title} className="w-full" style={{ height }} />
        {(noBasemap || failed) && (
          <p role="status" className="absolute top-3 left-3 max-w-[calc(100%-5rem)] rounded-control border border-line bg-ground px-3 py-2 text-sm text-ink-soft">
            {failed ? t.failed : t.noBasemap}
          </p>
        )}
        {hint && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-mark border border-line bg-ground px-2 py-1 font-mono text-mono-xs text-ink"
            style={{ left: hint.x + 12, top: hint.y + 12 }}
          >
            {hint.text}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
