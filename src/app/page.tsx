import { Hero } from "@/components/Hero";
import { PageTransition } from "@/components/PageTransition";
import { WorksSection } from "@/components/WorksSection";
import {
  AboutDetails,
  InternshipSection,
  ResearchSection,
} from "@/components/sections";

export default function Home() {
  return (
    <PageTransition>
      {/* 自己紹介（氏名・所属・学歴・資格・技術）を先に置き、そのあと作品・研究・インターン */}
      <section id="about" className="scroll-mt-20">
        <Hero />
        <AboutDetails />
      </section>

      <WorksSection />
      <ResearchSection />
      <InternshipSection />
    </PageTransition>
  );
}
