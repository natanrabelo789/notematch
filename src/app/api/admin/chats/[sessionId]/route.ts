import { NextResponse } from "next/server";
import {
  addOperatorMessage,
  finishChatSession,
  getChatSession,
  joinChatSession,
} from "@/lib/adminStore";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const session = getChatSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  }
  return NextResponse.json({ session });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  try {
    const body = await request.json();
    const action = body?.action as "join" | "message" | "finish" | undefined;
    const operatorName =
      typeof body?.operatorName === "string" && body.operatorName.trim()
        ? body.operatorName.trim()
        : "Especialista";

    if (action === "join") {
      const session = joinChatSession(sessionId, operatorName);
      if (!session) {
        return NextResponse.json({ error: "Chat not found." }, { status: 404 });
      }
      return NextResponse.json({ session });
    }

    if (action === "message") {
      const message =
        typeof body?.message === "string" ? body.message.trim() : "";
      if (!message) {
        return NextResponse.json(
          { error: "Message is required." },
          { status: 400 }
        );
      }
      const session = addOperatorMessage(sessionId, message, operatorName);
      if (!session) {
        return NextResponse.json({ error: "Chat not found." }, { status: 404 });
      }
      return NextResponse.json({ session });
    }

    if (action === "finish") {
      const session = finishChatSession(sessionId);
      if (!session) {
        return NextResponse.json({ error: "Chat not found." }, { status: 404 });
      }
      return NextResponse.json({ session });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to update chat session.", detail },
      { status: 500 }
    );
  }
}
