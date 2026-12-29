/**
 * 構成図の SVG を scripts/diagrams/specs.json から描く。
 *
 *   npm run diagrams            # 全部
 *   npm run diagrams -- tensile # その作品だけ
 *   npm run diagrams -- --check # 書き直さず、SVG が specs・色と合っているかだけ見る（CI）
 *
 * 中身（段・箱・矢印）は specs.json に手で書き、この道具は座標・色・アイコンだけを決める。
 * 描き方の約束は docs/design.md「構成図」。段の色は globals.css の @theme にある
 * --color-kind-*、中心の箱の色は projects.ts の accent を読む。どちらを変えても、
 * このコマンドを回し直すまで図は古いまま（CI の --check が止める）。
 *
 * 書き出した public/images/<slug>/arch-*.svg はサイトでは文字ごと埋め込み（Diagram.tsx）、
 * 元リポジトリの README には画像として載る（npm run docs:emit）。どちらでも同じに見えるよう、
 * 色は SVG の中に書き込む。サイトが上書きするのは背景（透明にする）と書体だけ。
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as si from "simple-icons";
import { loadProjects } from "./lib/projects.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SPECS = join(ROOT, "scripts/diagrams/specs.json");

/* ------------------------------------------------------------------ 寸法 */
const W = 360; // スマホの本文幅（約 350px）でほぼ等倍になる幅
const M = 6; // 外側の余白
const FP = 8; // 境界（「iPhone の中」など）の内側の余白
const FH = 28; // 境界の見出しの高さ
const GP = 8; // 段の内側の余白
const GH = 22; // 段の見出しの高さ
const GAP = 6; // 箱どうしの間
const ARROW = 36; // 段と段のあいだ
const ICON = 16; // 色つきの台（BADGE）に載せる
const BADGE = 26;
const TX = 40; // 箱の左端から名前まで
const NAME = 13;
const SUB = 12;
const LABEL = 12;

/* ------------------------------------------------------------------ 色 */
// 地・文字は @theme と同じ値。README（GitHub）で開いたときもサイトと同じに見えるよう SVG に書き込む
const theme = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const token = (name) => {
  const m = theme.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`globals.css の @theme に --color-${name} がありません`);
  return m[1];
};
const C = {
  surface: token("surface"),
  surface2: token("surface-2"),
  bg: token("bg"),
  strong: token("border-strong"),
  fg: token("fg"),
  muted: token("muted"),
};
/** 段の種類 → 色。凡例（DiagramsBlock）と同じトークン */
const KIND = {
  ui: token("kind-ui"),
  app: token("kind-app"),
  data: token("kind-data"),
  dev: token("kind-dev"),
  ext: token("kind-ext"),
};

/* ------------------------------------------------------------ アイコン */
// 役割を表す線画（24 の格子）。ブランドがあるものは simple-icons のロゴを使う（"si:<slug>"）
const GLYPH = {
  code: "M8 7 3 12l5 5M16 7l5 5-5 5M13.5 5l-3 14",
  db: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  file: "M6 2.5h8l5 5V21.5H6zM14 2.5v5h5M9 13h7M9 17h5",
  folder: "M3 6.5h6l2 2.5h10v10.5H3z",
  job: "M3 4.5h18v15H3zM7 9.5l3 2.5-3 2.5M12.5 15h4.5",
  check: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM8 12.2l2.8 2.8L16.2 9.5",
  window: "M3 4.5h18v14H3zM3 8.5h18M6 6.5h1M8.5 6.5h1",
  phone: "M7.5 2.5h9v19h-9zM11 18.5h2",
  laptop: "M5 5h14v10H5zM2.5 19h19l-2-4h-15z",
  globe: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 3c-2.6 2.5-4 5.6-4 9s1.4 6.5 4 9M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9M3.5 9h17M3.5 15h17",
  chip: "M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  cpu: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2",
  sound: "M4 9h4l5-4v14l-5-4H4zM16.5 9.5a3.5 3.5 0 0 1 0 5M19 7a7 7 0 0 1 0 10",
  music: "M9 18V5.5l11-2.5v12.5M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  camera: "M3 7.5h4.5l2-3h5l2 3H21v12H3zM12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
  chart: "M4 3.5v16.5h16.5M8 16v-5M12 16V7M16 16v-7",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3.5 2",
  cube: "M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25 12 12l8.5-4.75M12 12v9.5",
  dice: "M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
  grid: "M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16",
  wave: "M3 8.5c3-3 6-3 9 0s6 3 9 0M3 15.5c3-3 6-3 9 0s6 3 9 0",
  layers: "M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5",
  image: "M3 4.5h18v15H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01",
  keyboard: "M2.5 6h19v12h-19zM6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14.5h10",
  route: "M3 12h6M9 12l6-6h6M9 12l6 6h6M9 12h12",
  sliders: "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4M4 12h14M18 12h2",
  spark: "M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9zM18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z",
  table: "M3 4.5h18v15H3zM3 9.5h18M3 14.5h18M9 4.5v15",
  users: "M9 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM2.5 20a6.5 6.5 0 0 1 13 0M16.5 6a3 3 0 1 1 0 6M18 14.5a5.5 5.5 0 0 1 3.5 5.5",
  download: "M12 3.5v11M7 10l5 5 5-5M4 20h16",
  cloud: "M7 18.5h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5-1A4.5 4.5 0 0 0 7 18.5z",
  refresh: "M20 12a8 8 0 1 1-2.6-5.9M20 3.5v5h-5",
};

