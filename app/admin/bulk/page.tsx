import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BulkImportClient from "@/components/admin/BulkImportClient";
import { isAdminServer } from "@/lib/auth";

export default async function BulkImportPage() {
  if (!(await isAdminServer())) redirect("/admin");
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1"><BulkImportClient /></main>
      <Footer />
    </div>
  );
}
