import Image from "next/image";
import Link from "next/link";
import { profile } from "@/data/profile";
import { sizeOf } from "@/data/imageSizes";
import { asset } from "@/lib/asset";
import { Container, Label, btnGhost, btnPrimary } from "@/components/ui";

/**
 * ヒーロー右側の作品コラージュ（lg 以上でのみ表示）。
 * 種類の違う 3 つ（AI の管理画面・3D ゲーム・スマホアプリ）を並べ、作るものの幅を 1 目で見せる。
 * スマホの画面だけは縦長なので、端末の枠で立てる（docs/design.md「図版に動画を使う」）
 */
const collage = [
  {
    src: "/images/keiba-ai/race-detail.png",
    alt: "KEIBA AI のレース詳細画面",
    className: "left-0 top-0 w-[62%] border-border-strong",
  },
  {
    src: "/images/tensile/hero-poster.webp",
    alt: "TENSILE のプレイ画面",
    className: "left-[12%] bottom-[3%] w-[60%] border-border-strong",
  },
  {
    src: "/images/michishirube/today-poster.webp",
    alt: "ツミアゲのホーム画面",
    className: "right-[3%] top-[9%] w-[31%] rounded-[1.6rem] border-border-strong",
  },
];

function HeroCollage() {
  return (
    <div className="relative hidden aspect-square w-full lg:block" aria-hidden>
      {collage.map((c, i) => {
        const { w, h } = sizeOf(c.src);
        return (
          <div
            key={c.src}
            className={`absolute overflow-hidden border bg-surface shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] ${c.className}`}
            style={{ zIndex: i + 1 }}
          >
            <Image
              src={asset(c.src)}
              alt={c.alt}
              width={w}
              height={h}
              sizes="420px"
              className="h-auto w-full"
            />
          </div>
        );
      })}
    </div>
  );
}

/** 所属・関心領域を仕様表のように並べる（氏名は見出しに出す） */
function SpecSheet() {
  const rows = [
    {
      label: "所属",
      value: `${profile.affiliation}${profile.lab ? ` ${profile.lab}` : ""}`,
    },
    { label: "関心", value: profile.keywords.join(" / ") },
  ];

  return (
    <dl className="mt-8 divide-y divide-border">
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid gap-1 py-2.5 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-baseline sm:gap-4"
        >
          <dt>
            <Label className="text-faint">{row.label}</Label>
          </dt>
          <dd className="text-small text-muted sm:text-small-sm">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** ページ最上部の自己紹介。学歴・資格・技術（AboutDetails）と同じセクションに入る */
export function Hero() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
      <div className="pointer-events-none absolute inset-0 glow" aria-hidden />

      <Container className="relative pt-14 pb-14 sm:pt-20 sm:pb-20 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <h1 className="text-display font-semibold sm:text-display-sm">
              {profile.nameJa}
            </h1>
            <p className="mt-2 text-small text-muted sm:text-small-sm">
              {profile.nameEn}
            </p>

            <SpecSheet />

            <p className="mt-7 max-w-xl text-body text-muted sm:text-body-sm">
              {profile.intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/#works" className={btnPrimary}>
                作品を見る
              </Link>
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer"
                className={btnGhost}
              >
                GitHub
              </a>
            </div>
          </div>

          <HeroCollage />
        </div>
      </Container>
    </div>
  );
}
