import Link from "next/link";
import { profile } from "@/data/profile";
import { GUTTER } from "@/components/ui";
import { MobileNav } from "@/components/MobileNav";

/** 番号はトップページのセクション（§01〜）と対応させている。学歴・資格・技術は番号を持たない */
export const navItems = [
  { href: "/#works", index: "01", label: "作品" },
  { href: "/#research", index: "02", label: "研究" },
  { href: "/#internship", index: "03", label: "インターン" },
];

export function SiteHeader() {
  return (
    // ページ移動の演出でヘッダだけは動かさない（globals.css の site-header）
    <header
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-50 border-b border-border bg-bg/85 backdrop-blur-md"
    >
      <div
        className={`mx-auto flex h-14 w-full max-w-[1140px] items-center justify-between gap-6 sm:h-16 ${GUTTER}`}
      >
        <Link
          href="/"
          className="hit-area text-small whitespace-nowrap text-fg transition-colors hover:text-muted"
        >
          ポートフォリオ
        </Link>

        <nav className="hidden items-center gap-4 md:flex lg:gap-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group hit-area flex items-baseline gap-1.5 text-small text-muted transition-colors hover:text-fg"
            >
              <span className="hidden text-micro text-faint transition-colors group-hover:text-muted lg:inline">
                {item.index}
              </span>
              <span className="link-underline">{item.label}</span>
            </Link>
          ))}
        </nav>

        <a
          href={profile.github}
          target="_blank"
          rel="noreferrer"
          className="hit-area hidden border border-control px-3 py-1 text-micro text-muted transition-colors hover:border-fg hover:text-fg md:inline-flex"
        >
          GitHub
        </a>

        <MobileNav items={navItems} github={profile.github} />
      </div>
    </header>
  );
}
