import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AccessDeniedClient from "@/components/admin/AccessDeniedClient";
import AdminDashboardLoader from "@/components/admin/AdminDashboardLoader";
import { isAdminServer } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const isAdmin = await isAdminServer();

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1 flex items-center justify-center">
        {isAdmin ? <AdminDashboardLoader /> : <AccessDeniedClient />}
      </main>
      <Footer />
    </div>
  );
}
