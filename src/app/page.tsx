import ChatWidget from "@/components/ChatWidget";
import FinderSection from "@/components/FinderSection";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function HomePage() {
  return (
    <>
      <Header activePage="inicio" />
      <main id="inicio" className="nm-main nm-main-home">
        <section className="nm-hero">
          <span className="nm-hero-badge" role="status">
            <span className="material-symbols-outlined" aria-hidden="true">
              verified
            </span>
            <span>Guia simples e sem termos difíceis</span>
          </span>
          <h1 className="nm-hero-title">
            Descubra qual notebook combina com o seu perfil
          </h1>
          <p className="nm-hero-subtitle">
            Responda algumas perguntas simples e receba recomendações explicadas
            com base no seu uso, orçamento e prioridades. Traduzimos o que você
            faz no dia a dia em modelos compatíveis.
          </p>
        </section>
        <FinderSection />
      </main>
      <Footer />
      <ChatWidget />
    </>
  );
}
