import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { CartaoLinha } from "@/components/linha/cartao-linha";
import { TabelaLinhas } from "@/components/linha/tabela-linhas";
import { container } from "@/components/site/container";
import { linhas, totais } from "@/lib/dados";

export const metadata: Metadata = {
  alternates: { canonical: "/linhas/" },
  title: "Todas as linhas",
  description: `As ${totais.linhas} linhas do transporte complementar de Jaboatão, com frota e viagens em dias úteis, sábados e domingos.`,
};

export default function Linhas() {
  return (
    <div className={`${container} flex flex-col gap-12 py-10`}>
      <PageHeader kicker={`${totais.linhas} linhas`} title="Todas as linhas" description="Toque numa linha para ver o itinerário de ida e volta. Mais abaixo, compare frota e viagens por tipo de dia." />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {linhas.map((l) => (
          <li key={l.codigo}>
            <CartaoLinha linha={l} headingLevel="h2" />
          </li>
        ))}
      </ul>
      <section aria-labelledby="comparar" className="flex flex-col gap-5">
        <h2 id="comparar" className="font-display text-display-sm font-bold text-ink">
          Comparar frota e viagens
        </h2>
        <TabelaLinhas />
      </section>
    </div>
  );
}
