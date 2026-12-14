import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { loadGrammarLessonsData, loadKanaData } from "./lib/static-data";
import { initThemeFromStorage } from "./lib/theme";
import "./styles/globals.css";

// Terapkan tema tersimpan secara sinkron sebelum render awal (aman CSP script-src 'self')
initThemeFromStorage();

// Mulai fetch JSON statis sedini mungkin sesuai rute aktif (paralel dengan render awal React)
const initialPath = window.location.pathname;
if (initialPath.startsWith("/tata-bahasa")) {
  void loadGrammarLessonsData();
} else if (initialPath.startsWith("/kana")) {
  void loadKanaData();
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root tidak ditemukan di index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Muat subset CJK self-hosted (@fontsource) saat idle atau interaksi pertama pengguna
// agar parsing CSS 300KB+ tidak menahan main thread maupun menggeser LCP pada jaringan mobile lambat
let japaneseFontsLoaded = false;
const loadJapaneseFontSlices = () => {
  if (japaneseFontsLoaded) return;
  japaneseFontsLoaded = true;
  void import("./styles/fonts.css");
};

const scheduleJapaneseFontSlices = () => {
  const onFirstInteraction = () => loadJapaneseFontSlices();
  window.addEventListener("pointerdown", onFirstInteraction, {
    once: true,
    passive: true,
  });
  window.addEventListener("keydown", onFirstInteraction, {
    once: true,
    passive: true,
  });
  globalThis.setTimeout(loadJapaneseFontSlices, 3500);
};

if (document.readyState === "complete") {
  scheduleJapaneseFontSlices();
} else {
  window.addEventListener("load", scheduleJapaneseFontSlices, { once: true });
}
