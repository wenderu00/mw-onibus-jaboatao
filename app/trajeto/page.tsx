import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Planejador } from "@/components/trajeto/planejador";
import { AvisoDados } from "@/components/site/aviso-dados";
import { container } from "@/components/site/container";

export const metadata: Metadata = {
  alternates: { canonical: "/trajeto/" },
  title: "De onde para onde",
  description: "Escolha a rua de saída e a de chegada e veja quais linhas do transporte complementar de Jaboatão levam você até lá.",
};

export default function Trajeto() {
  return (
    <div className={`${container} flex flex-col gap-8 py-10`}>
      <PageHeader
        kicker="planejar"
        title="De onde para onde"
        description="Escolha a rua onde você vai pegar o ônibus e a rua aonde quer chegar. O endereço desta página guarda a escolha: dá para salvar ou mandar para alguém."
      />
      <Suspense>
        <Planejador />
      </Suspense>
      <AvisoDados />
    </div>
  );
}
