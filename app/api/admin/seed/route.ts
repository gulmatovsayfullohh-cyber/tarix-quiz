import { NextRequest, NextResponse } from "next/server";
import { isAdminServer } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  return NextResponse.json(
    { error: "Question imports are disabled. Manage topic links instead." },
    { status: 403 }
  );
}
