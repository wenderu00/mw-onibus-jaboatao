import { tiposDia, type Linha, type PorDia } from "@/lib/dados";
import { formatarNumero } from "@/lib/texto";

function Barras({ titulo, valores, unidade, max }: { titulo: string; valores: PorDia; unidade: string; max: number }) {
  return (
    <figure className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <figcaption className="font-mono text-mono-xs text-ink-muted">{titulo}</figcaption>
      <dl className="flex flex-col gap-3">
        {tiposDia.map(({ id, nome }) => (
          <div key={id} className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-3">
            <dt className="text-sm text-ink-soft">{nome}</dt>
            <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-band">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(valores[id] / max) * 100}%` }} />
            </div>
            <dd className="text-right font-mono text-sm text-ink tabular-nums">
              {formatarNumero(valores[id])} <span className="sr-only">{unidade}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function Operacao({ linha }: { linha: Linha }) {
  const domingo = Math.round((linha.viagens.domingos / linha.viagens.uteis) * 100);
  const porOnibus = linha.viagens.uteis / linha.frota.uteis;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Barras titulo="viagens por dia" valores={linha.viagens} unidade="viagens" max={linha.viagens.uteis} />
        <Barras titulo="ônibus em operação" valores={linha.frota} unidade="ônibus" max={linha.frota.uteis} />
      </div>
      <ul className="flex flex-col gap-1 text-sm text-ink-soft">
        <li>
          Aos domingos e feriados a linha faz <strong className="text-ink">{domingo}%</strong> das viagens de um dia útil
          {linha.viagens.sabados === linha.viagens.uteis ? "; aos sábados, o mesmo que num dia útil." : "."}
        </li>
        <li>
          Em dia útil, cada ônibus faz em média <strong className="text-ink">{formatarNumero(Math.round(porOnibus * 10) / 10)}</strong> viagens.
        </li>
      </ul>
    </div>
  );
}
