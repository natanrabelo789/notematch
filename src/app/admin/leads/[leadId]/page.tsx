import Footer from "@/components/Footer";
import Header from "@/components/Header";
import LeadDetailView from "@/components/LeadDetailView";

export default async function AdminLeadDetailPage({
  params,
}: {
  params: Promise<{ leadId: string }>;
}) {
  const { leadId } = await params;

  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="container">
            <h1>Detalhes do Lead</h1>
            <p>
              Visão completa do cliente, recomendações apresentadas, comparações
              realizadas e histórico de atendimento.
            </p>
            <LeadDetailView leadId={leadId} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
