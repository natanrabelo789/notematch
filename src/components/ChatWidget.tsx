"use client";

import type {
  ChatMessage,
  LeadData,
  LeadStage,
  Notebook,
  RecommendationResponse,
} from "@/lib/types";
import {
  looksLikeNeedDescription,
  parseBudgetRange,
  UNCLEAR_INTENT_MESSAGE,
} from "@/lib/nl";
import { hasClearUsageIntent } from "@/lib/recommendations";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export interface ChatContextPayload {
  formLeadId?: string;
  formData: {
    usage: string;
    budgetRange: string;
    brand?: string;
    userType?: string;
    giftRecipient?: string;
    giftAccessories?: string[];
  };
  budgetLabel: string;
  interpretation?: string;
  recommendations: Notebook[];
}

interface ChatWidgetProps {
  accessories?: string[];
  onSpecialistRequest?: () => void;
}

const INITIAL_MESSAGE =
  "Olá! Posso te ajudar gratuitamente a entender qual notebook faz mais sentido para o seu uso e orçamento. Descreva o que você precisa em uma frase, ou escolha uma opção abaixo.";

function getQuickReplies(stage: LeadStage): string[] {
  if (stage === "initial")
    return [
      "Quero ajuda para escolher",
      "Tenho dúvidas sobre um modelo",
      "Quero entender critérios técnicos",
    ];
  if (stage === "budget_discussion")
    return ["Até R$ 4.000", "De R$ 4.000 a R$ 6.000", "Acima de R$ 6.000"];
  if (stage === "usage_discussion")
    return ["Trabalho/Estudos", "Jogos", "Design/Edição", "Programação"];
  if (stage === "offer_contact")
    return ["Sim, quero o resumo", "Não, obrigado"];
  return [];
}

function formatOptionsMessage(
  result: RecommendationResponse,
  preface?: string
): string {
  const header =
    preface ??
    (result.interpretation
      ? `Com base no que você descreveu (${result.interpretation}), estas opções do nosso catálogo fazem sentido:`
      : "Estas opções do nosso catálogo fazem sentido para o seu perfil:");

  if (result.recommendations.length === 0) {
    return `${header}\n\nNão encontrei um modelo ideal nessa faixa. Podemos ajustar o orçamento ou as prioridades técnicas.`;
  }

  const lines = result.recommendations.map((nb: Notebook, index: number) => {
    return `${index + 1}. ${nb.name} (${nb.brand}) — ${nb.price}\n   ${nb.reason}`;
  });

  return `${header}\n\n${lines.join("\n\n")}\n\nSe quiser, posso registrar suas preferências e te enviar um resumo por e-mail. Deseja receber?`;
}

function formatFormContextMessage(context: ChatContextPayload): string {
  const { formData, budgetLabel, recommendations } = context;
  const parts: string[] = [
    `Vi o que você preencheu no formulário: uso "${formData.usage}"`,
  ];
  if (budgetLabel) {
    parts.push(`orçamento ${budgetLabel}`);
  }
  if (formData.brand) {
    parts.push(`preferência pela marca ${formData.brand}`);
  }

  const intro = `${parts.join(", ")}.`;

  if (recommendations.length === 0) {
    return `${intro}\n\nNão encontramos um modelo exato nessa faixa, mas posso te ajudar a ajustar os critérios. Qual é a sua dúvida?`;
  }

  const reasons = recommendations
    .map(
      (nb, index) =>
        `${index + 1}. ${nb.name} (${nb.brand}) — ${nb.price}\n   Por que recomendamos: ${nb.reason}`
    )
    .join("\n\n");

  return `${intro}\n\nEstas foram as recomendações e o motivo de cada escolha:\n\n${reasons}\n\nQual dúvida você ainda tem sobre essas opções? Se quiser, também posso enviar esse resumo por e-mail.`;
}

function budgetRangeFromLeadBudget(budget: string) {
  return parseBudgetRange(budget) ?? "4000-6000";
}

