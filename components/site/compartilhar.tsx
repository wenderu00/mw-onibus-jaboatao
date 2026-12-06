"use client";

import { Share2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Compartilha a página atual (ou `caminho`): no celular abre a folha do sistema (WhatsApp etc.),
 * no desktop copia o link.
 */
export function Compartilhar({ titulo, texto, caminho, rotulo = "Compartilhar", ...props }: Omit<ButtonProps, "onClick"> & {
  titulo: string;
  texto?: string;
  caminho?: string;
  rotulo?: string;
}) {
  const compartilhar = async () => {
    const url = caminho ? new URL(caminho, location.origin).href : location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, text: texto, url });
        return;
      } catch (erro) {
        if ((erro as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copiado", description: "Cole onde quiser compartilhar." });
    } catch {
      toast({ title: "Não deu para copiar", description: url });
    }
  };
  return (
    <Button variant="secondary" onClick={compartilhar} {...props}>
      <Share2 aria-hidden="true" />
      {rotulo}
    </Button>
  );
}
