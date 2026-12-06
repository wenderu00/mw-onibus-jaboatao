"use client";

import { useEffect } from "react";
import { toast } from "@/components/ui/toast";

/** Registra o service worker (só no build de produção) e avisa na primeira vez que o site fica disponível offline. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const primeiraVez = !navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registro) => {
        if (!primeiraVez) return;
        const novo = registro.installing ?? registro.waiting;
        novo?.addEventListener("statechange", () => {
          if (novo.state === "activated") toast({ title: "Disponível offline", description: "As linhas e os itinerários abrem mesmo sem internet." });
        });
      })
      .catch(() => {});
  }, []);
  return null;
}
