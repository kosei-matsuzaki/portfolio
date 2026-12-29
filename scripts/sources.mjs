/**
 * 作品ごとの「元」と、このサイトが持っている素材の対応表。
 *
 * ここが唯一の対応表で、`npm run assets:sync`（取り込み）と
 * `npm run check`（更新漏れの検出）の両方がこれを読む。
 * 作品を追加したら、ここにも 1 件足すこと。
 *
 * - `repo`     : private_production からの相対パス（git リポジトリなら更新を追える）
 * - `copy`     : 元リポジトリからそのままコピーする素材。`from` がディレクトリのときは
 *                `except` で個別に外せる（元では要るが、サイトでは載せない素材）
 * - `recorded` : 元リポジトリを動かして録画・生成した素材（コピーではないので自動同期できない）
 * - `emit`     : 逆向き。projects.ts から元リポジトリの作品説明を書き戻す先。
 *                `doc` は README.md（GitHub で最初に見えるのがここなので）。ファイル全体では
 *                なく `<!-- portfolio:begin -->` 〜 `<!-- portfolio:end -->` の内側だけを
 *                書き換えるので、ライセンス・クレジットなど repo 固有の記述は手書きで残せる。
 *                （`npm run docs:emit` が書き、`npm run check` がずれを見る）
 */
export const sources = [
  {
    slug: "keiba-ai",
    title: "KEIBA AI",
    repo: "artifacts/keiba-ai",
    copy: [
      {
        from: "docs/images",
        to: "public/images/keiba-ai",
        // dashboard.png は対応する画面が /models に統合されて無くなった古い写真。
        // race-detail-mobile.png は元の README 用で、サイトには載せない
        except: ["dashboard.png", "race-detail-mobile.png"],
      },
      { from: "docs/explainer/model-explainer.mp4", to: "public/video/keiba-model-explainer.mp4" },
    ],
    emit: { doc: "README.md", images: "docs/portfolio" },
  },
  {
    slug: "tensile",
    title: "TENSILE",
    repo: "artifacts/game",
    copy: [],
    recorded: [
      {
        dir: "public/video/tensile",
        command: "bash scripts/cut-tensile.sh   # WSL で。元は作者の実機録画（artifacts/game/_local/film/rec/、git の外）",
        note: "Windows の Unity 製で自動では録れないので、作者が実機で録った 1920×1080 の録画から 16:10 に切り出す（swing / combat / build の 3 本 + hero）。録り直したらスクリプトの秒数を合わせる。ポスター（public/images/tensile/*-poster.webp）も同時に作り直す",
      },
    ],
  },
  {
    slug: "fluid-lab",
    title: "Fluid Lab",
    repo: "artifacts/fluid-lab",
    copy: [],
    recorded: [
      {
        dir: "public/video/fluid-lab",
        command: "node scripts/record-fluid-lab.mjs",
        note: "4 モードの実動作。ポスター（public/images/fluid-lab/*-poster.webp）も同時に作り直す",
      },
    ],
    emit: { doc: "README.md", images: "docs/portfolio" },
  },
  {
    slug: "gold-rush",
    title: "GOLD RUSH",
    repo: "artifacts/medal",
    copy: [],
    recorded: [
      {
        dir: "public/video/gold-rush",
        command: "cd ../artifacts/medal && npm run build   # のあと node scripts/record-gold-rush.mjs",
        note: "実プレイの録画（gameplay / sugoroku / bowl / chinchiro の 4 本 + hero）。ポスター（public/images/gold-rush/*-poster.webp）も同時に作り直す",
      },
    ],
    emit: { doc: "README.md", images: "docs/portfolio" },
  },
  {
    slug: "piano-studio",
    title: "Piano Studio",
    repo: "artifacts/piano",
    copy: [],
    recorded: [
      {
        dir: "public/video/piano-studio",
        command: "node scripts/record-piano-studio.mjs",
        note: "楽譜づくり・鍵盤演奏・AI 生成・音楽 Tips の 4 本。1600×1000 で撮って 1280×800 に縮める（1280 以下だとアプリがインスペクタを畳む）。ポスター（public/images/piano-studio/*-poster.webp）も同時に作り直す",
      },
    ],
    emit: { doc: "README.md", images: "docs/portfolio" },
  },
  {
    slug: "michishirube",
    // アプリ名は 2026-08 に「ミチシルベ」→「ツミアゲ」へ改名。slug と素材のパスは旧名のまま
    title: "ツミアゲ",
    repo: "artifacts/study-app",
    // 画面の写真は元リポジトリが iOS シミュレータで撮って持っている（tools/make_portfolio_images.py。Mac 用）。
    // hero-poster.webp は 4 台を並べた横長の 1 枚で、元の README の画面一覧が使う。サイトの主図版は
    // 端末 1 台を立てる形（docs/design.md「図版に動画を使う」）なので取り込まない。
    // 動画は持たない。録るには Mac の iOS シミュレータが要り、このリポジトリの録画スクリプトでは撮れない
    copy: [
      { from: "docs/portfolio", to: "public/images/michishirube", except: ["hero-poster.webp"] },
    ],
    // docs/portfolio は写真の置き場（copy の元）なので、サイトで描いた構成図は別の場所へ書き出す
    emit: { doc: "README.md", images: "docs/diagrams" },
  },
  {
    slug: "tabishiori",
    title: "タビシオリ",
    repo: "artifacts/travel-app",
    // ツミアゲと同じ。写真は元リポジトリの tools/make_portfolio_images.py（Mac 用）が撮る。
    // except は横長の hero と、本文で使っていない画面（元の README の画面一覧には出ている）。
    // sync は「運営者にも読めない」と出ているが、それは 2.1.0 からなので 2.1.0 を出すまで載せない
    copy: [
      {
        from: "docs/portfolio",
        to: "public/images/tabishiori",
        except: [
          "hero-poster.webp",
          "prep-poster.webp",
          "appearance-poster.webp",
          "light-poster.webp",
          "settle-poster.webp",
          "docs-poster.webp",
          "sync-poster.webp",
        ],
      },
    ],
    // docs/portfolio は写真の置き場（copy の元）なので、サイトで描いた構成図は別の場所へ書き出す
    emit: { doc: "README.md", images: "docs/diagrams" },
  },
  {
    slug: "chess-ai",
    title: "Chess AI",
    repo: "artifacts/My_Chess_AI",
    copy: [{ from: "docs/images/image-10.png", to: "public/images/chess-ai/gameplay.png" }],
    emit: { doc: "README.md", images: "docs/portfolio" },
  },
  {
    slug: "mc-eso",
    title: "MC-ESO",
    // 素材は持たない（7 月の発表資料の図は手法が変わって数値が合わなくなったので外した）。
    // 本文の数値の出典は docs/findings.md と docs/status.md
    repo: "research/optimization",
    copy: [],
  },
];
