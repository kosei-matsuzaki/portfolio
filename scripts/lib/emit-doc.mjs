/**
 * projects.ts の 1 作品ぶんを、元リポジトリの README.md に埋める「作品説明ブロック」に組み立てる。
 *
 * GitHub でリポジトリを開いたとき最初に見えるのは root の README.md なので、作品説明はそこに置く。
 * README のうち <!-- portfolio:begin --> 〜 <!-- portfolio:end --> の内側だけをこの生成器が持ち、
 * 外側（ライセンス・クレジットなど元リポジトリ固有の記述）は手書きのまま残す。
 * 動かし方・設計資料は docs/ に移し、ブロックの冒頭と末尾から docs/README.md へ送る。
 *
 * 生成する側とチェックする側の両方から呼ぶので、ここは「文字列を作るだけ」に留めて
 * ファイル I/O を持たせていない（同じ入力なら必ず同じ出力になる、が check の前提）。
 *
 * 載せないもの:
 *   - 動かし方・依存・ライセンス … docs/ と README 手書き部の担当。二重に書かない
 *   - 動画 … mp4 は portfolio-site にしか無いので、公開ページへのリンクで代える
 *   - 図版のキャプション … サイトと同じく付けない。伝えたいことは本文にある
 */
import { basename, join, posix, relative } from "node:path";
import { ROOT, WORKSPACE, expand } from "./assets.mjs";

export const SITE = "https://kosei-matsuzaki.github.io/portfolio";
export const BEGIN = "<!-- portfolio:begin -->";
export const END = "<!-- portfolio:end -->";
/** 開発者向けの入口。全リポジトリで同じ場所に置く */
export const DOCS_INDEX = "docs/README.md";

/** 作品の全節（parts の中も含む）。projects.ts の allSections と同じ */
export function allSections(project) {
  return [
    ...(project.sections ?? []),
    ...(project.parts ?? []).flatMap((p) => p.sections ?? []),
  ];
}

/** 生成物が参照する画像（/images/... のサイト内パス）を作品から集める */
export function collectImages(project) {
  const out = [];
  const push = (p) => {
    if (p && !out.includes(p)) out.push(p);
  };
  push(project.media?.poster);
  push(project.cover?.src);
  for (const d of project.diagrams ?? []) push(d.src);
  for (const sec of allSections(project)) {
    push(sec.figure?.src);
    for (const s of sec.shots ?? []) push(s.src);
    for (const b of sec.bullets ?? []) push(b.media?.poster);
  }
  return out;
}

const slash = (p) => p.split("\\").join("/");

/**
 * サイト内パス（/images/...）→ 元リポジトリに既にある同じ画像のパス。
 *
 * keiba-ai のように「元リポジトリの画像を portfolio-site へコピーしている」作品は、
 * 書き戻すと同じ画像が 1 つのリポジトリに 2 つ入ってしまう。copy の対応表を逆に辿って、
 * 元からあるほうを参照する。
 */
function originalsInRepo(src) {
  const map = new Map();
  const repoDir = join(WORKSPACE, src.repo);
  for (const def of src.copy ?? []) {
    const { missing, pairs } = expand(def, src.repo);
    if (missing) continue;
    for (const [from, to] of pairs) {
      const site = "/" + slash(relative(join(ROOT, "public"), to));
      map.set(slash(site), slash(relative(repoDir, from)));
    }
  }
  return map;
}

/**
 * 書き込み先（README.md）から見た画像の相対パスを返す関数を作る。
 * 元リポジトリに実物があればそれを、無ければ書き出し先（docs/portfolio/…）を指す。
 */
export function makeHref(src) {
  const originals = originalsInRepo(src);
  const docDir = posix.dirname(slash(src.emit.doc));
  const imageDir = slash(src.emit.images);
  return (sitePath) => {
    const original = originals.get(slash(sitePath));
    const target = original ?? posix.join(imageDir, basename(sitePath));
    const rel = posix.relative(docDir, target) || basename(target);
    // 「My project/」のように空白を含むパスがある（Markdown のリンクが途中で切れる）
    return rel.replace(/ /g, "%20");
  };
}

/**
 * 元リポジトリに実物がある素材だけを解決する関数を作る（無ければ null）。
 * mp4 のように portfolio-site へコピーしてきた実体が元リポジトリにある場合、
 * README からその実体を直接指せる。
 */
