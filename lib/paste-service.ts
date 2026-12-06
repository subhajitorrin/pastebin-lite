import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";
import type { CreatePasteInput } from "@/lib/validation";

export interface PasteRecord {
  id: string;
  content: string;
  createdAt: string;
  expiresAt: string | null;
  maxViews: number | null;
  viewCount: number;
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

export async function createPaste(input: CreatePasteInput): Promise<{ id: string }> {
  const id = nanoid();
  const expiresAt =
    input.expiresInMinutes !== undefined
      ? new Date(Date.now() + input.expiresInMinutes * 60 * 1000)
      : null;

  await prisma.paste.create({
    data: {
      id,
      content: input.content,
      expiresAt,
      maxViews: input.maxViews ?? null,
    },
  });

  return { id };
}

export async function retrievePaste(id: string): Promise<RetrievePasteResult> {
  const rows = await prisma.$queryRaw<RawPasteRow[]>`
    UPDATE pastes
    SET view_count = view_count + 1
    WHERE id = ${id}
      AND (expires_at IS NULL OR expires_at > NOW())
      AND (max_views IS NULL OR view_count < max_views)
    RETURNING id, content, created_at, expires_at, max_views, view_count
  `;

  if (rows.length > 0) {
    const row = rows[0];
    return {
      status: "ok",
      paste: {
        id: row.id,
        content: row.content,
        createdAt: row.created_at.toISOString(),
        expiresAt: row.expires_at ? row.expires_at.toISOString() : null,
        maxViews: row.max_views,
        viewCount: row.view_count,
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

  if (existing.expiresAt && existing.expiresAt <= new Date()) {
    return { status: "expired" };
  }

  if (existing.maxViews !== null && existing.viewCount >= existing.maxViews) {
    return { status: "max_views" };
  }

  return { status: "expired" };
}
