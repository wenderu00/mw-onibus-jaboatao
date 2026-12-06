"use client";

import { useSyncExternalStore } from "react";

const chave = "onibus:favoritas";
const evento = "onibus:favoritas";
const vazio: string[] = [];
let cache: { bruto: string | null; lista: string[] } = { bruto: null, lista: vazio };

function ler(): string[] {
  const bruto = localStorage.getItem(chave);
  if (bruto !== cache.bruto) {
    let lista = vazio;
    try {
      const valor = JSON.parse(bruto ?? "[]");
      if (Array.isArray(valor)) lista = valor.filter((v): v is string => typeof v === "string");
    } catch {}
    cache = { bruto, lista };
  }
  return cache.lista;
}

function assinar(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener(evento, aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener(evento, aviso);
  };
}

/** Linhas favoritas, guardadas só no navegador. */
export function useFavoritas() {
  const favoritas = useSyncExternalStore(assinar, ler, () => vazio);
  const alternar = (codigo: string) => {
    const atual = ler();
    const nova = atual.includes(codigo) ? atual.filter((c) => c !== codigo) : [...atual, codigo];
    localStorage.setItem(chave, JSON.stringify(nova));
    window.dispatchEvent(new Event(evento));
  };
  return { favoritas, alternar };
}
