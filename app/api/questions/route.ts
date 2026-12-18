import { NextRequest, NextResponse } from "next/server";
import { getPublicQuestionsByTopic } from "@/lib/db";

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

  const result = await getPublicQuestionsByTopic({
    grade,
    subject,
    topic,
    page,
    limit,
  });

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
