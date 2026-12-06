import { beforeEach, describe, expect, it } from "vitest";
import {
  addOperatorMessage,
  createOrUpdateChatSession,
  createOrUpdateFormLead,
  finishChatSession,
  getChatControlStats,
  joinChatSession,
  listFormLeads,
  resetAdminStore,
} from "@/lib/adminStore";

beforeEach(() => {
  resetAdminStore();
});

describe("adminStore", () => {
  it("tracks form leads, chat requests, and linked chat transcripts", () => {
    createOrUpdateFormLead({
      id: "lead-1",
      usage: "edição de vídeo",
      budget: "acima de R$ 6.000",
      brand: "Apple",
      chatRequested: false,
    });

    createOrUpdateChatSession({
      id: "chat-1",
      leadId: "lead-1",
      usage: "edição de vídeo",
      budget: "acima de R$ 6.000",
      status: "waiting",
      appendMessage: {
        role: "user",
        message: "Qual MacBook tem melhor bateria?",
        timestamp: "2026-12-06T12:00:00.000Z",
      },
    });

    createOrUpdateFormLead({
      id: "lead-1",
      chatRequested: true,
      chatSessionId: "chat-1",
    });

    const leads = listFormLeads();
    expect(leads).toHaveLength(1);
    expect(leads[0].chatRequested).toBe(true);
    expect(leads[0].chatHistory).toHaveLength(1);
    expect(leads[0].chatHistory[0].message).toContain("MacBook");
  });

  it("supports human operator joining, messaging, finishing, and 24h stats", () => {
    createOrUpdateChatSession({
      id: "chat-waiting",
      usage: "estudos",
      budget: "até R$ 4.000",
      status: "waiting",
    });

    createOrUpdateChatSession({
      id: "chat-active",
      usage: "jogos",
      budget: "de R$ 4.000 a R$ 6.000",
      status: "waiting",
    });
    joinChatSession("chat-active", "Ana");
    addOperatorMessage("chat-active", "Olá! Posso te ajudar com a GPU.", "Ana");

    createOrUpdateChatSession({
      id: "chat-done",
      usage: "programação",
      budget: "acima de R$ 6.000",
      status: "waiting",
    });
    finishChatSession("chat-done");

    const { stats, sessions } = getChatControlStats();
    expect(stats).toEqual({
      active: 1,
      waiting: 1,
      finishedLast24h: 1,
    });
    expect(sessions).toHaveLength(3);
  });
});
