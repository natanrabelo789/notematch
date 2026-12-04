import type { Metadata } from "next";
import Link from "next/link";
import { GLOSSARY_TERMS } from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Dicionário de Termos | NoteMatch",
  description:
    "Explicações simples e sem jargão técnico sobre termos de notebooks como jogos AAA, RAM, SSD, placa de vídeo, Hz e FPS.",
};

export default function DicionarioPage() {
  return (
    <main>
      <section className="hero">
        <div className="container">
          <p style={{ marginBottom: "16px" }}>
            <Link
              href="/"
              style={{
                color: "var(--color-text-secondary)",
                textDecoration: "none",
                fontSize: ".95rem",
              }}
            >
              &larr; Voltar para o NoteMatch
            </Link>
          </p>

          <h1>Dicionário de Termos</h1>
          <p
            style={{
              fontSize: "1.05rem",
              color: "var(--color-text-secondary)",
              maxWidth: "70ch",
              margin: "0 0 var(--space-32)",
            }}
          >
            Guia simples e direto para entender o que significam as palavras
            técnicas que aparecem na hora de escolher um notebook — sem precisar
            ser especialista.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {GLOSSARY_TERMS.map((item) => (
              <article
                key={item.term}
                style={{
                  background: "var(--color-surface)",
                  borderRadius: "12px",
                  padding: "24px",
                  border: "1px solid var(--color-border, rgba(0, 0, 0, 0.08))",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontSize: ".75rem",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "var(--color-text-secondary)",
                    marginBottom: "8px",
                  }}
                >
                  {item.category}
                </span>
                <h2 style={{ fontSize: "1.15rem", margin: "0 0 10px" }}>
                  {item.term}
                </h2>
                <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
                  {item.simpleSummary}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: ".9rem",
                    color: "var(--color-text-secondary)",
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Na prática:</strong> {item.example}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
