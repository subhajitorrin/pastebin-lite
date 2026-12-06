import { z } from "zod";

export const createPasteSchema = z.object({
  content: z
    .string({ error: "Content is required" })
    .min(1, "Content must not be empty"),
  ttl_seconds: z
    .number({ error: "ttl_seconds must be a number" })
    .int("ttl_seconds must be an integer")
    .min(1, "ttl_seconds must be at least 1")
    .optional(),
  max_views: z
    .number({ error: "max_views must be a number" })
    .int("max_views must be an integer")
    .min(1, "max_views must be at least 1")
    .optional(),
  // Optional camelCase aliases for backward compatibility
  expiresInMinutes: z
    .number({ error: "expiresInMinutes must be a number" })
    .int("expiresInMinutes must be an integer")
    .min(1, "expiresInMinutes must be at least 1")
    .optional(),
  maxViews: z
    .number({ error: "maxViews must be a number" })
    .int("maxViews must be an integer")
    .min(1, "maxViews must be at least 1")
    .optional(),
});

export const pasteIdSchema = z
  .string()
  .min(1, "Invalid paste ID")
  .max(21, "Invalid paste ID")
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid paste ID");

export type CreatePasteInput = z.infer<typeof createPasteSchema>;
