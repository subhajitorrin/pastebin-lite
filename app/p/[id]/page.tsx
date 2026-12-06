"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface PasteData {
  id: string;
  content: string;
  createdAt: string;
  expiresAt: string | null;
  maxViews: number | null;
  viewCount: number;
}

function PasteViewer() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [paste, setPaste] = useState<PasteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    async function fetchPaste() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/pastes/${encodeURIComponent(id)}`);
        const data = await response.json();

        if (cancelled) return;

        if (!response.ok) {
          setError(data.error ?? "This paste is unavailable.");
          return;
        }

        setPaste(data);
      } catch {
        if (!cancelled) {
          setError("Failed to load paste. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchPaste();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleCopyContent() {
    if (!paste) return;
    try {
      await navigator.clipboard.writeText(paste.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Failed to copy content to clipboard.");
    }
  }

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

        {isLoading ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-xs">
            Loading paste...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center shadow-xs">
            <h1 className="text-base font-medium text-zinc-900">
              Paste Unavailable
            </h1>
            <p className="mt-2 text-sm text-zinc-600">{error}</p>
            <div className="mt-6">
              <Link
                href="/"
                className="inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Create New Paste
              </Link>
            </div>
          </div>
        ) : paste ? (
          <section className="rounded-lg border border-zinc-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                <span>
                  Views: {paste.viewCount}
                  {paste.maxViews !== null ? ` / ${paste.maxViews}` : ""}
                </span>
                {paste.expiresAt && (
                  <span>
                    Expires: {new Date(paste.expiresAt).toLocaleString()}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyContent}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {copied ? "Copied" : "Copy Content"}
              </button>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words text-zinc-800">
              {paste.content}
            </pre>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export default function PastePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-zinc-50 text-zinc-900">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
            <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-xs">
              Loading paste...
            </div>
          </div>
        </main>
      }
    >
      <PasteViewer />
    </Suspense>
  );
}
