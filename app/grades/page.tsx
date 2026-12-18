import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GradesClient from "@/components/GradesClient";

export const revalidate = 60;

export default function GradesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <GradesClient />
      </main>
      <Footer />
    </div>
  );
}
