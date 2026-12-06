import Link from "next/link";

export default function PasteNotFound() {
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

        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center shadow-xs">
          <h1 className="text-base font-medium text-zinc-900">
            Paste Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            This paste does not exist, has expired, or has reached its maximum
            view limit.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Create New Paste
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
