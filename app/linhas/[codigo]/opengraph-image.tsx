import { ImageResponse } from "next/og";
import { ImagemCompartilhar, tamanhoImagem } from "@/components/site/imagem-compartilhar";
import { getLinha, linhas } from "@/lib/dados";

export const alt = "Linha do ônibus complementar de Jaboatão";
export const size = tamanhoImagem;
export const contentType = "image/png";
export const dynamic = "force-static";
export const generateStaticParams = () => linhas.map((l) => ({ codigo: l.codigo }));

export default async function Imagem({ params }: { params: Promise<{ codigo: string }> }) {
  const linha = getLinha((await params).codigo)!;
  const apoio = linha.sentidos.length
    ? `ida e volta · ${linha.viagens.uteis} viagens em dia útil${linha.passaPorBarra ? " · passa por Barra de Jangada" : ""}`
    : `${linha.viagens.uteis} viagens em dia útil · itinerário não informado`;
  return new ImageResponse(<ImagemCompartilhar placa={linha.codigo} titulo={linha.nome} apoio={apoio} />, size);
}
