"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Placa } from "@/components/linha/placa";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/paths";
import { posicionarRotulos, type Mapa, type NoMapa } from "@/lib/mapa";

type LinhaResumo = { codigo: string; nome: string; origem: string; destino: string };

const raioNo = (n: NoMapa) => (n.terminal ? 6 : n.linhas.length >= 3 ? 7 : 5);

export function MapaRede({ mapa, linhas }: { mapa: Mapa; linhas: LinhaResumo[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const pedida = params.get("linha");
  const ativa = linhas.find((l) => l.codigo === pedida) ?? null;
  const percurso = ativa ? mapa.percursos[ativa.codigo] : [];
  const noPercurso = new Set(percurso);
  const porRua = new Map(mapa.nos.map((n) => [n.rua, n]));

  // Trechos da linha ativa, na ordem do percurso.
  const trechosAtivos = new Set(percurso.slice(1).map((r, i) => [percurso[i], r].sort().join("|")));

  // No celular a caixa rola: centraliza o percurso escolhido (ou o meio do mapa).
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const pontos = (ativa ? mapa.percursos[ativa.codigo] : mapa.nos.map((n) => n.rua)).map((r) => porRua.get(r)!);
    const xs = pontos.map((p) => p.x);
    const ys = pontos.map((p) => p.y);
    const escala = el.scrollWidth / mapa.largura;
    const cx = ((Math.min(...xs) + Math.max(...xs)) / 2) * escala;
    const cy = ((Math.min(...ys) + Math.max(...ys)) / 2) * escala;
    el.scrollTo({ left: cx - el.clientWidth / 2, top: cy - el.clientHeight / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativa?.codigo, mapa]);

  const escolher = (codigo: string | null) => router.replace(codigo ? `/mapa/?linha=${codigo}` : "/mapa/", { scroll: false });

  const visiveis = useMemo(
    () => mapa.nos.filter((n) => (ativa ? mapa.percursos[ativa.codigo].includes(n.rua) : n.terminal || n.retorno || n.linhas.length >= 4)).map((n) => n.rua),
    [mapa, ativa],
  );
  const rotulos = useMemo(() => posicionarRotulos(mapa, visiveis, raioNo, ativa ? 15 : 14), [mapa, visiveis, ativa]);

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
            className={cn(
              "shrink-0 cursor-pointer rounded-control p-0.5 transition-opacity duration-base",
              ativa?.codigo === l.codigo && "ring-2 ring-accent-line ring-offset-2 ring-offset-ground",
            )}
          >
            <Placa codigo={l.codigo} tamanho="sm" />
          </button>
        ))}
      </div>

      <div ref={caixa} tabIndex={0} aria-label="Mapa esquemático; arraste para os lados no celular" className="overflow-auto rounded-card border border-line bg-surface">
        <svg
          viewBox={`0 0 ${mapa.largura} ${mapa.altura}`}
          className="block h-auto w-full min-w-[860px]"
          role="group"
          aria-label={ativa ? `Mapa esquemático com a linha ${ativa.codigo} destacada` : "Mapa esquemático das linhas"}
        >
          <g strokeLinecap="round">
            {mapa.arestas.map((a) => {
              const de = porRua.get(a.de)!;
              const para = porRua.get(a.para)!;
              const chave = [a.de, a.para].sort().join("|");
              const acesa = trechosAtivos.has(chave);
              return (
                <line
                  key={chave}
                  x1={de.x}
                  y1={de.y}
                  x2={para.x}
                  y2={para.y}
                  className={cn(acesa ? "stroke-accent-line" : ativa ? "stroke-line-strong" : "stroke-ink-muted")}
                  strokeWidth={acesa ? 5 : ativa ? 1.5 : 1 + a.linhas.length * 0.9}
                  strokeOpacity={ativa && !acesa ? 0.6 : 1}
                />
              );
            })}
          </g>
          <g>
            {mapa.nos.map((n) => {
              const destacado = !ativa || noPercurso.has(n.rua);
              const r = raioNo(n);
              const rotulo = rotulos.get(n.rua);
              const titulo = `${n.nome} · linha${n.linhas.length > 1 ? "s" : ""} ${n.linhas.join(", ")}`;
              return (
                <a key={n.rua} href={withBase(`/ruas/${n.rua}/`)} aria-label={titulo} className="group outline-none">
                  <title>{titulo}</title>
                  <circle cx={n.x} cy={n.y} r={16} className="fill-transparent" />
                  {n.terminal ? (
                    <rect
                      x={n.x - r}
                      y={n.y - r}
                      width={r * 2}
                      height={r * 2}
                      rx={2}
                      className={cn("fill-ink stroke-surface", !destacado && "opacity-40")}
                      strokeWidth={2}
                    />
                  ) : (
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={r}
                      className={cn(n.retorno ? "fill-surface stroke-accent-line" : "fill-surface stroke-ink", !destacado && "opacity-40")}
                      strokeWidth={n.retorno ? 3 : 2}
                    />
                  )}
                  <circle cx={n.x} cy={n.y} r={r + 6} className="fill-none stroke-accent-line opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" strokeWidth={2} />
                  {rotulo && (
                    <text
                      x={rotulo.x}
                      y={rotulo.y}
                      textAnchor={rotulo.ancora}
                      className={cn("fill-ink stroke-surface font-sans", ativa ? "text-[15px] font-medium" : "text-[14px]")}
                      strokeWidth={4}
                      paintOrder="stroke"
                    >
                      {n.nome}
                    </text>
                  )}
                </a>
              );
            })}
          </g>
        </svg>
      </div>

      <ul aria-label="Legenda" className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-mono-xs text-ink-soft">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-[2px] bg-ink" /> terminal
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full border-[3px] border-accent-line" /> retorno
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full border-2 border-ink" /> rua por onde passam 2+ linhas
        </li>
        {!ativa && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-6 rounded-full bg-ink-muted" /> traço mais grosso = mais linhas no trecho
          </li>
        )}
      </ul>

      {ativa && (
        <section aria-labelledby="pontos-linha" className="flex flex-col gap-3 rounded-card border border-line p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Placa codigo={ativa.codigo} />
            <h2 id="pontos-linha" className="font-display text-lg font-bold text-ink">
              {ativa.origem} → {ativa.destino}
            </h2>
            <a href={withBase(`/linhas/${ativa.codigo}/`)} className="ml-auto font-mono text-mono-xs">
              itinerário completo →
            </a>
          </div>
          <p className="text-sm text-ink-soft">
            Pontos do mapa no sentido de ida. O itinerário completo tem todas as ruas, inclusive as que ficam entre estes pontos.
          </p>
          <ol className="flex flex-wrap gap-x-2 gap-y-1 text-sm">
            {percurso.map((rua, i) => (
              <li key={rua} className="flex items-center gap-2">
                {i > 0 && (
                  <span aria-hidden="true" className="text-ink-muted">
                    →
                  </span>
                )}
                <a href={withBase(`/ruas/${rua}/`)}>{porRua.get(rua)!.nome}</a>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
