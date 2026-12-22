import { redirect } from "next/navigation";
import { isAdminServer } from "@/lib/auth";

export default async function BulkImportPage() {
  if (!(await isAdminServer())) redirect("/admin");
  redirect("/admin");
}