const siIcon = (slug) => si[`si${slug[0].toUpperCase()}${slug.slice(1)}`];

/** 暗い地で潰れるブランド色だけ明るくする（gen-tech-icons.mjs と同じ考え方） */
function brandColor(hex) {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.35 ? C.fg : `#${hex}`;
}

function icon(name, x, y, size, color) {
  const s = size / 24;
  const t = `translate(${r1(x)} ${r1(y)}) scale(${r3(s)})`;
  if (name.startsWith("si:")) {
    const ic = siIcon(name.slice(3));
    if (!ic) throw new Error(`simple-icons に ${name} がありません`);
    return `<path transform="${t}" d="${ic.path}" fill="${brandColor(ic.hex)}"/>`;
  }
  const d = GLYPH[name];
  if (!d) throw new Error(`アイコン ${name} がありません（GLYPH に足す）`);
  return `<path transform="${t}" d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/* ---------------------------------------------------------------- 文字 */
const r1 = (v) => Math.round(v * 10) / 10;
const r3 = (v) => Math.round(v * 1000) / 1000;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 文字幅の見積もり（和文 1em、英数 0.58em） */
function tw(s, size) {
  let w = 0;
  for (const ch of s) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? size : size * 0.58;
  return w;
}

/**
 * 幅に収まるよう、副題を 2 行まで折り返す。切ってよいのは読点・中黒・矢印の後ろと、助詞のあとで
 * 漢字・カタカナ・英字が始まるところ（だいたい文節の切れ目）と空白。英単語・「iOS 17」・
 * 「3 秒」の途中では切らない。2 行目が 1〜2 字だけになる切り方は、ほかに切れる所があれば避ける
 */
const HIRA = /[\u3040-\u309f]/;
const PARTICLE = /(?:[のをがにでとはへもや]|から|まで|より)$/;
function wrap(s, size, room) {
  if (tw(s, size) <= room) return [s];
  const breaks = [];
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1];
    const b = s[i];
    if (/[、・/→]/.test(a) || b === "（") breaks.push(i);
    else if (a === " " && !/[0-9]/.test(s[i - 2] ?? "") && !/[0-9]/.test(b)) breaks.push(i);
    else if (PARTICLE.test(s.slice(0, i)) && !HIRA.test(b) && !/[、・）ー]/.test(b)) breaks.push(i);
  }
  const fits = breaks.filter((i) => tw(s.slice(0, i), size) <= room);
  const roomy = fits.filter((i) => tw(s.slice(i).trim(), size) >= size * 3);
  let best = roomy.at(-1) ?? fits.at(-1) ?? null;
  if (best === null) {
    best = 1;
    while (best < s.length && tw(s.slice(0, best + 1), size) <= room) best++;
  }
  return [s.slice(0, best).trimEnd(), s.slice(best).trimStart()];
}

const warnings = [];

/* ---------------------------------------------------------------- 部品 */
function nodeHeight(b, w) {
  if (!b.sub) return 34;
  return wrap(b.sub, SUB, w - TX - 6).length === 1 ? 48 : 62;
}

function node(o, b, x, y, w, h, kind, accent, uid) {
  const color = KIND[kind];
  const ext = b.ext;
  const stroke = b.key ? accent : C.strong;
  const attrs = ext
    ? `fill="none" stroke="${stroke}" stroke-dasharray="4 3"`
    : `fill="${C.bg}" stroke="${stroke}"${b.key ? ' stroke-width="1.6"' : ""}`;
  o.push(`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${h}" rx="6" ${attrs}/>`);
  // 色つきの台にアイコンを載せる。外部の箱は台を灰にして、自作の部品と見分ける
  const by = b.sub ? y + 9 : y + (h - BADGE) / 2;
  const tint = ext ? C.muted : color;
  o.push(
    `<rect x="${r1(x + 8)}" y="${r1(by)}" width="${BADGE}" height="${BADGE}" rx="6" fill="${tint}" fill-opacity="${ext ? 0.12 : 0.18}"/>`,
  );
  const pad = (BADGE - ICON) / 2;
  o.push(icon(b.icon ?? "code", x + 8 + pad, by + pad, ICON, ext ? C.muted : color));
  const tx = r1(x + TX);
  const room = w - TX - 6;
  if (tw(b.name, NAME) > room) warnings.push(`${uid}: 「${b.name}」が幅 ${Math.round(room)} を超える`);
  o.push(
    `<text x="${tx}" y="${r1(y + (b.sub ? 19 : 21.5))}" font-size="${NAME}" font-weight="500" fill="${ext ? C.muted : C.fg}">${esc(b.name)}</text>`,
  );
  if (b.sub) {
    wrap(b.sub, SUB, room).forEach((line, i) => {
      if (tw(line, SUB) > room) warnings.push(`${uid}: 「${line}」が幅 ${Math.round(room)} を超える`);
      o.push(`<text x="${tx}" y="${r1(y + 36 + i * 14)}" font-size="${SUB}" fill="${C.muted}">${esc(line)}</text>`);
    });
  }
}

