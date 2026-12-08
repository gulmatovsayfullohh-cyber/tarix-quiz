import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SubjectsClient from "@/components/SubjectsClient";
import { COMBINED_SUBJECT, GRADES, isSingleSubjectGrade } from "@/lib/curriculum";

export const revalidate = 60;

export default async function GradeSubjectsPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade: rawGrade } = await params;
  const grade = Number(rawGrade);

  if (!GRADES.includes(grade as (typeof GRADES)[number])) {
    redirect("/grades");
  }

  if (isSingleSubjectGrade(grade)) {
    redirect(`/grades/${grade}/${encodeURIComponent(COMBINED_SUBJECT)}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <SubjectsClient grade={grade} />
      </main>
      <Footer />
    </div>
  );
}
