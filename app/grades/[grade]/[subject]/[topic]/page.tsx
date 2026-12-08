import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicCountClient from "@/components/TopicCountClient";

export const revalidate = 60;

export default async function TopicStartPage({
  params,
}: {
  params: Promise<{ grade: string; subject: string; topic: string }>;
}) {
  const { grade: rawGrade, subject: rawSubject, topic: rawTopic } = await params;
  const grade = Number(rawGrade) || 8;
  const subject = decodeURIComponent(rawSubject);
  const topic = decodeURIComponent(rawTopic);

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <TopicCountClient grade={grade} subject={subject} topic={topic} />
      </main>
      <Footer />
    </div>
  );
}