/** 段 1 つ（色つきの囲み + 見出し + 箱）。下端の y を返す */
function group(o, t, y, x0, x1, accent, uid) {
  if (!KIND[t.kind ?? "app"]) throw new Error(`${uid}: 段「${t.name ?? ""}」の kind「${t.kind}」は ${Object.keys(KIND).join(" / ")} のどれでもない`);
  const color = KIND[t.kind ?? "app"];
  const top = y;
  const inner0 = x0 + GP;
  const inner1 = x1 - GP;
  let cy = y + (t.name ? GH : GP);
  const boxes = t.boxes;
  let cols = t.cols ?? (boxes.length === 1 ? 1 : 2);
  const colW = (c) => (inner1 - inner0 - GAP * (c - 1)) / c;
  // 名前が収まらない段は列を 1 つずつ減らす（字を小さくするより、縦に伸ばす）
  while (cols > 1 && boxes.some((b) => tw(b.name, NAME) > colW(cols) - TX - 6)) cols--;
  const body = [];
  for (let i = 0; i < boxes.length; i += cols) {
    const row = boxes.slice(i, i + cols);
    // 最後の行が 1 つだけなら全幅にする（右が空くと抜けに見える）
    const w = row.length === 1 ? inner1 - inner0 : colW(cols);
    const h = Math.max(...row.map((b) => nodeHeight(b, w)));
    row.forEach((b, j) => node(body, b, inner0 + j * (colW(cols) + GAP), cy, w, h, t.kind ?? "app", accent, uid));
    cy += h + GAP;
  }
  cy = cy - GAP + GP;
  o.push(
    `<rect x="${r1(x0)}" y="${r1(top)}" width="${r1(x1 - x0)}" height="${r1(cy - top)}" rx="8" fill="${color}" fill-opacity="0.09" stroke="${color}" stroke-opacity="0.55"/>`,
  );
  if (t.name) {
    o.push(
      `<text x="${r1(x0 + GP + 2)}" y="${r1(top + 15)}" font-size="${LABEL}" font-weight="600" fill="${color}">${esc(t.name)}</text>`,
    );
  }
  o.push(...body);
  return cy;
}

