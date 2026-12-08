import { redirect } from "next/navigation";

export default async function LegacyFanPage({
  params,
}: {
  params: Promise<{ fan: string }>;
}) {
  const { fan } = await params;
  redirect(`/grades/8/${fan}`);
}
