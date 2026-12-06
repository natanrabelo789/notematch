import AdminPanel from "@/components/AdminPanel";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function AdminPage() {
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="container">
            <h1>Painel Administrativo — Customer Success</h1>
            <p>
              Acompanhe os leads gerados pelo formulário, visualize transcrições
              e assuma atendimentos em tempo real no chat.
            </p>
            <AdminPanel />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
