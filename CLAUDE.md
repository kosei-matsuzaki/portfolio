@AGENTS.md

# portfolio-site

就職活動用の自己紹介・作品紹介サイト。Next.js（App Router）を静的に書き出し、GitHub Pages の
`/portfolio/` に公開する。詳しくは README.md、文書の索引は docs/README.md。

## 動かす

```bash
npm run dev            # http://localhost:3000
npm run build          # out/ に静的書き出し（prebuild で npm run updated が走る）
npm run lint
npm run check          # 元リポジトリ（../artifacts/** など）とのずれ
npm run check -- --refs  # 参照の整合性だけ。元リポジトリが無くても通る（CI もこれ）
npm run diagrams -- --check  # 構成図の SVG が specs.json と合っているか（CI もこれ）
npm run assets:sync    # 元リポジトリから画像・動画を取り込む
npm run sizes          # 画像サイズ表を再生成
npm run docs:emit      # 元リポジトリ README の作品説明を projects.ts から生成
npm run icons          # 技術アイコンを再生成
npm run diagrams       # 構成図の SVG を scripts/diagrams/specs.json から再生成
```

変えたら必ず: `npx tsc --noEmit && npm run lint && npm run build && npm run check`

## 守らないと壊れること

- **`public/` を指すパスは `asset()`（`src/lib/asset.ts`）を通す。** `images.unoptimized: true` なので
  `next/image` は `src` をそのまま出す。`next/link` と違い basePath が付かず、`/portfolio/` 配下で画像だけ 404 になる。
  `sizeOf()` に渡すキーは basePath なしの生パスのまま
- **Tailwind の色は `src/app/globals.css` の `@theme` だけに置き、クラス名は文字どおりに書く。**
  `` `bg-kind-${k}` `` や実行時に組み立てた `var(--color-…)` は出力されず、何も描かれない
- **新しいブロックは `<Container>`（`src/components/ui.tsx`）で包む。** `px-*` を直に書くと左右の余白がずれる
- **作品の説明は `src/data/projects.ts` だけが原本。** 元リポジトリ README の
  `<!-- portfolio:begin -->`〜`<!-- portfolio:end -->` は `docs:emit` の生成物なので手で直さない
- **作品を足したら `scripts/sources.mjs` にも足す。** 書かないと更新検出から漏れる
- **数字は数えた値だけ書く。** 確かめられないものは今のまま残し、本人に聞く
- **`main` への push がそのまま公開になる。** デプロイは cancel-in-progress なので、まとめてから 1 回で push する
- 元リポジトリでは README.md と書き出した図版だけをコミットし、ほかの未コミットの作業を巻き込まない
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

- 見た目の規定と文章の書き方は `docs/design.md`、更新・録画・書き戻し・掲載方針は `docs/operations.md`
- 日本語の文書や画面の文言を直すときは `/nihongo <範囲>` を使う
