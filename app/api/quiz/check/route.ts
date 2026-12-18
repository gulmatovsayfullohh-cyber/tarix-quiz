import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyAnswerOnServer } from "@/lib/db";

const CheckSchema = z.object({
  questionId: z.string().min(1),
  selectedOriginalIndex: z.number().int().min(0).max(3),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const result = await verifyAnswerOnServer(
    parsed.data.questionId,
    parsed.data.selectedOriginalIndex
  );

  if (!result) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  return NextResponse.json(result);
}
