/** Minúsculas, sem acento e com espaços simples: base de toda busca e comparação de nomes. */
export function semAcento(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Abreviações do documento, expandidas só para comparar nomes. O que aparece na tela continua
// sendo o texto transcrito.
const abreviacoes: [RegExp, string][] = [
  [/\br\.\s*/g, "rua "],
  [/\bav\.\s*/g, "avenida "],
  [/\btrav\.\s*/g, "travessa "],
  [/\bestr\.\s*/g, "estrada "],
  [/\bgal\.?\s+/g, "general "],
  [/\bpres\.\s*/g, "presidente "],
  [/\bcap\.\s*/g, "capitao "],
  [/\bprof\.\s*/g, "professor "],
  [/\bmin\.\s*/g, "ministro "],
  [/\bvisc\.\s*/g, "visconde "],
  [/\bexped\.\s*/g, "expedicionario "],
  [/\bdr\.\s*/g, "doutor "],
  [/\bd\.\s+carlos\b/g, "dom carlos"],
  [/\bn\.\s*sr(a|ª)\.?\s*/g, "nossa senhora "],
];

// Grafias diferentes do mesmo nome no documento original (ver notas da transcrição).
const grafias: [RegExp, string][] = [
  [/\baarao\b/g, "arao"],
  [/\brua da mostarda\b/g, "rua mostarda"],
];

/**
 * Chave de agrupamento de uma rua: junta variações de abreviação e grafia ("Av. Gal. Manoel
 * Rabelo" e "Av. Gal Manoel Rabelo"), mas mantém separados tipos diferentes (Rua × Avenida) e
 * referências entre parênteses, que viram observação.
 */
export function chaveRua(nome: string) {
  let chave = semAcento(nome).replace(/\s*\(.*?\)\s*/g, " ");
  for (const [de, para] of abreviacoes) chave = chave.replace(de, para);
  for (const [de, para] of grafias) chave = chave.replace(de, para);
  return chave.replace(/\s+/g, " ").trim();
}

/** Nome sem o tipo (rua, avenida...), para sugerir "veja também" entre Rua e Avenida de mesmo nome. */
export function nomeSemTipo(chave: string) {
  return chave.replace(/^(rua|avenida|travessa|estrada|praca) /, "");
}

export function slug(texto: string) {
  return semAcento(texto)
    .replace(/ª|º/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const numero = new Intl.NumberFormat("pt-BR");
export const formatarNumero = (valor: number) => numero.format(valor);
