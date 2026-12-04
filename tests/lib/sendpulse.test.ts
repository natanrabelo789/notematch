import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildLeadSummaryEmail,
  resetSendPulseTokenCache,
  sendLeadSummaryEmail,
} from "@/lib/email/sendpulse";
import type { LeadData } from "@/lib/types";

const sampleLead: LeadData = {
  name: "Maria Silva",
  email: "maria@example.com",
  phone: "11999999999",
  budget: "R$ 3.500 - R$ 5.000",
  usage: "Trabalho e estudos",
  accessories: ["Mouse", "Mochila"],
  stage: "done",
  chatHistory: [],
  source: "chat_widget",
};

describe("SendPulse email service", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetSendPulseTokenCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("skips sending when SendPulse env vars are missing", async () => {
    delete process.env.SENDPULSE_CLIENT_ID;
    delete process.env.SENDPULSE_CLIENT_SECRET;
    delete process.env.SENDPULSE_FROM_EMAIL;

    const result = await sendLeadSummaryEmail(sampleLead);
    expect(result).toEqual({
      sent: false,
      mode: "skipped",
      reason: "SendPulse not configured",
    });
  });

  it("builds subject, text, and html with lead summary and Amazon disclosure", () => {
    const { subject, text, html } = buildLeadSummaryEmail(sampleLead);
    expect(subject).toContain("Maria Silva");
    expect(text).toContain("R$ 3.500 - R$ 5.000");
    expect(text).toContain("Trabalho e estudos");
    expect(text).toContain("Mouse, Mochila");
    expect(text).toContain("Como associado da Amazon");
    expect(html).toContain("Maria Silva");
    expect(html).toContain("Como associado da Amazon");
  });

  it("authenticates with SendPulse and sends email to lead and notifyEmail", async () => {
    process.env.SENDPULSE_CLIENT_ID = "test-id";
    process.env.SENDPULSE_CLIENT_SECRET = "test-secret";
    process.env.SENDPULSE_FROM_EMAIL = "noreply@notematch.example";
    process.env.SENDPULSE_FROM_NAME = "NoteMatch";
    process.env.SENDPULSE_NOTIFY_EMAIL = "vendas@notematch.example";

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "tok-123", expires_in: 3600 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ result: true }),
      });

    vi.stubGlobal("fetch", fetchMock);

    const result = await sendLeadSummaryEmail(sampleLead);
    expect(result).toEqual({ sent: true, mode: "sendpulse" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [authUrl] = fetchMock.mock.calls[0];
    expect(authUrl).toBe("https://api.sendpulse.com/oauth/access_token");

    const [sendUrl, sendInit] = fetchMock.mock.calls[1];
    expect(sendUrl).toBe("https://api.sendpulse.com/smtp/emails");
    const payload = JSON.parse(sendInit.body as string);
    expect(payload.email.to).toEqual([
      { name: "Maria Silva", email: "maria@example.com" },
      { name: "NoteMatch", email: "vendas@notematch.example" },
    ]);
    expect(payload.email.from).toEqual({
      name: "NoteMatch",
      email: "noreply@notematch.example",
    });
  });

  it("throws when SendPulse auth fails", async () => {
    process.env.SENDPULSE_CLIENT_ID = "bad-id";
    process.env.SENDPULSE_CLIENT_SECRET = "bad-secret";
    process.env.SENDPULSE_FROM_EMAIL = "noreply@notematch.example";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => "Unauthorized",
      })
    );

    await expect(sendLeadSummaryEmail(sampleLead)).rejects.toThrow(
      "SendPulse auth failed (401)"
    );
  });
});
