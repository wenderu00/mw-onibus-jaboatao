import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { MapaRede } from "@/components/mapa/mapa-rede";
import { container } from "@/components/site/container";
import { linhas } from "@/lib/dados";
import { montarMapa } from "@/lib/mapa";

export const metadata: Metadata = {
  title: "Mapa da rede",
  description: "Mapa esquemático das linhas do transporte complementar de Jaboatão: onde as linhas se cruzam e a ordem das ruas.",
  alternates: { canonical: "/mapa/" },
};

const mapa = montarMapa();
const resumo = linhas
  .filter((l) => l.sentidos.length)
  .map((l) => ({ codigo: l.codigo, nome: l.nome, origem: l.sentidos[0].origem, destino: l.sentidos[0].destino }));

export default function PaginaMapa() {
  return (
    <div className={`${container} flex flex-col gap-8 py-10`}>
      <PageHeader
        kicker="esquemático"
        title="Mapa da rede"
        description="Onde as linhas se cruzam e em que ordem passam pelas ruas. Escolha uma linha para ver o percurso dela; toque num ponto para abrir a rua."
      />
      <Alert tone="warning" title="Não é um mapa geográfico">
        <p className="text-sm text-ink-soft">
          O desenho mostra a ordem das ruas e as ligações entre as linhas, como um mapa de metrô. Distâncias e posições não são reais: o documento da
          prefeitura não traz coordenadas. Ruas atendidas por uma linha só aparecem nos itinerários, não aqui.
        </p>
      </Alert>
      <Suspense>
        <MapaRede mapa={mapa} linhas={resumo} />
      </Suspense>
    </div>
  );
}
