import { NextRequest, NextResponse } from "next/server";
import { getCurrentTime, retrievePaste } from "@/lib/paste-service";
import { pasteIdSchema } from "@/lib/validation";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsedId = pasteIdSchema.safeParse(id);

  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid paste ID" }, { status: 400 });
  }

  try {
    const now = getCurrentTime(request.headers);
    const result = await retrievePaste(parsedId.data, now);

    if (result.status === "ok") {
      return NextResponse.json(
        {
          content: result.paste.content,
          remaining_views: result.paste.remaining_views,
          expires_at: result.paste.expires_at,
        },
        { status: 200 }
      );
    }

    const errorMessage =
      result.status === "not_found"
        ? "Paste not found"
        : result.status === "expired"
          ? "Paste has expired"
          : "Paste has reached its maximum view limit";

    return NextResponse.json({ error: errorMessage }, { status: 404 });
  } catch (error) {
    console.error("Failed to retrieve paste:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
