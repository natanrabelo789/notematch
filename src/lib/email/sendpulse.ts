import type { LeadData } from "@/lib/types";

export interface SendPulseConfig {
  clientId: string;
  clientSecret: string;
  fromEmail: string;
  fromName: string;
  notifyEmail?: string;
}

export interface SendEmailResult {
  sent: boolean;
  mode: "sendpulse" | "skipped";
  reason?: string;
}

const SENDPULSE_TOKEN_URL = "https://api.sendpulse.com/oauth/access_token";
const SENDPULSE_EMAIL_URL = "https://api.sendpulse.com/smtp/emails";

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

export function resetSendPulseTokenCache(): void {
  cachedToken = null;
  tokenExpiresAt = 0;
}

export function getSendPulseConfig(): SendPulseConfig | null {
  const clientId = process.env.SENDPULSE_CLIENT_ID?.trim();
  const clientSecret = process.env.SENDPULSE_CLIENT_SECRET?.trim();
  const fromEmail = process.env.SENDPULSE_FROM_EMAIL?.trim();
  const fromName = process.env.SENDPULSE_FROM_NAME?.trim() || "NoteMatch";
  const notifyEmail = process.env.SENDPULSE_NOTIFY_EMAIL?.trim() || undefined;

  if (!clientId || !clientSecret || !fromEmail) {
    return null;
  }

  return { clientId, clientSecret, fromEmail, fromName, notifyEmail };
}

async function getAccessToken(config: SendPulseConfig): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const res = await fetch(SENDPULSE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`SendPulse auth failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new Error("SendPulse auth response missing access_token");
  }

  const expiresInMs = (data.expires_in ?? 3600) * 1000;
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + Math.max(expiresInMs - 60_000, 0);

  return cachedToken;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildLeadSummaryEmail(lead: LeadData): {
  subject: string;
  text: string;
  html: string;
} {
  const name = lead.name || "Cliente";
  const budget = lead.budget || "Sob consulta";
  const usage = lead.usage || "Não informado";
  const accessories =
    lead.accessories.length > 0 ? lead.accessories.join(", ") : "Nenhum";
  const phone = lead.phone || "Não informado";

  const subject = `Resumo da sua recomendação NoteMatch — ${name}`;

  const text = [
    `Olá, ${name}!`,
    "",
    "Aqui está o resumo das suas preferências registradas no NoteMatch:",
    `- Orçamento: ${budget}`,
    `- Uso principal: ${usage}`,
    `- Acessórios: ${accessories}`,
    `- Telefone/WhatsApp: ${phone}`,
    `- E-mail: ${lead.email}`,
    "",
    "Nossa equipe pode continuar essa análise com você a qualquer momento.",
    "",
    "---",
    "Como associado da Amazon, podemos receber comissão por compras qualificadas.",
    "Para cancelar o recebimento de e-mails, responda a esta mensagem solicitando o descadastro.",
  ].join("\n");

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
  <h2 style="color: #111827;">Olá, ${escapeHtml(name)}!</h2>
  <p>Aqui está o resumo das suas preferências registradas no <strong>NoteMatch</strong>:</p>
  <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
    <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Orçamento</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(budget)}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Uso principal</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(usage)}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Acessórios</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(accessories)}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Telefone/WhatsApp</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(phone)}</td></tr>
    <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>E-mail</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(lead.email)}</td></tr>
  </table>
  <p>Nossa equipe pode continuar essa análise com você a qualquer momento.</p>
  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
  <p style="font-size: 12px; color: #6b7280;">
    Como associado da Amazon, podemos receber comissão por compras qualificadas.<br />
    Para cancelar o recebimento de e-mails, responda a esta mensagem solicitando o descadastro.
  </p>
</div>`.trim();

  return { subject, text, html };
}

export async function sendLeadSummaryEmail(
  lead: LeadData
): Promise<SendEmailResult> {
  const config = getSendPulseConfig();
  if (!config) {
    console.warn(
      "[NoteMatch] SendPulse not configured (missing SENDPULSE_CLIENT_ID, SENDPULSE_CLIENT_SECRET, or SENDPULSE_FROM_EMAIL). Skipping email."
    );
    return { sent: false, mode: "skipped", reason: "SendPulse not configured" };
  }

  const token = await getAccessToken(config);
  const { subject, text, html } = buildLeadSummaryEmail(lead);

  const recipients: Array<{ name: string; email: string }> = [
    { name: lead.name || lead.email, email: lead.email },
  ];

  if (
    config.notifyEmail &&
    config.notifyEmail.toLowerCase() !== lead.email.toLowerCase()
  ) {
    recipients.push({ name: config.fromName, email: config.notifyEmail });
  }

  const res = await fetch(SENDPULSE_EMAIL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: {
        html: Buffer.from(html, "utf-8").toString("base64"),
        text,
        subject,
        from: {
          name: config.fromName,
          email: config.fromEmail,
        },
        to: recipients,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`SendPulse send failed (${res.status}): ${body}`);
  }

  return { sent: true, mode: "sendpulse" };
}
