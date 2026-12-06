# Pastebin Lite

A clean, production-ready Pastebin-like web application built with Next.js App Router, TypeScript, Tailwind CSS, and PostgreSQL (via Prisma ORM).

## Technology Stack

- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **UI**: React, Tailwind CSS
- **Database**: PostgreSQL
- **ORM / Querying**: Prisma ORM (`@prisma/client` + `@prisma/adapter-pg`)
- **Validation**: Zod
- **ID Generation**: `nanoid`
- **Package Manager / Test Runner**: Bun

## Local Setup

1. Install dependencies:

```bash
bun install
```

2. Configure environment variables by copying `.env.example` to `.env`:

```bash
cp .env.example .env
```

3. Set `DATABASE_URL` in `.env` to your PostgreSQL connection string:

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"
```

## Database Initialization

You can initialize the `pastes` table using either Prisma or the included SQL script:

### Option A: Prisma

```bash
bunx prisma db push
```

### Option B: SQL Script

Run `db/init.sql` against your PostgreSQL database:

```bash
psql "$DATABASE_URL" -f db/init.sql
```

## Commands

- **Development**:

```bash
bun run dev
```

- **Build**:

```bash
bun run build
```

- **Start (Production)**:

```bash
bun run start
```

- **Tests**:

```bash
bun test
```

> Note: Database-backed integration tests in `tests/pastes.test.ts` run automatically when `DATABASE_URL` is set. Validation tests always run.

- **Lint & Typecheck**:

```bash
bun run lint
./node_modules/.bin/tsc --noEmit
```

## API Documentation

### `POST /api/pastes`

Creates a new paste.

**Request Body (JSON):**

```json
{
  "content": "Example text",
  "expiresInMinutes": 60,
  "maxViews": 5
}
```

- `content` (string, required): Non-empty plain text. Preserved as-is without trimming.
- `expiresInMinutes` (number, optional): Positive integer.
- `maxViews` (number, optional): Positive integer.

**Success Response (`201 Created`):**

```json
{
  "id": "abc123xyz",
  "url": "https://example.com/p/abc123xyz"
}
```

**Error Response (`400 Bad Request` / `500 Internal Server Error`):**

```json
{
  "error": "Content must not be empty"
}
```

### `GET /api/pastes/[id]`

Retrieves a paste and atomically increments `view_count` by 1.

**Success Response (`200 OK`):**

```json
{
  "id": "abc123xyz",
  "content": "Example text",
  "createdAt": "2026-12-06T10:00:00.000Z",
  "expiresAt": null,
  "maxViews": 5,
  "viewCount": 1
}
```

**Error Responses:**

- `400 Bad Request`: Invalid paste ID format.
- `404 Not Found`: Paste does not exist.
- `410 Gone`: Paste has expired or reached its maximum view limit.

## Deployment (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in Vercel.
3. Add the `DATABASE_URL` environment variable in Vercel Project Settings.
4. Ensure your PostgreSQL database has the `pastes` table initialized (`prisma db push` or `db/init.sql`).
5. Deploy.
