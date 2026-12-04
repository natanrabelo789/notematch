import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { GLOSSARY_TERMS } from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Dicionário de Termos | NoteMatch",
  description:
    "Explicações simples e sem jargão técnico sobre termos de notebooks como jogos AAA, RAM, SSD, placa de vídeo, Hz e FPS.",
};

export default function DicionarioPage() {
  return (
    <>
      <Header activePage="dicionario" />
      <main id="topo" className="nm-main">
        <section className="nm-page-header">
          <div>
            <Link href="/" className="nm-back-link">
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
              <span>Voltar ao guia de notebooks</span>
            </Link>
          </div>
          <h1 className="nm-page-title">Dicionário de Termos</h1>
          <p className="nm-page-subtitle">
            Explicamos os termos técnicos de notebooks em português simples, com
            comparações do dia a dia para você comprar sem dúvidas.
          </p>
        </section>

        <section className="nm-dict-grid" aria-label="Lista de termos">
          {GLOSSARY_TERMS.map((item) => (
            <article key={item.term} className="nm-dict-card">
              <header className="nm-dict-card-header">
                <h2 className="nm-dict-term">{item.term}</h2>
                <span className="nm-brand-pill" role="status">
                  {item.category}
                </span>
              </header>
              <p className="nm-dict-summary">{item.simpleSummary}</p>
              <div className="nm-dict-example">
                <span className="nm-dict-example-label">Na prática</span>
                <p className="nm-dict-example-text">{item.example}</p>
              </div>
            </article>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
