import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicsClient from "@/components/TopicsClient";
import { getTopicsFromDb } from "@/lib/db";

export const revalidate = 60;

export default async function SubjectTopicsPage({
  params,
}: {
  params: Promise<{ grade: string; subject: string }>;
}) {
  const { grade: rawGrade, subject: rawSubject } = await params;
  const grade = Number(rawGrade) || 8;
  const subject = decodeURIComponent(rawSubject);
  const topics = await getTopicsFromDb({ grade, subject });

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <TopicsClient grade={grade} subject={subject} topics={topics} />
      </main>
      <Footer />
    </div>
  );
}
