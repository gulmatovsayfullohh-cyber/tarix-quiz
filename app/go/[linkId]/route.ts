import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ linkId: string }> }
) {
  const { linkId } = await params;
  const match = /^(bamboozle|kahoot|blooket|gimkit)-(.+)$/u.exec(linkId);
  if (!match) return NextResponse.redirect(new URL("/league", request.url), 307);

  const [, platform, topicId] = match;
  if (!isDatabaseConfigured()) return NextResponse.redirect(new URL("/league", request.url), 307);

  const column = `${platform}_url`;
  const { data, error } = await supabaseAdmin
    .from("topics")
    .select(column)
    .eq("id", topicId)
    .maybeSingle();
  const url = (data as Record<string, string> | null)?.[column];
  if (error || typeof url !== "string" || !/^https?:\/\//u.test(url)) {
    return NextResponse.redirect(new URL("/league", request.url), 307);
  }

  await supabaseAdmin.rpc("increment_external_link_click", { p_link_id: linkId });
  return NextResponse.redirect(url, 307);
}
