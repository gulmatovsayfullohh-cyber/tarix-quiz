import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LandingClient from "@/components/LandingClient";

export const revalidate = 60;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="flex-1">
        <LandingClient />
      </main>
      <Footer />
    </div>
  );
}
