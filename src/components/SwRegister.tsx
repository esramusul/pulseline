"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const sendCacheList = (worker: ServiceWorker | null) => {
      if (!worker) return;
      const origin = window.location.origin;
      const urls = new Set<string>(["/", "/manifest.json", "/icon.svg"]);

      // Capture every CSS, JS, and font resource loaded by the browser
      performance.getEntriesByType("resource").forEach((entry) => {
        if (entry.name.startsWith(origin)) {
          urls.add(entry.name.slice(origin.length));
        }
      });

      document.querySelectorAll('link[rel="stylesheet"], script[src]').forEach((el) => {
        const href = el.getAttribute("href") || el.getAttribute("src");
        if (href && href.startsWith("/")) {
          urls.add(href);
        }
      });

      worker.postMessage({ type: "CACHE_URLS", urls: Array.from(urls) });
    };

    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        sendCacheList(reg.active);
        setTimeout(() => sendCacheList(reg.active), 1500);
      })
      .catch((err) => console.warn("[PulseLine] SW registration failed:", err));
  }, []);

  return null;
}
