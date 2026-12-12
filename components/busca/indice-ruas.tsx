"use client";

import { useState } from "react";
import { SearchInput } from "@/components/ui/search-input";
import { Placa } from "@/components/linha/placa";
import { hrefRua, ruas } from "@/lib/dados";
import { buscar, indexar } from "@/lib/busca";
import { withBase } from "@/lib/paths";

// Primeira letra do nome sem o tipo (Rua, Av., ...): "R. Cruz Alta" fica no C.
const letraDe = (chave: string) => {
  const nome = chave.replace(/^(rua|avenida|travessa|estrada|praca|alca de acesso a) /, "");
  const letra = nome[0]?.toUpperCase() ?? "#";
  return /[A-Z]/.test(letra) ? letra : "#";
};

const comLetra = ruas
  .map((r) => ({ rua: r, letra: letraDe(r.chave) }))
  .sort((a, b) => a.letra.localeCompare(b.letra) || a.rua.chave.localeCompare(b.rua.chave, "pt-BR", { numeric: true }));
const indice = indexar(comLetra, (x) => [x.rua.nome, ...x.rua.variantes, ...x.rua.referencias]);

export function IndiceRuas() {
  const [termo, setTermo] = useState("");
  const visiveis = termo.trim() ? buscar(indice, termo) : comLetra;
  const letras = [...new Set(visiveis.map((x) => x.letra))];

  // O filtro pode ser a rua onde a pessoa mora: campo e lista filtrada ficam mascarados no Clarity.
  return (
    <div data-clarity-mask="true" className="flex flex-col gap-6">
      <div className="sticky top-16 z-sticky -mx-4 flex flex-col gap-2 border-b border-line bg-ground/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0">
        <label htmlFor="filtro-ruas" className="sr-only">
          Filtrar ruas
        </label>
        <SearchInput id="filtro-ruas" value={termo} onValueChange={setTermo} placeholder="Filtrar pelo nome da rua" autoComplete="off" />
        <nav aria-label="Letras" className="-mx-1 flex gap-0.5 overflow-x-auto px-1 [scrollbar-width:none]">
          {letras.map((l) => (
            <a key={l} href={`#letra-${l}`} className="flex size-8 shrink-0 items-center justify-center rounded-control font-mono text-sm no-underline hover:bg-surface">
              {l}
            </a>
          ))}
        </nav>
      </div>
      <p aria-live="polite" className="font-mono text-mono-xs text-ink-muted">
        {visiveis.length} de {ruas.length} ruas
      </p>
      {letras.map((letra) => (
        <section key={letra} id={`letra-${letra}`} aria-labelledby={`titulo-${letra}`} className="scroll-mt-40">
          <h2 id={`titulo-${letra}`} className="mb-2 font-display text-display-sm font-bold text-accent-text">
            {letra}
          </h2>
          <ul className="flex flex-col divide-y divide-line">
            {visiveis
              .filter((x) => x.letra === letra)
              .map(({ rua }) => (
                <li key={rua.slug}>
                  <a href={withBase(hrefRua(rua.slug))} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 no-underline hover:bg-band">
                    <span className="min-w-0 text-ink">
                      {rua.nome}
                      {rua.terminal && <span className="ml-2 font-mono text-mono-xs whitespace-nowrap text-ink-muted">terminal</span>}
                      {rua.retorno && <span className="ml-2 font-mono text-mono-xs whitespace-nowrap text-accent-text">↺ retorno</span>}
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {rua.linhas.map((c) => (
                        <Placa key={c} codigo={c} tamanho="sm" />
                      ))}
                    </span>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
