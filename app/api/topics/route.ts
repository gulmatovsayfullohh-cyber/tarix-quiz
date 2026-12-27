import { NextRequest, NextResponse } from "next/server";
import { getTopicsFromDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const gradeParam = searchParams.get("grade");
  const subject = searchParams.get("subject") || undefined;
  const grade = gradeParam ? Number(gradeParam) : undefined;

  if (gradeParam && (!Number.isInteger(grade) || grade! < 5 || grade! > 11)) {
    return NextResponse.json({ error: "Invalid grade" }, { status: 400 });
  }

  const topics = await getTopicsFromDb({ grade, subject });
  return NextResponse.json(topics, {
    headers: {
      "Cache-Control": "public, max-age=10, s-maxage=10, stale-while-revalidate=30",
    },
  });
}
