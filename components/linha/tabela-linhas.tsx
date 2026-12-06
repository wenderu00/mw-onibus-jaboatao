"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Placa } from "@/components/linha/placa";
import { hrefLinha, linhas, tiposDia, type Linha, type TipoDia } from "@/lib/dados";
import { formatarNumero } from "@/lib/texto";
import { withBase } from "@/lib/paths";

const rotulos: Record<TipoDia, string> = { uteis: "Úteis", sabados: "Sábados", domingos: "Domingos" };

export function TabelaLinhas() {
  const [dia, setDia] = useState<TipoDia>("uteis");
  const [soBarra, setSoBarra] = useState(false);
  const dados = soBarra ? linhas.filter((l) => l.passaPorBarra) : linhas;

  const colunas: DataTableColumn<Linha>[] = [
    {
      id: "linha",
      header: "linha",
      sortable: true,
      sortValue: (l) => l.codigo,
      cell: (l) => (
        <a href={withBase(hrefLinha(l.codigo))} className="flex items-center gap-3 no-underline">
          <Placa codigo={l.codigo} tamanho="sm" />
          <span className="min-w-40 text-ink">{l.nome}</span>
        </a>
      ),
    },
    { id: "viagens", header: "viagens", align: "right", sortable: true, sortValue: (l) => l.viagens[dia], cell: (l) => formatarNumero(l.viagens[dia]) },
    { id: "frota", header: "ônibus", align: "right", sortable: true, sortValue: (l) => l.frota[dia], cell: (l) => l.frota[dia] },
    {
      id: "ruas",
      header: "ruas (ida + volta)",
      align: "right",
      sortable: true,
      sortValue: (l) => l.sentidos.reduce((s, x) => s + x.trechos.length, 0),
      cell: (l) => (l.sentidos.length ? l.sentidos.reduce((s, x) => s + x.trechos.length, 0) : "—"),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup type="single" aria-label="Tipo de dia" className="max-w-full flex-wrap" value={dia} onValueChange={(v) => v && setDia(v as TipoDia)}>
          {tiposDia.map((t) => (
            <ToggleGroupItem key={t.id} value={t.id}>
              {rotulos[t.id]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup type="multiple" aria-label="Filtro" value={soBarra ? ["barra"] : []} onValueChange={(v) => setSoBarra(v.includes("barra"))}>
          <ToggleGroupItem value="barra">Só Barra de Jangada</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <DataTable
        data={dados}
        columns={colunas}
        getRowId={(l) => l.codigo}
        pageSize={20}
        defaultSort={{ column: "viagens", direction: "desc" }}
        caption={`${dados.length} linhas · ${tiposDia.find((t) => t.id === dia)!.nome.toLowerCase()}`}
      />
    </div>
  );
}
