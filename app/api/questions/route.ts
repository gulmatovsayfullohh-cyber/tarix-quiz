import { NextRequest, NextResponse } from "next/server";
import { getPublicQuestionsByTopic } from "@/lib/db";
import { unstable_cache } from "next/cache";

const getCachedPublicQuestions = unstable_cache(
  async (grade: number, subject: string, topic: string, page: number, limit: number) =>
    getPublicQuestionsByTopic({ grade, subject, topic, page, limit }),
  ["public-topic-questions"],
  { tags: ["public-questions"], revalidate: 60 }
);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const grade = Number(searchParams.get("grade") || 8);
  const subject = (searchParams.get("subject") || "").trim();
  const topic = (searchParams.get("topic") || "").trim();
  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 50);

  if (!Number.isInteger(grade) || grade < 5 || grade > 11) {
    return NextResponse.json({ error: "Invalid grade" }, { status: 400 });
  }
  if (!subject || !topic) {
    return NextResponse.json(
      { error: "subject and topic query params are required" },
      { status: 400 }
    );
  }

  const result = await getCachedPublicQuestions(
    grade,
    subject,
    topic,
    page,
    limit
  );

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
