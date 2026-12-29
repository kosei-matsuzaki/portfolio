就職活動用の自己紹介・作品紹介サイト。Next.js（App Router）を静的に書き出し、GitHub Pages の
`/portfolio/` に公開する。詳しくは README.md、文書の索引は docs/README.md。

@AGENTS.md

## 動かす

```bash
npm run dev            # http://localhost:3000
npm run build          # out/ に静的書き出し（prebuild で npm run updated が走る）
npm run lint
npm run check          # 元リポジトリ（../artifacts/** など）とのずれ
npm run check -- --refs  # 参照の整合性だけ。元リポジトリが無くても通る（CI もこれ）
npm run diagrams -- --check  # 構成図の SVG が specs.json と合っているか（CI もこれ）
npm run assets:sync    # 元リポジトリから画像・動画を取り込む
npm run docs:emit      # 元リポジトリ README の作品説明を projects.ts から生成
```

変えたら必ず: `npx tsc --noEmit && npm run lint && npm run build && npm run check`

## 守らないと壊れること

- **`public/` を指すパスは `asset()`（`src/lib/asset.ts`）を通す。** `images.unoptimized: true` なので
  `next/image` は `src` をそのまま出す。`next/link` と違い basePath が付かず、`/portfolio/` 配下で画像だけ 404 になる。
  `sizeOf()` に渡すキーは basePath なしの生パスのまま。手元の build は basePath なし（CI だけ `/portfolio`）
- **Tailwind の色は `src/app/globals.css` の `@theme` だけに置き、クラス名は文字どおりに書く。**
  `` `bg-kind-${k}` `` や実行時に組み立てた `var(--color-…)` は出力されず、何も描かれない
- **新しいブロックは `<Container>`（`src/components/ui.tsx`）で包む。** `px-*` を直に書くと左右の余白がずれる
- **作品の説明は `src/data/projects.ts` だけが原本。** 元リポジトリ README の
  `<!-- portfolio:begin -->`〜`<!-- portfolio:end -->` は `docs:emit` の生成物なので手で直さない
- **作品ページは「プロジェクト紹介」と「工夫」の 2 部（`parts`）にし、構成図は横長の map 形式 1 枚にする。**
  決まりは docs/design.md「作品ページの節」「横長の図」
- **構成図の札・線が枠・部品・見出しに重なると `npm run diagrams` が止まる。** 置き場所（`col`/`row`）で直す
- **`scripts/diagrams/specs.json` は CRLF。** 書くときも CRLF のまま、コミットは `git -c core.autocrlf=false add`
- **作品を足したら `scripts/sources.mjs` にも足す。** 書かないと更新検出から漏れる
- **数字は数えた値だけ書く。** 確かめられないものは今のまま残し、本人に聞く
- **`main` への push がそのまま公開になる。** デプロイは cancel-in-progress なので、まとめてから 1 回で push する
- 元リポジトリでは README.md と書き出した図版だけをコミットし、ほかの未コミットの作業を巻き込まない
- 別のセッションが同時に projects.ts や元リポジトリを書き換えていることがある。一括置換・`docs:emit`・コミットの前に `git status` を見る
- Windows では Python の `open()` が CRLF を書く。LF のファイルを書くときは `newline=''` を付ける

## 手で直さないもの（生成物）

| ファイル | 直すときは |
|---|---|
| `src/data/techIcons.generated.ts` | `npm run icons` |
| `src/data/imageSizes.ts` | `npm run sizes` |
| `src/data/updatedAt.ts` | `npm run updated`（build のたびに走る） |
| `public/images/*/arch-*.svg` | `scripts/diagrams/specs.json` を直して `npm run diagrams` |
| `scripts/assets-state.json` | `npm run assets:sync`（記録は `--recorded=` / `--reviewed=` で進める） |
| `AGENTS.md` | `next dev` が書き直す |

## 文書と文章

- 見た目の規定と文章の書き方は `docs/design.md`、更新・録画・書き戻し・掲載方針は `docs/operations.md`。
  語の選び方と文の組み立ては `.claude/nihongo-style.md` が正で、`docs/design.md` と食い違えば design.md を直す
- 日本語の文書や画面の文言を直すときは `/nihongo <範囲>` を使う
- 画面のデザインを変えるときは `docs/design.md` の決まりと `@theme` のトークンに従い、部品に色や余白の値を直接書かない。
  決まりをまとめ直すときは `/ui` を使う
