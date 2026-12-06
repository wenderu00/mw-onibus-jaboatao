import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Placa } from "@/components/linha/placa";
import { AvisoDados } from "@/components/site/aviso-dados";
import { container } from "@/components/site/container";
import { getRua, hrefLinha, hrefRua, linhasBarra, ruas } from "@/lib/dados";
import { formatarNumero } from "@/lib/texto";
import { withBase } from "@/lib/paths";

export const metadata: Metadata = {
  alternates: { canonical: "/barra-de-jangada/" },
  title: "Barra de Jangada",
  description: "As linhas do transporte complementar de Jaboatão que chegam a Barra de Jangada, de onde vêm e por quais ruas passam.",
};

const cruzAlta = ruas.find((r) => r.chave === "rua cruz alta")!;
const criciuma = ruas.find((r) => r.chave === "avenida criciuma")!;
const pontos = new Set([cruzAlta.slug, criciuma.slug]);

const chegadas = linhasBarra.map((linha) => {
  // Sentido que chega a Barra: aquele em que a Cruz Alta / Criciúma aparecem e o percurso não termina num terminal antes.
  const ida = linha.sentidos.find((s) => s.trechos.at(-1) && pontos.has(s.trechos.at(-1)!.rua)) ?? linha.sentidos[0];
  const i = ida.trechos.findIndex((t) => pontos.has(t.rua));
  const caminho = ida.trechos.slice(Math.max(0, i - 4), i);
  const terminaEmBarra = pontos.has(ida.trechos.at(-1)!.rua);
  return { linha, ida, caminho, terminaEmBarra };
});

const passantes = chegadas.filter((c) => !c.terminaEmBarra);

const viagensDia = linhasBarra.reduce((s, l) => s + l.viagens.uteis, 0);
const viagensDomingo = linhasBarra.reduce((s, l) => s + l.viagens.domingos, 0);
const frota = linhasBarra.reduce((s, l) => s + l.frota.uteis, 0);

// Ruas por onde passam 3 ou mais destas linhas: os corredores de quem vai para Barra.
const corredores = ruas
  .filter((r) => !pontos.has(r.slug))
  .map((r) => ({ rua: r, linhas: r.linhas.filter((c) => linhasBarra.some((l) => l.codigo === c)) }))
  .filter((x) => x.linhas.length >= 3)
  .sort((a, b) => b.linhas.length - a.linhas.length || a.rua.nome.localeCompare(b.rua.nome, "pt-BR"));

export default function Barra() {
  return (
    <div className={`${container} flex flex-col gap-12 py-10`}>
      <PageHeader
        kicker={`${linhasBarra.length} linhas`}
        title="Barra de Jangada"
        description={
          <>
            As linhas que chegam a Barra de Jangada fazem o retorno na <a href={withBase(hrefRua(cruzAlta.slug))}>R. Cruz Alta</a>, passando pela{" "}
            <a href={withBase(hrefRua(criciuma.slug))}>Av. Criciúma</a>.
            {passantes.map(({ linha, ida }) => (
              <span key={linha.codigo}>
                {" "}
                A {linha.codigo} não termina aqui: passa pelas duas ruas no caminho entre {ida.origem} e {ida.destino}.
              </span>
            ))}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="viagens por dia útil" value={formatarNumero(viagensDia)} detail={`${formatarNumero(viagensDomingo)} aos domingos, somando as ${linhasBarra.length} linhas`} />
        <StatCard label="ônibus em dia útil" value={frota} detail="nestas linhas" />
        <StatCard label="ruas com 3+ opções" value={corredores.length} detail="onde passam três ou mais destas linhas" />
      </div>

      <section aria-labelledby="de-onde" className="flex flex-col gap-5">
        <h2 id="de-onde" className="font-display text-display-sm font-bold text-ink">
          De onde vem cada linha
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {chegadas.map(({ linha, ida, caminho, terminaEmBarra }) => (
            <li key={linha.codigo} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
              <a href={withBase(hrefLinha(linha.codigo))} className="flex items-center gap-3 no-underline">
                <Placa codigo={linha.codigo} />
                <span className="flex min-w-0 flex-col">
                  <span className="font-display text-lg font-bold text-ink">
                    {terminaEmBarra ? `Vem de ${ida.origem}` : `${ida.origem} ⇄ ${ida.destino}`}
                  </span>
                  <span className="font-mono text-mono-xs text-ink-muted">
                    {linha.viagens.uteis} viagens em dia útil · {linha.viagens.domingos} aos domingos
                  </span>
                </span>
              </a>
              {caminho.length > 0 && (
                <p className="text-sm text-ink-soft">
                  <span className="font-mono text-mono-xs text-ink-muted">chega por </span>
                  {caminho.map((t, i) => (
                    <span key={t.ordem}>
                      {i > 0 && " → "}
                      <a href={withBase(hrefRua(t.rua))}>{t.logradouro}</a>
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      {corredores.length > 0 && (
        <section aria-labelledby="corredores" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 id="corredores" className="font-display text-display-sm font-bold text-ink">
              Ruas com mais opções para Barra
            </h2>
            <p className="max-w-measure text-sm text-ink-soft">Por estas ruas passam três ou mais linhas que vão a Barra de Jangada.</p>
          </div>
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {corredores.map(({ rua, linhas }) => (
              <li key={rua.slug}>
                <a href={withBase(hrefRua(rua.slug))} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 no-underline hover:bg-band">
                  <span className="text-ink">{getRua(rua.slug)!.nome}</span>
                  <span className="flex flex-wrap gap-1">
                    {linhas.map((c) => (
                      <Placa key={c} codigo={c} tamanho="sm" />
                    ))}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <AvisoDados />
    </div>
  );
}
