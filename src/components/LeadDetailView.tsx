"use client";

import { getPartnerAffiliateUrl } from "@/lib/affiliate";
import type { FormLeadRecord } from "@/lib/types";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function LeadDetailView({ leadId }: { leadId: string }) {
  const [lead, setLead] = useState<FormLeadRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/admin/leads/${leadId}`, {
          cache: "no-store",
        });
        if (res.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { lead: FormLeadRecord };
          if (active) setLead(data.lead);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    const interval = setInterval(() => void load(), 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [leadId]);

  if (loading) {
    return (
      <div className="result-card">
        <p style={{ margin: 0 }}>Carregando detalhes do lead...</p>
      </div>
    );
  }

  if (notFound || !lead) {
    return (
      <div className="result-card">
        <p style={{ margin: "0 0 12px" }}>Lead não encontrado.</p>
        <Link href="/admin" className="btn btn-secondary btn-small">
          Voltar ao painel administrativo
        </Link>
      </div>
    );
  }

  const profileLabel =
    lead.userType === "gift"
      ? `Presente${lead.giftRecipient ? ` para ${lead.giftRecipient}` : ""}`
      : "Uso próprio";

  return (
    <div style={{ display: "grid", gap: "var(--space-24)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <Link href="/admin" className="btn btn-secondary btn-small">
          ← Voltar ao painel
        </Link>
        <span style={{ fontSize: "0.9rem", fontWeight: 700 }}>
          ID interno: {lead.internalId}
        </span>
      </div>

      <div className="result-card" style={{ display: "grid", gap: "10px" }}>
        <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Dados do Cliente</h2>
        <div>
          <strong>Perfil:</strong> {profileLabel}
          {lead.giftAccessories?.length
            ? ` · Acessórios: ${lead.giftAccessories.join(", ")}`
            : ""}
        </div>
        <div>
          <strong>Uso informado:</strong> {lead.usage || "Não informado"}
        </div>
        <div>
          <strong>Orçamento:</strong> {lead.budget || "Não informado"}
          {lead.brand ? ` · Marca preferida: ${lead.brand}` : ""}
        </div>
        <div>
          <strong>Contato:</strong>{" "}
          {[lead.name, lead.email, lead.phone].filter(Boolean).join(" · ") ||
            "Não informado"}
        </div>
        <div>
          <strong>Fez comparação:</strong>{" "}
          {lead.compared
            ? `Sim (${lead.comparedNotebooks?.join(" vs ") || "2 modelos"})`
            : "Não"}
        </div>
        <div>
          <strong>Solicitou ajuda no chat:</strong>{" "}
          {lead.chatRequested ? "Sim" : "Não"}
        </div>
        <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
          Criado em: {new Date(lead.createdAt).toLocaleString("pt-BR")}
        </div>
      </div>

      <div className="result-card" style={{ display: "grid", gap: "12px" }}>
        <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
          Recomendações Apresentadas ({lead.recommendations?.length ?? 0})
        </h2>
        {!lead.recommendations || lead.recommendations.length === 0 ? (
          <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
            Nenhuma recomendação registrada para este lead.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {lead.recommendations.map((rec, idx) => (
              <div
                key={`${rec.name}-${idx}`}
                style={{
                  padding: "var(--space-12)",
                  border: "1px solid var(--color-card-border)",
                  borderRadius: "8px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ flex: "1 1 260px" }}>
                  <strong>
                    {rec.name} ({rec.brand})
                  </strong>
                  <div
                    style={{
                      fontSize: "0.9rem",
                      color: "var(--color-text-secondary)",
                      marginTop: "4px",
                    }}
                  >
                    {rec.reason}
                  </div>
                </div>
                <a
                  href={getPartnerAffiliateUrl(rec)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="btn btn-primary btn-small"
                >
                  Comprar no parceiro
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="result-card" style={{ display: "grid", gap: "12px" }}>
        <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Transcrição do Chat</h2>
        {lead.chatHistory.length === 0 ? (
          <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
            Nenhuma mensagem registrada no chat ainda.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "8px" }}>
            {lead.chatHistory.map((msg, idx) => (
              <div key={`${msg.timestamp}-${idx}`} style={{ fontSize: "0.9rem" }}>
                <strong>
                  {msg.role === "user"
                    ? "Usuário"
                    : msg.role === "operator"
                      ? msg.operatorName || "Operador"
                      : "Bot"}
                  :
                </strong>{" "}
                {msg.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
