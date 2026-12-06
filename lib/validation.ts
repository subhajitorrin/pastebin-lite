import { z } from "zod";

export const createPasteSchema = z.object({
  content: z
    .string({ error: "Content is required" })
    .min(1, "Content must not be empty"),
  expiresInMinutes: z
    .number({ error: "expiresInMinutes must be a number" })
    .int("expiresInMinutes must be an integer")
    .positive("expiresInMinutes must be a positive integer")
    .optional(),
  maxViews: z
    .number({ error: "maxViews must be a number" })
    .int("maxViews must be an integer")
    .positive("maxViews must be a positive integer")
    .optional(),
});

export const pasteIdSchema = z
  .string()
  .min(1, "Invalid paste ID")
  .max(21, "Invalid paste ID")
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid paste ID");

export type CreatePasteInput = z.infer<typeof createPasteSchema>;