function flow(o, f, y, mid, uid) {
  const d = f.dir ?? "down";
  if (!["down", "up", "both"].includes(d)) throw new Error(`${uid}: 矢印の dir「${d}」は down / up / both のどれでもない`);
  const cx = W / 2;
  const ms = d === "up" || d === "both" ? ` marker-start="url(#${mid})"` : "";
  const me = d === "down" || d === "both" ? ` marker-end="url(#${mid})"` : "";
  o.push(
    `<line x1="${cx}" y1="${y + 3}" x2="${cx}" y2="${y + ARROW - 3}" stroke="${C.muted}" stroke-width="1.3"${ms}${me}/>`,
  );
  if (f.label) {
    const pw = tw(f.label, LABEL) + 16;
    const py = y + ARROW / 2 - 10;
    o.push(
      `<rect x="${r1(cx - pw / 2)}" y="${r1(py)}" width="${r1(pw)}" height="20" rx="10" fill="${C.surface2}" stroke="${C.strong}"/>`,
    );
    o.push(
      `<text x="${cx}" y="${r1(py + 14)}" text-anchor="middle" font-size="${LABEL}" fill="${C.muted}">${esc(f.label)}</text>`,
    );
  }
}

/** 境界の見出しに付けるアイコン。specs の icon が無ければ名前から決める */
function frameIcon(label) {
  if (/iPhone/.test(label)) return "phone";
  if (/ブラウザ/.test(label)) return "window";
  if (/クラウド/.test(label)) return "cloud";
  if (/ループ/.test(label)) return "refresh";
  if (/Unity|\.exe/.test(label)) return "si:unity";
  if (/C\+\+/.test(label)) return "code";
  return "laptop";
}

/* ---------------------------------------------------------------- 全体 */
function render(spec) {
  const uid = `${spec.slug}-${spec.file}`;
  const mid = `${uid}-ah`;
  const frames = []; // 境界は中身より先に描く（下敷き）
  const o = [];
  let y = M;
  let open = null;
  for (const item of spec.tiers) {
    if (item.frame && item.open) {
      if (open) throw new Error(`${uid}: 境界「${open.label}」を閉じる前に「${item.frame}」を開いている`);
      open = { label: item.frame, icon: item.icon, top: y };
      y += FH;
      continue;
    }
    if (item.close) {
      if (!open) throw new Error(`${uid}: 開いていない境界を閉じている`);
      frames.push({ ...open, bottom: y + FP });
      open = null;
      y += FP + 4;
      continue;
    }
    if (item.flow) {
      flow(o, item.flow, y, mid, uid);
      y += ARROW;
      continue;
    }
    const x0 = open ? M + FP : M;
    const x1 = open ? W - M - FP : W - M;
    y = group(o, item, y, x0, x1, spec.accent, uid);
  }
  if (open) {
    frames.push({ ...open, bottom: y + FP });
    y += FP;
  }
  const h = Math.round(y + M);
  const fr = [];
  for (const f of frames) {
    fr.push(
      `<rect x="${M}" y="${r1(f.top)}" width="${W - 2 * M}" height="${r1(f.bottom - f.top)}" rx="10" fill="${C.fg}" fill-opacity="0.035" stroke="${C.strong}"/>`,
    );
    fr.push(icon(f.icon ?? frameIcon(f.label), M + FP + 1, f.top + 6, 15, C.muted));
    fr.push(
      `<text x="${M + FP + 22}" y="${r1(f.top + 18)}" font-size="${LABEL}" font-weight="600" fill="${C.muted}">${esc(f.label)}</text>`,
    );
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" font-family="'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif">`,
    `<title>${esc(spec.title)}</title>`,
    `<defs><marker id="${mid}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0.5 L7.5,4 L0,7.5 z" fill="${C.muted}"/></marker></defs>`,
    // 背景はサイトでは透明にする（globals.css の .diagram .d-bg）。README では地の色が要る
    `<rect class="d-bg" width="${W}" height="${h}" fill="${C.surface}"/>`,
    ...fr,
    ...o,
    "</svg>",
    "",
  ].join("\n");
}

