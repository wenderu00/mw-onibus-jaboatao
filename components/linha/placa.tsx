import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const tamanhos = {
  sm: "h-7 min-w-11 px-1.5 text-sm",
  md: "h-10 min-w-14 px-2 text-lg",
  lg: "h-16 min-w-24 px-3 text-3xl sm:h-20 sm:min-w-28 sm:text-4xl",
};

/** O número da linha como no letreiro: bloco amarelo com o código em mono. */
export function Placa({ codigo, tamanho = "md", className, ...props }: ComponentProps<"span"> & { codigo: string; tamanho?: keyof typeof tamanhos }) {
  return (
    <span
      data-slot="placa"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-control bg-accent font-mono font-medium tracking-tight text-on-accent tabular-nums",
        tamanhos[tamanho],
        className,
      )}
      {...props}
    >
      {codigo}
    </span>
  );
}
