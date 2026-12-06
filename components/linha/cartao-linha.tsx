import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Placa } from "@/components/linha/placa";
import { hrefLinha, type Linha } from "@/lib/dados";
import { formatarNumero } from "@/lib/texto";
import { withBase } from "@/lib/paths";

export function CartaoLinha({ linha, headingLevel = "h3" }: { linha: Linha; headingLevel?: "h2" | "h3" }) {
  const Titulo = headingLevel;
  const ida = linha.sentidos[0];
  return (
    <Card interactive className="relative flex h-full flex-col gap-4 p-5">
      <div className="flex items-start gap-4">
        <Placa codigo={linha.codigo} />
        <div className="flex min-w-0 flex-col gap-1">
          <Titulo className="font-display text-lg leading-snug font-bold text-ink">
            <a href={withBase(hrefLinha(linha.codigo))} className="no-underline after:absolute after:inset-0 after:content-['']">
              {linha.nome}
            </a>
          </Titulo>
          {ida ? (
            <p className="text-sm text-ink-soft">
              {ida.origem} <span aria-label="e volta">⇄</span> {ida.destino}
            </p>
          ) : (
            <p className="text-sm text-ink-muted">Itinerário não informado</p>
          )}
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <span className="font-mono text-mono-xs text-ink-muted">
          {formatarNumero(linha.viagens.uteis)} viagens · {linha.frota.uteis} ônibus em dia útil
        </span>
        {linha.passaPorBarra && (
          <Badge tone="accent" appearance="soft" className="ml-auto">
            Barra de Jangada
          </Badge>
        )}
      </div>
    </Card>
  );
}
