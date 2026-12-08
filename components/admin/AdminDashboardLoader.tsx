"use client";

import dynamic from "next/dynamic";

const AdminDashboard = dynamic(() => import("./AdminDashboard"), {
  ssr: false,
  loading: () => (
    <div className="site-container max-w-5xl py-16 text-center font-extrabold">
      Loading Admin Panel...
    </div>
  ),
});

export default function AdminDashboardLoader() {
  return <AdminDashboard />;
}
