import { NextResponse } from "next/server";
import {
  createOrUpdateChatSession,
  getChatControlStats,
} from "@/lib/adminStore";

export async function GET() {
  return NextResponse.json(getChatControlStats());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body?.id || typeof body.id !== "string") {
      return NextResponse.json(
        { error: "Chat session id is required." },
        { status: 400 }
      );
    }

    const session = createOrUpdateChatSession(body);
    return NextResponse.json({ session });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to save chat session.", detail },
      { status: 500 }
    );
  }
}
