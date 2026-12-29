import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  DIAGRAM_KINDS,
  DIAGRAM_NOTE,
  getProject,
  linkMeta,
  projects,
  teamLabel,
  teamLead,
  type Part,
  type Project,
  type Section as SectionData,
} from "@/data/projects";
import { isPortrait } from "@/data/imageSizes";
import { updatedAt } from "@/data/updatedAt";
import { asset } from "@/lib/asset";
import { Clip } from "@/components/Clip";
import {
  Container,
  IndexNo,
  Label,
  Plate,
  RichText,
  btnGhost,
  btnPrimary,
} from "@/components/ui";
import { CategoryBadge, Figure, Shot, TechChips } from "@/components/parts";
import { Diagram, isWideDiagram } from "@/components/Diagram";
import { PageTransition, SharedWork } from "@/components/PageTransition";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
  };
}

/** 広い画面での本文の組み: 左段に見出し、右に本文 */
const SECTION_GRID = "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-12";

/** 本文の 1 節の器。番号と見出しを左段に、中身を右に置く */
function SectionShell({
  no,
  heading,
  children,
}: {
  no: string;
  heading: string;
  children: ReactNode;
}) {
  return (
    <section
      data-reveal
      className={`scroll-mt-20 border-t border-border py-8 first:border-t-0 first:pt-0 sm:py-12 ${SECTION_GRID}`}
    >
      {/* 広い画面では見出しを左段に出す。本文の 1 行が伸びすぎず、右側も余らない */}
      <div className="flex items-baseline gap-3 lg:block lg:gap-0">
        <IndexNo>§{no}</IndexNo>
        <h2 className="text-h2 font-semibold sm:text-h2-sm lg:mt-2">
          {heading}
        </h2>
      </div>
      <div className="lg:[&>*:first-child]:mt-0">{children}</div>
    </section>
  );
}

/** 開発体制: 人数と、自分が受け持った役割 */
function TeamBlock({ project, no }: { project: Project; no: string }) {
  const { team } = project;
  return (
    <SectionShell
      no={no}
      heading={project.kind === "research" ? "研究体制" : "開発体制"}
    >
      <p className="mt-4 text-body text-fg sm:mt-5 sm:text-body-sm">
        {teamLead(project)}
      </p>
      {team.note && (
        <p className="mt-3 text-body text-muted sm:text-body-sm">
          <RichText>{team.note}</RichText>
        </p>
      )}
      <dl className="mt-6 divide-y divide-border border-t border-border">
        {team.roles.map((r) => (
          <div
            key={r.name}
            className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5"
          >
            <dt className="text-small font-medium text-fg sm:text-small-sm">
              {r.name}
            </dt>
            <dd className="text-small text-muted sm:text-small-sm">
              <RichText>{r.detail}</RichText>
            </dd>
          </div>
        ))}
      </dl>
    </SectionShell>
  );
}

/** 凡例の色見本。Tailwind は書かれたクラス名しか出力しないので、組み立てずに全部書く */
const SWATCH: Record<(typeof DIAGRAM_KINDS)[number]["kind"], string> = {
  ui: "border-kind-ui bg-kind-ui/25",
  app: "border-kind-app bg-kind-app/25",
  data: "border-kind-data bg-kind-data/25",
  dev: "border-kind-dev bg-kind-dev/25",
  ext: "border-kind-ext bg-kind-ext/25",
};

