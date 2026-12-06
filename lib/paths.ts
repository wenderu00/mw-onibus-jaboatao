/** Prefixa caminhos internos com o basePath (necessário em <a href> crus, ex. Navbar/Footer). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export function withBase(href: string) {
  if (!href.startsWith("/")) return href;
  return `${basePath}${href}`;
}
