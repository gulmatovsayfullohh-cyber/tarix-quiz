import { redirect } from "next/navigation";

export default async function LegacyMavzuPage({
  params,
}: {
  params: Promise<{ fan: string; mavzu: string }>;
}) {
  const { fan, mavzu } = await params;
  redirect(`/grades/8/${fan}/${mavzu}`);
}
