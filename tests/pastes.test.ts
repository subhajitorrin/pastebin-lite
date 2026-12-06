import { afterAll, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/pastes/route";
import { GET } from "@/app/api/pastes/[id]/route";
import { prisma } from "@/lib/prisma";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const createdIds: string[] = [];

function makePostRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/pastes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeGetRequest(id: string): NextRequest {
  return new NextRequest(`http://localhost:3000/api/pastes/${id}`, {
    method: "GET",
  });
}

afterAll(async () => {
  if (hasDatabase && createdIds.length > 0) {
    await prisma.paste.deleteMany({
      where: { id: { in: createdIds } },
    });
    await prisma.$disconnect();
  }
});

describe("Input validation", () => {
  it("rejects empty content with 400", async () => {
    const res = await POST(makePostRequest({ content: "" }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeDefined();
  });

  it("rejects invalid maxViews with 400", async () => {
    const resZero = await POST(makePostRequest({ content: "hi", maxViews: 0 }));
    expect(resZero.status).toBe(400);

    const resFloat = await POST(
      makePostRequest({ content: "hi", maxViews: 1.5 })
    );
    expect(resFloat.status).toBe(400);

    const resNeg = await POST(makePostRequest({ content: "hi", maxViews: -3 }));
    expect(resNeg.status).toBe(400);
  });

  it("rejects invalid expiration values with 400", async () => {
    const resZero = await POST(
      makePostRequest({ content: "hi", expiresInMinutes: 0 })
    );
    expect(resZero.status).toBe(400);

    const resNeg = await POST(
      makePostRequest({ content: "hi", expiresInMinutes: -10 })
    );
    expect(resNeg.status).toBe(400);

    const resFloat = await POST(
      makePostRequest({ content: "hi", expiresInMinutes: 2.5 })
    );
    expect(resFloat.status).toBe(400);
  });
});

describe.if(hasDatabase)("Pastes API with PostgreSQL", () => {
  it("creates a paste without expiration and retrieves it", async () => {
    const originalContent = "  Hello\nWorld\t!  ";
    const createRes = await POST(
      makePostRequest({ content: originalContent })
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.id).toBeString();
    expect(created.url).toBe(`http://localhost:3000/p/${created.id}`);
    createdIds.push(created.id);

    const getRes = await GET(makeGetRequest(created.id), {
      params: Promise.resolve({ id: created.id }),
    });
    expect(getRes.status).toBe(200);
    const paste = await getRes.json();
    expect(paste.id).toBe(created.id);
    expect(paste.content).toBe(originalContent);
    expect(paste.expiresAt).toBeNull();
    expect(paste.maxViews).toBeNull();
    expect(paste.viewCount).toBe(1);
  });

  it("returns 404 for a nonexistent paste", async () => {
    const res = await GET(makeGetRequest("nonexistent_id_123"), {
      params: Promise.resolve({ id: "nonexistent_id_123" }),
    });
    expect(res.status).toBe(404);
  });

  it("creates a paste with time-based expiration and rejects when expired", async () => {
    const createRes = await POST(
      makePostRequest({ content: "Expiring soon", expiresInMinutes: 60 })
    );
    expect(createRes.status).toBe(201);
    const { id } = await createRes.json();
    createdIds.push(id);

    const validRes = await GET(makeGetRequest(id), {
      params: Promise.resolve({ id }),
    });
    expect(validRes.status).toBe(200);
    const validData = await validRes.json();
    expect(validData.expiresAt).not.toBeNull();

    // Force expiration in DB without waiting on wall-clock time
    await prisma.paste.update({
      where: { id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const expiredRes = await GET(makeGetRequest(id), {
      params: Promise.resolve({ id }),
    });
    expect(expiredRes.status).toBe(410);

    // Failed retrieval must not increment view_count
    const dbRecord = await prisma.paste.findUnique({ where: { id } });
    expect(dbRecord?.viewCount).toBe(1);
  });

  it("enforces maxViews and does not increment view_count on failed retrievals", async () => {
    const createRes = await POST(
      makePostRequest({ content: "Limited views", maxViews: 2 })
    );
    expect(createRes.status).toBe(201);
    const { id } = await createRes.json();
    createdIds.push(id);

    const first = await GET(makeGetRequest(id), {
      params: Promise.resolve({ id }),
    });
    expect(first.status).toBe(200);
    expect((await first.json()).viewCount).toBe(1);

    const second = await GET(makeGetRequest(id), {
      params: Promise.resolve({ id }),
    });
    expect(second.status).toBe(200);
    expect((await second.json()).viewCount).toBe(2);

    const third = await GET(makeGetRequest(id), {
      params: Promise.resolve({ id }),
    });
    expect(third.status).toBe(410);

    const dbRecord = await prisma.paste.findUnique({ where: { id } });
    expect(dbRecord?.viewCount).toBe(2);
  });

  it("handles concurrent requests without exceeding maxViews", async () => {
    const maxViews = 3;
    const createRes = await POST(
      makePostRequest({ content: "Concurrent test", maxViews })
    );
    expect(createRes.status).toBe(201);
    const { id } = await createRes.json();
    createdIds.push(id);

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        GET(makeGetRequest(id), { params: Promise.resolve({ id }) })
      )
    );

    const okCount = responses.filter((r) => r.status === 200).length;
    const goneCount = responses.filter((r) => r.status === 410).length;

    expect(okCount).toBe(maxViews);
    expect(goneCount).toBe(7);

    const dbRecord = await prisma.paste.findUnique({ where: { id } });
    expect(dbRecord?.viewCount).toBe(maxViews);
  });
});