export default function ChatWidget({
  accessories = [],
}: ChatWidgetProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasNotification, setHasNotification] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [formContext, setFormContext] = useState<ChatContextPayload | null>(
    null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      message: INITIAL_MESSAGE,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [leadData, setLeadData] = useState<LeadData>({
    name: "",
    email: "",
    phone: "",
    budget: "",
    usage: "",
    accessories: [],
    stage: "initial",
    chatHistory: [],
    source: "chat_widget",
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const leadDataRef = useRef(leadData);
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    leadDataRef.current = leadData;
  }, [leadData]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, scrollToBottom]);

  useEffect(() => {
    if (!unlocked) return;
    const timer = setTimeout(() => {
      if (!open) setHasNotification(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, [open, unlocked]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function toggleChat() {
    setOpen((prev) => !prev);
    setHasNotification(false);
  }

  function syncMessageToAdmin(entry: ChatMessage) {
    if (!sessionIdRef.current) return;
    fetch("/api/admin/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: sessionIdRef.current,
        appendMessage: entry,
      }),
    }).catch(() => {});
  }

  function addUserMessage(message: string) {
    const entry: ChatMessage = {
      role: "user",
      message,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, entry]);
    setLeadData((prev) => ({
      ...prev,
      chatHistory: [...prev.chatHistory, entry],
    }));
    syncMessageToAdmin(entry);
  }

  function addBotMessage(message: string, delay = 800) {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      const entry: ChatMessage = {
        role: "bot",
        message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, entry]);
      setLeadData((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, entry],
      }));
      syncMessageToAdmin(entry);
    }, delay);
  }

  async function saveLeadToApi(data: LeadData) {
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, accessories }),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok) {
        console.error("[NoteMatch] Lead save failed:", res.status, result);
      } else if (result?.mode === "console") {
        console.warn(
          "[NoteMatch] Lead was NOT persisted to Supabase (running in console mode). Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        );
      }
    } catch (error) {
      console.error("[NoteMatch] Failed to reach /api/leads:", error);
    }
  }

  async function fetchRecommendations(payload: {
    usage?: string;
    budgetRange?: string;
    brand?: string;
    query?: string;
  }): Promise<(RecommendationResponse & { unclear?: boolean }) | null> {
    try {
      const res = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as
        | (RecommendationResponse & { unclear?: boolean; error?: string })
        | null;
      if (res.status === 422 && data?.unclear) {
        return { unclear: true, recommendations: [], category: "basic", budgetLabel: "" };
      }
      if (!res.ok || !data) return null;
      return data;
    } catch (error) {
      console.error("[NoteMatch] Failed to reach /api/recommendations:", error);
      return null;
    }
  }

  async function replyWithMatches(
    payload: {
      usage?: string;
      budgetRange?: string;
      brand?: string;
      query?: string;
    },
    leadPatch: Partial<LeadData>,
    options?: { stayOnUnclear?: LeadStage }
  ) {
    const textForIntent = payload.query || payload.usage || "";
    if (textForIntent && !hasClearUsageIntent(textForIntent)) {
      setLeadData((prev) => ({
        ...prev,
        ...leadPatch,
        stage: options?.stayOnUnclear ?? prev.stage,
      }));
      addBotMessage(UNCLEAR_INTENT_MESSAGE, 300);
      return;
    }

    setTyping(true);
    const result = await fetchRecommendations(payload);
    setTyping(false);

    if (!result) {
      setLeadData((prev) => ({
        ...prev,
        ...leadPatch,
        stage: "offer_contact",
      }));
      addBotMessage(
        "Tive um problema ao consultar o catálogo agora. Posso registrar suas preferências e te enviar um resumo depois. Deseja receber?",
        300
      );
      return;
    }

    if (result.unclear) {
      setLeadData((prev) => ({
        ...prev,
        ...leadPatch,
        stage: options?.stayOnUnclear ?? prev.stage,
      }));
      addBotMessage(UNCLEAR_INTENT_MESSAGE, 300);
      return;
    }

    setLeadData((prev) => ({
      ...prev,
      ...leadPatch,
      stage: "offer_contact",
    }));
    addBotMessage(formatOptionsMessage(result), 300);
  }

  async function processMessage(message: string) {
    const messageLower = message.toLowerCase();
    const stage = leadDataRef.current.stage;

    if (stage === "initial") {
      if (looksLikeNeedDescription(message)) {
        await replyWithMatches(
          { query: message },
          {
            usage: message,
            budget: parseBudgetRange(message) ?? "",
          },
          { stayOnUnclear: "initial" }
        );
        return;
      }

      const initialQuickReplies = new Set(
        getQuickReplies("initial").map((reply) => reply.toLowerCase())
      );
      const isGuidedStarter = initialQuickReplies.has(messageLower);

      // Vague free text (not a guided quick reply) — ask to rephrase, do not recommend.
      if (
        !isGuidedStarter &&
        message.trim().length >= 20 &&
        !hasClearUsageIntent(message)
      ) {
        addBotMessage(UNCLEAR_INTENT_MESSAGE);
        return;
      }

      setLeadData((prev) => ({ ...prev, stage: "budget_discussion" }));
      addBotMessage(
        "Para te orientar melhor, qual faixa de orçamento faz mais sentido para você?"
      );
      return;
    }

    if (stage === "budget_discussion") {
      setLeadData((prev) => ({
        ...prev,
        budget: message,
        stage: "usage_discussion",
      }));
      addBotMessage(
        "E como você pretende usar o notebook? (ex.: estudos, trabalho, jogos, programação, edição)"
      );
      return;
    }

    if (stage === "usage_discussion") {
      const budget = leadDataRef.current.budget;
      await replyWithMatches(
        {
          usage: message,
          budgetRange: budgetRangeFromLeadBudget(budget),
          query: `${message}. Orçamento: ${budget}`,
        },
        { usage: message },
        { stayOnUnclear: "usage_discussion" }
      );
      return;
    }

    if (stage === "offer_contact") {
      const accepted =
        messageLower.includes("sim") ||
        messageLower.includes("quero") ||
        messageLower.includes("pode") ||
        messageLower.includes("resumo");
      if (!accepted) {
        setLeadData((prev) => ({ ...prev, stage: "done" }));
        addBotMessage(
          "Sem problema! Qualquer dúvida sobre os critérios técnicos (processador, memória, autonomia, tela), é só perguntar."
        );
        return;
      }
      setLeadData((prev) => ({ ...prev, stage: "ask_name" }));
      addBotMessage("Legal! Como posso te chamar? (opcional)");
      return;
    }

    if (stage === "ask_name") {
      setLeadData((prev) => ({ ...prev, name: message, stage: "ask_email" }));
      if (sessionIdRef.current) {
        fetch("/api/admin/chats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: sessionIdRef.current,
            userName: message,
          }),
        }).catch(() => {});
      }
      if (formContext?.formLeadId) {
        fetch("/api/admin/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: formContext.formLeadId,
            name: message,
          }),
        }).catch(() => {});
      }
      addBotMessage(
        "Se quiser, deixe o melhor e-mail para eu enviar o resumo da recomendação."
      );
      return;
    }

    if (stage === "ask_email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message)) {
        addBotMessage("Esse e-mail parece inválido. Pode digitar novamente?");
        return;
      }
      setLeadData((prev) => ({ ...prev, email: message, stage: "ask_phone" }));
      if (sessionIdRef.current) {
        fetch("/api/admin/chats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: sessionIdRef.current,
            userEmail: message,
          }),
        }).catch(() => {});
      }
      if (formContext?.formLeadId) {
        fetch("/api/admin/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: formContext.formLeadId,
            email: message,
          }),
        }).catch(() => {});
      }
      addBotMessage(
        "Se preferir continuar depois, você pode deixar um contato opcional (telefone ou WhatsApp). Pode pular se não quiser."
      );
      return;
    }

    if (stage === "ask_phone") {
      const skipped =
        messageLower.includes("pular") ||
        messageLower.includes("não") ||
        messageLower.includes("nao");
      const phone = skipped ? "" : message;
      const current = leadDataRef.current;
      const updated: LeadData = {
        ...current,
        phone,
        stage: "done",
        chatHistory: current.chatHistory,
      };
      setLeadData(updated);
      if (sessionIdRef.current && phone) {
        fetch("/api/admin/chats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: sessionIdRef.current,
            userPhone: phone,
          }),
        }).catch(() => {});
      }
      if (formContext?.formLeadId && phone) {
        fetch("/api/admin/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: formContext.formLeadId,
            phone,
          }),
        }).catch(() => {});
      }
      addBotMessage(
        `Pronto! Registrei suas preferências (${current.budget || "orçamento sob consulta"}, ${current.usage}) e posso continuar essa análise quando você quiser. Você receberá o resumo por e-mail. Pode cancelar a qualquer momento. Como associado da Amazon, podemos receber comissão por compras qualificadas. Consulte nossa Política de Privacidade em /privacidade.`,
        1000
      );
      // EMAIL COMPLIANCE NOTE (future implementation): The actual email-sending
      // flow (not yet implemented) must comply with Brazil's email marketing
      // rules and Amazon's Trademark Guidelines §4. Each outgoing message must
      // include: (1) a physical sender address, (2) a working unsubscribe link,
      // and (3) the Associates disclosure ("Como associado da Amazon, podemos
      // receber comissão por compras qualificadas.") in the email body. See
      // COMPLIANCE.md for the full checklist.
      saveLeadToApi({ ...updated, accessories });
      return;
    }

    if (messageLower.includes("garantia")) {
      addBotMessage(
        "A garantia varia conforme o fabricante e a loja. No lado técnico, posso te ajudar a entender o que prioriza durabilidade, como qualidade de construção, bateria e capacidade de upgrade."
      );
    } else if (messageLower.includes("parcel") || messageLower.includes("promo")) {
      addBotMessage(
        "Preço, parcelamento e promoções são definidos pela loja e variam. Posso te ajudar a entender se vale priorizar memória, processador ou autonomia dentro do seu orçamento."
      );
    } else if (looksLikeNeedDescription(message)) {
      await replyWithMatches(
        { query: message },
        {
          usage: message,
          budget: parseBudgetRange(message) ?? leadDataRef.current.budget,
        },
        { stayOnUnclear: leadDataRef.current.stage }
      );
    } else if (message.trim().length >= 20) {
      addBotMessage(UNCLEAR_INTENT_MESSAGE);
    } else {
      addBotMessage(
        "Posso aprofundar os critérios técnicos para você comparar melhor as opções — processador, memória, armazenamento, GPU, tela e autonomia. Sobre qual deles quer entender mais? Ou descreva de novo o que você precisa que eu busco no catálogo."
      );
    }
  }

  function sendMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message) return;
    addUserMessage(message);
    setInput("");
    void processMessage(message);
  }

  function openSpecialistChat(context?: ChatContextPayload) {
    setUnlocked(true);
    if (!open) {
      setOpen(true);
      setHasNotification(false);
    }

    if (!sessionIdRef.current) {
      sessionIdRef.current = `chat-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;
    }
    const sessionId = sessionIdRef.current;

    fetch("/api/admin/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: sessionId,
        leadId: context?.formLeadId,
        usage: context?.formData.usage ?? "",
        budget: context?.budgetLabel || context?.formData.budgetRange || "",
        brand: context?.formData.brand,
        userType: context?.formData.userType,
        giftRecipient: context?.formData.giftRecipient,
        giftAccessories: context?.formData.giftAccessories,
        recommendations: context?.recommendations.map((nb) => ({
          name: nb.name,
          brand: nb.brand,
          reason: nb.reason,
        })),
        status: "waiting",
      }),
    }).catch(() => {});

    if (context?.formLeadId) {
      fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: context.formLeadId,
          chatRequested: true,
          chatSessionId: sessionId,
        }),
      }).catch(() => {});
    }

    if (context) {
      setFormContext(context);
      setLeadData((prev) => ({
        ...prev,
        usage: context.formData.usage,
        budget: context.budgetLabel || context.formData.budgetRange,
        accessories: context.formData.giftAccessories ?? prev.accessories,
        stage: "offer_contact",
      }));
      addBotMessage(formatFormContextMessage(context), 300);
      return;
    }
    setLeadData((prev) => ({ ...prev, stage: "budget_discussion" }));
    addBotMessage(
      "Vamos lá! Para entender qual perfil faz mais sentido, qual faixa de orçamento você considera?",
      300
    );
  }

  // Expose openSpecialistChat via custom event so ResultsList can trigger it
  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<ChatContextPayload | undefined>;
      openSpecialistChat(customEvent.detail);
    };
    window.addEventListener("notematch:open-chat", handler);
    return () => window.removeEventListener("notematch:open-chat", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll for human operator messages while chat is open
  useEffect(() => {
    if (!unlocked || !open || !sessionIdRef.current) return;
    const interval = setInterval(async () => {
      if (!sessionIdRef.current) return;
      try {
        const res = await fetch(`/api/admin/chats/${sessionIdRef.current}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          session?: { messages?: ChatMessage[] };
        };
        const remoteMessages = data.session?.messages ?? [];
        const operatorMessages = remoteMessages.filter(
          (m) => m.role === "operator"
        );
        if (operatorMessages.length > 0) {
          setMessages((prev) => {
            const existingKeys = new Set(
              prev.map((m) => `${m.role}:${m.timestamp}:${m.message}`)
            );
            const newOnes = operatorMessages.filter(
              (m) => !existingKeys.has(`${m.role}:${m.timestamp}:${m.message}`)
            );
            return newOnes.length > 0 ? [...prev, ...newOnes] : prev;
          });
        }
      } catch {
        // ignore polling errors
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [unlocked, open]);

  if (!unlocked) {
    return null;
  }

  const quickReplies = getQuickReplies(leadData.stage);

  return (
    <>
      <button
        type="button"
        className={`chat-fab${hasNotification ? " has-notification" : ""}`}
        onClick={toggleChat}
        aria-label="Tirar dúvidas sobre a recomendação"
      >
        💬
      </button>

      <div className={`chat-window${open ? " active" : ""}`}>
        <div className="chat-header">
          <div>
            <strong>Especialista NoteMatch</strong>
            <div style={{ fontSize: ".85rem", opacity: 0.9 }}>
              Ajuda para entender qual perfil faz mais sentido para você
            </div>
          </div>
          <button
            type="button"
            onClick={toggleChat}
            aria-label="Fechar chat"
            className="chat-close-btn"
          >
            ✕
          </button>
        </div>

        <div className="chat-body">
          {messages.map((msg, i) => (
            <div
              key={`${msg.timestamp}-${i}`}
              className={`chat-message${msg.role === "user" ? " user" : ""}`}
            >
              <div className="chat-avatar">
                {msg.role === "user"
                  ? "V"
                  : msg.role === "operator"
                    ? "E"
                    : "N"}
              </div>
              <div>
                {msg.role === "operator" && (
                  <div
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: "var(--color-primary)",
                      marginBottom: "2px",
                    }}
                  >
                    {msg.operatorName || "Operador"}
                  </div>
                )}
                <div className="chat-bubble chat-bubble-pre">{msg.message}</div>
              </div>
            </div>
          ))}
          {typing && (
            <div className="chat-typing active">Especialista digitando...</div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {quickReplies.length > 0 && (
          <div className="quick-replies">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                className="quick-reply-btn"
                onClick={() => sendMessage(reply)}
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* LGPD data-collection notice: shown when we capture email/phone
            (ask_email / ask_phone stages). Links to the privacy policy. */}
        {(leadData.stage === "ask_email" || leadData.stage === "ask_phone") && (
          <div
            style={{
              fontSize: ".75rem",
              color: "var(--color-text-secondary)",
              padding: "0 var(--space-16)",
              textAlign: "center",
            }}
          >
            Seus dados são tratados conforme nossa{" "}
            <Link
              href="/privacidade"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Política de Privacidade
            </Link>
            .
          </div>
        )}

        <div className="chat-input-row">
          <input
            ref={inputRef}
            type="text"
            className="form-control"
            placeholder="Descreva o que você precisa..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => sendMessage()}
          >
            Enviar
          </button>
        </div>
      </div>
    </>
  );
}

export function openChatWidget(context?: ChatContextPayload) {
  window.dispatchEvent(
    new CustomEvent("notematch:open-chat", { detail: context })
  );
}
