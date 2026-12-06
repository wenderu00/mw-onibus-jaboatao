import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ônibus complementar de Jaboatão",
    short_name: "Ônibus JG",
    description: "Qual linha passa na sua rua? Itinerários das linhas do transporte complementar de Jaboatão dos Guararapes, também sem internet.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "De onde para onde", url: "/trajeto/" },
      { name: "Barra de Jangada", url: "/barra-de-jangada/" },
    ],
  };
}
