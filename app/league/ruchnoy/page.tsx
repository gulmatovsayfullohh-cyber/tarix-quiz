"use client";

import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const RuchnoyClient = dynamic(
  () => import("@/components/league/RuchnoyClient"),
  {
    ssr: false,
    loading: () => (
      <div className="site-container max-w-6xl py-8" aria-label="Loading Ruchnoy">
        <div className="h-12 w-64 rounded-xl border-2 border-(--line) skeleton" />
        <div className="mt-5 h-80 rounded-2xl border-2 border-(--line) skeleton" />
      </div>
    ),
  }
);

export default function RuchnoyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <RuchnoyClient />
      </main>
      <Footer />
    </div>
  );
}
