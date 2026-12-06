"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Percurso } from "@/components/linha/percurso";
import type { Linha } from "@/lib/dados";

export function Itinerario({ linha }: { linha: Linha }) {
  return (
    <Tabs defaultValue="0" className="flex flex-col gap-4">
      <TabsList aria-label="Sentido" className="grid w-full grid-cols-2 sm:flex sm:w-fit">
        {linha.sentidos.map((s, i) => (
          <TabsTrigger key={s.nome} value={String(i)} className="min-w-0">
            <span className="truncate">para {s.destino}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {linha.sentidos.map((s, i) => (
        <TabsContent key={s.nome} value={String(i)} className="flex flex-col gap-3">
          <p className="text-sm text-ink-soft">
            Sai de <strong className="text-ink">{s.trechos[0].logradouro}</strong> e passa por {s.trechos.length} ruas até{" "}
            <strong className="text-ink">{s.trechos.at(-1)!.logradouro}</strong>.
          </p>
          <Percurso sentido={s} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
