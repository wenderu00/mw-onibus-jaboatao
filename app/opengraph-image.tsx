import { ImageResponse } from "next/og";
import { ImagemCompartilhar, tamanhoImagem } from "@/components/site/imagem-compartilhar";
import { totais } from "@/lib/dados";

export const alt = "Ônibus complementar de Jaboatão: qual ônibus passa na sua rua?";
export const size = tamanhoImagem;
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Imagem() {
  return new ImageResponse(
    <ImagemCompartilhar placa="?" titulo="Qual ônibus passa na sua rua?" apoio={`${totais.linhas} linhas · itinerários de ida e volta · frota e viagens`} />,
    size,
  );
}
