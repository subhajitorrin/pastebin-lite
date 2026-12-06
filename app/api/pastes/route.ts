import { NextRequest, NextResponse } from "next/server";
import { createPaste, getCurrentTime } from "@/lib/paste-service";
import { createPasteSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = createPasteSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid request payload";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const now = getCurrentTime(request.headers);
    const { id } = await createPaste(parsed.data, now);
    const url = `${request.nextUrl.origin}/p/${id}`;

    return NextResponse.json({ id, url }, { status: 201 });
  } catch (error) {
    console.error("Failed to create paste:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
