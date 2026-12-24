import type { CSSProperties } from "react";
import { profile } from "@/data/profile";
import {
  internships,
  researchProjects,
  type Project,
} from "@/data/projects";
import {
  Container,
  IndexNo,
  RAIL,
  RAIL_GRID,
  RailDot,
  Section,
} from "@/components/ui";
import { ProjectRowBody, TechChip } from "@/components/parts";

/* ------------------------------------------------------------------ About
   学歴・資格・使える技術。ヒーローの続きとして作品の前に置く（自己紹介の一部なので
   章番号は持たない）。所属や修了予定はヒーローの仕様表と年表で出しているので、
   ここには見出し・リード文を置かない。
   ------------------------------------------------------------------ */
export function AboutDetails() {
  return (
    <Container className="border-t border-border py-10 sm:py-14">
      <div className="divide-y divide-border">
        {/* 学歴（縦線＋● の年表。古い順に上から並べる） */}
        <div
          data-reveal
          className={`grid gap-3 py-6 ${RAIL_GRID} md:py-7`}
        >
          <p className="text-micro font-medium text-faint md:pt-1">
            学歴
          </p>
          <ol className="border-l border-border pl-6">
            {profile.education.map((e) => (
              <li key={e.title} className="relative pb-7 last:pb-0">
                <span className="absolute -left-[28px] top-[7px] h-[7px] w-[7px] rounded-full bg-border-strong" />
                <p className="text-micro text-faint">
                  {e.range}
                </p>
                <p className="mt-1 text-small font-medium text-fg sm:text-small-sm">
                  {e.title}
                </p>
                {e.note && (
                  <p className="mt-1 text-micro text-muted sm:text-small">
                    {e.note}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>

        {/* 資格 */}
        <div
          data-reveal
          className={`grid gap-3 py-6 ${RAIL_GRID} md:py-7`}
        >
          <p className="text-micro font-medium text-faint md:pt-1">
            資格・スコア
          </p>
          <ul className="space-y-2.5">
            {profile.certifications.map((c) => (
              <li
                key={c.title}
                className="flex gap-2.5 text-small sm:text-small-sm"
              >
                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-border-strong" />
                <span className="text-fg">
                  {c.title}
                  {c.note && (
                    <span className="ml-2 text-micro text-faint">{c.note}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* 使える技術（分類ごとにチップを並べる） */}
        <div
          data-reveal
          className={`grid gap-3 py-6 ${RAIL_GRID} md:py-7`}
        >
          <p className="text-micro font-medium text-faint md:pt-1">
            使える技術
          </p>
          <div className="space-y-5">
            {/* 狭い画面ではチップをやめて 1 分類 1 段落の文字にする。チップのままだと
                390px で約 930px（2 画面ぶん）を取り、作品の一覧が遠くなる */}
            {profile.skills.map((group) => (
              <div key={group.category}>
                <p className="text-micro text-faint">{group.category}</p>
                <p className="mt-1 text-small text-muted md:hidden">
                  {group.items.join("、")}
                </p>
                <div className="mt-1.5 hidden flex-wrap gap-1.5 md:flex">
                  {group.items.map((item) => (
                    <TechChip key={item} label={item} />
                  ))}
                </div>
              </div>
            ))}
            <p className="text-micro text-faint">
              作品・研究で実際に使ったものだけを挙げています。
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}

/* ------------------------------------------------- 研究・インターン共通の行 */
function WideRow({
  project,
  no,
  badge,
  cta,
}: {
  project: Project;
  no: string;
  badge: string;
  cta: string;
}) {
  return (
    <article
      id={`work-${project.slug}`}
      data-reveal
      style={
        project.accent
          ? ({ "--work-accent": project.accent } as CSSProperties)
          : undefined
      }
      className="group scroll-mt-20 border-t border-border py-8 sm:py-10"
    >
      <div className={`grid gap-4 ${RAIL_GRID}`}>
        <div className={`${RAIL} md:pt-1`}>
          <span className="relative inline-block">
            <RailDot />
            <IndexNo className="row-no">{no}</IndexNo>
          </span>
        </div>

        <ProjectRowBody
          project={project}
          badge={
            <span
              className="inline-flex w-fit border border-border px-2.5 py-0.5 text-micro text-muted"
            >
              {badge}
            </span>
          }
          cta={cta}
        />
      </div>
    </article>
  );
}

/* --------------------------------------------------------------- Research */
export function ResearchSection() {
  return (
    <Section
      id="research"
      index="02"
      title="研究"
      lead="提案する手法だけでなく、それを公平に比較するための実験基盤から自分で作っています。"
    >
      <div>
        {researchProjects.map((p, i) => (
          <WideRow
            key={p.slug}
            project={p}
            no={`R.${String(i + 1).padStart(2, "0")}`}
            badge="研究"
            cta="研究の詳細を見る"
          />
        ))}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------- Internship */
export function InternshipSection() {
  return (
    <Section
      id="internship"
      index="03"
      title="インターンシップ"
      lead="個人開発と違い、同じコードベースを他の人と一緒に開発した記録です。"
    >
      <div>
        {internships.map((p, i) => (
          <WideRow
            key={p.slug}
            project={p}
            no={`I.${String(i + 1).padStart(2, "0")}`}
            badge="チーム開発"
            cta="担当した内容を見る"
          />
        ))}
      </div>
    </Section>
  );
}
