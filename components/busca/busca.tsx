"use client";

import { useMemo, useState } from "react";
import { buscar, indexar } from "@/lib/busca";
import { SearchInput } from "@/components/ui/search-input";
import { Placa } from "@/components/linha/placa";
import { hrefLinha, hrefRua, linhas, ruas } from "@/lib/dados";
import { withBase } from "@/lib/paths";

const indiceLinhas = indexar(linhas, (l) => [l.codigo, String(Number(l.codigo)), l.nome]);
const indiceRuas = indexar(ruas, (r) => [r.nome, ...r.variantes, ...r.referencias]);

export function Busca() {
  const [termo, setTermo] = useState("");
  const resultado = useMemo(() => {
    if (!termo.trim()) return null;
    return { linhas: buscar(indiceLinhas, termo), ruas: buscar(indiceRuas, termo) };
  }, [termo]);

  // O termo pode ser a rua onde a pessoa mora: campo e resultados ficam mascarados no Clarity.
  return (
    <div data-clarity-mask="true" className="flex flex-col gap-4">
      <label htmlFor="busca" className="sr-only">
        Buscar linha, bairro ou rua
      </label>
      <SearchInput
        id="busca"
        size="lg"
        value={termo}
        onValueChange={setTermo}
        placeholder="Sua rua, um bairro ou o número da linha"
        autoComplete="off"
        className="w-full"
      />
      <div aria-live="polite" className="flex flex-col gap-4">
        {resultado && (
          <p className="font-mono text-mono-xs text-ink-muted">
            {resultado.linhas.length + resultado.ruas.length === 0
              ? "Nada encontrado. Tente só um pedaço do nome, como “lucena” ou “jangada”."
              : `${resultado.linhas.length} linha(s) e ${resultado.ruas.length} rua(s)`}
          </p>
        )}
        {resultado && resultado.linhas.length > 0 && (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {resultado.linhas.map((l) => (
              <li key={l.codigo}>
                <a
                  href={withBase(hrefLinha(l.codigo))}
                  className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 no-underline transition-colors duration-base hover:border-accent-line"
                >
                  <Placa codigo={l.codigo} tamanho="sm" />
                  <span className="min-w-0 text-ink">{l.nome}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {resultado && resultado.ruas.length > 0 && (
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {resultado.ruas.slice(0, 12).map((r) => (
              <li key={r.slug}>
                <a href={withBase(hrefRua(r.slug))} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3 no-underline hover:bg-band">
                  <span className="min-w-0 text-ink">{r.nome}</span>
                  <span className="flex flex-wrap gap-1">
                    {r.linhas.map((c) => (
                      <Placa key={c} codigo={c} tamanho="sm" />
                    ))}
                  </span>
                </a>
              </li>
            ))}
            {resultado.ruas.length > 12 && (
              <li className="p-3 font-mono text-mono-xs text-ink-muted">+ {resultado.ruas.length - 12} ruas. Digite mais letras para filtrar.</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
