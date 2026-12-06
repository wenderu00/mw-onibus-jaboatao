"use client";

import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavoritas } from "@/lib/favoritos";

export function Favoritar({ codigo }: { codigo: string }) {
  const { favoritas, alternar } = useFavoritas();
  const ativa = favoritas.includes(codigo);
  return (
    <Button variant={ativa ? "primary" : "secondary"} aria-pressed={ativa} onClick={() => alternar(codigo)}>
      <Star aria-hidden="true" className={ativa ? "fill-current" : undefined} />
      {ativa ? "Nas minhas linhas" : "Salvar nas minhas linhas"}
    </Button>
  );
}
