import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";

const RuchnoyLeague = dynamic(() => import("@/components/RuchnoyLeague"), {
  loading: () => (
    <div className="mx-auto max-w-5xl p-6">
      <div className="h-14 rounded-2xl border-2 border-(--line) bg-(--rhombus) skeleton" />
      <div className="mt-5 h-80 rounded-2xl border-2 border-(--line) bg-(--rhombus) skeleton" />
    </div>
  ),
});

export default function LeaguePage() {
  return (
    <div className="min-h-screen bg-(--bg)">
      <Navbar />
      <RuchnoyLeague />
    </div>
  );
}
