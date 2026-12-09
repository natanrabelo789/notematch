import { NextResponse } from "next/server";
import { createOrUpdateFormLead, listFormLeads } from "@/lib/adminStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ leads: listFormLeads() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body?.id || typeof body.id !== "string") {
      return NextResponse.json(
        { error: "Lead id is required." },
        { status: 400 }
      );
    }

    const lead = createOrUpdateFormLead(body);
    return NextResponse.json({ lead });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to save form lead.", detail },
      { status: 500 }
    );
  }
}
