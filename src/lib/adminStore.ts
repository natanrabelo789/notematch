import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  ChatMessage,
  ChatSession,
  ChatSessionStatus,
  FormLeadRecord,
  RecommendedNotebookSummary,
} from "./types";

interface AdminStoreState {
  leads: Map<string, FormLeadRecord>;
  chats: Map<string, ChatSession>;
}

interface SerializedAdminStore {
  leads: Array<[string, FormLeadRecord]>;
  chats: Array<[string, ChatSession]>;
}

const STORE_FILE = path.join(os.tmpdir(), "notematch-admin-store.json");

const globalForAdmin = globalThis as unknown as {
  __notematchAdminStore?: AdminStoreState;
};

function shouldPersistToDisk(): boolean {
  return !process.env.VITEST;
}

function readFromDisk(): AdminStoreState | null {
  if (!shouldPersistToDisk()) return null;
  try {
    if (!fs.existsSync(STORE_FILE)) return null;
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as SerializedAdminStore;
    return {
      leads: new Map(Array.isArray(parsed.leads) ? parsed.leads : []),
      chats: new Map(Array.isArray(parsed.chats) ? parsed.chats : []),
    };
  } catch {
    return null;
  }
}

function writeToDisk(state: AdminStoreState): void {
  if (!shouldPersistToDisk()) return;
  try {
    const payload: SerializedAdminStore = {
      leads: Array.from(state.leads.entries()),
      chats: Array.from(state.chats.entries()),
    };
    const tempFile = `${STORE_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(payload), "utf8");
    fs.renameSync(tempFile, STORE_FILE);
  } catch {
    // fallback silently if disk write is unavailable
  }
}

function getStore(): AdminStoreState {
  const fromDisk = readFromDisk();
  if (fromDisk) {
    globalForAdmin.__notematchAdminStore = fromDisk;
    return fromDisk;
  }
  if (!globalForAdmin.__notematchAdminStore) {
    globalForAdmin.__notematchAdminStore = {
      leads: new Map(),
      chats: new Map(),
    };
  }
  return globalForAdmin.__notematchAdminStore;
}

function nextInternalLeadId(store: AdminStoreState): string {
  const num = store.leads.size + 1;
  return `LEAD-${String(num).padStart(4, "0")}`;
}

function hydrateLead(
  lead: FormLeadRecord,
  store: AdminStoreState
): FormLeadRecord {
  const linkedChat = lead.chatSessionId
    ? store.chats.get(lead.chatSessionId)
    : undefined;
  return {
    ...lead,
    internalId: lead.internalId || `LEAD-${lead.id.slice(0, 6).toUpperCase()}`,
    name: lead.name || linkedChat?.userName,
    email: lead.email || linkedChat?.userEmail,
    phone: lead.phone || linkedChat?.userPhone,
    chatHistory: linkedChat ? linkedChat.messages : lead.chatHistory,
  };
}

function hydrateSession(
  session: ChatSession,
  store: AdminStoreState
): ChatSession {
  const linkedLead = session.leadId
    ? store.leads.get(session.leadId)
    : undefined;
  if (!linkedLead) return session;
  return {
    ...session,
    leadInternalId: session.leadInternalId || linkedLead.internalId,
    userName: session.userName || linkedLead.name,
    userEmail: session.userEmail || linkedLead.email,
    userPhone: session.userPhone || linkedLead.phone,
    usage: session.usage || linkedLead.usage,
    budget: session.budget || linkedLead.budget,
    brand: session.brand || linkedLead.brand,
    userType: session.userType || linkedLead.userType,
    giftRecipient: session.giftRecipient || linkedLead.giftRecipient,
    giftAccessories: session.giftAccessories || linkedLead.giftAccessories,
    compared: session.compared ?? linkedLead.compared,
    comparedNotebooks:
      session.comparedNotebooks ?? linkedLead.comparedNotebooks,
    recommendations: session.recommendations || linkedLead.recommendations,
  };
}

export function resetAdminStore(): void {
  globalForAdmin.__notematchAdminStore = {
    leads: new Map(),
    chats: new Map(),
  };
  if (shouldPersistToDisk()) {
    try {
      if (fs.existsSync(STORE_FILE)) fs.unlinkSync(STORE_FILE);
    } catch {
      // ignore
    }
  }
}

export function createOrUpdateFormLead(input: {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  usage?: string;
  budget?: string;
  brand?: string;
  userType?: string;
  giftRecipient?: string;
  giftAccessories?: string[];
  compared?: boolean;
  comparedNotebooks?: string[];
  recommendations?: RecommendedNotebookSummary[];
  chatRequested?: boolean;
  chatSessionId?: string;
  chatHistory?: ChatMessage[];
}): FormLeadRecord {
  const store = getStore();
  const existing = store.leads.get(input.id);
  const now = new Date().toISOString();

  const record: FormLeadRecord = {
    id: input.id,
    internalId: existing?.internalId ?? nextInternalLeadId(store),
    name: input.name ?? existing?.name,
    email: input.email ?? existing?.email,
    phone: input.phone ?? existing?.phone,
    usage: input.usage ?? existing?.usage ?? "",
    budget: input.budget ?? existing?.budget ?? "",
    brand: input.brand ?? existing?.brand,
    userType: input.userType ?? existing?.userType,
    giftRecipient: input.giftRecipient ?? existing?.giftRecipient,
    giftAccessories: input.giftAccessories ?? existing?.giftAccessories,
    compared: input.compared ?? existing?.compared ?? false,
    comparedNotebooks:
      input.comparedNotebooks ?? existing?.comparedNotebooks ?? [],
    recommendations: input.recommendations ?? existing?.recommendations,
    chatRequested: input.chatRequested ?? existing?.chatRequested ?? false,
    chatSessionId: input.chatSessionId ?? existing?.chatSessionId,
    chatHistory: input.chatHistory ?? existing?.chatHistory ?? [],
    createdAt: existing?.createdAt ?? now,
  };

  store.leads.set(input.id, record);
  writeToDisk(store);
  return record;
}

export function getFormLead(leadId: string): FormLeadRecord | null {
  const store = getStore();
  const direct = store.leads.get(leadId);
  if (direct) return hydrateLead(direct, store);

  for (const lead of store.leads.values()) {
    if (lead.internalId === leadId) {
      return hydrateLead(lead, store);
    }
  }
  return null;
}

export function listFormLeads(): FormLeadRecord[] {
  const store = getStore();
  return Array.from(store.leads.values())
    .map((lead) => hydrateLead(lead, store))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function createOrUpdateChatSession(input: {
  id: string;
  leadId?: string;
  leadInternalId?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  usage?: string;
  budget?: string;
  brand?: string;
  userType?: string;
  giftRecipient?: string;
  giftAccessories?: string[];
  compared?: boolean;
  comparedNotebooks?: string[];
  recommendations?: RecommendedNotebookSummary[];
  status?: ChatSessionStatus;
  messages?: ChatMessage[];
  appendMessage?: ChatMessage;
}): ChatSession {
  const store = getStore();
  const existing = store.chats.get(input.id);
  const linkedLead =
    input.leadId || existing?.leadId
      ? store.leads.get((input.leadId || existing?.leadId)!)
      : undefined;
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
    leadInternalId:
      input.leadInternalId ??
      existing?.leadInternalId ??
      linkedLead?.internalId,
    userName: input.userName ?? existing?.userName ?? linkedLead?.name,
    userEmail: input.userEmail ?? existing?.userEmail ?? linkedLead?.email,
    userPhone: input.userPhone ?? existing?.userPhone ?? linkedLead?.phone,
    usage: input.usage ?? existing?.usage ?? linkedLead?.usage ?? "",
    budget: input.budget ?? existing?.budget ?? linkedLead?.budget ?? "",
    brand: input.brand ?? existing?.brand ?? linkedLead?.brand,
    userType: input.userType ?? existing?.userType ?? linkedLead?.userType,
    giftRecipient:
      input.giftRecipient ??
      existing?.giftRecipient ??
      linkedLead?.giftRecipient,
    giftAccessories:
      input.giftAccessories ??
      existing?.giftAccessories ??
      linkedLead?.giftAccessories,
    compared: input.compared ?? existing?.compared ?? linkedLead?.compared,
    comparedNotebooks:
      input.comparedNotebooks ??
      existing?.comparedNotebooks ??
      linkedLead?.comparedNotebooks,
    recommendations:
      input.recommendations ??
      existing?.recommendations ??
      linkedLead?.recommendations,
    status: input.status ?? existing?.status ?? "waiting",
    operatorJoined: existing?.operatorJoined ?? false,
    operatorName: existing?.operatorName,
    messages,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    finishedAt: existing?.finishedAt,
  };

  store.chats.set(input.id, session);
  writeToDisk(store);
  return session;
}

export function getChatSession(sessionId: string): ChatSession | null {
  const store = getStore();
  const session = store.chats.get(sessionId);
  return session ? hydrateSession(session, store) : null;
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
  writeToDisk(store);
  return hydrateSession(updated, store);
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
  writeToDisk(store);
  return hydrateSession(updated, store);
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
  writeToDisk(store);
  return hydrateSession(updated, store);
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
  const sessions = Array.from(store.chats.values())
    .map((session) => hydrateSession(session, store))
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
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
