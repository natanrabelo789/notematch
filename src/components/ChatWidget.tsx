"use client";

import { getPartnerAffiliateUrl } from "@/lib/affiliate";
import type { ChatMessage, Notebook } from "@/lib/types";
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
  compared?: boolean;
  comparedNotebooks?: string[];
  recommendations: Notebook[];
}

function formatFormContextMessage(context?: ChatContextPayload): string {
  if (!context || context.recommendations.length === 0) {
    return "Olá! Vi que não encontramos um modelo exato nessa faixa no formulário. Como posso te ajudar a ajustar os critérios?";
  }

  return "Olá! Vi que você acabou de receber suas recomendações. Qual dúvida você ainda tem para decidir entre os modelos?";
}

export default function ChatWidget() {
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasNotification, setHasNotification] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [operatorJoined, setOperatorJoined] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionIdRef = useRef<string | null>(null);
  const operatorJoinedRef = useRef(false);

  useEffect(() => {
    operatorJoinedRef.current = operatorJoined;
  }, [operatorJoined]);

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
    syncMessageToAdmin(entry);
  }

  function addBotMessage(message: string, delay = 500) {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      const entry: ChatMessage = {
        role: "bot",
        message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, entry]);
      syncMessageToAdmin(entry);
    }, delay);
  }

  function processMessage(message: string) {
    if (operatorJoinedRef.current) {
      return;
    }

    const messageLower = message.toLowerCase();

    if (messageLower.includes("garantia")) {
      addBotMessage(
        "A garantia varia conforme o fabricante e a loja. No lado técnico, posso te ajudar a entender o que prioriza durabilidade, como qualidade de construção, bateria e capacidade de upgrade."
      );
    } else if (messageLower.includes("parcel") || messageLower.includes("promo")) {
      addBotMessage(
        "Preço, parcelamento e promoções são definidos pela loja e variam. Posso te ajudar a entender se vale priorizar memória, processador ou autonomia dentro do seu orçamento."
      );
    } else {
      addBotMessage(
        "Recebi sua dúvida! Um especialista pode entrar neste chat para te ajudar, ou se preferir posso explicar critérios técnicos das opções recomendadas — processador, memória, armazenamento, GPU, tela e autonomia. Sobre qual ponto quer saber mais?"
      );
    }
  }

  function sendMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message) return;
    addUserMessage(message);
    setInput("");
    processMessage(message);
  }

  function openSpecialistChat(context?: ChatContextPayload) {
    if (!context) return;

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
        leadId: context.formLeadId,
        usage: context.formData.usage ?? "",
        budget: context.budgetLabel || context.formData.budgetRange || "",
        brand: context.formData.brand,
        userType: context.formData.userType,
        giftRecipient: context.formData.giftRecipient,
        giftAccessories: context.formData.giftAccessories,
        compared: context.compared,
        comparedNotebooks: context.comparedNotebooks,
        recommendations: context.recommendations.map((nb) => ({
          name: nb.name,
          brand: nb.brand,
          reason: nb.reason,
          affiliateUrl: getPartnerAffiliateUrl(nb),
        })),
        status: "waiting",
      }),
    }).catch(() => {});

    if (context.formLeadId) {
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

    if (messages.length === 0) {
      addBotMessage(formatFormContextMessage(context), 300);
    }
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
  }, [messages.length, open]);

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
          session?: { operatorJoined?: boolean; messages?: ChatMessage[] };
        };
        if (data.session?.operatorJoined) {
          setOperatorJoined(true);
        }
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
              Ajuda para tirar dúvidas sobre sua recomendação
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

        <div className="chat-input-row">
          <input
            ref={inputRef}
            type="text"
            className="form-control"
            placeholder="Tire sua dúvida sobre os modelos..."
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
