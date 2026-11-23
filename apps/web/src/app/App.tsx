import { useEffect, useState } from "react";
import { healthResponseSchema, type HealthResponse } from "@samido/shared";

export function App() {
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/v1/health")
      .then((res) => res.json())
      .then((json: unknown) => {
        if (!active) return;
        const parsed = healthResponseSchema.safeParse(json);
        if (parsed.success) {
          setApiHealth(parsed.data);
        } else {
          setErrorMessage("Respons API tidak sesuai skema healthResponseSchema");
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage("Belum terhubung ke API (/api/v1/health)");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main
      style={{
        maxWidth: "680px",
        margin: "48px auto",
        padding: "24px",
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "6px",
      }}
    >
      <p
        style={{
          margin: "0 0 8px",
          fontSize: "12px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--accent)",
          fontWeight: 700,
        }}
      >
        Samido · Tahap F0.8
      </p>
      <h1 style={{ margin: "0 0 12px", fontSize: "28px" }}>
        Belajar Bahasa Jepang dari Nol s.d. JLPT N5
      </h1>
      <p style={{ margin: "0", color: "var(--muted)" }}>
        Status proxy Vite <code>/api/v1/health</code>:{" "}
        <strong
          style={{
            color: apiHealth?.data.ok
              ? "var(--success)"
              : errorMessage
                ? "var(--destructive)"
                : "var(--muted)",
          }}
        >
          {apiHealth?.data.ok
            ? "Terhubung (ok: true)"
            : (errorMessage ?? "Memeriksa...")}
        </strong>
      </p>
    </main>
  );
}
