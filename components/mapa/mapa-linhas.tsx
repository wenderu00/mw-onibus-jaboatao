"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MapView } from "@/components/ui/map-view";
import { Placa } from "@/components/linha/placa";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/paths";

export type ResumoSentido = { sentido: string; total: number; localizadas: number; naoLocalizadas: string[] };
export type LinhaMapa = { codigo: string; nome: string; origem: string; destino: string; sentidos: ResumoSentido[] };

export function MapaLinhas({ linhas }: { linhas: LinhaMapa[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const ativa = linhas.find((l) => l.codigo === params.get("linha")) ?? null;
  const codigoAtivo = ativa?.codigo ?? null;
  const escolher = (codigo: string | null) => router.replace(codigo ? `/mapa/?linha=${codigo}` : "/mapa/", { scroll: false });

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

      <MapView
        title={ativa ? `Mapa com o traçado da linha ${ativa.codigo}` : "Mapa com o traçado das linhas"}
        dataUrl={withBase("/dados/tracado.geojson")}
        groupKey="linha"
        dashedKey="estimado"
        highlight={codigoAtivo}
        onSelect={escolher}
        tooltip={(codigos) => `${codigos.length > 1 ? "Linhas" : "Linha"} ${codigos.join(", ")}`}
        geolocate
        height="clamp(420px, 68svh, 600px)"
        texts={{
          noBasemap: "O mapa de fundo precisa de internet. As linhas aparecem sem as ruas por baixo.",
          failed: "Não foi possível abrir o mapa neste aparelho. Os itinerários continuam nas páginas das linhas.",
        }}
      />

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
