import type { MetadataRoute } from "next";
import { hrefLinha, hrefRua, linhas, ruas } from "@/lib/dados";
import { urlSite } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const fixas = ["/", "/linhas/", "/trajeto/", "/mapa/", "/ruas/", "/barra-de-jangada/", "/sobre/"];
  return [
    ...fixas.map((p) => ({ url: `${urlSite}${p}`, priority: p === "/" ? 1 : 0.8 })),
    ...linhas.map((l) => ({ url: `${urlSite}${hrefLinha(l.codigo)}`, priority: 0.9 })),
    ...ruas.map((r) => ({ url: `${urlSite}${hrefRua(r.slug)}`, priority: 0.5 })),
  ];
}