/* ------------------------------------------------------- 横長の図（layout: "map"） */
// 部品をアイコンの台と、その下の名前で描き、格子に並べる。まとまりは色の面（部品の種類）と
// 点線の境界（PC・クラウドなど）で囲み、矢印は縦と横に折って引く。置き場所は specs の
// col / row（小数も可）で手で決め、この道具は囲みの寸法と矢印の経路だけを決める
const MC = 156; // 列の幅
const MR = 150; // 行の高さ
const NW = 124; // 部品の文字の幅。副題はここで折り返す
const TILE = 40; // アイコンの台
const TICON = 22;
const MPAD = 10; // 面の内側の余白
const MSTEP = 14; // 入れ子が 1 段深くなるごとに広げる余白
const MTITLE = 20; // 面・境界の見出しの高さ
const MM = 10; // 外側の余白
const PILL = 20; // 矢印の札の高さ
// 部品の高さは副題の行数によらず同じにする。同じ行の台と囲みの上下をそろえるため
const NH = TILE + 8 + 16 + 2 * 15;

function mapNode(o, n, accent, uid) {
  const color = KIND[n.kind ?? "app"];
  if (!color) throw new Error(`${uid}: 部品「${n.name}」の kind「${n.kind}」は ${Object.keys(KIND).join(" / ")} のどれでもない`);
  const x = n.cx - TILE / 2;
  const stroke = n.key ? accent : n.ext ? C.muted : color;
  const dash = n.ext ? ' stroke-dasharray="4 3"' : "";
  o.push(
    `<rect x="${r1(x)}" y="${r1(n.y)}" width="${TILE}" height="${TILE}" rx="8" fill="${n.ext ? C.surface2 : color}" fill-opacity="${n.ext ? 1 : 0.14}" stroke="${stroke}" stroke-opacity="${n.key || n.ext ? 1 : 0.6}" stroke-width="${n.key ? 1.8 : 1}"${dash}/>`,
  );
  o.push(icon(n.icon ?? "code", n.cx - TICON / 2, n.y + (TILE - TICON) / 2, TICON, n.ext ? C.muted : color));
  if (tw(n.name, NAME) > NW + 16) warnings.push(`${uid}: 「${n.name}」が幅 ${NW + 16} を超える`);
  const base = n.y + TILE + 8 + 12;
  o.push(
    `<text x="${r1(n.cx)}" y="${r1(base)}" text-anchor="middle" font-size="${NAME}" font-weight="500" fill="${n.ext ? C.muted : C.fg}">${esc(n.name)}</text>`,
  );
  (n.sub ? wrap(n.sub, SUB, NW) : []).forEach((line, i) => {
    if (i === 1 && tw(line, SUB) > NW) warnings.push(`${uid}: 「${n.sub}」が 2 行に収まらない`);
    o.push(
      `<text x="${r1(n.cx)}" y="${r1(base + 16 + i * 15)}" text-anchor="middle" font-size="${SUB}" fill="${C.muted}">${esc(line)}</text>`,
    );
  });
}

/** 矢印の経路。h・v は真っすぐ、vhv・hv・vh は折れ線。端は台の縁から少し離す。
 * vhv の横の区間は atRow（行の単位）で高さを決められる。両端より上なら上の縁から出入りする */