/** 構成図と凡例。広い画面では 2 枚を横に並べる（1 枚は幅 360 で描いてあり、拡大すると字が大きすぎる） */
function DiagramFigures({ project }: { project: Project }) {
  const diagrams = project.diagrams ?? [];
  return (
    <>
      <div
        className={`mt-5 grid gap-10 sm:mt-6 ${
          diagrams.length > 1 ? "md:grid-cols-2 md:gap-6" : isWideDiagram(diagrams[0].src) ? "" : "lg:max-w-[440px]"
        }`}
      >
        {diagrams.map((d) => (
          <Diagram key={d.src} diagram={d} />
        ))}
      </div>
      {/* 読み方は図のあと。先に置くと、要点より先に凡例を読ませることになる */}
      <div className="mt-6 text-micro text-faint sm:text-small">
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="段の色">
          {DIAGRAM_KINDS.map((k) => (
            <li key={k.kind} className="flex items-center gap-1.5">
              <span aria-hidden className={`inline-block size-2.5 border ${SWATCH[k.kind]}`} />
              {k.label}
            </li>
          ))}
        </ul>
        <p className="mt-2">{DIAGRAM_NOTE}</p>
      </div>
    </>
  );
}

/** 構成の節（parts を持たない作品だけ。parts を持つ作品は、中の節が diagrams: true で図を置く） */
function DiagramsBlock({ project, no }: { project: Project; no: string }) {
  return (
    <SectionShell no={no} heading="構成">
      <DiagramFigures project={project} />
    </SectionShell>
  );
}

/** 概要: 作品の要点。本文の書き出し・見どころ・注記をこの 1 節にまとめる */
function OverviewBlock({ project, no }: { project: Project; no: string }) {
  return (
    <SectionShell no={no} heading="概要">
      <p className="mt-4 text-body text-fg sm:mt-5 sm:text-body-sm">
        <RichText>{project.summary}</RichText>
      </p>
      {project.highlights.length > 0 && (
        <ul className="mt-5 space-y-3">
          {project.highlights.map((h) => (
            <li
              key={h}
              className="flex gap-2 text-small text-muted sm:text-small-sm"
            >
              <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[color:var(--work-accent)]" />
              <span>
                <RichText>{h}</RichText>
              </span>
            </li>
          ))}
        </ul>
      )}
      {project.note && (
        <p className="mt-6 border-l-2 border-border-strong pl-4 text-micro text-faint sm:text-small">
          <RichText>{project.note}</RichText>
        </p>
      )}
    </SectionShell>
  );
}

