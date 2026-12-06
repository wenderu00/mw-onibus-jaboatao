"use client";

import { Placa } from "@/components/linha/placa";
import { getLinha, hrefLinha } from "@/lib/dados";
import { useFavoritas } from "@/lib/favoritos";
import { withBase } from "@/lib/paths";

/** Atalhos para as linhas salvas. Some quando não há nenhuma. */
export function MinhasLinhas() {
  const { favoritas } = useFavoritas();
  const salvas = favoritas.map(getLinha).filter((l) => l !== undefined);
  if (!salvas.length) return null;
  return (
    <section aria-labelledby="minhas-linhas" className="flex flex-col gap-3">
      <h2 id="minhas-linhas" className="font-mono text-mono-xs text-ink-muted">
        ★ minhas linhas
      </h2>
      <ul className="flex flex-wrap gap-2">
        {salvas.map((l) => (
          <li key={l.codigo}>
            <a
              href={withBase(hrefLinha(l.codigo))}
              className="flex items-center gap-2 rounded-card border border-line bg-surface py-1.5 pr-3 pl-1.5 no-underline hover:border-accent-line"
            >
              <Placa codigo={l.codigo} tamanho="sm" />
              <span className="text-sm text-ink">{l.nome.split(" / ")[0]}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
