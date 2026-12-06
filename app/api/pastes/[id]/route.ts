import { NextRequest, NextResponse } from "next/server";
import { retrievePaste } from "@/lib/paste-service";
import { pasteIdSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsedId = pasteIdSchema.safeParse(id);

  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid paste ID" }, { status: 400 });
  }

  try {
    const result = await retrievePaste(parsedId.data);

    switch (result.status) {
      case "ok":
        return NextResponse.json(result.paste, { status: 200 });
      case "not_found":
        return NextResponse.json({ error: "Paste not found" }, { status: 404 });
      case "expired":
        return NextResponse.json({ error: "Paste has expired" }, { status: 410 });
      case "max_views":
        return NextResponse.json(
          { error: "Paste has reached its maximum view limit" },
          { status: 410 }
        );
    }
  } catch (error) {
    console.error("Failed to retrieve paste:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
