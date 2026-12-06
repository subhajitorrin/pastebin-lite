"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

const EXPIRATION_OPTIONS = [
  { label: "Never", value: "" },
  { label: "10 minutes", value: "10" },
  { label: "1 hour", value: "60" },
  { label: "1 day", value: "1440" },
  { label: "7 days", value: "10080" },
];

export default function HomePage() {
  const [content, setContent] = useState("");
  const [expiresInMinutes, setExpiresInMinutes] = useState("");
  const [maxViews, setMaxViews] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCopied(false);

    if (content.length === 0) {
      setError("Please enter some text before creating a paste.");
      return;
    }

    const payload: {
      content: string;
      expiresInMinutes?: number;
      maxViews?: number;
    } = { content };

    if (expiresInMinutes !== "") {
      payload.expiresInMinutes = Number(expiresInMinutes);
    }

    if (maxViews.trim() !== "") {
      const parsedMaxViews = Number(maxViews);
      if (!Number.isInteger(parsedMaxViews) || parsedMaxViews <= 0) {
        setError("Maximum views must be a positive whole number.");
        return;
      }
      payload.maxViews = parsedMaxViews;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/pastes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create paste.");
        return;
      }

      setCreatedUrl(data.url);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!createdUrl) return;
    try {
      await navigator.clipboard.writeText(createdUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Failed to copy link to clipboard.");
    }
  }

  function handleReset() {
    setContent("");
    setExpiresInMinutes("");
    setMaxViews("");
    setCreatedUrl(null);
    setError(null);
    setCopied(false);
  }

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Pastebin Lite
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Share text instantly with a simple, secure link.
          </p>
        </header>

        {createdUrl ? (
          <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-medium text-zinc-900">
              Paste created
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Your shareable link is ready:
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                readOnly
                value={createdUrl}
                aria-label="Shareable paste URL"
                className="w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-800 focus:outline-none"
              />
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  {copied ? "Copied" : "Copy Link"}
                </button>
                <Link
                  href={createdUrl}
                  prefetch={false}
                  className="rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Open Paste
                </Link>
              </div>
            </div>

            <div className="mt-6 border-t border-zinc-100 pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
              >
                + Create another paste
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs"
          >
            <div>
              <label
                htmlFor="content"
                className="block text-sm font-medium text-zinc-700"
              >
                Paste content
              </label>
              <textarea
                id="content"
                name="content"
                rows={12}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your text, code, or notes here..."
                className="mt-2 w-full rounded-md border border-zinc-300 bg-white p-3 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expiration"
                  className="block text-sm font-medium text-zinc-700"
                >
                  Expiration
                </label>
                <select
                  id="expiration"
                  name="expiration"
                  value={expiresInMinutes}
                  onChange={(e) => setExpiresInMinutes(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none"
                >
                  {EXPIRATION_OPTIONS.map((option) => (
                    <option key={option.label} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="maxViews"
                  className="block text-sm font-medium text-zinc-700"
                >
                  Maximum views (optional)
                </label>
                <input
                  id="maxViews"
                  name="maxViews"
                  type="number"
                  min={1}
                  step={1}
                  value={maxViews}
                  onChange={(e) => setMaxViews(e.target.value)}
                  placeholder="Unlimited"
                  className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Creating..." : "Create Paste"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
