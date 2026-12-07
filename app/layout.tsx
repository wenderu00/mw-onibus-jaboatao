import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeScript } from "@/components/ui/theme-toggle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";
import { MotionProvider } from "@/components/ui/motion-provider";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { totais } from "@/lib/dados";
import { RegistrarSW } from "@/components/site/registrar-sw";
import { Clarity } from "@/components/ui/clarity";

const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });
const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  metadataBase: new URL("https://onibus.marciowendell.com.br"),
  title: { default: "Ônibus complementar de Jaboatão: linhas e itinerários", template: "%s · Ônibus complementar de Jaboatão" },
  description: `Qual linha passa na sua rua? Itinerários, frota e viagens das ${totais.linhas} linhas do Sistema Complementar de Jaboatão dos Guararapes, com destaque para Barra de Jangada.`,
  openGraph: { locale: "pt_BR", type: "website", siteName: "Ônibus complementar de Jaboatão" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={cn("antialiased", bricolage.variable, plexSans.variable, plexMono.variable)}>
      <head>
        <ThemeScript />
      </head>
      <body id="topo" className="flex min-h-dvh flex-col">
        <MotionProvider>
          <TooltipProvider>
            <a
              href="#conteudo"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-tooltip focus:bg-accent focus:px-3 focus:py-2 focus:text-on-accent"
            >
              Pular para o conteúdo
            </a>
            <SiteHeader />
            <main id="conteudo" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <Toaster />
            <RegistrarSW />
            <Clarity id="zpeavbfwtv" dominio="onibus.marciowendell.com.br" excluir={["/mapa"]} />
          </TooltipProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
