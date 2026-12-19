import { z } from "zod";

const normalizedAnswer = (value: string) =>
  value.normalize("NFC").trim().toLocaleLowerCase().replace(/\s+/g, " ");

export const AdminQuestionSchema = z.object({
  fan: z.string().trim().min(1).max(100),
  mavzu: z.string().trim().min(1).max(160),
  savol: z.string().trim().min(10).max(2000),
  variantlar: z.array(z.string().trim().min(1).max(300)).length(4).superRefine(
    (answers, context) => {
      if (new Set(answers.map(normalizedAnswer)).size !== answers.length) {
        context.addIssue({
          code: "custom",
          message: "Answers must be different.",
        });
      }
    },
  ),
  javob: z.number().int().min(0).max(3),
  izoh: z.string().trim().max(500),
  sinf: z.number().int().min(5).max(11),
  language: z.enum(["uz", "ru", "en"]),
  status: z.enum(["draft", "published"]),
  idempotencyKey: z.uuid(),
});

export type AdminQuestionInput = z.infer<typeof AdminQuestionSchema>;
