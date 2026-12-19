import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import UsersClient from "@/components/admin/UsersClient";
import { isAdminServer } from "@/lib/auth";

export default async function UsersPage() {
  if (!(await isAdminServer())) redirect("/admin");
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1"><UsersClient /></main>
      <Footer />
    </div>
  );
}
