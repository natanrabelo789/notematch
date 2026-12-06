import type {
  ChatMessage,
  ChatSession,
  ChatSessionStatus,
  FormLeadRecord,
} from "./types";

interface AdminStoreState {
  leads: Map<string, FormLeadRecord>;
  chats: Map<string, ChatSession>;
}

const globalForAdmin = globalThis as unknown as {
  __notematchAdminStore?: AdminStoreState;
};

function getStore(): AdminStoreState {
  if (!globalForAdmin.__notematchAdminStore) {
    globalForAdmin.__notematchAdminStore = {
      leads: new Map(),
      chats: new Map(),
    };
  }
  return globalForAdmin.__notematchAdminStore;
}

export function resetAdminStore(): void {
  globalForAdmin.__notematchAdminStore = {
    leads: new Map(),
    chats: new Map(),
  };
}

export function createOrUpdateFormLead(input: {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  usage?: string;
  budget?: string;
  brand?: string;
  chatRequested?: boolean;
  chatSessionId?: string;
  chatHistory?: ChatMessage[];
}): FormLeadRecord {
  const store = getStore();
  const existing = store.leads.get(input.id);
  const now = new Date().toISOString();

  const record: FormLeadRecord = {
    id: input.id,
    name: input.name ?? existing?.name,
    email: input.email ?? existing?.email,
    phone: input.phone ?? existing?.phone,
    usage: input.usage ?? existing?.usage ?? "",
    budget: input.budget ?? existing?.budget ?? "",
    brand: input.brand ?? existing?.brand,
    chatRequested: input.chatRequested ?? existing?.chatRequested ?? false,
    chatSessionId: input.chatSessionId ?? existing?.chatSessionId,
    chatHistory: input.chatHistory ?? existing?.chatHistory ?? [],
    createdAt: existing?.createdAt ?? now,
  };

  store.leads.set(input.id, record);
  return record;
}

export function listFormLeads(): FormLeadRecord[] {
  const store = getStore();
  return Array.from(store.leads.values())
    .map((lead) => {
      const linkedChat = lead.chatSessionId
        ? store.chats.get(lead.chatSessionId)
        : undefined;
      return {
        ...lead,
        chatHistory: linkedChat ? linkedChat.messages : lead.chatHistory,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function createOrUpdateChatSession(input: {
  id: string;
  leadId?: string;
  userName?: string;
  userEmail?: string;
  usage?: string;
  budget?: string;
  brand?: string;
  status?: ChatSessionStatus;
  messages?: ChatMessage[];
  appendMessage?: ChatMessage;
}): ChatSession {
  const store = getStore();
  const existing = store.chats.get(input.id);
  const now = new Date().toISOString();

  let messages = existing?.messages ?? [];
  if (input.messages) {
    messages = input.messages;
  } else if (input.appendMessage) {
    messages = [...messages, input.appendMessage];
  }

  const session: ChatSession = {
    id: input.id,
    leadId: input.leadId ?? existing?.leadId,
    userName: input.userName ?? existing?.userName,
    userEmail: input.userEmail ?? existing?.userEmail,
    usage: input.usage ?? existing?.usage ?? "",
    budget: input.budget ?? existing?.budget ?? "",
    brand: input.brand ?? existing?.brand,
    status: input.status ?? existing?.status ?? "waiting",
    operatorJoined: existing?.operatorJoined ?? false,
    operatorName: existing?.operatorName,
    messages,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    finishedAt: existing?.finishedAt,
  };

  store.chats.set(input.id, session);
  return session;
}

export function getChatSession(sessionId: string): ChatSession | null {
  return getStore().chats.get(sessionId) ?? null;
}

export function joinChatSession(
  sessionId: string,
  operatorName = "Especialista"
): ChatSession | null {
  const store = getStore();
  const existing = store.chats.get(sessionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const joinNotice: ChatMessage = {
    role: "operator",
    operatorName,
    message: `${operatorName} entrou no atendimento para te ajudar.`,
    timestamp: now,
  };

  const updated: ChatSession = {
    ...existing,
    status: "active",
    operatorJoined: true,
    operatorName,
    messages: existing.operatorJoined
      ? existing.messages
      : [...existing.messages, joinNotice],
    updatedAt: now,
  };

  store.chats.set(sessionId, updated);
  return updated;
}

export function addOperatorMessage(
  sessionId: string,
  message: string,
  operatorName = "Especialista"
): ChatSession | null {
  const store = getStore();
  const existing = store.chats.get(sessionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const entry: ChatMessage = {
    role: "operator",
    operatorName,
    message,
    timestamp: now,
  };

  const updated: ChatSession = {
    ...existing,
    status: "active",
    operatorJoined: true,
    operatorName,
    messages: [...existing.messages, entry],
    updatedAt: now,
  };

  store.chats.set(sessionId, updated);
  return updated;
}

export function finishChatSession(sessionId: string): ChatSession | null {
  const store = getStore();
  const existing = store.chats.get(sessionId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updated: ChatSession = {
    ...existing,
    status: "finished",
    finishedAt: now,
    updatedAt: now,
  };

  store.chats.set(sessionId, updated);
  return updated;
}

export function getChatControlStats(): {
  stats: {
    active: number;
    waiting: number;
    finishedLast24h: number;
  };
  sessions: ChatSession[];
} {
  const store = getStore();
  const sessions = Array.from(store.chats.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
  let active = 0;
  let waiting = 0;
  let finishedLast24h = 0;

  for (const session of sessions) {
    if (session.status === "active") active += 1;
    else if (session.status === "waiting") waiting += 1;
    else if (
      session.status === "finished" &&
      session.finishedAt &&
      new Date(session.finishedAt).getTime() >= cutoff24h
    ) {
      finishedLast24h += 1;
    }
  }

  return {
    stats: { active, waiting, finishedLast24h },
    sessions,
  };
}
