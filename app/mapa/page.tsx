import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { MapaLinhas, type LinhaMapa } from "@/components/mapa/mapa-linhas";
import { container } from "@/components/site/container";
import { linhas } from "@/lib/dados";
import resumo from "@/content/tracado-resumo.json";

export const metadata: Metadata = {
  title: "Mapa das linhas",
  description: "As linhas do transporte complementar de Jaboatão desenhadas sobre o mapa da cidade, a partir das ruas dos itinerários.",
  alternates: { canonical: "/mapa/" },
};

const porLinha = resumo.linhas as Record<string, LinhaMapa["sentidos"]>;
const dados: LinhaMapa[] = linhas
  .filter((l) => l.sentidos.length && porLinha[l.codigo])
  .map((l) => ({ codigo: l.codigo, nome: l.nome, origem: l.sentidos[0].origem, destino: l.sentidos[0].destino, sentidos: porLinha[l.codigo] }));

const foraDoMapa = linhas.filter((l) => !dados.some((d) => d.codigo === l.codigo)).map((l) => l.codigo);

export default function PaginaMapa() {
  return (
    <div className={`${container} flex flex-col gap-8 py-10`}>
      <PageHeader
        kicker="mapa"
        title="Mapa das linhas"
        description="Por onde cada linha passa, sobre o mapa da cidade. Escolha uma linha ou toque num traço para destacar."
      />
      <Alert tone="warning" title="Traçado aproximado">
        <p className="text-sm text-ink-soft">
          O documento da prefeitura lista só os nomes das ruas, sem coordenadas nem paradas. O desenho liga esses nomes às ruas do OpenStreetMap,
          na ordem do itinerário. Trechos tracejados ligam ruas que não encontramos no mapa. Confira o itinerário antes de sair.
        </p>
      </Alert>
      <Suspense fallback={<div className="h-[68svh] min-h-[420px] rounded-card border border-line bg-surface sm:h-[600px]" />}>
        <MapaLinhas linhas={dados} />
      </Suspense>
      {foraDoMapa.length > 0 && (
        <p className="text-sm text-ink-soft">
          {foraDoMapa.length > 1 ? `As linhas ${foraDoMapa.join(", ")} não aparecem` : `A linha ${foraDoMapa[0]} não aparece`} no mapa: o itinerário não veio
          no documento da prefeitura.
        </p>
      )}
      <p className="font-mono text-mono-xs text-ink-muted">
        Ruas e mapa de fundo: © colaboradores do OpenStreetMap (ODbL), via OpenFreeMap e OpenMapTiles. Traçado montado em{" "}
        {new Date(resumo.osm).toLocaleDateString("pt-BR")}.
      </p>
    </div>
  );
}