function mapPath(e, a, b, uid, oy) {
  const A = { l: a.cx - TILE / 2 - 5, r: a.cx + TILE / 2 + 5, top: a.y - 5, bot: a.y + a.h + 5, cy: a.y + TILE / 2 };
  const B = { l: b.cx - TILE / 2 - 5, r: b.cx + TILE / 2 + 5, top: b.y - 5, bot: b.y + b.h + 5, cy: b.y + TILE / 2 };
  const route = e.route ?? (Math.abs(a.y - b.y) < 1 ? "h" : Math.abs(a.cx - b.cx) < 1 ? "v" : "vhv");
  const down = b.y > a.y;
  const right = b.cx > a.cx;
  const xa = a.cx + (e.dxFrom ?? 0);
  const xb = b.cx + (e.dxTo ?? 0);
  switch (route) {
    case "h": {
      const y = A.cy + (e.dy ?? 0);
      return [[right ? A.r : A.l, y], [right ? B.l : B.r, y]];
    }
    case "v":
      return down ? [[xa, A.bot], [xa, B.top]] : [[xa, A.top], [xa, B.bot]];
    case "vhv": {
      if (e.atRow !== undefined) {
        const ym = e.atRow * MR + oy;
        return [[xa, ym < a.y ? A.top : A.bot], [xa, ym], [xb, ym], [xb, ym < b.y ? B.top : B.bot]];
      }
      const ya = down ? A.bot : A.top;
      const yb = down ? B.top : B.bot;
      const ym = (ya + yb) / 2;
      return [[xa, ya], [xa, ym], [xb, ym], [xb, yb]];
    }
    case "hv":
      return [[right ? A.r : A.l, A.cy], [xb, A.cy], [xb, down ? B.top : B.bot]];
    case "vh":
      return [[xa, down ? A.bot : A.top], [xa, B.cy], [right ? B.l : B.r, B.cy]];
    default:
      throw new Error(`${uid}: 矢印の route「${route}」は h / v / vhv / hv / vh のどれでもない`);
  }
}

function pill(o, label, x, y) {
  const pw = tw(label, LABEL) + 16;
  o.push(
    `<rect x="${r1(x - pw / 2)}" y="${r1(y - PILL / 2)}" width="${r1(pw)}" height="${PILL}" rx="10" fill="${C.surface2}" stroke="${C.strong}"/>`,
  );
  o.push(`<text x="${r1(x)}" y="${r1(y + 4)}" text-anchor="middle" font-size="${LABEL}" fill="${C.muted}">${esc(label)}</text>`);
}

