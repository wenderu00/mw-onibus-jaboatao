import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn("inline-flex shrink-0 items-center rounded-mark border border-line-strong px-1.5 font-mono whitespace-nowrap text-mono-xs text-ink-muted", className)}
      {...props}
    />
  );
}
