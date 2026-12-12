"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp } from "lucide-react";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Label } from "@/components/ui/label";
import { Placa } from "@/components/linha/placa";
import { Compartilhar } from "@/components/site/compartilhar";
import { getRua, hrefLinha, hrefRua, linhas, ruas } from "@/lib/dados";
import { baldeacoes, percurso, viagensDiretas, type Viagem } from "@/lib/trajeto";
import { normalizar } from "@/lib/busca";
import { withBase } from "@/lib/paths";

const opcoes: ComboboxOption[] = ruas.map((r) => ({ value: r.slug, label: r.nome, keywords: [...r.variantes, ...r.referencias, normalizar(r.nome)] }));

/** Ruas depois do embarque até o desembarque, inclusive. */
function caminho(viagem: Viagem) {
  const pontos = percurso(viagem.linha);
  const indice = (p: { sentido: number; ordem: number }) => pontos.findIndex((x) => x.sentido === p.sentido && x.ordem === p.ordem);
  return pontos.slice(indice(viagem.de) + 1, indice(viagem.para) + 1);
}

function Trecho({ viagem, rotulo }: { viagem: Viagem; rotulo?: string }) {
  const { linha, de, para } = viagem;
  const sentido = linha.sentidos[de.sentido];
  return (
    <div className="flex flex-col gap-2">
      {rotulo && <span className="font-mono text-mono-xs text-ink-muted">{rotulo}</span>}
      <a href={withBase(hrefLinha(linha.codigo))} className="flex items-center gap-3 no-underline">
        <Placa codigo={linha.codigo} />
        <span className="min-w-0 font-display text-lg font-bold text-ink">{linha.nome}</span>
      </a>
      <ol className="flex flex-col gap-1 border-l-4 border-accent pl-3 text-sm text-ink-soft">
        <li>
          Embarque em <a href={withBase(hrefRua(de.rua))}>{de.logradouro}</a>, sentido <strong className="text-ink">{sentido.destino}</strong>
        </li>
        {viagem.passaPeloRetorno && viagem.retorno && (
          <li>
            ↺ O ônibus faz o retorno em {viagem.retorno.logradouro} e segue no sentido {linha.sentidos[para.sentido].destino}
          </li>
        )}
        <li>
          Desembarque em <a href={withBase(hrefRua(para.rua))}>{para.logradouro}</a>
        </li>
      </ol>
      <details className="group text-sm">
        <summary className="cursor-pointer font-mono text-mono-xs text-ink-muted marker:text-accent-text hover:text-ink">
          ver {viagem.ruas === 1 ? "a rua" : `as ${viagem.ruas} ruas`} do caminho
        </summary>
        <ol className="mt-2 flex flex-col gap-1 pl-1">
          {caminho(viagem).map((p, i, todas) => (
            <li key={`${p.sentido}-${p.ordem}`} className="flex flex-wrap items-baseline gap-x-2 text-ink-soft">
              <span className="w-5 shrink-0 font-mono text-mono-xs text-ink-muted tabular-nums">{i + 1}</span>
              <a href={withBase(hrefRua(p.rua))} className={i === todas.length - 1 ? "font-medium text-ink" : "text-ink-soft"}>
                {p.logradouro}
              </a>
              {p.marcador === "retorno" && <span className="font-mono text-mono-xs whitespace-nowrap text-accent-text">↺ retorno</span>}
              {i === todas.length - 1 && <span className="font-mono text-mono-xs text-accent-text">desça aqui</span>}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

export function Planejador() {
  const router = useRouter();
  const params = useSearchParams();
  const de = getRua(params.get("de") ?? "")?.slug ?? "";
  const para = getRua(params.get("para") ?? "")?.slug ?? "";

  const mudar = (novo: { de?: string; para?: string }) => {
    const q = new URLSearchParams();
    const d = novo.de ?? de;
    const p = novo.para ?? para;
    if (d) q.set("de", d);
    if (p) q.set("para", p);
    router.replace(`/trajeto/${q.size ? `?${q}` : ""}`, { scroll: false });
  };

  const pronto = de && para && de !== para;
  const diretas = pronto ? viagensDiretas(linhas, de, para) : [];
  const trocas = pronto && diretas.length === 0 ? baldeacoes(linhas, de, para) : [];

  // Saída e chegada podem ser a casa e o trabalho da pessoa: as ruas escolhidas e o resultado ficam mascarados no
  // Clarity. A busca dentro dos combobox é mascarada no Command (components/ui/command.tsx), que fica num portal.
  return (
    <div data-clarity-mask="true" className="flex flex-col gap-8">
      <div className="grid grid-cols-1 items-end gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:p-6">
        <div className="flex min-w-0 flex-col gap-2">
          <Label id="rotulo-de">Saindo de</Label>
          <Combobox
            aria-labelledby="rotulo-de"
            options={opcoes}
            value={de}
            onValueChange={(v) => mudar({ de: v })}
            placeholder="Escolha a rua de saída"
            searchPlaceholder="Digite o nome da rua"
            emptyText="Nenhuma rua com esse nome nos itinerários"
            size="lg"
            className="w-full"
          />
        </div>
        <IconButton
          aria-label="Inverter saída e chegada"
          variant="ghost"
          className="justify-self-center"
          onClick={() => mudar({ de: para, para: de })}
          disabled={!de && !para}
        >
          <ArrowDownUp className="sm:rotate-90" />
        </IconButton>
        <div className="flex min-w-0 flex-col gap-2">
          <Label id="rotulo-para">Chegando em</Label>
          <Combobox
            aria-labelledby="rotulo-para"
            options={opcoes}
            value={para}
            onValueChange={(v) => mudar({ para: v })}
            placeholder="Escolha a rua de chegada"
            searchPlaceholder="Digite o nome da rua"
            emptyText="Nenhuma rua com esse nome nos itinerários"
            size="lg"
            className="w-full"
          />
        </div>
      </div>

      <div aria-live="polite" className="flex flex-col gap-6">
        {!pronto && (
          <p className="text-ink-soft">
            Escolha as duas ruas. O resultado mostra as linhas que passam pela saída e depois pela chegada, na ordem do itinerário.
          </p>
        )}
        {pronto && diretas.length > 0 && (
          <section aria-labelledby="diretas" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="diretas" className="font-display text-display-sm font-bold text-ink">
                {diretas.length === 1 ? "1 linha direta" : `${diretas.length} linhas diretas`}
              </h2>
              <Compartilhar titulo={`De ${getRua(de)!.nome} para ${getRua(para)!.nome}`} texto="Linhas do ônibus complementar de Jaboatão" rotulo="Compartilhar trajeto" />
            </div>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {diretas.map((v) => (
                <li key={v.linha.codigo} className="rounded-card border border-line bg-surface p-5">
                  <Trecho viagem={v} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {pronto && diretas.length === 0 && trocas.length > 0 && (
          <section aria-labelledby="trocas" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="trocas" className="font-display text-display-sm font-bold text-ink">
                  Nenhuma linha direta. Com uma troca:
                </h2>
                <Compartilhar titulo={`De ${getRua(de)!.nome} para ${getRua(para)!.nome}`} texto="Linhas do ônibus complementar de Jaboatão" rotulo="Compartilhar trajeto" />
              </div>
              <p className="max-w-measure text-sm text-ink-soft">
                A troca é sugerida numa rua por onde as duas linhas passam. O documento não diz onde ficam as paradas: confirme no local antes de descer.
              </p>
            </div>
            <ul className="flex flex-col gap-4">
              {trocas.map((t) => (
                <li
                  key={`${t.primeira.linha.codigo}-${t.segunda.linha.codigo}`}
                  className="grid grid-cols-1 gap-5 rounded-card border border-line bg-surface p-5 md:grid-cols-2"
                >
                  <Trecho viagem={t.primeira} rotulo="1. primeiro ônibus" />
                  <Trecho viagem={t.segunda} rotulo={`2. troque em ${t.segunda.de.logradouro}`} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {pronto && diretas.length === 0 && trocas.length === 0 && (
          <EmptyState
            headingLevel="h2"
            title="Não achamos um caminho com até uma troca"
            description="Nenhuma combinação de até duas linhas liga essas ruas na ordem do itinerário. Tente uma rua próxima da saída ou da chegada."
          />
        )}
      </div>
    </div>
  );
}
