import { defineConfig } from "@playwright/test";

const port = 4401;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    // Movimento reduzido é o caso mais exigente para o layout (texto parado, sem recorte da animação).
    reducedMotion: "reduce",
  },
  projects: [
    { name: "celular", use: { colorScheme: "dark", viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
    { name: "desktop", use: { colorScheme: "light", viewport: { width: 1280, height: 900 } } },
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: `http://localhost:${port}`,
    env: { PORT: String(port) },
    reuseExistingServer: !process.env.CI,
  },
});
