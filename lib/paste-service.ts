import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import type { CreatePasteInput } from "@/lib/validation";

export interface PasteRecord {
  id: string;
  content: string;
  createdAt: string;
  expires_at: string | null;
  maxViews: number | null;
  viewCount: number;
  remaining_views: number | null;
}

export type RetrievePasteResult =
  | { status: "ok"; paste: PasteRecord }
  | { status: "not_found" }
  | { status: "expired" }
  | { status: "max_views" };

interface RawPasteRow {
  id: string;
  content: string;
  created_at: Date;
  expires_at: Date | null;
  max_views: number | null;
  view_count: number;
}

export function getCurrentTime(headers: Headers): Date {
  if (process.env.TEST_MODE === "1") {
    const testNowHeader = headers.get("x-test-now-ms");
    if (testNowHeader !== null) {
      const ms = Number(testNowHeader);
      if (Number.isFinite(ms)) {
        return new Date(ms);
      }
    }
  }
  return new Date();
}

export async function createPaste(
  input: CreatePasteInput,
  now: Date = new Date()
): Promise<{ id: string }> {
  const id = nanoid();
  const ttlSeconds =
    input.ttl_seconds ??
    (input.expiresInMinutes !== undefined
      ? input.expiresInMinutes * 60
      : undefined);
  const maxViews = input.max_views ?? input.maxViews ?? null;

  const expiresAt =
    ttlSeconds !== undefined
      ? new Date(now.getTime() + ttlSeconds * 1000)
      : null;

  await prisma.paste.create({
    data: {
      id,
      content: input.content,
      createdAt: now,
      expiresAt,
      maxViews,
    },
  });

  return { id };
}

export async function retrievePaste(
  id: string,
  now: Date = new Date()
): Promise<RetrievePasteResult> {
  const rows = await prisma.$queryRaw<RawPasteRow[]>`
    UPDATE pastes
    SET view_count = view_count + 1
    WHERE id = ${id}
      AND (expires_at IS NULL OR expires_at > ${now})
      AND (max_views IS NULL OR view_count < max_views)
    RETURNING id, content, created_at, expires_at, max_views, view_count
  `;

  if (rows.length > 0) {
    const row = rows[0];
    const remainingViews =
      row.max_views !== null ? Math.max(0, row.max_views - row.view_count) : null;

    return {
      status: "ok",
      paste: {
        id: row.id,
        content: row.content,
        createdAt: row.created_at.toISOString(),
        expires_at: row.expires_at ? row.expires_at.toISOString() : null,
        maxViews: row.max_views,
        viewCount: row.view_count,
        remaining_views: remainingViews,
      },
    };
  }

  const existing = await prisma.paste.findUnique({
    where: { id },
    select: {
      expiresAt: true,
      maxViews: true,
      viewCount: true,
    },
  });

  if (!existing) {
    return { status: "not_found" };
  }

  if (existing.expiresAt && existing.expiresAt <= now) {
    return { status: "expired" };
  }

  if (existing.maxViews !== null && existing.viewCount >= existing.maxViews) {
    return { status: "max_views" };
  }

  return { status: "expired" };
}
