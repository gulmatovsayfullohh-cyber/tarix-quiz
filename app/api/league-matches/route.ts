import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";

const MatchSchema = z.object({
  mode: z.enum(["ruchnoy", "free_site", "bamboozle", "kahoot", "blooket", "gimkit"]),
  grade: z.number().int().min(5).max(11).default(8),
  subject: z.string().max(120).default(""),
  topic: z.string().max(200).default(""),
  team_a_name: z.string().max(60).default("Team A"),
  team_b_name: z.string().max(60).default("Team B"),
  team_a_score: z.number().int().min(-500).max(500).default(0),
  team_b_score: z.number().int().min(-500).max(500).default(0),
  winner: z.string().max(80).default(""),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = MatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid match payload" }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: true, stored: false });
  }
  const { error } = await supabaseAdmin.from("league_matches").insert([parsed.data]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, stored: true });
}
