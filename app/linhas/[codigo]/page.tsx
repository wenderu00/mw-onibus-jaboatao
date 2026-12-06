import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { BreadcrumbTrail } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { Favoritar } from "@/components/linha/favoritar";
import { Itinerario } from "@/components/linha/itinerario";
import { Operacao } from "@/components/linha/operacao";
import { Placa } from "@/components/linha/placa";
import { CartaoLinha } from "@/components/linha/cartao-linha";
import { AvisoDados } from "@/components/site/aviso-dados";
import { container } from "@/components/site/container";
import { getLinha, linhas } from "@/lib/dados";
import { withBase } from "@/lib/paths";

type Props = { params: Promise<{ codigo: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => linhas.map((l) => ({ codigo: l.codigo }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const linha = getLinha((await params).codigo);
  if (!linha) return {};
  return {
    title: `Linha ${linha.codigo} ${linha.nome}`,
    description: `Itinerário de ida e volta, frota e viagens da linha ${linha.codigo} (${linha.nome}) do transporte complementar de Jaboatão.`,
  };
}

/** Linhas que compartilham mais ruas com esta: alternativas quando a sua demora. */
function parecidas(codigo: string) {
  const ruasDe = (c: string) => new Set(getLinha(c)!.sentidos.flatMap((s) => s.trechos.map((t) => t.rua)));
  const minhas = ruasDe(codigo);
  return linhas
    .filter((l) => l.codigo !== codigo && l.sentidos.length)
    .map((l) => ({ linha: l, comuns: [...ruasDe(l.codigo)].filter((r) => minhas.has(r)).length }))
    .filter((x) => x.comuns >= 3)
    .sort((a, b) => b.comuns - a.comuns)
    .slice(0, 3);
}

export default async function PaginaLinha({ params }: Props) {
  const linha = getLinha((await params).codigo);
  if (!linha) notFound();
  const alternativas = parecidas(linha.codigo);

  return (
    <div className={`${container} flex flex-col gap-12 py-10`}>
      <header className="flex flex-col gap-6 border-b border-line pb-8">
        <BreadcrumbTrail items={[{ label: "Início", href: withBase("/") }, { label: "Linhas", href: withBase("/linhas/") }, { label: linha.codigo }]} />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Placa codigo={linha.codigo} tamanho="lg" aria-hidden="true" className="self-start" />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-display-md font-extrabold text-ink">
              <span className="sr-only">Linha {linha.codigo}: </span>
              {linha.nome}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              {linha.passaPorBarra && (
                <Badge tone="accent" appearance="soft" asChild>
                  <a href={withBase("/barra-de-jangada/")}>passa por Barra de Jangada</a>
                </Badge>
              )}
              <Badge tone="neutral" appearance="outline">
                {linha.viagens.uteis} viagens em dia útil
              </Badge>
            </div>
          </div>
        </div>
        <div>
          <Favoritar codigo={linha.codigo} />
        </div>
      </header>

      <section aria-labelledby="itinerario" className="flex flex-col gap-5">
        <h2 id="itinerario" className="font-display text-display-sm font-bold text-ink">
          Itinerário
        </h2>
        {linha.sentidos.length ? (
          <Itinerario linha={linha} />
        ) : (
          <EmptyState
            headingLevel="h3"
            title="O itinerário desta linha não veio no documento"
            description="A prefeitura informou a frota e as viagens da linha 202, mas não as ruas por onde ela passa. Se você usa essa linha, as linhas 014 e 201 também vão até Jaboatão."
          />
        )}
      </section>

      <section aria-labelledby="operacao" className="flex flex-col gap-5">
        <h2 id="operacao" className="font-display text-display-sm font-bold text-ink">
          Frota e viagens
        </h2>
        <Operacao linha={linha} />
        <AvisoDados />
      </section>

      {alternativas.length > 0 && (
        <section aria-labelledby="alternativas" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 id="alternativas" className="font-display text-display-sm font-bold text-ink">
              Linhas que fazem caminho parecido
            </h2>
            <p className="text-sm text-ink-soft">Passam por várias das mesmas ruas. Podem servir quando a sua demora.</p>
          </div>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {alternativas.map(({ linha: l, comuns }) => (
              <li key={l.codigo} className="flex flex-col gap-2">
                <CartaoLinha linha={l} />
                <span className="font-mono text-mono-xs text-ink-muted">{comuns} ruas em comum</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
