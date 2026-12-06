import { Alert } from "@/components/ui/alert";
import { withBase } from "@/lib/paths";

/** O que o documento da prefeitura não traz. Aparece onde alguém poderia esperar essas informações. */
export function AvisoDados({ className }: { className?: string }) {
  return (
    <Alert tone="info" title="Sem horários, tarifas nem paradas" className={className}>
      <p className="text-sm text-ink-soft">
        O documento da prefeitura traz as ruas por onde cada linha passa, a frota e o número de viagens por dia. Não informa horários, valor da passagem
        nem onde ficam as paradas. <a href={withBase("/sobre/")}>Saiba mais sobre os dados</a>.
      </p>
    </Alert>
  );
}
