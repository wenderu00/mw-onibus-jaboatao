import { Footer } from "@/components/ui/footer";
import { linhasBarra } from "@/lib/dados";
import { withBase } from "@/lib/paths";
import { urlDadoErrado } from "@/lib/contato";

export function SiteFooter() {
  return (
    <Footer
      title="Qual ônibus passa na sua rua?"
      description="Site independente, feito a partir da resposta da Prefeitura do Jaboatão dos Guararapes a um pedido pela Lei de Acesso à Informação. Não é um canal oficial da prefeitura."
      groups={[
        {
          title: "Navegar",
          links: [
            { href: withBase("/linhas/"), label: "Todas as linhas" },
            { href: withBase("/trajeto/"), label: "De onde para onde" },
            { href: withBase("/mapa/"), label: "Mapa das linhas" },
            { href: withBase("/ruas/"), label: "Ruas de A a Z" },
            { href: withBase("/sobre/"), label: "Sobre os dados" },
            { href: urlDadoErrado(), label: "Encontrou um erro?" },
          ],
        },
        {
          title: "Barra de Jangada",
          links: linhasBarra.map((l) => ({ href: withBase(`/linhas/${l.codigo}/`), label: `${l.codigo} · ${l.nome.split(" / ")[0]}` })),
        },
        {
          title: "Dados abertos",
          links: [
            { href: withBase("/dados/linhas-sistema-complementar.pdf"), label: "Documento original (PDF)" },
            { href: withBase("/dados/linhas.json"), label: "Transcrição (JSON)" },
            { href: withBase("/dados/linhas.csv"), label: "Linhas (CSV)" },
            { href: withBase("/dados/itinerarios.csv"), label: "Itinerários (CSV)" },
          ],
        },
      ]}
      copyright="código MIT · dados CC BY 4.0 · feito com o design system MWDS"
      backToTop={{ href: "#topo" }}
    />
  );
}
