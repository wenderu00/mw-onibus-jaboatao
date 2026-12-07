export const repositorio = "https://github.com/wenderu00/mw-onibus-jaboatao";

/** Formulário de issue "dado errado" no GitHub, com o título já preenchido quando há contexto (a linha, por exemplo). */
export function urlDadoErrado(titulo?: string) {
  const params = new URLSearchParams({ template: "dado-errado.yml" });
  if (titulo) params.set("title", titulo);
  return `${repositorio}/issues/new?${params}`;
}
