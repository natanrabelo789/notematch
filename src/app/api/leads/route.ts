import { NextResponse } from "next/server";
import { sendLeadSummaryEmail } from "@/lib/email/sendpulse";
import { checkLeadStorage, isValidEmail, saveLead } from "@/lib/leads";
import type { LeadData } from "@/lib/types";

export async function GET() {
  const status = await checkLeadStorage();
  return NextResponse.json(status);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<LeadData>;

    if (!body.email?.trim()) {
      return NextResponse.json(
        { error: "O e-mail é obrigatório para enviar o resumo." },
        { status: 400 }
      );
    }

    if (!isValidEmail(body.email)) {
      return NextResponse.json(
        { error: "E-mail inválido." },
        { status: 400 }
      );
    }

    const lead: LeadData = {
      name: body.name?.trim() ?? "",
      email: body.email.trim(),
      phone: body.phone?.trim() ?? "",
      budget: body.budget?.trim() ?? "",
      usage: body.usage?.trim() ?? "",
      accessories: body.accessories ?? [],
      stage: body.stage ?? "done",
      chatHistory: body.chatHistory ?? [],
      source: body.source ?? "chat_widget",
    };

    const result = await saveLead(lead);

    let emailResult: { sent: boolean; mode: string; reason?: string };
    try {
      emailResult = await sendLeadSummaryEmail(lead);
    } catch (emailError) {
      const reason =
        emailError instanceof Error ? emailError.message : String(emailError);
      console.error("[NoteMatch] SendPulse email failed:", emailError);
      emailResult = { sent: false, mode: "sendpulse", reason };
    }

    return NextResponse.json({ ...result, email: emailResult });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[NoteMatch] /api/leads failed:", error);
    return NextResponse.json(
      { error: "Erro ao salvar lead.", detail },
      { status: 500 }
    );
  }
}
