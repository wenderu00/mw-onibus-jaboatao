"use client";

import { BusFront } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandPalette, CommandPaletteItem, CommandPaletteTrigger } from "@/components/ui/command-palette";
import { CommandGroup } from "@/components/ui/command";
import { hrefLinha, hrefRua, linhas, ruas } from "@/lib/dados";
import { withBase } from "@/lib/paths";
import { normalizar } from "@/lib/busca";
import { Placa } from "@/components/linha/placa";

export const navLinks = [
  { href: "/", label: "Início" },
  { href: "/linhas/", label: "Linhas" },
  { href: "/trajeto/", label: "Trajeto" },
  { href: "/mapa/", label: "Mapa" },
  { href: "/ruas/", label: "Ruas" },
  { href: "/barra-de-jangada/", label: "Barra" },
  { href: "/sobre/", label: "Sobre" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href.replace(/\/$/, "")));

  return (
    <Navbar
      collapseBelow="xl"
      brand={
        <a href={withBase("/")} className="flex min-w-0 items-center gap-3 no-underline">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent text-on-accent">
            <BusFront className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight whitespace-nowrap">
            <span className="font-display text-base font-bold text-ink">ônibus complementar</span>
            <span className="font-mono text-mono-xs text-ink-muted">jaboatão dos guararapes</span>
          </span>
        </a>
      }
      links={navLinks.map((l) => ({ href: withBase(l.href), label: l.label, current: isCurrent(l.href) }))}
      actions={
        <>
          <CommandPalette
            title="Buscar linha ou rua"
            placeholder="Número, bairro ou rua…"
            emptyText="Nada encontrado. Tente outro trecho do nome."
            trigger={<CommandPaletteTrigger label="Buscar" className="hidden sm:inline-flex" />}
          >
            <CommandGroup heading="Linhas">
              {linhas.map((l) => (
                <CommandPaletteItem key={l.codigo} value={`${l.codigo} ${l.nome}`} onSelect={() => router.push(hrefLinha(l.codigo))}>
                  <Placa codigo={l.codigo} tamanho="sm" />
                  <span className="min-w-0 truncate text-ink">{l.nome}</span>
                </CommandPaletteItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Ruas">
              {ruas.map((r) => (
                <CommandPaletteItem key={r.slug} value={`rua ${r.nome} ${r.variantes.join(" ")} ${normalizar(r.nome)}`} onSelect={() => router.push(hrefRua(r.slug))}>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-ink">{r.nome}</span>
                    <span className="truncate font-mono text-mono-xs text-ink-muted">linhas {r.linhas.join(" · ")}</span>
                  </span>
                </CommandPaletteItem>
              ))}
            </CommandGroup>
          </CommandPalette>
          <ThemeToggle className="hidden xl:inline-flex" />
        </>
      }
      menuFooter={<ThemeToggle className="mt-6" />}
    />
  );
}
