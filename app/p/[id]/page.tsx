import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentTime, retrievePaste } from "@/lib/paste-service";
import { pasteIdSchema } from "@/lib/validation";
import { CopyButton } from "./copy-button";

export const instant = false;

export default async function PastePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = pasteIdSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  const requestHeaders = await headers();
  const now = getCurrentTime(requestHeaders);
  const result = await retrievePaste(parsedId.data, now);

  if (result.status !== "ok") {
    notFound();
  }

  const { paste } = result;

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="text-xl font-semibold tracking-tight text-zinc-900 hover:text-zinc-700"
          >
            Pastebin Lite
          </Link>
          <Link
            href="/"
            className="rounded-md border border-zinc-300 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Create New Paste
          </Link>
        </header>

        <section className="rounded-lg border border-zinc-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
              <span>
                Views: {paste.viewCount}
                {paste.maxViews !== null ? ` / ${paste.maxViews}` : ""}
              </span>
              {paste.expires_at && (
                <span>
                  Expires: {new Date(paste.expires_at).toLocaleString()}
                </span>
              )}
            </div>
            <CopyButton content={paste.content} />
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words text-zinc-800">
            {paste.content}
          </pre>
        </section>
      </div>
    </main>
  );
}
