import { cn } from "@/lib/utils";
import { hrefRua, type Sentido } from "@/lib/dados";
import { withBase } from "@/lib/paths";

const rotuloMarcador = { terminal: "Terminal", retorno: "Retorno" } as const;

/**
 * Itinerário de um sentido como uma linha de percurso: cada rua é um ponto, terminal e retorno
 * ganham destaque. `destaque` marca uma rua (vinda da página da rua ou do trajeto).
 */
export function Percurso({ sentido, destaque }: { sentido: Sentido; destaque?: string[] }) {
  return (
    <ol aria-label={`Itinerário ${sentido.nome}`} className="flex flex-col">
      {sentido.trechos.map((trecho, i) => {
        const primeiro = i === 0;
        const ultimo = i === sentido.trechos.length - 1;
        const marcado = destaque?.includes(trecho.rua);
        const ponta = primeiro || ultimo || trecho.marcador;
        return (
          <li key={trecho.ordem} className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
            <span aria-hidden="true" className="relative flex justify-center">
              <span className={cn("absolute inset-y-0 w-1 bg-accent", primeiro && "top-1/2", ultimo && "bottom-1/2")} />
              <span
                className={cn(
                  "relative z-[1] my-auto rounded-full border-ink bg-ground",
                  ponta ? "size-5 border-4" : "size-3 border-2",
                  trecho.marcador === "terminal" && "rounded-control bg-ink",
                  marcado && "ring-4 ring-accent-soft",
                )}
              />
            </span>
            <div className={cn("flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2.5", marcado && "font-medium")}>
              <span className="w-6 shrink-0 font-mono text-mono-xs text-ink-muted tabular-nums">{String(trecho.ordem).padStart(2, "0")}</span>
              <a
                href={withBase(hrefRua(trecho.rua))}
                className={cn("min-w-0 text-ink underline-offset-4 hover:text-accent-text hover:underline", ponta && "font-display font-bold")}
              >
                {trecho.logradouro}
              </a>
              {trecho.marcador && (
                <span
                  className={cn(
                    "rounded-control px-1.5 py-0.5 font-mono text-mono-xs",
                    trecho.marcador === "terminal" ? "bg-ink text-ground" : "border border-accent-line text-accent-text",
                  )}
                >
                  {trecho.marcador === "retorno" && <span aria-hidden="true">↺ </span>}
                  {rotuloMarcador[trecho.marcador]}
                </span>
              )}
              {marcado && <span className="font-mono text-mono-xs text-accent-text">← você</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