/** 生成 AI の活用。どの作品でも最後の節に置く */
function AiBlock({ items, no }: { items: string[]; no: string }) {
  return (
    <SectionShell no={no} heading="生成 AI の活用">
      <p className="mt-4 text-body text-muted sm:mt-5 sm:text-body-sm">
        {"AI コーディングエージェントの Claude Code を併用して開発しました。利用範囲と運用方針は次のとおりです。"}
      </p>
      <ul className="mt-5 space-y-3">
        {items.map((a) => (
          <li
            key={a}
            className="flex gap-2 text-small text-muted sm:text-small-sm"
          >
            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[color:var(--work-accent)]" />
            <span>
              <RichText>{a}</RichText>
            </span>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/**
 * 節の並びは全作品で同じ（docs/design.md「余白・最大幅・レスポンシブ」）:
 * 概要 → 開発体制 → 構成 → 作品ごとの節 → 生成 AI。無いものは飛ばして番号を詰める。
 * parts を持つ作品は 概要 → 開発体制 → プロジェクト紹介 → 工夫 → 生成 AI で、構成は紹介の中に入る
 */
function sectionsOf(project: Project): ((no: string) => ReactNode)[] {
  const blocks: ((no: string) => ReactNode)[] = [
    (no) => <OverviewBlock key="overview" project={project} no={no} />,
    (no) => <TeamBlock key="team" project={project} no={no} />,
  ];
  if (project.parts?.length) {
    for (const part of project.parts) {
      blocks.push((no) => (
        <PartBlock key={part.heading} part={part} project={project} no={no} />
      ));
    }
  } else {
    if (project.diagrams?.length) {
      blocks.push((no) => <DiagramsBlock key="diagrams" project={project} no={no} />);
    }
    for (const s of project.sections ?? []) {
      blocks.push((no) => (
        <SectionBlock key={s.heading} section={s} project={project} no={no} />
      ));
    }
  }
  if (project.aiUsage?.length) {
    const items = project.aiUsage;
    blocks.push((no) => <AiBlock key="ai" items={items} no={no} />);
  }
  return blocks;
}

/** 作品ごとの 1 節（番号つき） */
function SectionBlock({
  section,
  project,
  no,
}: {
  section: SectionData;
  project: Project;
  no: string;
}) {
  return (
    <SectionShell no={no} heading={section.heading}>
      <SectionContent section={section} project={project} />
    </SectionShell>
  );
}

/**
 * 「プロジェクト紹介」「工夫」のような大きな区切り。番号は区切りに 1 つだけ付け、
 * 中の節は小見出し（h3）にする。小見出しは罫線で区切り、番号を付けない
 */
function PartBlock({
  part,
  project,
  no,
}: {
  part: Part;
  project: Project;
  no: string;
}) {
  return (
    <SectionShell no={no} heading={part.heading}>
      {part.body?.map((p) => (
        <p key={p} className="mt-4 text-body text-fg sm:mt-5 sm:text-body-sm">
          <RichText>{p}</RichText>
        </p>
      ))}
      {part.sections.map((s, i) => (
        <div
          key={s.heading}
          className={
            i === 0 && !part.body?.length
              ? "mt-4 sm:mt-5 [&>h3+*]:mt-3"
              : "mt-8 border-t border-border pt-6 sm:mt-12 sm:pt-8 [&>h3+*]:mt-3"
          }
        >
          <h3 className="text-body font-semibold text-fg sm:text-body-sm">
            {s.heading}
          </h3>
          <SectionContent section={s} project={project} />
        </div>
      ))}
    </SectionShell>
  );
}

/** 節の中身（本文・図・動画・画面・箇条書き・表）。番号つきの節と小見出しの節で共通 */
function SectionContent({
  section,
  project,
}: {
  section: SectionData;
  project: Project;
}) {
  const hasMedia = section.bullets?.some((b) => b.media) ?? false;
  const textTable = section.table?.text ?? false;

  return (
    <>
      {section.body?.map((p) => (
        <p
          key={p}
          className="mt-4 text-body text-muted sm:mt-5 sm:text-body-sm"
        >
          <RichText>{p}</RichText>
        </p>
      ))}

      {section.diagrams && project.diagrams?.length ? (
        <div className="mt-6">
          <DiagramFigures project={project} />
        </div>
      ) : null}

      {/* 解説動画は操作つきで置く（音声つき・長尺なので自動再生しない） */}
      {section.video && (
        <video
          controls
          preload="none"
          poster={asset(section.video.poster)}
          aria-label={section.video.alt}
          className="mt-6 w-full border border-border bg-black"
        >
          <source src={asset(section.video.src)} type="video/mp4" />
        </video>
      )}

      {/* スクリーンショット: 本文が説明している画面を、本文（と解説動画）の後に並べる */}
      {section.shots?.length ? (
        <div
          className={
            isPortrait(section.shots[0].src)
              ? "mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5"
              : "mt-6 grid gap-6 sm:grid-cols-2"
          }
        >
          {section.shots.map((s) => (
            <Shot key={s.src} {...s} />
          ))}
        </div>
      ) : null}

      {/* 図版つきの箇条書き: 図と説明を左右交互に並べる */}
      {section.bullets && hasMedia && (
        <ul className="mt-6 space-y-8 sm:space-y-10">
          {section.bullets.map((b, i) => (
            <li
              key={b.text}
              className={
                b.media
                  ? // 図を右に置く行は列の幅も入れ替え、図の大きさを全行でそろえる
                    `grid gap-4 sm:items-center sm:gap-6 ${
                      i % 2 === 1
                        ? "sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]"
                        : "sm:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]"
                    }`
                  : undefined
              }
            >
              {b.media && (
                <figure
                  className={[
                    i % 2 === 1 ? "sm:order-2" : "",
                    b.media.portrait ? "mx-auto w-[min(100%,260px)]" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <Clip
                    poster={b.media.poster}
                    video={b.media.video}
                    alt={b.media.alt}
                    shape={b.media.portrait ? "device" : "flat"}
                    sizes={b.media.portrait ? "260px" : "(max-width: 640px) 100vw, 460px"}
                    className={
                      b.media.portrait ? "aspect-[390/844] w-full" : "aspect-[16/10] w-full"
                    }
                  />
                </figure>
              )}
              <div className={b.media && i % 2 === 1 ? "sm:order-1" : undefined}>
                {b.title && (
                  <p className="text-small font-medium text-fg sm:text-small-sm">
                    {b.title}
                  </p>
                )}
                <p
                  className={`text-small text-muted sm:text-small-sm ${
                    b.title ? "mt-2" : ""
                  }`}
                >
                  <RichText>{b.text}</RichText>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 左端に縦線を通し、項目ごとに ● を置く（線はリスト全体で連続させる） */}
      {section.bullets && !hasMedia && (
        <ul className="mt-6 border-l border-border pl-6">
          {section.bullets.map((b) => (
            <li key={b.text} className="relative pb-6 last:pb-0">
              <span className="absolute -left-[28px] top-[7px] h-[7px] w-[7px] rounded-full bg-[color:var(--work-accent)]" />
              {b.title && (
                <p className="text-small font-medium text-fg sm:text-small-sm">
                  {b.title}
                </p>
              )}
              <p
                className={`text-small text-muted sm:text-small-sm ${
                  b.title ? "mt-1.5" : ""
                }`}
              >
                <RichText>{b.text}</RichText>
              </p>
            </li>
          ))}
        </ul>
      )}

      {section.table && (
        <div className="mt-6">
          {/* 狭い画面では表が画面幅に収まらない。-mx-5 で端まで届くので、
              影が無いと「表はここで終わり」に見えて右の列が読まれない */}
          <div className="relative">
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table
                className={`w-full border-collapse text-small sm:text-small-sm ${
                  textTable ? "min-w-[600px]" : "min-w-[420px]"
                }`}
              >
                <thead>
                  <tr className="border-b border-border-strong">
                    {section.table.headers.map((h, i) => (
                      <th
                        key={h}
                        className={`px-3 py-2 text-micro font-medium whitespace-nowrap text-faint ${
                          i === 0 || textTable ? "text-left" : "text-right"
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map((row, ri) => (
                    <tr
                      key={row[0]}
                      className={`border-b border-border ${
                        ri === 0 && !textTable ? "bg-surface font-medium text-fg" : "text-muted"
                      }`}
                    >
                      {row.map((cell, i) => (
                        <td
                          key={`${row[0]}-${i}`}
                          className={`px-3 py-2 ${
                            textTable
                              ? `text-left align-top ${i === 0 ? "w-36 font-medium text-fg" : ""}`
                              : i === 0
                                ? "text-left whitespace-nowrap"
                                : "tnum text-right whitespace-nowrap"
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute top-0 right-0 bottom-0 w-16 bg-gradient-to-l from-bg to-transparent sm:hidden"
            />
          </div>
          {section.table.caption && (
            <p className="mt-3 text-micro text-faint">{section.table.caption}</p>
          )}
        </div>
      )}

      {section.figure && <Figure {...section.figure} />}
    </>
  );
}

/** "2026-09-07" → "2026年9月7日"。`period` と同じ書き方にそろえる */
function jpDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const blocks = sectionsOf(project);
  const hasMain = Boolean(project.media || project.cover);

  return (
    <PageTransition>
      <article
        style={
          project.accent
            ? ({ "--work-accent": project.accent } as CSSProperties)
            : undefined
        }
        // 背景の流体（FluidBackground.tsx）が、移ってきたときに流し込む色
        data-page-accent={project.accent}
        className="pb-20"
      >
        {/* ------------------------------------------------ ヘッダ */}
        <header className="relative border-b border-border">
          <Container className="relative py-8 sm:py-12">
            <Link
              href={`/#work-${project.slug}`}
              transitionTypes={["nav-back"]}
              className="press hit-area inline-block text-small text-faint underline decoration-border-strong underline-offset-4 transition-colors hover:text-fg"
            >
              ← 一覧に戻る
            </Link>

            <div className="mt-6">
              <CategoryBadge category={project.category} />
            </div>

            <SharedWork slug={project.slug} part="title">
              <h1 className="mt-4 w-fit text-display font-semibold sm:text-display-sm">
                {project.title}
              </h1>
            </SharedWork>
            {/* 作品の色はここに 1 本だけ出す（docs/design.md「作品の色」） */}
            <div
              aria-hidden
              className="mt-4 h-0.5 w-16 bg-[color:var(--work-accent)]"
            />
            <p className="mt-3 text-body text-muted sm:text-body-sm">
              {project.subtitle}
            </p>

            {project.links.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-3">
                {project.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className={linkMeta[l.kind].primary ? btnPrimary : btnGhost}
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            )}

          </Container>
        </header>

        {/* ------------------------------------------------ 本文（左右の余白は全ブロック共通） */}
        <Container className="pt-8 sm:pt-12">
          {/* 節の前に置くのは主図版と仕様表だけ。広い画面では横に並べる
              （縦に積むと導入だけで 1 画面使う） */}
          <div
            className={
              hasMain
                ? "lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-x-12"
                : "max-w-2xl"
            }
          >
            <SharedWork slug={project.slug} part="media">
              {project.media?.portrait ? (
                /* スマホの縦長画面は、方眼の台に端末を立てる
                   （16:10 に収めると中身が読めず、そのまま置くと横が空きすぎるため） */
                <Plate className="flex justify-center px-6 py-8 sm:px-10 sm:py-10">
                  <Clip
                    poster={project.media.poster}
                    video={project.media.video}
                    alt={project.media.alt}
                    priority
                    shape="device"
                    sizes="300px"
                    className="aspect-[390/844] w-[min(100%,290px)] shrink-0"
                  />
                </Plate>
              ) : project.media ? (
                <Clip
                  poster={project.media.poster}
                  video={project.media.video}
                  alt={project.media.alt}
                  priority
                  className="aspect-[16/10] w-full"
                />
              ) : (
                project.cover && <Shot {...project.cover} priority />
              )}
            </SharedWork>

            {/* 期間・体制・使用技術の仕様表 */}
            <dl
              className={`divide-y divide-border ${hasMain ? "mt-8 sm:mt-10 lg:mt-0" : ""}`}
            >
              <div className="grid gap-1 py-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                <dt>
                  <Label>期間</Label>
                </dt>
                <dd className="text-small text-fg sm:text-small-sm">{project.period}</dd>
              </div>
              <div className="grid gap-1 py-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                <dt>
                  <Label>体制</Label>
                </dt>
                <dd className="text-small text-fg sm:text-small-sm">
                  {teamLabel(project.team)}
                </dd>
              </div>
              <div className="grid gap-2 py-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                <dt>
                  <Label>技術</Label>
                </dt>
                <dd>
                  <TechChips items={project.stack} />
                </dd>
              </div>
              {updatedAt[project.slug] && (
                <div className="grid gap-1 py-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                  <dt>
                    <Label>最終更新</Label>
                  </dt>
                  <dd className="text-small text-fg sm:text-small-sm">
                    <time dateTime={updatedAt[project.slug]}>
                      {jpDate(updatedAt[project.slug])}
                    </time>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-12 sm:mt-16">
            {blocks.map((render, i) => render(String(i + 1).padStart(2, "0")))}
          </div>

          <div className="border-t border-border pt-6">
            <Link
              href={`/#work-${project.slug}`}
              transitionTypes={["nav-back"]}
              className="press hit-area inline-block text-small font-medium text-fg underline decoration-[color:var(--work-accent)] decoration-2 underline-offset-4 sm:text-small-sm"
            >
              ← ほかの作品を見る
            </Link>
          </div>
        </Container>
      </article>
    </PageTransition>
  );
}
