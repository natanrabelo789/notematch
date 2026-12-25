"use client";

import { getPartnerAffiliateUrl } from "@/lib/affiliate";
import type { ChatSession, FormLeadRecord } from "@/lib/types";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

interface ChatStats {
  active: number;
  waiting: number;
  finishedLast24h: number;
}

const STATUS_LABEL: Record<ChatSession["status"], string> = {
  waiting: "Aguardando",
  active: "Ativo",
  finished: "Finalizado",
};

export default function AdminPanel() {
  const [tab, setTab] = useState<"leads" | "chats">(() => {
    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem("notematch_admin_tab");
      if (saved === "leads" || saved === "chats") return saved;
    }
    return "leads";
  });
  const [leads, setLeads] = useState<FormLeadRecord[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [stats, setStats] = useState<ChatStats>({
    active: 0,
    waiting: 0,
    finishedLast24h: 0,
  });
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    () => {
      if (typeof window !== "undefined") {
        return window.sessionStorage.getItem("notematch_admin_selected_session");
      }
      return null;
    }
  );
  const [operatorName, setOperatorName] = useState("Especialista");
  const [operatorInput, setOperatorInput] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);
  const latestRequestIdRef = useRef(0);

  function selectTab(nextTab: "leads" | "chats") {
    setTab(nextTab);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("notematch_admin_tab", nextTab);
    }
  }

  function selectSession(sessionId: string) {
    setSelectedSessionId(sessionId);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        "notematch_admin_selected_session",
        sessionId
      );
    }
  }

  const fetchData = useCallback(async () => {
    const requestId = ++latestRequestIdRef.current;
    try {
      const [leadsRes, chatsRes] = await Promise.all([
        fetch("/api/admin/leads", { cache: "no-store" }),
        fetch("/api/admin/chats", { cache: "no-store" }),
      ]);
      if (requestId !== latestRequestIdRef.current) return;

      if (leadsRes.ok) {
        const leadsData = (await leadsRes.json()) as {
          leads: FormLeadRecord[];
        };
        setLeads(leadsData.leads ?? []);
      }
      if (chatsRes.ok) {
        const chatsData = (await chatsRes.json()) as {
          stats: ChatStats;
          sessions: ChatSession[];
        };
        setStats(
          chatsData.stats ?? { active: 0, waiting: 0, finishedLast24h: 0 }
        );
        setSessions(chatsData.sessions ?? []);
      }
    } catch {
      // ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => {
      void fetchData();
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  async function handleJoinChat(sessionId: string) {
    setLoadingAction(true);
    try {
      const res = await fetch(`/api/admin/chats/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", operatorName }),
      });
      if (res.ok) {
        await fetchData();
      }
    } finally {
      setLoadingAction(false);
    }
  }

  async function handleSendOperatorMessage(sessionId: string) {
    const message = operatorInput.trim();
    if (!message) return;
    setLoadingAction(true);
    try {
      const res = await fetch(`/api/admin/chats/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "message", message, operatorName }),
      });
      if (res.ok) {
        setOperatorInput("");
        await fetchData();
      }
    } finally {
      setLoadingAction(false);
    }
  }

  async function handleFinishChat(sessionId: string) {
    setLoadingAction(true);
    try {
      const res = await fetch(`/api/admin/chats/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "finish" }),
      });
      if (res.ok) {
        await fetchData();
      }
    } finally {
      setLoadingAction(false);
    }
  }

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const selectedSession =
    sessions.find((s) => s.id === selectedSessionId) ?? null;

  return (
    <div style={{ display: "grid", gap: "var(--space-24)" }}>
      {/* Chat Control KPIs */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "var(--space-16)",
        }}
      >
        <div className="result-card">
          <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            Chats ativos
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>{stats.active}</div>
        </div>
        <div className="result-card">
          <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            Aguardando operador
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>{stats.waiting}</div>
        </div>
        <div className="result-card">
          <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
            Finalizados (últimas 24h)
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>
            {stats.finishedLast24h}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Seções do painel administrativo"
        style={{ display: "flex", gap: "var(--space-12)", flexWrap: "wrap" }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "leads"}
          className={`btn ${tab === "leads" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => selectTab("leads")}
        >
          Leads do Formulário ({leads.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chats"}
          className={`btn ${tab === "chats" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => selectTab("chats")}
        >
          Controle do Chat ({sessions.length})
        </button>
      </div>

      {tab === "leads" && (
        <div style={{ display: "grid", gap: "var(--space-16)" }}>
          {leads.length === 0 ? (
            <div className="result-card">
              <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
                Nenhum lead registrado pelo formulário ainda.
              </p>
            </div>
          ) : (
            leads.map((lead) => (
              <div key={lead.id} className="result-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "var(--space-16)",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginBottom: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: "var(--color-secondary)",
                        }}
                      >
                        {lead.internalId}
                      </span>
                      <strong>
                        {lead.name
                          ? lead.name
                          : lead.userType === "gift"
                            ? `Presente${lead.giftRecipient ? ` para ${lead.giftRecipient}` : ""}`
                            : "Cliente (uso próprio)"}
                      </strong>
                    </div>
                    <div>
                      <strong>Uso:</strong> {lead.usage || "Não informado"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.9rem",
                        color: "var(--color-text-secondary)",
                        marginTop: "4px",
                      }}
                    >
                      Orçamento: {lead.budget || "Não informado"}
                      {lead.brand ? ` · Marca: ${lead.brand}` : ""}
                      {lead.email ? ` · E-mail: ${lead.email}` : ""}
                      {lead.phone ? ` · Telefone: ${lead.phone}` : ""}
                    </div>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--color-text-secondary)",
                        marginTop: "4px",
                      }}
                    >
                      <strong>Apresentado:</strong>{" "}
                      {lead.recommendations && lead.recommendations.length > 0
                        ? lead.recommendations.map((r) => r.name).join(", ")
                        : "Nenhum modelo"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        marginTop: "6px",
                        fontWeight: 600,
                        display: "flex",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>
                        Fez comparação:{" "}
                        {lead.compared
                          ? `Sim (${lead.comparedNotebooks?.join(" vs ") || "2 modelos"})`
                          : "Não"}
                      </span>
                      <span>
                        Solicitou ajuda no chat:{" "}
                        {lead.chatRequested ? "Sim" : "Não"}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <Link
                      href={`/admin/leads/${lead.id}`}
                      className="btn btn-primary btn-small"
                    >
                      Abrir página do lead
                    </Link>
                    {lead.chatRequested && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() =>
                          setSelectedLeadId(
                            selectedLeadId === lead.id ? null : lead.id
                          )
                        }
                      >
                        {selectedLeadId === lead.id
                          ? "Ocultar transcrição"
                          : "Ver transcrição"}
                      </button>
                    )}
                  </div>
                </div>

                {selectedLead?.id === lead.id && (
                  <div
                    style={{
                      marginTop: "var(--space-16)",
                      paddingTop: "var(--space-16)",
                      borderTop: "1px solid var(--color-border)",
                      display: "grid",
                      gap: "8px",
                    }}
                  >
                    <strong>Transcrição do chat</strong>
                    {lead.chatHistory.length === 0 ? (
                      <p
                        style={{
                          margin: 0,
                          color: "var(--color-text-secondary)",
                          fontSize: "0.9rem",
                        }}
                      >
                        Nenhuma mensagem trocada ainda.
                      </p>
                    ) : (
                      lead.chatHistory.map((msg, idx) => (
                        <div
                          key={`${msg.timestamp}-${idx}`}
                          style={{ fontSize: "0.9rem" }}
                        >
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
                      ))
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "chats" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 1fr) minmax(320px, 2fr)",
            gap: "var(--space-16)",
            alignItems: "start",
          }}
        >
          <div style={{ display: "grid", gap: "var(--space-12)" }}>
            {sessions.length === 0 ? (
              <div className="result-card">
                <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
                  Nenhuma sessão de chat iniciada.
                </p>
              </div>
            ) : (
              sessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  className="result-card"
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor:
                      selectedSessionId === session.id
                        ? "var(--color-primary)"
                        : undefined,
                  }}
                  onClick={() => selectSession(session.id)}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <strong>{session.usage || "Chat sem uso definido"}</strong>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                      {STATUS_LABEL[session.status]}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--color-text-secondary)",
                      marginTop: "4px",
                    }}
                  >
                    {session.budget || "Orçamento não informado"} ·{" "}
                    {session.messages.length} mensagens
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="result-card">
            {!selectedSession ? (
              <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
                Selecione uma sessão de chat ao lado para acompanhar ou entrar
                no atendimento.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "var(--space-16)" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <div>
                    <strong>{selectedSession.usage || "Atendimento"}</strong>
                    <div
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      Status: {STATUS_LABEL[selectedSession.status]}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {selectedSession.status !== "finished" &&
                      !selectedSession.operatorJoined && (
                        <button
                          type="button"
                          className="btn btn-primary btn-small"
                          disabled={loadingAction}
                          onClick={() => handleJoinChat(selectedSession.id)}
                        >
                          Entrar no chat
                        </button>
                      )}
                    {selectedSession.status !== "finished" && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        disabled={loadingAction}
                        onClick={() => handleFinishChat(selectedSession.id)}
                      >
                        Finalizar atendimento
                      </button>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    padding: "var(--space-12)",
                    background: "var(--color-bg-secondary, #f8fafc)",
                    border: "1px solid var(--color-border, #e2e8f0)",
                    borderRadius: "8px",
                    display: "grid",
                    gap: "6px",
                    fontSize: "0.9rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <strong>Informações do Lead (Operador)</strong>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      {selectedSession.leadInternalId && (
                        <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                          {selectedSession.leadInternalId}
                        </span>
                      )}
                      {selectedSession.leadId && (
                        <Link
                          href={`/admin/leads/${selectedSession.leadId}`}
                          className="btn btn-secondary btn-small"
                        >
                          Página do lead
                        </Link>
                      )}
                    </div>
                  </div>
                  <div>
                    <strong>Uso:</strong>{" "}
                    {selectedSession.usage || "Não informado"}
                  </div>
                  <div>
                    <strong>Orçamento:</strong>{" "}
                    {selectedSession.budget || "Não informado"}
                    {selectedSession.brand
                      ? ` · Marca: ${selectedSession.brand}`
                      : ""}
                  </div>
                  {(selectedSession.userType ||
                    selectedSession.giftRecipient ||
                    selectedSession.giftAccessories?.length) && (
                    <div>
                      <strong>Perfil:</strong>{" "}
                      {selectedSession.userType === "gift"
                        ? `Presente${selectedSession.giftRecipient ? ` (${selectedSession.giftRecipient})` : ""}`
                        : "Uso próprio"}
                      {selectedSession.giftAccessories?.length
                        ? ` · Acessórios: ${selectedSession.giftAccessories.join(", ")}`
                        : ""}
                    </div>
                  )}
                  <div>
                    <strong>Fez comparação:</strong>{" "}
                    {selectedSession.compared
                      ? `Sim (${selectedSession.comparedNotebooks?.join(" vs ") || "2 modelos"})`
                      : "Não"}
                  </div>
                  {(selectedSession.userName ||
                    selectedSession.userEmail ||
                    selectedSession.userPhone) && (
                    <div>
                      <strong>Contato:</strong>{" "}
                      {[
                        selectedSession.userName,
                        selectedSession.userEmail,
                        selectedSession.userPhone,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
                  {selectedSession.recommendations &&
                    selectedSession.recommendations.length > 0 && (
                      <div style={{ marginTop: "4px", display: "grid", gap: "6px" }}>
                        <strong>Recomendações apresentadas:</strong>
                        {selectedSession.recommendations.map((rec, i) => (
                          <div
                            key={`${rec.name}-${i}`}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "8px",
                              flexWrap: "wrap",
                              padding: "6px 8px",
                              border: "1px solid var(--color-card-border)",
                              borderRadius: "6px",
                              background: "var(--color-background)",
                            }}
                          >
                            <div style={{ flex: "1 1 200px" }}>
                              <strong>{rec.name}</strong> ({rec.brand}) —{" "}
                              {rec.reason}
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

                <div
                  style={{
                    maxHeight: "320px",
                    overflowY: "auto",
                    display: "grid",
                    gap: "8px",
                    padding: "var(--space-12)",
                    background: "var(--color-bg-secondary, #f8fafc)",
                    borderRadius: "8px",
                  }}
                >
                  {selectedSession.messages.length === 0 ? (
                    <p
                      style={{
                        margin: 0,
                        color: "var(--color-text-secondary)",
                        fontSize: "0.9rem",
                      }}
                    >
                      Nenhuma mensagem nesta sessão ainda.
                    </p>
                  ) : (
                    selectedSession.messages.map((msg, idx) => (
                      <div
                        key={`${msg.timestamp}-${idx}`}
                        style={{ fontSize: "0.9rem" }}
                      >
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
                    ))
                  )}
                </div>

                {selectedSession.status !== "finished" && (
                  <div style={{ display: "grid", gap: "8px" }}>
                    <input
                      type="text"
                      className="form-control"
                      aria-label="Nome do operador"
                      placeholder="Nome do operador"
                      value={operatorName}
                      onChange={(e) => setOperatorName(e.target.value)}
                    />
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Digite uma mensagem como operador..."
                        value={operatorInput}
                        onChange={(e) => setOperatorInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void handleSendOperatorMessage(selectedSession.id);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-small"
                        disabled={loadingAction}
                        onClick={() =>
                          handleSendOperatorMessage(selectedSession.id)
                        }
                      >
                        Enviar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
