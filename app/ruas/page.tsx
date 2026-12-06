import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { IndiceRuas } from "@/components/busca/indice-ruas";
import { container } from "@/components/site/container";
import { totais } from "@/lib/dados";

export const metadata: Metadata = {
  alternates: { canonical: "/ruas/" },
  title: "Ruas de A a Z",
  description: "Todas as ruas dos itinerários do transporte complementar de Jaboatão e as linhas que passam por cada uma.",
};

export default function Ruas() {
  return (
    <div className={`${container} flex flex-col gap-8 py-10`}>
      <PageHeader
        kicker={`${totais.ruas} ruas`}
        title="Ruas de A a Z"
        description="Ordenadas pelo nome, sem o tipo: a R. Cruz Alta está no C. Ao lado de cada rua, as linhas que passam por ela."
      />
      <IndiceRuas />
    </div>
  );
}
