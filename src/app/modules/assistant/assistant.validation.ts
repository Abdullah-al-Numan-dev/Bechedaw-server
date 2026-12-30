import { z } from "zod";

export const chatSchema = z.strictObject({
  messages: z
    .array(z.strictObject({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(10)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message must be from the user"),
});

export type ChatInput = z.infer<typeof chatSchema>;