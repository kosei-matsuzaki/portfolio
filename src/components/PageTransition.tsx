import { ViewTransition } from "react";
import type { ReactNode } from "react";

/* ------------------------------------------------------------------
   ページ移動の演出（docs/design.md「動き」）

   ・一覧 → 作品ページは左へ、戻るときは右へ、本文が少しずれて入れ替わる。
     向きは Link の transitionTypes（nav-forward / nav-back）で決める
   ・ブラウザの戻る・進むには種類が付かないので、ずれずに切り替わる
   ・作品の図版と題名は、一覧の行と作品ページで同じ name を持たせ、位置と大きさを移して見せる
   ・ラッパーは各 page.tsx に置く（layout は移動しても入れ替わらないので、ここに置くと何も起きない）
   ------------------------------------------------------------------ */

const DIRECTIONAL = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
} as const;

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONAL} exit={DIRECTIONAL} default="none">
      {children}
    </ViewTransition>
  );
}

/** 一覧の行と作品ページで共有する要素（図版・題名）。同じ slug と part どうしが移り変わる */
export function SharedWork({
  slug,
  part,
  children,
}: {
  slug: string;
  part: "media" | "title";
  children: ReactNode;
}) {
  return (
    <ViewTransition name={`work-${part}-${slug}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
