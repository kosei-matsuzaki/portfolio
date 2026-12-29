/* 画像の実寸（レイアウトのずれ＝CLS を防ぐために next/image へ渡す）
   このファイルは `npm run sizes` で自動生成されます。手で編集しないこと。 */

export const imageSizes: Record<string, { w: number; h: number }> = {
  "/images/chess-ai/gameplay.png": { w: 1141, h: 691 },
  "/images/fluid-lab/earth-poster.webp": { w: 1280, h: 800 },
  "/images/fluid-lab/globe.webp": { w: 900, h: 900 },
  "/images/fluid-lab/hero-poster.webp": { w: 1280, h: 800 },
  "/images/fluid-lab/ink-poster.webp": { w: 1280, h: 800 },
  "/images/fluid-lab/water2d-poster.webp": { w: 1280, h: 800 },
  "/images/fluid-lab/water3d-poster.webp": { w: 1280, h: 800 },
  "/images/gold-rush/bowl-poster.webp": { w: 1280, h: 800 },
  "/images/gold-rush/chinchiro-poster.webp": { w: 1280, h: 800 },
  "/images/gold-rush/gameplay-poster.webp": { w: 1280, h: 800 },
  "/images/gold-rush/hero-poster.webp": { w: 1280, h: 800 },
  "/images/gold-rush/sugoroku-poster.webp": { w: 1280, h: 800 },
  "/images/keiba-ai/ledger.png": { w: 1440, h: 1393 },
  "/images/keiba-ai/model-explainer-poster.png": { w: 1920, h: 1080 },
  "/images/keiba-ai/models.png": { w: 1440, h: 1463 },
  "/images/keiba-ai/race-detail.png": { w: 1440, h: 2000 },
  "/images/keiba-ai/race-list.png": { w: 1440, h: 1239 },
  "/images/michishirube/bgm-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/goals-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/plan-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/schedule-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/settings-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/stats-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/timer-poster.webp": { w: 780, h: 1695 },
  "/images/michishirube/today-poster.webp": { w: 780, h: 1695 },
  "/images/piano-studio/compose-poster.webp": { w: 1280, h: 800 },
  "/images/piano-studio/hero-poster.webp": { w: 1280, h: 800 },
  "/images/piano-studio/play-poster.webp": { w: 1280, h: 800 },
  "/images/piano-studio/score-poster.webp": { w: 1280, h: 800 },
  "/images/piano-studio/tips-poster.webp": { w: 1280, h: 800 },
  "/images/tabishiori/map-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/money-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/place-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/route-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/schedule-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/ticket-poster.webp": { w: 780, h: 1695 },
  "/images/tabishiori/trips-poster.webp": { w: 780, h: 1695 },
  "/images/tensile/build-poster.webp": { w: 1280, h: 800 },
  "/images/tensile/combat-poster.webp": { w: 1280, h: 800 },
  "/images/tensile/hero-poster.webp": { w: 1280, h: 800 },
  "/images/tensile/swing-poster.webp": { w: 1280, h: 800 },
};

export function sizeOf(src: string) {
  return imageSizes[src] ?? { w: 1600, h: 900 };
}

export function isPortrait(src: string) {
  const { w, h } = sizeOf(src);
  return h > w;
}
