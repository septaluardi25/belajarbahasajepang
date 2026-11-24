import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./styles/globals.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root tidak ditemukan di index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Muat subset CJK self-hosted (@fontsource) setelah konten utama tampil
// agar parsing CSS 300KB+ tidak menahan main thread maupun LCP pada jaringan mobile lambat
const scheduleJapaneseFontSlices = () => {
  globalThis.setTimeout(() => {
    void import("./styles/fonts.css");
  }, 1500);
};

if (document.readyState === "complete") {
  scheduleJapaneseFontSlices();
} else {
  window.addEventListener("load", scheduleJapaneseFontSlices, { once: true });
}
