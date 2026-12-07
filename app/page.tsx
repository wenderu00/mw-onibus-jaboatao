import type { Metadata } from "next";
import { ArrowRight, Route, Signpost, Waves } from "lucide-react";
import { DotGrid } from "@/components/ui/dot-grid";
import { Kicker } from "@/components/ui/kicker";
import { StatCard } from "@/components/ui/stat-card";
import { Busca } from "@/components/busca/busca";
import { CartaoLinha } from "@/components/linha/cartao-linha";
import { MinhasLinhas } from "@/components/linha/minhas-linhas";
import { AvisoDados } from "@/components/site/aviso-dados";
import { container } from "@/components/site/container";
import { linhas, linhasBarra, totais } from "@/lib/dados";
import { formatarNumero } from "@/lib/texto";
import { withBase } from "@/lib/paths";

const atalhos = [
  {
    href: "/trajeto/",
    icone: Route,
    titulo: "De onde para onde",
    texto: "Escolha a rua de saída e a de chegada e veja quais linhas levam você, inclusive com uma troca de ônibus.",
  },
  {
    href: "/barra-de-jangada/",
    icone: Waves,
    titulo: "Barra de Jangada",
    texto: `${linhasBarra.length} linhas passam pela R. Cruz Alta e pela Av. Criciúma. Veja de onde cada uma vem.`,
  },
  {
    href: "/ruas/",
    icone: Signpost,
    titulo: "Ruas de A a Z",
    texto: `As ${totais.ruas} ruas dos itinerários e as linhas que passam em cada uma.`,
  },
];

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Inicio() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <DotGrid animated />
        <div className={`${container} flex flex-col gap-8 py-14 sm:py-20`}>
          <div className="flex max-w-3xl flex-col gap-4">
            <Kicker>sistema complementar · jaboatão dos guararapes</Kicker>
            <h1 className="font-display text-display-lg font-extrabold text-ink sm:text-display-xl">Qual ônibus passa na sua rua?</h1>
            <p className="max-w-measure text-lead text-ink-soft">
              Itinerários completos das {totais.linhas} linhas do transporte complementar, ida e volta, com a frota e as viagens de cada dia.
            </p>
            <p className="font-mono text-mono-xs text-ink-muted">site independente · não é da prefeitura</p>
          </div>
          <div className="flex max-w-3xl flex-col gap-6">
            <Busca />
            <MinhasLinhas />
          </div>
        </div>
      </section>

      <section aria-labelledby="atalhos" className={`${container} flex flex-col gap-6 py-14`}>
        <h2 id="atalhos" className="sr-only">
          Atalhos
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {atalhos.map(({ href, icone: Icone, titulo, texto }) => (
            <li key={href}>
              <a
                href={withBase(href)}
                className="group flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-6 no-underline transition-colors duration-base hover:border-accent-line"
              >
                <Icone aria-hidden="true" className="size-7 text-accent-text" />
                <span className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  {titulo}
                  <ArrowRight aria-hidden="true" className="size-5 transition-transform duration-base group-hover:translate-x-1" />
                </span>
                <span className="text-sm text-ink-soft">{texto}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="numeros" className="border-y border-line bg-band">
        <div className={`${container} flex flex-col gap-6 py-14`}>
          <h2 id="numeros" className="font-display text-display-sm font-bold text-ink">
            O sistema num dia útil
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="linhas" value={totais.linhas} detail={`${totais.comItinerario} com itinerário no documento`} />
            <StatCard label="ônibus rodando" value={formatarNumero(totais.frota.uteis)} detail={`${totais.frota.domingos} aos domingos`} />
            <StatCard label="viagens por dia" value={formatarNumero(totais.viagens.uteis)} detail={`${formatarNumero(totais.viagens.domingos)} aos domingos`} />
            <StatCard label="ruas atendidas" value={totais.ruas} detail="nos itinerários de ida e volta" />
          </div>
        </div>
      </section>

      <section aria-labelledby="todas" className={`${container} flex flex-col gap-6 py-14`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="todas" className="font-display text-display-sm font-bold text-ink">
            Todas as linhas
          </h2>
          <a href={withBase("/linhas/")} className="font-mono text-mono-xs">
            comparar frota e viagens →
          </a>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {linhas.map((l) => (
            <li key={l.codigo}>
              <CartaoLinha linha={l} />
            </li>
          ))}
        </ul>
        <AvisoDados />
      </section>
    </>
  );
}
