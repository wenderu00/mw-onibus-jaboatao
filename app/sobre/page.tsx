import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { container } from "@/components/site/container";
import { dataDosDados, fonte, totais } from "@/lib/dados";
import { urlDadoErrado } from "@/lib/contato";
import { withBase } from "@/lib/paths";

export const metadata: Metadata = {
  alternates: { canonical: "/sobre/" },
  title: "Sobre os dados",
  description: "De onde vêm os itinerários do transporte complementar de Jaboatão, o que o documento traz, o que não traz e os arquivos para baixar.",
};

const arquivos = [
  { href: "/dados/linhas-sistema-complementar.pdf", nome: "Documento original", formato: "PDF digitalizado, 4 páginas" },
  { href: "/dados/linhas.json", nome: "Transcrição completa", formato: "JSON, com as notas e o texto original de cada rua" },
  { href: "/dados/linhas.csv", nome: "Linhas", formato: "CSV: frota e viagens por tipo de dia" },
  { href: "/dados/itinerarios.csv", nome: "Itinerários", formato: "CSV: uma linha por rua, em ordem, por sentido" },
];

function Secao({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="font-display text-display-sm font-bold text-ink">
        {titulo}
      </h2>
      <div className="flex max-w-measure flex-col gap-3 text-ink-soft">{children}</div>
    </section>
  );
}

export default function Sobre() {
  return (
    <div className={`${container} flex flex-col gap-12 py-10`}>
      <PageHeader
        kicker="transparência"
        title="Sobre os dados"
        description="Este site é independente. Não é da prefeitura nem das empresas que operam as linhas."
      />

      <Secao id="origem" titulo="De onde vêm">
        <p>
          Os itinerários vêm da resposta da Prefeitura do Jaboatão dos Guararapes a um pedido pela Lei de Acesso à Informação (LAI), recebida em {dataDosDados}. O
          documento, “Linhas do Sistema Complementar”, é um PDF digitalizado de quatro páginas. Ele foi transcrito à mão para os arquivos que este site usa.
        </p>
      </Secao>

      <Secao id="tem" titulo="O que o documento traz e o que não traz">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            <strong className="text-ink">Traz:</strong> as {totais.linhas} linhas, a frota e o número de viagens em dias úteis, sábados e domingos, e as ruas
            por onde cada linha passa, em ordem, na ida e na volta.
          </li>
          <li>
            <strong className="text-ink">Não traz:</strong> horários, intervalo entre ônibus, valor da passagem, localização das paradas nem o traçado no
            mapa. O <a href={withBase("/mapa/")}>mapa das linhas</a> foi montado aqui, ligando os nomes das ruas às ruas do OpenStreetMap: é um
            traçado aproximado, e os trechos que não deu para localizar aparecem tracejados.
          </li>
          <li>
            O documento não diz se as viagens contam ida e volta separadas. Os números aparecem aqui como a prefeitura informou.
          </li>
        </ul>
      </Secao>

      <Secao id="ler" titulo="Como ler os itinerários">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            <strong className="text-ink">Terminal</strong> é onde a linha começa e termina.
          </li>
          <li>
            <strong className="text-ink">Retorno</strong> é onde o ônibus faz a volta e passa a rodar no sentido contrário.
          </li>
          <li>
            No “De onde para onde”, uma viagem pode passar pelo retorno: o ônibus segue e volta pelo outro sentido. As trocas de linha são sugeridas em
            ruas por onde as duas linhas passam, o que não garante que haja parada ali.
          </li>
          <li>
            Na lista de ruas, grafias diferentes do mesmo nome foram juntadas (por exemplo “Av. Gal. Manoel Rabelo” e “Av. Gal Manoel Rabelo”). Quando só
            muda o tipo, como Rua e Avenida Barão de Moreno, as duas ficam separadas, com um aviso de que podem ser a mesma via.
          </li>
        </ul>
      </Secao>

      <Secao id="notas" titulo="Notas da transcrição">
        <p>Diferenças e correções encontradas ao passar o PDF para texto:</p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
          {fonte.notas.map((nota) => (
            <li key={nota}>{nota}</li>
          ))}
        </ul>
      </Secao>

      <Secao id="erro" titulo="Encontrou um erro?">
        <p>
          Se uma rua, linha ou número não confere, avise pelo <a href={urlDadoErrado()}>formulário no GitHub</a> (precisa de uma conta gratuita). O aviso
          serve para corrigir este site; para reclamar do serviço de ônibus, procure a prefeitura.
        </p>
      </Secao>

      <Secao id="privacidade" titulo="Privacidade">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>O site não usa cookies e não tem contas.</li>
          <li>
            Para entender como as páginas são usadas, o site usa o Microsoft Clarity, que registra cliques, rolagem e uma gravação da navegação.
            Esses dados vão para a Microsoft.
          </li>
          <li>A página do mapa fica de fora: nela o Clarity não é carregado.</li>
          <li>As linhas salvas e o tema escolhido ficam guardados só no seu aparelho.</li>
          <li>
            No mapa, as imagens das ruas vêm do OpenFreeMap, que recebe o endereço de internet de quem abre o mapa, como qualquer site que entrega
            arquivos.
          </li>
          <li>
            O botão “mostrar onde estou” só usa a sua localização quando você toca nele, e ela não sai do aparelho. Como a página do mapa não é gravada,
            a sua posição também não aparece no Clarity.
          </li>
        </ul>
      </Secao>

      <Secao id="licenca" titulo="Licença">
        <p>
          O código do site é livre (licença MIT) e os dados transcritos podem ser reaproveitados com crédito (CC BY 4.0). Os arquivos estão no{" "}
          <a href="https://github.com/wenderu00/mw-onibus-jaboatao">repositório do projeto</a>.
        </p>
      </Secao>

      <section aria-labelledby="baixar" className="flex flex-col gap-4">
        <h2 id="baixar" className="font-display text-display-sm font-bold text-ink">
          Baixar os dados
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {arquivos.map((a) => (
            <li key={a.href}>
              <a
                href={withBase(a.href)}
                download
                className="flex h-full items-start gap-3 rounded-card border border-line bg-surface p-4 no-underline transition-colors duration-base hover:border-accent-line"
              >
                <Download aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent-text" />
                <span className="flex flex-col gap-1">
                  <span className="font-medium text-ink">{a.nome}</span>
                  <span className="text-sm text-ink-soft">{a.formato}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
