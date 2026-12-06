import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { container } from "@/components/site/container";
import { withBase } from "@/lib/paths";

export default function NaoEncontrada() {
  return (
    <div className={`${container} flex flex-col gap-6 py-20`}>
      <h1 className="sr-only">Página não encontrada</h1>
      <EmptyState
        title="Esta página não existe"
        description="Talvez a linha ou a rua tenha outro nome. Tente a busca da página inicial."
        actions={
          <Button asChild>
            <a href={withBase("/")}>Ir para o início</a>
          </Button>
        }
      />
    </div>
  );
}
