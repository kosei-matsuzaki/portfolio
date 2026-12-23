import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Diagram as DiagramData } from "@/data/projects";

/**
 * 構成図の SVG を、<img> ではなく文字ごとページに埋め込む。
 * <img> だとページの書体が SVG の中に届かず、端末の標準書体で描かれてしまう
 * （色は生成時に SVG へ書き込んであるので、どちらでも同じ）。読むのはビルド時だけ
 * （静的書き出し）なので、basePath も関係しない。
 */
function inlineSvg(src: string): string {
  const svg = readFileSync(join(process.cwd(), "public", src), "utf8");
  // 幅と高さの属性を外し、CSS の幅に合わせて縮むようにする（比率は viewBox が持つ）
  return svg
    .replace(/<\?xml[^>]*\?>\s*/, "")
    // <title> はマウスを載せるとツールチップになる。説明は外側の aria-label が持つ
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"/, "<svg$1");
}

export function Diagram({ diagram }: { diagram: DiagramData }) {
  // 要点（caption）を図の上に置く。図は 1 画面近い高さがあるので、下に置くと読まれない
  return (
    <figure>
      <figcaption className="mb-3">
        <p className="text-small font-medium text-fg sm:text-small-sm">
          {diagram.title}
        </p>
        {diagram.caption && (
          <p className="mt-1 text-small text-muted sm:text-small-sm">
            {diagram.caption}
          </p>
        )}
      </figcaption>
      {/* 図そのものが境界と段の囲みを持つので、方眼の台には載せない */}
      <div
        role="img"
        aria-label={diagram.alt}
        className="diagram w-full max-w-[420px]"
        dangerouslySetInnerHTML={{ __html: inlineSvg(diagram.src) }}
      />
    </figure>
  );
}
