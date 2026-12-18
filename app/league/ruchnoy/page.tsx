"use client";

import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const RuchnoyClient = dynamic(
  () => import("@/components/league/RuchnoyClient"),
  {
    ssr: false,
    loading: () => (
      <div className="site-container max-w-4xl py-16 text-center font-extrabold">
        Loading...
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
