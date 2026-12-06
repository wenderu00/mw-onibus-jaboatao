import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BreadcrumbTrail } from "@/components/ui/breadcrumb";
import { Placa } from "@/components/linha/placa";
import { Compartilhar } from "@/components/site/compartilhar";
import { AvisoDados } from "@/components/site/aviso-dados";
import { container } from "@/components/site/container";
import { getLinha, getRua, hrefLinha, hrefRua, ruas, ruasParecidas } from "@/lib/dados";
import { withBase } from "@/lib/paths";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => ruas.map((r) => ({ slug: r.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const rua = getRua((await params).slug);
  if (!rua) return {};
  return {
    title: `${rua.nome}: linhas que passam`,
    description: `Linhas do transporte complementar de Jaboatão que passam por ${rua.nome}: ${rua.linhas.join(", ")}.`,
    alternates: { canonical: `/ruas/${rua.slug}/` },
  };
}

const ordinal = (n: number) => `${n}ª`;

export default async function PaginaRua({ params }: Props) {
  const rua = getRua((await params).slug);
  if (!rua) notFound();
  const parecidas = ruasParecidas(rua);

  // Uma entrada por linha, com cada sentido em que ela passa por aqui.
  const porLinha = rua.linhas.map((codigo) => {
    const linha = getLinha(codigo)!;
    const passagens = rua.passagens
      .filter((p) => p.linha === codigo)
      .map((p) => {
        const sentido = linha.sentidos[p.sentido];
        const i = sentido.trechos.findIndex((t) => t.ordem === p.ordem);
        return { ...p, sentido, anterior: sentido.trechos[i - 1], seguinte: sentido.trechos[i + 1] };
      });
    return { linha, passagens };
  });

  return (
    <div className={`${container} flex flex-col gap-10 py-10`}>
      <header className="flex flex-col gap-4 border-b border-line pb-8">
        <BreadcrumbTrail items={[{ label: "Início", href: withBase("/") }, { label: "Ruas", href: withBase("/ruas/") }, { label: rua.nome }]} />
        <p className="font-mono text-mono-xs font-medium tracking-kicker text-accent-text uppercase">
          {rua.linhas.length === 1 ? "1 linha passa aqui" : `${rua.linhas.length} linhas passam aqui`}
        </p>
        <h1 className="font-display text-display-md font-extrabold text-ink">{rua.nome}</h1>
        <div className="flex flex-wrap gap-2">
          {rua.linhas.map((c) => (
            <a key={c} href={withBase(hrefLinha(c))} aria-label={`Linha ${c}`} className="no-underline">
              <Placa codigo={c} />
            </a>
          ))}
        </div>
        {(rua.variantes.length > 0 || rua.referencias.length > 0) && (
          <p className="max-w-measure text-sm text-ink-soft">
            {rua.variantes.length > 0 && <>No documento também aparece como {rua.variantes.map((v) => `“${v}”`).join(", ")}. </>}
            {rua.referencias.length > 0 && <>Referências citadas: {rua.referencias.join(", ")}.</>}
          </p>
        )}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button asChild>
            <a href={withBase(`/trajeto/?de=${rua.slug}`)}>
              <Route aria-hidden="true" />
              Sair daqui para…
            </a>
          </Button>
          <Button asChild variant="secondary">
            <a href={withBase(`/trajeto/?para=${rua.slug}`)}>Chegar aqui saindo de…</a>
          </Button>
          <Compartilhar titulo={`${rua.nome}: linhas que passam`} texto="Ônibus complementar de Jaboatão" />
        </div>
      </header>

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {porLinha.map(({ linha, passagens }) => (
          <li key={linha.codigo} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
            <a href={withBase(hrefLinha(linha.codigo))} className="flex items-center gap-3 no-underline">
              <Placa codigo={linha.codigo} />
              <span className="font-display text-lg font-bold text-ink">{linha.nome}</span>
            </a>
            <ul className="flex flex-col gap-3">
              {passagens.map((p) => (
                <li key={`${p.sentido.nome}-${p.ordem}`} className="flex flex-col gap-1 border-l-4 border-accent pl-3">
                  <span className="text-sm text-ink">
                    Sentido <strong>{p.sentido.destino}</strong>
                    <span className="text-ink-muted"> · {ordinal(p.ordem)} rua de {p.sentido.trechos.length}</span>
                    {p.marcador === "terminal" && <span className="ml-2 font-mono text-mono-xs whitespace-nowrap text-ink-muted">terminal</span>}
                    {p.marcador === "retorno" && <span className="ml-2 font-mono text-mono-xs whitespace-nowrap text-accent-text">↺ retorno</span>}
                  </span>
                  <span className="text-sm text-ink-soft">
                    {p.anterior ? (
                      <>
                        antes: <a href={withBase(hrefRua(p.anterior.rua))}>{p.anterior.logradouro}</a>
                      </>
                    ) : (
                      "começo deste sentido"
                    )}
                    {" · "}
                    {p.seguinte ? (
                      <>
                        depois: <a href={withBase(hrefRua(p.seguinte.rua))}>{p.seguinte.logradouro}</a>
                      </>
                    ) : (
                      "fim deste sentido"
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {parecidas.length > 0 && (
        <section aria-labelledby="parecidas" className="flex flex-col gap-2">
          <h2 id="parecidas" className="font-display text-lg font-bold text-ink">
            Veja também
          </h2>
          <p className="text-sm text-ink-soft">
            O documento também cita{" "}
            {parecidas.map((r, i) => (
              <span key={r.slug}>
                {i > 0 && ", "}
                <a href={withBase(hrefRua(r.slug))}>{r.nome}</a>
              </span>
            ))}
            . Pode ser a mesma via com outro tipo no nome.
          </p>
        </section>
      )}
      <AvisoDados />
    </div>
  );
}