function renderMap(spec) {
  const uid = `${spec.slug}-${spec.file}`;
  const mid = `${uid}-ah`;
  const nodes = new Map();
  for (const n of spec.nodes) {
    if (nodes.has(n.id)) throw new Error(`${uid}: 部品の id「${n.id}」が重なっている`);
    nodes.set(n.id, { ...n, cx: n.col * MC, y: n.row * MR, h: NH });
  }
  const groups = (spec.groups ?? []).map((g) => {
    for (const id of g.nodes) if (!nodes.has(id)) throw new Error(`${uid}: 囲み「${g.name}」の部品「${id}」が無い`);
    return { ...g, set: new Set(g.nodes) };
  });
  // 入れ子の深さ。ほかの囲みの部品をすべて含む囲みは、その外側に 1 段広げて描く
  const sub = (a, b) => a !== b && [...a.set].every((id) => b.set.has(id)) && a.set.size < b.set.size;
  const depth = (g) => Math.max(-1, ...groups.filter((c) => sub(c, g)).map(depth)) + 1;
  // 部品が 1 行にしかない囲みも、rows で隣の囲みと同じ行まで伸ばせる（上下の端をそろえる）
  let oy = 0;
  const rectOf = (g) => {
    const ns = [...g.set].map((id) => nodes.get(id));
    const d = depth(g);
    const pad = MPAD + MSTEP * d;
    const top = pad + MTITLE * (d + 1);
    const ys = [...ns.map((n) => n.y), ...(g.rows ?? []).map((r) => r * MR + oy)];
    const x0 = Math.min(...ns.map((n) => n.cx - NW / 2)) - pad;
    const x1 = Math.max(...ns.map((n) => n.cx + NW / 2)) + pad;
    const y0 = Math.min(...ys) - top;
    const y1 = Math.max(...ys) + NH + pad;
    return { x0, y0, x1, y1, d };
  };
  // 全体を左上の余白に寄せる
  const boxes = [
    ...groups.map(rectOf),
    ...[...nodes.values()].map((n) => ({ x0: n.cx - NW / 2, y0: n.y, x1: n.cx + NW / 2, y1: n.y + n.h })),
  ];
  const dx = MM - Math.min(...boxes.map((b) => b.x0));
  const dy = MM - Math.min(...boxes.map((b) => b.y0));
  for (const n of nodes.values()) {
    n.cx += dx;
    n.y += dy;
  }
  oy = dy;
  const w = Math.round(Math.max(...boxes.map((b) => b.x1)) + dx + MM);
  const h = Math.round(Math.max(...boxes.map((b) => b.y1)) + dy + MM);

  const o = [];
  // 囲みは外側から描く（下敷き）
  for (const g of groups.map((g) => ({ ...g, ...rectOf(g) })).sort((a, b) => b.d - a.d)) {
    const rw = g.x1 - g.x0;
    const rh = g.y1 - g.y0;
    if (g.frame) {
      o.push(
        `<rect x="${r1(g.x0)}" y="${r1(g.y0)}" width="${r1(rw)}" height="${r1(rh)}" rx="10" fill="${C.fg}" fill-opacity="0.03" stroke="${C.strong}" stroke-dasharray="5 4"/>`,
      );
      o.push(icon(g.icon ?? frameIcon(g.name), g.x0 + 10, g.y0 + 8, 15, C.muted));
      o.push(
        `<text x="${r1(g.x0 + 31)}" y="${r1(g.y0 + 20)}" font-size="${LABEL}" font-weight="600" fill="${C.muted}">${esc(g.name)}</text>`,
      );
    } else {
      const color = KIND[g.kind ?? "app"];
      if (!color) throw new Error(`${uid}: 囲み「${g.name}」の kind「${g.kind}」は ${Object.keys(KIND).join(" / ")} のどれでもない`);
      o.push(
        `<rect x="${r1(g.x0)}" y="${r1(g.y0)}" width="${r1(rw)}" height="${r1(rh)}" rx="8" fill="${color}" fill-opacity="0.06" stroke="${color}" stroke-opacity="0.4"/>`,
      );
      o.push(
        `<text x="${r1(g.x0 + 10)}" y="${r1(g.y0 + 17)}" font-size="${LABEL}" font-weight="600" fill="${color}">${esc(g.name)}</text>`,
      );
    }
  }
  for (const n of nodes.values()) mapNode(o, n, spec.accent, uid);
  // 重なりの検査に使う箱。部品（台と名前と副題）、囲みの見出し、囲みの枠
  const rects = groups.map((g) => ({ ...rectOf(g), name: g.name }));
  const nodeBoxes = [...nodes.values()].map((n) => ({ id: n.id, x0: n.cx - NW / 2, y0: n.y, x1: n.cx + NW / 2, y1: n.y + NH }));
  const titleBoxes = groups.map((g, i) => {
    const r = rects[i];
    const x0 = r.x0 + 10;
    return { name: g.name, x0, y0: r.y0 + 5, x1: x0 + (g.frame ? 21 : 0) + tw(g.name, LABEL), y1: r.y0 + 22 };
  });
  const hit = (p, q) => p.x0 < q.x1 - 0.5 && q.x0 < p.x1 - 0.5 && p.y0 < q.y1 - 0.5 && q.y0 < p.y1 - 0.5;
  const inside = (p, q) => p.x0 >= q.x0 && p.x1 <= q.x1 && p.y0 >= q.y0 && p.y1 <= q.y1;
  const segBox = ([[x1, y1], [x2, y2]]) => ({ x0: Math.min(x1, x2), y0: Math.min(y1, y2), x1: Math.max(x1, x2), y1: Math.max(y1, y2) });
  const overlaps = [];
  // 隣り合う囲みどうし（入れ子でないもの）は離す
  rects.forEach((p, i) =>
    rects.forEach((q, j) => {
      if (j <= i || inside(p, q) || inside(q, p)) return;
      if (hit(p, q)) overlaps.push(`囲み「${p.name}」と「${q.name}」`);
    }),
  );
  // 矢印と札は最後に描き、囲みの線より上に出す
  const pills = [];
  const lines = [];
  for (const e of spec.edges ?? []) {
    const a = nodes.get(e.from);
    const b = nodes.get(e.to);
    if (!a || !b) throw new Error(`${uid}: 矢印の端「${!a ? e.from : e.to}」が無い`);
    const pts = mapPath(e, a, b, uid, oy);
    const name = `${e.from}→${e.to}`;
    const segs0 = pts.slice(1).map((p, i) => segBox([pts[i], p]));
    lines.push({ name, segs: segs0 });
    for (const sb of segs0) {
      for (const nb of nodeBoxes) if (nb.id !== e.from && nb.id !== e.to && hit(sb, nb)) overlaps.push(`矢印 ${name} と部品「${nb.id}」`);
      for (const tb of titleBoxes) if (hit(sb, tb)) overlaps.push(`矢印 ${name} と見出し「${tb.name}」`);
    }
    const ms = e.dir === "both" ? ` marker-start="url(#${mid})"` : "";
    o.push(
      `<polyline points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ")}" fill="none" stroke="${C.muted}" stroke-width="1.3" stroke-linejoin="round"${ms} marker-end="url(#${mid})"/>`,
    );
    if (e.label) {
      // 札は最も長い区間の中央（labelAt で区間を選べる）
      const segs = pts.slice(1).map((p, i) => [pts[i], p]);
      const len = ([[x1, y1], [x2, y2]]) => Math.abs(x2 - x1) + Math.abs(y2 - y1);
      const [[x1, y1], [x2, y2]] = segs[e.labelAt ?? segs.indexOf(segs.reduce((m, s) => (len(s) > len(m) ? s : m)))];
      const px = (x1 + x2) / 2;
      const py = (y1 + y2) / 2;
      const pw = tw(e.label, LABEL) + 16;
      pills.push({ label: e.label, x: px, y: py, name, x0: px - pw / 2, x1: px + pw / 2, y0: py - PILL / 2, y1: py + PILL / 2 });
    }
  }
  // 札は枠線・部品・見出し・ほかの矢印と重ねない
  for (const [i, p] of pills.entries()) {
    for (const nb of nodeBoxes) if (hit(p, nb)) overlaps.push(`札「${p.label}」と部品「${nb.id}」`);
    for (const tb of titleBoxes) if (hit(p, tb)) overlaps.push(`札「${p.label}」と見出し「${tb.name}」`);
    for (const r of rects) if (hit(p, r) && !inside(p, r)) overlaps.push(`札「${p.label}」と囲み「${r.name}」の枠`);
    for (const l of lines) if (l.name !== p.name && l.segs.some((sb) => hit(p, sb))) overlaps.push(`札「${p.label}」と矢印 ${l.name}`);
    for (const q of pills.slice(i + 1)) if (hit(p, q)) overlaps.push(`札「${p.label}」と札「${q.label}」`);
  }
  if (overlaps.length) throw new Error(`${uid}: 重なっている\n  ${overlaps.join("\n  ")}`);
  for (const p of pills) pill(o, p.label, p.x, p.y);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif">`,
    `<title>${esc(spec.title)}</title>`,
    `<defs><marker id="${mid}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0.5 L7.5,4 L0,7.5 z" fill="${C.muted}"/></marker></defs>`,
    `<rect class="d-bg" width="${w}" height="${h}" fill="${C.surface}"/>`,
    ...o,
    "</svg>",
    "",
  ].join("\n");
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const only = args.filter((a) => a !== "--check");
const specs = JSON.parse(readFileSync(SPECS, "utf8"));
const unknown = only.filter((slug) => !specs.some((s) => s.slug === slug));
if (unknown.length) throw new Error(`specs.json に無い作品: ${unknown.join(", ")}`);
// 中心の箱の色は作品の色（projects.ts の accent）。無い作品はサイトの既定（--work-accent = fg）と同じにする
const accents = new Map((await loadProjects()).map((p) => [p.slug, p.accent ?? C.fg]));
const stale = [];
for (const spec of specs) {
  if (only.length && !only.includes(spec.slug)) continue;
  const accent = accents.get(spec.slug);
  if (!accent) throw new Error(`${spec.slug}: projects.ts に無い作品`);
  const svg = spec.layout === "map" ? renderMap({ ...spec, accent }) : render({ ...spec, accent });
  const out = join(ROOT, "public/images", spec.slug, `${spec.file}.svg`);
  const name = `${spec.slug}/${spec.file}.svg`;
  if (check) {
    if (!existsSync(out) || readFileSync(out, "utf8") !== svg) stale.push(name);
    continue;
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, svg);
  console.log(`  ${name}`);
}
for (const w of warnings) console.warn(`  ! ${w}`);
if (stale.length) console.error(`  構成図が specs.json・色と合っていません（npm run diagrams で描き直す）:\n    ${stale.join("\n    ")}`);
if (warnings.length || stale.length) process.exitCode = 1;