export function makeOriginalHref(src) {
  const originals = originalsInRepo(src);
  const docDir = posix.dirname(slash(src.emit.doc));
  return (sitePath) => {
    const original = originals.get(slash(sitePath));
    if (!original) return null;
    const rel = posix.relative(docDir, original) || basename(original);
    return rel.replace(/ /g, "%20");
  };
}

/** 書き出しが必要な画像だけ（元リポジトリに実物があるものは除く） */
export function imagesToCopy(project, src) {
  const originals = originalsInRepo(src);
  return collectImages(project).filter((p) => !originals.has(slash(p)));
}

const esc = (s) => String(s).replace(/\|/g, "\\|");

const image = (alt, href) => `![${alt}](${href})`;

/**
 * 作品説明ブロック（マーカー込み）を組み立てる。
 *
 * @param project projects.ts の 1 要素
 * @param src     sources.mjs の 1 要素（emit / copy を見る）
 * @param wording サイトと共通の文言（projects.mjs の loadWording()）
 */
export function renderBlock(project, src, { legend, teamLead, teamLabel }) {
  const href = makeHref(src);
  const original = makeOriginalHref(src);
  const docsIndex =
    posix.relative(posix.dirname(slash(src.emit.doc)), DOCS_INDEX) || DOCS_INDEX;
  const L = [];

  L.push(BEGIN);
  L.push("<!-- ここから portfolio:end までは自動生成です。直接編集しても次の生成で消えます。");
  L.push(`     原本 : portfolio-site/src/data/projects.ts （slug: ${project.slug}）`);
  L.push("     生成 : cd portfolio-site && npm run docs:emit");
  L.push("     点検 : cd portfolio-site && npm run check");
  L.push("     マーカーの外（ライセンス・クレジットなど）は手書きのまま残ります -->");
  L.push("");
  L.push(`# ${project.title}`);
  L.push("");
  L.push(`> ${project.subtitle}`);
  L.push("");

  /* --- 行き先の案内 ------------------------------------------------------ */
  // GitHub で最初に見えるのはここ。作品ページ（動画つき）と開発者向けの入口を並べる。
  const demoLink = (project.links ?? []).find((l) => l.kind === "demo");
  // 公開ページに動画があるかどうかで案内の文言を変える（静止画だけの作品に「動画つき」と書かない）
  const hasVideo = Boolean(
    project.media?.video ||
      allSections(project).some(
        (sec) => sec.video || (sec.bullets ?? []).some((b) => b.media?.video),
      ),
  );
  const worksLabel = hasVideo ? "作品ページ（動画つき）" : "作品ページ";
  const nav = [];
  if (demoLink) nav.push(`**[▶ デモ](${demoLink.href})**`);
  nav.push(`**[${worksLabel}](${SITE}/works/${project.slug}/)**`);
  nav.push(`**[開発者向けドキュメント](${docsIndex})**`);
  L.push(nav.join(" ・ "));
  L.push("");

  /* --- 主図版と諸元表（サイトの詳細ページで節の前に置くものと同じ） ------- */
  const main = project.media
    ? { src: project.media.poster, alt: project.media.alt }
    : project.cover;
  if (main) {
    L.push(image(main.alt, href(main.src)));
    L.push("");
  }

  L.push("| 項目 | 内容 |");
  L.push("| --- | --- |");
  L.push(`| 期間 | ${esc(project.period)} |`);
  L.push(`| 体制 | ${esc(teamLabel(project.team))} |`);
  L.push(`| 使用技術 | ${esc(project.stack.join(" / "))} |`);
  L.push("");

  /* --- 節（サイトと同じ順: 概要 → 開発体制 → 構成 → 本文 → 生成 AI） --- */
  L.push("## 概要");
  L.push("");
  L.push(project.summary);
  L.push("");
  if (project.highlights?.length) {
    for (const h of project.highlights) L.push(`- ${h}`);
    L.push("");
  }
  if (project.note) {
    L.push(`> **注記** — ${project.note}`);
    L.push("");
  }

  const { team } = project;
  L.push(`## ${project.kind === "research" ? "研究体制" : "開発体制"}`);
  L.push("");
  L.push(teamLead(project));
  L.push("");
  if (team.note) {
    L.push(team.note);
    L.push("");
  }
  L.push("| 役割 | 内容 |");
  L.push("| --- | --- |");
  for (const r of team.roles) L.push(`| ${esc(r.name)} | ${esc(r.detail)} |`);
  L.push("");

  /** 構成図と凡例。h は図の題名に付ける見出しの記号 */
  const diagrams = (h) => {
    for (const d of project.diagrams ?? []) {
      L.push(`${h} ${d.title}`);
      L.push("");
      if (d.caption) {
        L.push(d.caption);
        L.push("");
      }
      L.push(image(d.alt, href(d.src)));
      L.push("");
    }
    L.push(`*${legend}*`);
    L.push("");
  };

  /** 1 節。h は節の見出しの記号（番号つきの節は ##、parts の中の小見出しは ###） */
  const section = (sec, h) => {
    const sub = `${h}#`;
    L.push(`${h} ${sec.heading}`);
    L.push("");
    for (const p of sec.body ?? []) {
      L.push(p);
      L.push("");
    }
    // 解説動画は mp4 の実体が元リポジトリにあるとき（keiba-ai の manim 動画）だけ、
    // ポスターから直接リンクする。実体が portfolio-site にしか無いものは作品ページに任せる
    if (sec.video) {
      const mp4 = original(sec.video.src);
      const poster = original(sec.video.poster);
      if (mp4 && poster) {
        L.push(`[${image(sec.video.alt, poster)}](${mp4})`);
        L.push("");
      }
    }
    for (const s of sec.shots ?? []) {
      L.push(image(s.alt, href(s.src)));
      L.push("");
    }
    if (sec.diagrams && project.diagrams?.length) diagrams(`${sub}`);
    for (const b of sec.bullets ?? []) {
      if (b.title) {
        L.push(`${sub} ${b.title}`);
        L.push("");
      }
      L.push(b.text);
      L.push("");
      if (b.media) {
        L.push(image(b.media.alt, href(b.media.poster)));
        L.push("");
      }
    }
    if (sec.table) {
      L.push(`| ${sec.table.headers.map(esc).join(" | ")} |`);
      L.push(`| ${sec.table.headers.map(() => "---").join(" | ")} |`);
      for (const row of sec.table.rows) {
        L.push(`| ${row.map(esc).join(" | ")} |`);
      }
      L.push("");
      // 表の caption は条件（試行数・単位）なので残す。図版のキャプションとは別
      if (sec.table.caption) {
        L.push(`*${sec.table.caption}*`);
        L.push("");
      }
    }
    if (sec.figure) {
      L.push(image(sec.figure.alt, href(sec.figure.src)));
      L.push("");
    }
  };

  if (project.parts?.length) {
    // 2 部構成: 区切りが ##、中の節が ###。構成図は diagrams: true の節の中に出る
    for (const part of project.parts) {
      L.push(`## ${part.heading}`);
      L.push("");
      for (const p of part.body ?? []) {
        L.push(p);
        L.push("");
      }
      for (const sec of part.sections ?? []) section(sec, "###");
    }
  } else {
    if (project.diagrams?.length) {
      L.push("## 構成");
      L.push("");
      diagrams("###");
    }
    for (const sec of project.sections ?? []) section(sec, "##");
  }

  if (project.aiUsage?.length) {
    L.push("## 生成 AI の活用");
    L.push("");
    for (const a of project.aiUsage) L.push(`- ${a}`);
    L.push("");
  }

  /* --- 締め -------------------------------------------------------------- */
  L.push("---");
  L.push("");
  const tail = [
    `動かし方・設計資料・開発メモは **[${docsIndex}](${docsIndex})** にまとめています。`,
    `${hasVideo ? "動画つきの詳しい版" : "詳しい版"}: ${SITE}/works/${project.slug}/`,
  ];
  if (demoLink) tail.push(`デモ: ${demoLink.href}`);
  L.push(tail.join("  \n"));
  L.push("");
  L.push(END);

  return L.join("\n");
}

/** README から生成ブロックを取り出す。マーカーが無ければ null */
export function extractBlock(text) {
  const from = text.indexOf(BEGIN);
  const to = text.indexOf(END);
  if (from === -1 || to === -1 || to < from) return null;
  return text.slice(from, to + END.length);
}

/**
 * README の生成ブロックだけを差し替えた全文を返す。
 * マーカーがまだ無いリポジトリでは先頭に差し込む（既存の本文は消さない）。
 */
export function spliceBlock(text, block) {
  if (text == null) return block + "\n";
  const from = text.indexOf(BEGIN);
  const to = text.indexOf(END);
  if (from === -1 || to === -1 || to < from) {
    const rest = text.replace(/^\s+/, "");
    return block + "\n" + (rest ? "\n" + rest : "");
  }
  return text.slice(0, from) + block + text.slice(to + END.length);
}
