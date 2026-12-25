/* 机制示意图 · Tactical Map v4 · 原生 ES Module · 零依赖
 *
 * 导出 renderDiagram(diagram) → 完整 SVG 字符串。
 * 设计语言：深色夜战作战平面图。切角场墙 + 点阵网格；首领 / 玩家 / 怪 / 立柱 / 状态实体；
 * 危险区 = 红色 + 45° 斜纹；动作 = 蓝色箭头；读条/时间 = 琥珀；减益/状态 = 紫色；终点 = 菱形旗标。
 * v4.2：补漏个人圆心爆炸、进圈处理、可站柱平台、空 count 的 soak/swap；仍不输出通用“安全区”标签。
 * 构图口径：docs/verification/tactical-map-v4-art-direction.md。
 *
 * 可见文字只来自当前 diagram 的 title / labels / count / angle 与受控通用词表
 * DIAGRAM_GENERIC_TEXT；notes 只进 <desc> 与 HTML 图注，不拼成自造事实句。
 * title / labels / notes 全文同时进入读屏 <title>/<desc> 与外部 HTML 图注。
 */

import {
  renderVisualV5, visualDescription, isVisualV5, V5_SPEC_VERSION,
  validateVisual, formatVisualErrors, VISUAL_SCHEMA, VISUAL_MODELS,
  VISUAL_MODEL_LABEL, VISUAL_GENERIC_TEXT,
} from "./diagrams-v5.js";

export {
  validateVisual, formatVisualErrors, VISUAL_SCHEMA, VISUAL_MODELS,
  VISUAL_MODEL_LABEL, VISUAL_GENERIC_TEXT, renderVisualV5, visualDescription, isVisualV5,
};

/* v5 引擎当前规格；未带 visual 的旧图仍由 v4.2 回退渲染器输出 v4.2 标记。 */
export const DIAGRAM_SPEC_VERSION = V5_SPEC_VERSION;
export const V4_RENDER_VERSION = "tactical-map-4.2";
export const V4_SPEC_VERSION = V4_RENDER_VERSION;
export const DIAGRAM_SPEC_VERSION_V5 = DIAGRAM_SPEC_VERSION;
export const DIAGRAM_SPEC_VERSION_V42 = V4_RENDER_VERSION;
/* 兼容旧调用方：v4.1 的调用方仍看到其最后落地的 v4.2 回退规格。 */
export const DIAGRAM_SPEC_VERSION_V41 = V4_RENDER_VERSION;
export const DIAGRAM_V5_MODELS = VISUAL_MODELS;

export const V4_KINDS = [
  "spread", "stack", "soak", "cone", "line", "circle", "donut", "tank",
  "interrupt", "adds", "kite", "dispel", "move", "clockwise", "priority",
  "delivery", "pool", "debuff", "other", "chase", "swap", "aoe", "pillars",
];

export const V4_KIND_LABEL = {
  spread: "散开", stack: "集合承伤", soak: "分担承伤", cone: "扇形", line: "矩形",
  circle: "圆形点名", donut: "环形范围", tank: "换仇目标", interrupt: "打断互动",
  adds: "转火", kite: "引导", dispel: "对消驱散", move: "位移跳跃",
  clockwise: "绕场", priority: "处理顺序", delivery: "落弹", pool: "地面区域",
  debuff: "减益", other: "步骤/处理示意", chase: "追击", swap: "换位",
  aoe: "全场范围", pillars: "立柱",
};

export const V4_LEXICON = [
  "战术图", "行动序列", "序列", "示意", "非等比示意", "读图",
  "首领", "玩家", "怪", "立柱", "状态", "处理",
  "提示卡", "状态层数卡", "机制提示卡", "机制提示", "非空间示意", "按原文编号", "注意事项", "本卡不绘制空间示意",
  "危险区", "分担区", "终点", "落点", "圈外", "读条", "打断", "正面", "背面", "侧面",
  "外圈", "内圈", "中央", "全场", "顺时针", "路径", "走位", "换位",
  "按数据顺序", "…", "首", "层", "人", "个", "处", "只", "道", "波", "根", "次", "方向",
  ...Object.values({
    spread: "散开", stack: "集合承伤", soak: "分担承伤", cone: "扇形", line: "矩形",
    circle: "圆形点名", donut: "环形范围", tank: "换仇目标", interrupt: "打断互动",
    adds: "转火", kite: "引导", dispel: "对消驱散", move: "位移跳跃",
    clockwise: "绕场", priority: "处理顺序", delivery: "落弹", pool: "地面区域",
    debuff: "减益", other: "步骤/处理示意", chase: "追击", swap: "换位",
    aoe: "全场范围", pillars: "立柱",
  }),
];

const KINDSET = new Set(V4_KINDS);

const C = {
  sheet: "#07111E",
  panel: "#0A1728",
  floor: "#0E1F35",
  wall: "#446A92",
  wall2: "#28486D",
  grid: "#3A5C82",
  ink: "#EDF4FD",
  ink2: "#C9D9EC",
  muted: "#9BB1CB",
  red: "#FF7B7B",
  redSoft: "#FFA8A8",
  green: "#58E0A8",
  blue: "#6FC2FF",
  amber: "#FFC66D",
  violet: "#CFB0FF",
  dark: "#07111E",
};

const FONT = `system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;

const W = 480;
const MH = 282;
const MAP_X = 16;
const MAP_W = 448;
const TITLE_FS = 24;
const TITLE_LH = 32;
const TITLE_FIRST = 72;
const EYEBROW_Y = 38;
const BODY_FS = 22;
const BODY_LH = 30;
const BODY_GAP = 4;
const MIN_FS = 21;
const LEGEND_FS = 21;
const SAFE_AREA_CLAIM = false;
const CX = 224;
const CY = 141;

let uidSeq = 0;
let suppressAnnotations = false;

/* ────────────────────────────── text ────────────────────────────── */

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function plainText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}
function n(v) {
  const r = Math.round(Number(v) * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
}
function clampInt(v, lo, hi) {
  const x = Math.floor(Number(v));
  if (!Number.isFinite(x)) return lo;
  return Math.max(lo, Math.min(hi, x));
}
function hasCount(d) {
  return d.count !== null && d.count !== undefined && d.count !== "" && Number.isFinite(Number(d.count));
}
function countOf(d) {
  return hasCount(d) ? Math.max(0, Math.floor(Number(d.count))) : null;
}
function angleOf(d) {
  if (d.angle === null || d.angle === undefined || d.angle === "") return null;
  const a = Number(d.angle);
  if (!Number.isFinite(a)) return null;
  return Math.max(1, Math.min(360, a));
}

function charW(ch, fs) {
  if (ch === " ") return fs * 0.3;
  const c = ch.codePointAt(0);
  if (c >= 0x2e80) return fs;
  if (ch === "…" || ch === "→" || ch === "←" || ch === "↑" || ch === "↓") return fs;
  if (ch === "°" || ch === "×" || ch === "%") return fs * 0.55;
  if (/[A-Z]/.test(ch)) return fs * 0.66;
  if (/[a-z]/.test(ch)) return fs * 0.56;
  if (/[0-9]/.test(ch)) return fs * 0.6;
  return fs * 0.44;
}
function tw(s, fs) {
  let w = 0;
  for (const ch of String(s)) w += charW(ch, fs);
  return w;
}

const UNIT_AFTER = "秒尺人层次下个把只名点号招轮波段寸丈分度";
const OPEN_PUNCT = "（【《“‘";
const CLOSE_PUNCT = "，。、；：！？）】》”’…";

function atomize(text) {
  const out = [];
  let i = 0;
  const len = text.length;
  while (i < len) {
    const ch = text[i];
    if (/[A-Za-z0-9]/.test(ch)) {
      let j = i;
      while (j < len && /[A-Za-z0-9%+\-−./×]/.test(text[j])) j += 1;
      let guard = 0;
      while (j < len && guard < 12) {
        guard += 1;
        if (text[j] === " ") {
          let k = j + 1;
          while (k < len && /[A-Za-z0-9%+\-−./×]/.test(text[k])) k += 1;
          if (k > j + 1) { j = k; continue; }
          if (k < len && UNIT_AFTER.includes(text[k])) { j = k + 1; continue; }
          break;
        }
        if (UNIT_AFTER.includes(text[j])) { j += 1; continue; }
        if (text[j] === "°") { j += 1; continue; }
        break;
      }
      out.push(text.slice(i, j));
      i = j;
      continue;
    }
    if (OPEN_PUNCT.includes(ch)) {
      let j = i + 1;
      if (j < len) j += 1;
      out.push(text.slice(i, j));
      i = j;
      continue;
    }
    if (CLOSE_PUNCT.includes(ch) && out.length) {
      out[out.length - 1] += ch;
      i += 1;
      continue;
    }
    if (ch === " " && out.length) {
      out[out.length - 1] += ch;
      i += 1;
      continue;
    }
    out.push(ch);
    i += 1;
  }
  return out;
}

function wrapText(text, fs, maxW) {
  const raw = String(text ?? "").trim();
  if (!raw) return [];
  const toks = atomize(raw);
  const lines = [];
  let cur = "";
  for (const tok of toks) {
    if (!cur) { cur = tok.trimStart(); continue; }
    if (tw(cur + tok, fs) <= maxW) cur += tok;
    else { lines.push(cur.trimEnd()); cur = tok.trimStart(); }
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  return lines.length ? lines : [raw];
}

function wrapTextBalanced(text, fs, maxW) {
  const greedy = wrapText(text, fs, maxW);
  if (greedy.length <= 1) return greedy;
  const target = greedy.length;
  let lo = maxW * 0.42, hi = maxW, best = greedy;
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) / 2;
    const w = wrapText(text, fs, mid);
    if (w.length <= target && w.length >= 1) { best = w; hi = mid; } else lo = mid;
  }
  return best.length === target ? best : greedy;
}

function wrapTitle(text, fs, maxW) {
  const base = wrapText(text, fs, maxW);
  if (base.length <= 1) return base;
  const chunks = [];
  let cur = "";
  for (const ch of text) {
    cur += ch;
    if ("：，。；、！？→".includes(ch)) { chunks.push(cur); cur = ""; }
  }
  if (cur) chunks.push(cur);
  const out = [];
  let line = "";
  const flush = () => { if (line.trim()) out.push(line.trimEnd()); line = ""; };
  for (const c of chunks) {
    const cl = c.trimStart();
    if (!line) {
      if (tw(cl, fs) > maxW) {
        const parts = wrapTextBalanced(cl, fs, maxW);
        for (let i = 0; i < parts.length - 1; i += 1) out.push(parts[i]);
        line = parts[parts.length - 1];
      } else line = cl;
      continue;
    }
    if (tw(line + c, fs) <= maxW) { line += c; continue; }
    flush();
    if (tw(cl, fs) > maxW) {
      const parts = wrapTextBalanced(cl, fs, maxW);
      for (let i = 0; i < parts.length - 1; i += 1) out.push(parts[i]);
      line = parts[parts.length - 1];
    } else line = cl;
  }
  flush();
  return out.length ? out : base;
}

function text(x, y, s, opts = {}) {
  if (suppressAnnotations) return "";
  const {
    fs = 18, fill = C.ink, weight = 600, anchor = "start", halo = true,
    haloColor = C.sheet, opacity = 1, ls = 0, cls = "",
  } = opts;
  const attrs = [
    `x="${n(x)}"`, `y="${n(y)}"`, `font-size="${fs}"`, `font-weight="${weight}"`,
    `fill="${fill}"`, `text-anchor="${anchor}"`,
  ];
  if (halo) attrs.push(`stroke="${haloColor}"`, 'stroke-width="5"', 'stroke-linejoin="round"', 'paint-order="stroke"', 'stroke-opacity=".92"');
  if (opacity !== 1) attrs.push(`opacity="${opacity}"`);
  if (ls) attrs.push(`letter-spacing="${ls}"`);
  if (cls) attrs.push(`class="${cls}"`);
  return `<text ${attrs.join(" ")}>${esc(s)}</text>`;
}

function tag(x, y, s, color, opts = {}) {
  if (suppressAnnotations) return "";
  const { anchor = "middle", fs = MIN_FS, fillBg = C.sheet } = opts;
  const w = tw(s, fs) + 22;
  const h = 28;
  const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const cx = left + w / 2;
  return `<g class="tm4-tag">` +
    `<rect x="${n(left)}" y="${n(y - h / 2)}" width="${n(w)}" height="${h}" rx="14" fill="${fillBg}" fill-opacity=".9" stroke="${color}" stroke-opacity=".6" stroke-width="1.3"/>` +
    `<text x="${n(cx)}" y="${n(y + 6.4)}" font-size="${fs}" font-weight="700" fill="${color}" text-anchor="middle">${esc(s)}</text>` +
    `</g>`;
}

/* ────────────────────────────── shapes / tokens ────────────────────────────── */

const colorKey = { red: C.red, green: C.green, blue: C.blue, amber: C.amber, violet: C.violet, ink: C.ink };

function defs(uid) {
  const markers = Object.entries(colorKey).map(([k, col]) =>
    `<marker id="${uid}-mk-${k}" viewBox="0 0 16 16" refX="12.5" refY="8" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M1.5 2 L14.5 8 L1.5 14 Z" fill="${col}"/></marker>`
  ).join("");
  return `<defs>
    <pattern id="${uid}-haz" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="9" height="9" fill="#FF6B6B" fill-opacity=".16"/>
      <line x1="0" y1="0" x2="0" y2="9" stroke="#FF9C9C" stroke-opacity=".42" stroke-width="1.7"/>
    </pattern>
    <pattern id="${uid}-hazsoft" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="11" height="11" fill="#FF6B6B" fill-opacity=".1"/>
      <line x1="0" y1="0" x2="0" y2="11" stroke="#FF9C9C" stroke-opacity=".34" stroke-width="1.5"/>
    </pattern>
    <clipPath id="${uid}-clip"><rect x="${MAP_X}" y="0" width="${MAP_W}" height="${MH}" rx="16"/></clipPath>
    ${markers}
  </defs>`;
}

function arrow(d, key, opts = {}) {
  const { dash = null, w = 3, opacity = 1 } = opts;
  const col = colorKey[key] || C.blue;
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` +
    (dash ? ` stroke-dasharray="${dash}"` : "") +
    (opacity !== 1 ? ` opacity="${opacity}"` : "") +
    ` marker-end="url(#${opts.uid}-mk-${key})"/>`;
}

function bossToken(x, y, uid) {
  return `<g class="tm4-boss">
    <path d="M ${n(x - 35)} ${n(y - 22)} V ${n(y - 32)} H ${n(x - 25)} M ${n(x + 25)} ${n(y - 32)} H ${n(x + 35)} V ${n(y - 22)} M ${n(x + 35)} ${n(y + 22)} V ${n(y + 32)} H ${n(x + 25)} M ${n(x - 25)} ${n(y + 32)} H ${n(x - 35)} V ${n(y + 22)}" fill="none" stroke="${C.amber}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
    <rect x="${n(x - 25)}" y="${n(y - 25)}" width="50" height="50" rx="12" fill="#3A161E" stroke="${C.red}" stroke-width="2.2"/>
    <rect x="${n(x - 20)}" y="${n(y - 20)}" width="40" height="40" rx="9" fill="none" stroke="#FFB9B9" stroke-opacity=".5" stroke-width="1"/>
    <text x="${n(x)}" y="${n(y + 9)}" font-size="25" font-weight="700" fill="#FFE9E9" text-anchor="middle">首</text>
  </g>`;
}

function playerToken(x, y, opts = {}) {
  const { r = 10.5, ring = null, ghost = false, cls = "" } = opts;
  let s = `<g class="tm4-player ${cls}">`;
  if (ring) s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 5)}" fill="none" stroke="${ring}" stroke-width="2" stroke-dasharray="3 4"/>`;
  if (ghost) {
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${C.sheet}" fill-opacity=".7" stroke="${C.ink2}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.3)}" fill="${C.ink2}" fill-opacity=".7"/>`;
  } else {
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.8)}" fill="#07101C"/>`;
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#F2F8FF"/>`;
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.32)}" fill="#0C1B2F"/>`;
  }
  s += `</g>`;
  return s;
}

function addToken(x, y, opts = {}) {
  const { s = 13, cls = "" } = opts;
  return `<g class="tm4-add ${cls}">
    <rect x="${n(x - s)}" y="${n(y - s)}" width="${n(s * 2)}" height="${n(s * 2)}" rx="5" fill="#FFD5D0" stroke="${C.red}" stroke-width="2"/>
    <text x="${n(x)}" y="${n(y + 6.4)}" font-size="21" font-weight="700" fill="#3A1014" text-anchor="middle">怪</text>
  </g>`;
}

function pillarToken(x, y, opts = {}) {
  const { s = 12 } = opts;
  return `<g class="tm4-pillar">
    <rect x="${n(x - s)}" y="${n(y - s)}" width="${n(s * 2)}" height="${n(s * 2)}" rx="3" fill="#29405C" stroke="#A6C0DE" stroke-width="1.8"/>
    <rect x="${n(x - s + 5)}" y="${n(y - s + 5)}" width="${n(s * 2 - 10)}" height="${n(s * 2 - 10)}" fill="none" stroke="#7E9BBD" stroke-width="1.1"/>
    <path d="M ${n(x - s)} ${n(y - s)} L ${n(x + s)} ${n(y + s)} M ${n(x + s)} ${n(y - s)} L ${n(x - s)} ${n(y + s)}" stroke="#6C88A9" stroke-width="1" opacity=".6"/>
  </g>`;
}

function destinationToken(x, y, opts = {}) {
  const { color = C.green, cls = "" } = opts;
  return `<g class="tm4-destination ${cls}">
    <path d="M ${n(x)} ${n(y - 12)} L ${n(x + 12)} ${n(y)} L ${n(x)} ${n(y + 12)} L ${n(x - 12)} ${n(y)} Z" fill="#0A2A24" stroke="${color}" stroke-width="2.4"/>
    <path d="M ${n(x)} ${n(y - 7)} V ${n(y + 16)} M ${n(x)} ${n(y - 15)} H ${n(x + 14)} L ${n(x + 10)} ${n(y - 10)} L ${n(x + 14)} ${n(y - 5)} H ${n(x)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function playerCluster(cx, cy, cols, rows, opts = {}) {
  const { gapX = 26, gapY = 25, ring = null } = opts;
  let s = "";
  let k = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = cx + (c - (cols - 1) / 2) * gapX;
      const y = cy + (r - (rows - 1) / 2) * gapY;
      s += playerToken(x, y, { ring: ring && k === 0 ? ring : null });
      k += 1;
    }
  }
  return s;
}

function countPlayersInCols(total) {
  const cols = total <= 3 ? total : total <= 6 ? 3 : 3;
  const rows = Math.ceil(total / cols);
  return { cols, rows };
}

/* ────────────────────────────── floor ────────────────────────────── */

function floorBase(uid) {
  // v4.1：只保留场地边界/内墙这两条几何结构；无信息的点阵、十字准星和 8 个漂刻度已移除。
  return `<g class="tm4-floor">
    <rect x="${MAP_X}" y="0" width="${MAP_W}" height="${MH}" rx="16" fill="${C.panel}"/>
    <g clip-path="url(#${uid}-clip)">
      <path d="M46 15 H402 L430 43 V239 L402 267 H46 L18 239 V43 Z" fill="${C.floor}" stroke="${C.wall}" stroke-width="2.2"/>
      <path d="M52 23 H396 L422 49 V233 L396 259 H52 L26 233 V49 Z" fill="none" stroke="${C.wall2}" stroke-width="1.2"/>
    </g>
  </g>`;
}

function pad2(v) { return String(v).padStart(2, "0"); }

/* ────────────────────────────── shared snippets ────────────────────────────── */

function degreeBadge(x, y, angle) {
  if (suppressAnnotations) return "";
  const s = `${Math.round(angle)}°`;
  const w = tw(s, 21) + 18;
  return `<g class="tm4-angle"><rect x="${n(x - w / 2)}" y="${n(y - 17)}" width="${n(w)}" height="34" rx="10" fill="${C.sheet}" fill-opacity=".9" stroke="${C.red}" stroke-opacity=".6" stroke-width="1.3"/>` +
    `<text x="${n(x)}" y="${n(y + 7.5)}" font-size="21" font-weight="700" fill="#FFD9D9" text-anchor="middle">${esc(s)}</text></g>`;
}

function wedgePath(bx, by, r, halfDeg) {
  const a0 = (-halfDeg * Math.PI) / 180;
  const a1 = (halfDeg * Math.PI) / 180;
  const x0 = bx + r * Math.cos(a0);
  const y0 = by + r * Math.sin(a0);
  const x1 = bx + r * Math.cos(a1);
  const y1 = by + r * Math.sin(a1);
  const large = halfDeg * 2 > 180 ? 1 : 0;
  return `M ${n(bx)} ${n(by)} L ${n(x0)} ${n(y0)} A ${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)} Z`;
}

/* ────────────────────────────── pipeline ────────────────────────────── */

function briefLines(labels) {
  return labels.map((l) => wrapText(l, BODY_FS, 404));
}

function briefHeight(rows) {
  let h = 0;
  rows.forEach((lines, i) => { h += lines.length * BODY_LH + (i < rows.length - 1 ? BODY_GAP : 0); });
  return h;
}

function renderBrief(rows, top) {
  // rows: array of string[]
  if (!rows.length) return { svg: "", height: 0 };
  const starts = [];
  let y = top;
  rows.forEach((lines) => { starts.push(y); y += lines.length * BODY_LH + BODY_GAP; });
  const first = starts[0] + 13;
  const last = starts[starts.length - 1] + 13;
  let s = `<g class="tm4-brief">`;
  if (rows.length > 1) s += `<line x1="30" y1="${first}" x2="30" y2="${last}" stroke="#2C4B6F" stroke-width="2"/>`;
  rows.forEach((lines, i) => {
    const cy = starts[i] + 13;
    s += `<circle cx="30" cy="${n(cy)}" r="13" fill="#102842" stroke="#4E7BA8" stroke-width="1.3"/>`;
    s += `<text class="tm4-listno" x="30" y="${n(cy + 7.2)}" font-size="21" font-weight="700" fill="#D8E8FA" text-anchor="middle">${i + 1}</text>`;
    lines.forEach((line, li) => {
      s += text(52, starts[i] + 19 + li * BODY_LH, line, { fs: BODY_FS, fill: C.ink2, weight: 500, halo: false, cls: "tm4-label" });
    });
  });
  s += `</g>`;
  return { svg: s, height: y - top };
}

/* Header: eyebrow + typed count + wrapped title. Returns { svg, bottom } */
function renderHeader(kind, title, countText, suffix) {
  // 空间图才用已由几何自证的 kind 名；非空间卡只写真实形态名，避免把回退卡错标成旧 kind。
  const eyebrow = suffix ? suffix : `${V4_KIND_LABEL[kind]} · 战术图`;
  let s = "";
  s += text(22, EYEBROW_Y, eyebrow, { fs: MIN_FS, fill: C.muted, weight: 600, halo: false, ls: 1 });
  if (countText) {
    s += text(458, EYEBROW_Y + 1, countText, { fs: 23, fill: C.amber, weight: 700, anchor: "end", halo: false, cls: "tm4-count" });
  }
  const lines = wrapTitle(title, TITLE_FS, W - 2 * 22);
  lines.forEach((line, i) => {
    s += text(22, TITLE_FIRST + i * TITLE_LH, line, { fs: TITLE_FS, fill: C.ink, weight: 700, halo: false, cls: "tm4-title" });
  });
  return { svg: s, lines, bottom: TITLE_FIRST + (lines.length - 1) * TITLE_LH + 8 };
}

/* ════════════════════════════ SCENES ════════════════════════════ */

const scenes = {};

const M = MH;

function ringPath(cx, cy, ro, ri) {
  const a = (r) => `M ${n(cx - r)} ${n(cy)} a ${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0 a ${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0 Z`;
  return `${a(ro)} ${a(ri)}`;
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    y: u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  };
}

/* 1 spread — 从中心向 count 个方向散开的危险弹道；间隙不标安全区 */
scenes.spread = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 3 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const RX = 98, RY = 92;
  const lobes = [];
  for (let i = 0; i < k; i += 1) {
    const th = (-90 + (i * 360) / k) * Math.PI / 180;
    const px = CX + Math.cos(th) * RX;
    const py = CY + Math.sin(th) * RY;
    s += `<line x1="${CX}" y1="${CY}" x2="${n(CX + Math.cos(th) * (RX - 28))}" y2="${n(CY + Math.sin(th) * (RY - 28))}" stroke="${C.red}" stroke-width="11" stroke-opacity=".2" stroke-linecap="round"/>`;
    s += arrow(`M ${n(CX + Math.cos(th) * 32)} ${n(CY + Math.sin(th) * 32)} L ${n(CX + Math.cos(th) * 66)} ${n(CY + Math.sin(th) * 62)}`, "red", { uid, w: 2.6, dash: "1 7" });
    s += `<circle class="tm4-hazard" cx="${n(px)}" cy="${n(py)}" r="25" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.3"/>`;
    lobes.push({ px, py });
  }
  // players wait in the gaps between the radiating hazards
  const placed = [];
  if (k === 1) {
    placed.push([CX, 214], [196, 198], [252, 198]);
  } else {
    const idxs = [...new Set([0, Math.floor(k / 2), Math.floor(k / 4)])].filter((v) => v < k).slice(0, 3);
    idxs.forEach((i) => {
      const g = (-90 + ((i + 0.5) * 360) / k) * Math.PI / 180;
      placed.push([CX + Math.cos(g) * 60, CY + Math.sin(g) * 58]);
    });
    while (placed.length < 3) {
      const g = -90 + (0.5 * 360) / k;
      placed.push([CX + Math.cos(g) * 60 + placed.length * 15, CY + Math.sin(g) * 58 + 16]);
    }
  }
  placed.forEach(([px, py]) => { s += playerToken(px, py); });
  const cpl = placed[placed.length - 1];
  s += text(cpl[0] + (cpl[0] > 224 ? 16 : -16), cpl[1] + 6, "玩家", { fs: 18, anchor: cpl[0] > 224 ? "start" : "end", fill: C.ink });
  // safety tag in the first gap
  if (k >= 2) {
    const g = (-90 + (0.5 * 360) / k) * Math.PI / 180;
  } else {
  }
  // danger tag inside the bottom-most lobe
  let low = lobes[0];
  for (const lb of lobes) if (lb.py > low.py) low = lb;
  s += tag(low.px, low.py, "危险区", C.red);
  s += bossToken(CX, CY, uid);
  s += text(CX, CY - 38, "首领", { fs: 18, anchor: "middle", fill: C.ink });
  if (missing) s += text(low.px + 34, low.py + 31, "…", { fs: 22, fill: C.muted, halo: true });
  return { svg: s, h: M };
};

/* 1b spreadMarked — 被点名的玩家各自把红圈带离人群（点名圈跟人走） */
scenes.spreadMarked = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 3 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const r = k <= 2 ? 40 : k <= 4 ? 34 : k <= 6 ? 29 : 25;
  for (let i = 0; i < k; i += 1) {
    let px, py;
    if (k === 1) { px = CX; py = CY - 96; }
    else if (k === 2) { px = CX + (i === 0 ? -122 : 122); py = CY; }
    else {
      const th = (-90 + (i * 360) / k) * Math.PI / 180;
      px = CX + Math.cos(th) * 144;
      py = CY + Math.sin(th) * 92;
    }
    s += `<circle class="tm4-hazard" cx="${n(px)}" cy="${n(py)}" r="${r}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.4"/>`;
    s += `<circle cx="${n(px)}" cy="${n(py)}" r="${n(Math.max(7, r - 12))}" fill="none" stroke="${C.red}" stroke-width="1.2" stroke-opacity=".55" stroke-dasharray="2 5"/>`;
    s += playerToken(px, py, { r: 9, ring: C.red });
  }
  s += bossToken(CX, CY, uid);
  return { svg: s, h: M };
};

/* 1c lineMarked — 被点玩家各自把一条直线带出大团：N 名玩家 = N 条直线 */
scenes.lineMarked = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 3 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const rx = 138, ry = 94;
  for (let i = 0; i < k; i += 1) {
    const th = (-90 + (i * 360) / k) * Math.PI / 180;
    const px = CX + Math.cos(th) * rx;
    const py = CY + Math.sin(th) * ry;
    s += `<line class="tm4-hazard" x1="${CX}" y1="${CY}" x2="${n(px)}" y2="${n(py)}" stroke="${C.red}" stroke-width="5" stroke-opacity=".9"/>`;
    s += `<line x1="${CX}" y1="${CY}" x2="${n(px)}" y2="${n(py)}" stroke="#FFD4D4" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 7"/>`;
    s += playerToken(px, py, { r: 9, ring: C.red });
  }
  s += bossToken(CX, CY, uid);
  return { svg: s, h: M };
};

/* 2 stack — 全团向首领脚下的蓝色集合区收拢 */
scenes.stack = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 3 : Math.max(1, count);
  const k = Math.min(total, 9);
  let s = floorBase(uid);
  const gx = 224, gy = 190;
  s += `<circle cx="${gx}" cy="${gy}" r="62" fill="#6FC2FF" fill-opacity=".09" stroke="${C.blue}" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  const cols = k <= 3 ? k : 3;
  const rows = Math.ceil(k / cols);
  let idx = 0;
  for (let r = 0; r < rows; r += 1) {
    const rowCount = Math.min(cols, k - r * cols);
    for (let c = 0; c < rowCount; c += 1) {
      const x = gx + (c - (rowCount - 1) / 2) * 27;
      const y = gy + (r - (rows - 1) / 2) * 25;
      s += playerToken(x, y);
      idx += 1;
    }
  }
  s += arrow(`M 92 192 Q 112 190 148 190`, "blue", { uid, w: 3 });
  s += arrow(`M 356 192 Q 336 190 300 190`, "blue", { uid, w: 3 });
  s += bossToken(224, 72, uid);
  s += text(266, 78, "首领", { fs: 18 });
  s += text(142, 216, "玩家", { fs: 18, anchor: "end" });
  if (missing) s += text(298, 226, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 3 soak — 若干蓝色分担区围绕首领，每区至少一小簇玩家站位 */
scenes.soak = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 2 : Math.max(1, count);
  const k = Math.min(total, 6);
  let s = floorBase(uid);
  const bcx = 224, bcy = 148;
  const rx = 138, ry = 80;
  const zones = [];
  for (let i = 0; i < k; i += 1) {
    const th = (-90 + (i * 360) / k) * Math.PI / 180;
    zones.push({ x: bcx + Math.cos(th) * rx, y: bcy + Math.sin(th) * ry });
  }
  zones.forEach((z, i) => {
    s += `<circle cx="${n(z.x)}" cy="${n(z.y)}" r="36" fill="#6FC2FF" fill-opacity=".1" stroke="${C.blue}" stroke-width="2.3"/>`;
    s += `<circle cx="${n(z.x)}" cy="${n(z.y)}" r="29.5" fill="none" stroke="${C.blue}" stroke-width="1.2" stroke-opacity=".5" stroke-dasharray="2 5"${i === 0 ? ` class="tm4-focus"` : ""}/>`;
    s += playerToken(z.x - 11, z.y - 9, { r: 9 });
    s += playerToken(z.x + 11, z.y - 9, { r: 9 });
    s += playerToken(z.x, z.y + 11, { r: 9 });
  });
  s += bossToken(bcx, bcy, uid);
  s += text(182, 147, "首领", { fs: 18, anchor: "end" });
  const z0 = zones[0];
  s += tag(z0.x + 68, z0.y, "分担区", C.blue, { anchor: "start" });
  const lastZone = zones[zones.length - 1];
  if (k === 1) s += text(zones[0].x - 52, zones[0].y + 22, "玩家", { fs: 18, anchor: "end" });
  else if (k >= 5) s += text(lastZone.x + 50, lastZone.y - 22, "玩家", { fs: 18 });
  else s += text(lastZone.x + 50, lastZone.y + 22, "玩家", { fs: 18 });
  if (missing) s += text(z0.x + 46, z0.y + 34, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 4 cone — 首领正面真实角度的扇形危险区；背面缺口不以文字保证安全 */
scenes.cone = ({ uid, angle }) => {
  let s = floorBase(uid);
  const bx = 118, by = CY;
  const half = angle === null ? 32 : angle / 2;
  let R = 158;
  if (angle !== null) {
    if (angle >= 360) R = 132;
    else {
      R = Math.min(158, 108 / Math.max(0.32, Math.sin((half * Math.PI) / 180)));
      // 真实扇角 >180°：半角可超过 90°，扇形会绕回首领会向后延伸，需按左边界收半径以免冲出场地。
      if (half > 90) R = Math.min(R, (bx - 28) / Math.max(0.12, -Math.cos((half * Math.PI) / 180)));
    }
  }
  if (angle !== null && angle >= 360) {
    s += `<circle class="tm4-hazard" cx="${bx}" cy="${by}" r="${R}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.6"/>`;
  } else {
    s += `<path class="tm4-hazard" d="${wedgePath(bx, by, R, half)}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.6"${angle === null ? ' stroke-dasharray="8 6"' : ""}/>`;
  }
  // safe arc behind the boss — for >180° sectors the safe gap narrows to 180°−half
  const wideCone = half > 90;
  const safeHalf = wideCone ? 180 - half : 60;
  const sr = 112;
  const a0 = ((180 - safeHalf) * Math.PI) / 180;
  const a1 = ((180 + safeHalf) * Math.PI) / 180;
  s += `<path d="M ${n(bx + Math.cos(a0) * sr)} ${n(by + Math.sin(a0) * sr)} A ${sr} ${sr} 0 0 1 ${n(bx + Math.cos(a1) * sr)} ${n(by + Math.sin(a1) * sr)}" fill="none" stroke="${C.green}" stroke-width="2.4" stroke-dasharray="1 8" stroke-linecap="round" opacity=".9"/>`;
  // players behind (safe), and one outside the wedge who still has to move
  let escapeEnd;
  if (wideCone) {
    const pa = (180 - safeHalf * 0.55) * Math.PI / 180;
    const pb = (180 + safeHalf * 0.55) * Math.PI / 180;
    const sp1 = { x: bx + Math.cos(pa) * 80, y: by + Math.sin(pa) * 80 };
    const sp2 = { x: bx + Math.cos(pb) * 80, y: by + Math.sin(pb) * 80 };
    s += playerToken(sp1.x, sp1.y); s += playerToken(sp2.x, sp2.y);
    escapeEnd = { x: sp1.x + 16, y: sp1.y + 7 };
  } else {
    s += playerToken(52, 212); s += playerToken(77, 212);
    escapeEnd = { x: 118, y: 232 };
  }
  s += playerToken(354, 232, { ring: C.blue });
  s += wideCone
    ? arrow(`M 338 234 C 280 264 150 250 ${n(escapeEnd.x)} ${n(escapeEnd.y)}`, "blue", { uid, w: 3, dash: "2 7" })
    : arrow(`M 338 234 C 282 262 190 258 118 232`, "blue", { uid, w: 3, dash: "2 7" });
  s += text(354, 205, "玩家", { fs: 18, anchor: "middle" });
  if (angle !== null && angle < 360) {
    const px = bx + Math.cos((half * 0.58 * Math.PI) / 180) * R * 0.78;
    const py = by + Math.sin((half * 0.58 * Math.PI) / 180) * R * 0.78;
    s += tag(px, py, "危险区", C.red);
    s += degreeBadge(bx + 84, by - 56, angle);
  } else if (angle === null) {
    s += tag(bx + R * 0.68, by, "危险区", C.red);
  } else {
    s += tag(bx + 72, by - 62, "危险区", C.red);
    s += degreeBadge(bx + 78, by + 4, 360);
  }
  s += bossToken(bx, by, uid);
  s += text(bx, by - 38, "首领", { fs: 18, anchor: "middle" });
  return { svg: s, h: M };
};

/* 5 line — 从首领指向一侧的 min(count,6) 条直线危险带；两侧不标安全区 */
scenes.line = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const bx = 56, by = CY;
  const laneH = k <= 2 ? 36 : k === 3 ? 32 : k === 4 ? 27 : k === 5 ? 24 : k === 6 ? 21 : k === 7 ? 18 : 16;
  const gap = k <= 2 ? 12 : k === 3 ? 10 : k === 4 ? 9 : k === 5 ? 7 : 6;
  const totalH = k * laneH + (k - 1) * gap;
  const top = by - totalH / 2;
  const lanes = [];
  for (let i = 0; i < k; i += 1) {
    const y = top + i * (laneH + gap);
    s += `<rect class="tm4-hazard" x="82" y="${n(y)}" width="332" height="${laneH}" rx="6" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.2"/>`;
    s += arrow(`M 410 ${n(y + laneH / 2)} L 427 ${n(y + laneH / 2)}`, "red", { uid, w: 2.6 });
    lanes.push({ y, mid: y + laneH / 2 });
  }
  s += tag(306, lanes[0].mid, "危险区", C.red);
  const safeY = Math.max(36, top - 27);
  const safeBelow = safeY > top - 27 - 1 && top < 80;
  const sy = safeBelow ? Math.min(M - 26, top + totalH + 25) : safeY;
  s += playerToken(182, sy); s += playerToken(206, sy);
  s += text(194, sy - 18, "玩家", { fs: 18, anchor: "middle" });
  s += arrow(`M 160 ${n(lanes[0].mid)} Q 176 ${n((lanes[0].mid + sy) / 2)} 178 ${n(sy - 2)}`, "blue", { uid, w: 2.6, dash: "2 7" });
  s += bossToken(bx, by, uid);
  s += text(bx, by - 40, "首领", { fs: 18, anchor: "middle" });
  if (missing) s += text(306, sy - 22, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 6 circle — 脚下红圈点名：圈内是危险区，被点的人要走出去（不标安全区） */
scenes.circle = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 4);
  let s = floorBase(uid);
  const slots = k === 1 ? [{ x: 224, y: 145, r: 70 }]
    : k === 2 ? [{ x: 148, y: 141, r: 54 }, { x: 300, y: 141, r: 54 }]
    : k === 3 ? [{ x: 224, y: 86, r: 48 }, { x: 140, y: 196, r: 48 }, { x: 308, y: 196, r: 48 }]
    : [{ x: 140, y: 88, r: 48 }, { x: 308, y: 88, r: 48 }, { x: 140, y: 198, r: 48 }, { x: 308, y: 198, r: 48 }];
  slots.forEach((c, i) => {
    s += `<circle class="tm4-hazard" cx="${c.x}" cy="${c.y}" r="${c.r}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.5"/>`;
    s += `<circle cx="${c.x}" cy="${c.y}" r="${c.r - 7}" fill="none" stroke="${C.red}" stroke-width="1.2" stroke-opacity=".45" stroke-dasharray="2 6"/>`;
    if (i === 0) s += playerToken(c.x, c.y, { ring: C.red });
  });
  const c0 = slots[0];
  if (k === 1) {
    s += tag(224, 104, "危险区", C.red);
    s += arrow(`M 238 150 Q 292 162 322 195`, "blue", { uid, w: 3, dash: "2 7" });
    s += destinationToken(336, 198);
    s += text(224, 233, "玩家", { fs: 18, anchor: "middle" });
  } else {
    s += tag(c0.x, Math.max(20, c0.y - c0.r - 20), "危险区", C.red);
    s += arrow(`M ${c0.x + 18} ${c0.y + c0.r - 2} L ${c0.x + 38} ${c0.y + c0.r + 18}`, "blue", { uid, w: 2.6, dash: "2 6" });
  }
  if (missing) s += text(c0.x + c0.r + 22, c0.y + 26, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 7 donut — 环形危险带，外圈安全；count 是同心波次（最多 4 圈线） */
scenes.donut = ({ uid, count, labels, notes }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 6);
  let s = floorBase(uid);
  const cx = 224, cy = 141, ro = 112, ri = 62;
  s += `<path class="tm4-hazard" d="${ringPath(cx, cy, ro, ri)}" fill="url(#${uid}-haz)" fill-rule="evenodd" stroke="${C.red}" stroke-width="2.5"/>`;
  for (let i = 1; i < k; i += 1) {
    const r = ri + ((ro - ri) * i) / k;
    s += `<circle class="tm4-wave" cx="${cx}" cy="${cy}" r="${n(r)}" fill="none" stroke="${C.red}" stroke-width="1.6" stroke-opacity=".65" stroke-dasharray="4 5"/>`;
  }
  s += tag(cx, cy - (ro + ri) / 2, "危险区", C.red);
  s += tag(cx, cy, "内圈", C.muted);
  const txt = labels.join("") + notes;
  if (/扩|向外|外扩|扩散/.test(txt)) {
    for (const a of [45, 135, 225, 315]) {
      const t = (a * Math.PI) / 180;
      s += arrow(`M ${n(cx + Math.cos(t) * (ri + 6))} ${n(cy + Math.sin(t) * (ri + 6))} L ${n(cx + Math.cos(t) * (ro + 16))} ${n(cy + Math.sin(t) * (ro + 16))}`, "red", { uid, w: 2.8 });
    }
  } else if (/收|向内|缩小|内收/.test(txt)) {
    for (const a of [45, 135, 225, 315]) {
      const t = (a * Math.PI) / 180;
      s += arrow(`M ${n(cx + Math.cos(t) * (ro + 16))} ${n(cy + Math.sin(t) * (ro + 16))} L ${n(cx + Math.cos(t) * (ri + 6))} ${n(cy + Math.sin(t) * (ri + 6))}`, "red", { uid, w: 2.8 });
    }
  }
  s += playerToken(cx - 22, cy + 8, { ring: C.green });
  s += playerToken(cx + 22, cy + 12);
  if (missing) s += text(330, 78, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 8 tank — 首领的红线指向当前目标；有换仇语义词时再画第二位玩家与蓝色交接弧 */
scenes.tank = ({ uid, labels, title, notes }) => {
  let s = floorBase(uid);
  const swap = /换仇|换T|换坦|接仇|接回|强仇|嘲讽|换目标/.test(title + labels.join("") + notes);
  const bx = 224, by = 72;
  const ax = swap ? 132 : 250, ay = 206;
  s += bossToken(bx, by, uid);
  s += playerToken(ax, ay, { ring: C.red });
  s += arrow(`M 210 102 Q 164 132 ${ax === 132 ? 140 : 236} 190`, "red", { uid, w: 3 });
  if (swap) {
    s += playerToken(320, 206, { ring: C.blue });
    s += arrow(`M 152 224 Q 224 264 298 224`, "blue", { uid, w: 3, dash: "2 7" });
    s += text(320, 242, "玩家", { fs: 18, anchor: "middle" });
  }
  s += text(ax, 242, "玩家", { fs: 18, anchor: "middle" });
  s += text(bx, 36, "首领", { fs: 18, anchor: "middle" });
  return { svg: s, h: M };
};

/* 9 interrupt — 首领读条环 + 玩家指向首领的打断箭头 */
scenes.interrupt = ({ uid }) => {
  let s = floorBase(uid);
  const bx = 214, by = 156;
  s += `<circle cx="${bx}" cy="${by}" r="62" fill="none" stroke="#27425F" stroke-width="9"/>`;
  const a0 = (-90 * Math.PI) / 180;
  const a1 = (150 * Math.PI) / 180;
  const x0 = bx + Math.cos(a0) * 62, y0 = by + Math.sin(a0) * 62;
  const x1 = bx + Math.cos(a1) * 62, y1 = by + Math.sin(a1) * 62;
  s += `<path d="M ${n(x0)} ${n(y0)} A 62 62 0 1 1 ${n(x1)} ${n(y1)}" fill="none" stroke="${C.amber}" stroke-width="9" stroke-linecap="round"/>`;
  s += tag(bx, by - 79, "读条", C.amber);
  s += bossToken(bx, by, uid);
  s += text(bx - 74, by + 6, "首领", { fs: 18, anchor: "end" });
  s += playerToken(336, 232, { ring: C.blue });
  s += arrow(`M 318 220 L 276 190`, "blue", { uid, w: 3 });
  s += tag(355, 202, "打断", C.blue);
  s += text(336, 258, "玩家", { fs: 18, anchor: "middle" });
  return { svg: s, h: M };
};

/* 10 adds — 一圈小怪走向首领；玩家用蓝箭头转火第一只 */
scenes.adds = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 6);
  let s = floorBase(uid);
  const bx = 342, by = 146;
  const slots = {
    1: [[140, 96]],
    2: [[146, 88], [96, 178]],
    3: [[126, 80], [88, 150], [126, 220]],
    4: [[140, 70], [86, 118], [86, 192], [140, 238]],
    5: [[150, 66], [95, 104], [68, 156], [95, 208], [150, 244]],
    6: [[160, 62], [110, 88], [76, 132], [76, 188], [110, 232], [160, 252]],
  }[k];
  slots.forEach(([x, y], i) => {
    s += addToken(x, y, {});
    const dx = bx - x, dy = by - y;
    const d = Math.hypot(dx, dy);
    const ux = dx / d, uy = dy / d;
    s += arrow(`M ${n(x + ux * 17)} ${n(y + uy * 17)} L ${n(x + ux * (d - 40))} ${n(y + uy * (d - 40))}`, "red", { uid, w: 2.2, dash: "2 6" });
    if (i === 0) s += `<rect x="${x - 22}" y="${y - 22}" width="44" height="44" rx="9" fill="none" stroke="${C.blue}" stroke-width="2" stroke-dasharray="4 4"/>`;
  });
  s += bossToken(bx, by, uid);
  s += text(bx, 96, "首领", { fs: 18, anchor: "middle" });
  s += playerToken(274, 234); s += playerToken(300, 234);
  s += text(287, 255, "玩家", { fs: 18, anchor: "middle" });
  s += arrow(`M 262 222 Q 208 166 160 110`, "blue", { uid, w: 3 });
  s += tag(232, 138, "转火", C.blue);
  if (missing) s += text(slots[0][0] + 32, slots[0][1] + 22, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 11 kite — 扇内被点玩家沿蓝色路径带出扇形到终点旗标 */
scenes.kite = ({ uid, angle }) => {
  let s = floorBase(uid);
  const bx = 110, by = CY;
  const half = angle === null ? 32 : angle / 2;
  let R = 150;
  if (angle !== null) {
    if (angle >= 360) R = 118;
    else {
      R = Math.min(150, 108 / Math.max(0.32, Math.sin((half * Math.PI) / 180)));
      if (half > 90) R = Math.min(R, (bx - 28) / Math.max(0.12, -Math.cos((half * Math.PI) / 180)));
    }
  }
  if (angle !== null && angle >= 360) {
    s += `<circle class="tm4-hazard" cx="${bx}" cy="${by}" r="${R}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.6"/>`;
  } else {
    s += `<path class="tm4-hazard" d="${wedgePath(bx, by, R, half)}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.6"${angle === null ? ' stroke-dasharray="8 6"' : ""}/>`;
  }
  const tr = Math.min(112, R - 16);
  const tx = bx + tr, ty = by;
  s += `<circle cx="${n(tx)}" cy="${ty}" r="26" fill="#6FC2FF" fill-opacity=".12" stroke="${C.blue}" stroke-width="2.2" stroke-dasharray="4 4"/>`;
  s += playerToken(tx, ty, { ring: C.blue });
  const hugeArc = angle !== null && angle < 360 && half > 90;
  s += tag(hugeArc ? bx + R * 0.55 : bx + R * 0.58 * Math.cos((half * 0.62 * Math.PI) / 180), hugeArc ? by + R * 0.55 : by + R * 0.58 * Math.sin((half * 0.62 * Math.PI) / 180), "危险区", C.red);
  if (angle !== null && angle < 360) s += degreeBadge(hugeArc ? bx + R : bx + R * 0.42, hugeArc ? by - 76 : by - 34, angle);
  if (angle !== null && angle >= 360) s += degreeBadge(bx + R + 30, by - 22, 360);
  if (hugeArc) {
    // >180° kite: the only safe spot is the narrowed back gap; run there, no "rest of group" in the hazard.
    const safeHalf = 180 - half;
    const da = ((180 + safeHalf * 0.88) * Math.PI) / 180;
    const dx = bx + Math.cos(da) * 82, dy = by + Math.sin(da) * 82;
    s += arrow(`M ${n(tx + 8)} ${n(ty + 10)} C 150 230 70 200 ${n(dx + 14)} ${n(dy + 16)}`, "blue", { uid, w: 3.2 });
    s += destinationToken(dx, dy);
    s += text(tx, ty - 30, "玩家", { fs: 18, anchor: "middle" });
  } else {
    // escape path to the far empty corner
    s += arrow(`M ${n(tx + 14)} ${n(ty + 10)} C 300 172 338 204 352 226`, "blue", { uid, w: 3.2 });
    s += destinationToken(366, 236);
    // the rest of the group stays behind the boss
    s += playerToken(52, 214); s += playerToken(77, 214);
    s += text(66, 194, "玩家", { fs: 18, anchor: "middle" });
  }
  s += bossToken(bx, by, uid);
  s += text(bx, by - 38, "首领", { fs: 18, anchor: "middle" });
  return { svg: s, h: M };
};

/* 12 dispel — 单一状态块 + 蓝色处理弧；不做任何配对连线 */
scenes.dispel = ({ uid }) => {
  let s = floorBase(uid);
  const cx = 224, cy = 148;
  s += `<circle cx="${cx}" cy="${cy}" r="58" fill="#CFB0FF" fill-opacity=".08" stroke="${C.violet}" stroke-width="2" stroke-dasharray="2 7"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="${C.violet}" stroke-width="1.2" stroke-opacity=".5" stroke-dasharray="4 5"/>`;
  s += `<rect x="${cx - 40}" y="${cy - 27}" width="80" height="54" rx="14" fill="#2B1C3E" stroke="${C.violet}" stroke-width="2.2"/>`;
  s += `<text x="${cx}" y="${cy + 8}" font-size="21" font-weight="700" fill="#E8DAFF" text-anchor="middle">状态</text>`;
  s += arrow(`M 122 104 C 166 40 292 40 334 100`, "blue", { uid, w: 3.4 });
  s += tag(360, 116, "处理", C.blue);
  return { svg: s, h: M };
};

/* 13 move — 起点玩家沿外圈蓝路径离开到终点旗标，count 个停点 */
scenes.move = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 0 : Math.max(0, count);
  const k = Math.min(total, 6);
  let s = floorBase(uid);
  const p0 = [186, 158], p1 = [118, 226], p2 = [214, 262], p3 = [352, 224];
  const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]}`;
  s += arrow(d, "blue", { uid, w: 3.2, dash: "2 7" });
  for (let i = 0; i < k; i += 1) {
    const pt = cubicPoint(p0, p1, p2, p3, (i + 1) / (k + 1));
    s += `<circle class="tm4-stop" cx="${n(pt.x)}" cy="${n(pt.y)}" r="6" fill="#0A1728" stroke="${C.blue}" stroke-width="2.4"/>`;
    s += `<circle cx="${n(pt.x)}" cy="${n(pt.y)}" r="2" fill="${C.blue}"/>`;
  }
  s += playerToken(186, 158, { ring: C.red });
  s += text(186, 136, "玩家", { fs: 18, anchor: "middle" });
  s += destinationToken(352, 224);
  s += tag(68, 244, "外圈", C.muted);
  if (missing) s += text(300, 150, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 14 clockwise — 停点按顺时针等分在椭圆环上，中央是首领 */
scenes.clockwise = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 4 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const cx = 224, cy = 141, rx = 142, ry = 92;
  const pts = [];
  for (let i = 0; i < k; i += 1) {
    const th = ((135 + (i * 360) / k) * Math.PI) / 180;
    pts.push({ x: cx + Math.cos(th) * rx, y: cy + Math.sin(th) * ry, th });
  }
  if (k > 1) {
    for (let i = 0; i < k; i += 1) {
      const a = pts[i].th + (14 * Math.PI) / 180;
      const b = pts[i].th + ((360 / k - 14) * Math.PI) / 180;
      const x0 = cx + Math.cos(a) * rx, y0 = cy + Math.sin(a) * ry;
      const x1 = cx + Math.cos(b) * rx, y1 = cy + Math.sin(b) * ry;
      s += arrow(`M ${n(x0)} ${n(y0)} A ${rx} ${ry} 0 0 1 ${n(x1)} ${n(y1)}`, "blue", { uid, w: 2.8 });
    }
  }
  pts.forEach((p, i) => {
    s += playerToken(p.x, p.y, { ring: i === 0 ? C.blue : null });
  });
  s += bossToken(cx, cy, uid);
  s += text(cx, cy - 38, "首领", { fs: 18, anchor: "middle" });
  if (k > 1) s += tag(386, 244, "顺时针", C.blue);
  s += text(40, 42, "外圈", { fs: 18, fill: C.muted });
  if (missing) s += text(pts[0].x + 34, pts[0].y + 20, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 15 delivery — 红色落点 + 从天而降的红色虚线弹道 + 离开落点的玩家 */
scenes.delivery = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 4);
  let s = floorBase(uid);
  const slots = k === 1 ? [{ x: 280, y: 172, r: 56 }]
    : k === 2 ? [{ x: 160, y: 120, r: 48 }, { x: 300, y: 190, r: 48 }]
    : k === 3 ? [{ x: 148, y: 108, r: 42 }, { x: 304, y: 108, r: 42 }, { x: 226, y: 216, r: 42 }]
    : [{ x: 140, y: 96, r: 40 }, { x: 308, y: 96, r: 40 }, { x: 140, y: 204, r: 40 }, { x: 308, y: 204, r: 40 }];
  slots.forEach((c, i) => {
    s += `<circle class="tm4-hazard" cx="${c.x}" cy="${c.y}" r="${c.r}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.4"/>`;
    s += `<circle cx="${c.x}" cy="${c.y}" r="${c.r - 7}" fill="none" stroke="${C.red}" stroke-width="1.2" stroke-opacity=".5" stroke-dasharray="3 5"/>`;
    s += arrow(`M ${c.x} ${c.y - c.r - 34} L ${c.x} ${c.y - c.r - 6}`, "red", { uid, w: 2.6, dash: "3 5" });
    if (i === 0) s += tag(c.x, c.y, "落点", C.red);
  });
  const c0 = slots[0];
  if (k === 1) {
    s += destinationToken(124, 222);
    s += arrow(`M 226 190 Q 180 214 144 218`, "blue", { uid, w: 3, dash: "2 7" });
  } else {
    s += destinationToken(372, 248);
    s += arrow(`M ${c0.x + c0.r - 4} ${c0.y + 18} Q 322 230 360 244`, "blue", { uid, w: 2.8, dash: "2 7" });
  }
  if (missing) s += text(336, 138, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 16 pool — 地面持续危险区（红纹圆池），被点玩家离圈到终点旗标 */
scenes.pool = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 4);
  let s = floorBase(uid);
  const slots = k === 1 ? [{ x: 196, y: 172, r: 56 }]
    : k === 2 ? [{ x: 144, y: 150, r: 46 }, { x: 300, y: 150, r: 46 }]
    : k === 3 ? [{ x: 128, y: 112, r: 42 }, { x: 228, y: 202, r: 42 }, { x: 322, y: 112, r: 42 }]
    : [{ x: 132, y: 96, r: 40 }, { x: 316, y: 96, r: 40 }, { x: 132, y: 198, r: 40 }, { x: 316, y: 198, r: 40 }];
  slots.forEach((c, i) => {
    s += `<circle class="tm4-hazard" cx="${c.x}" cy="${c.y}" r="${c.r}" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.5"/>`;
    s += `<circle cx="${c.x}" cy="${c.y}" r="${c.r - 8}" fill="none" stroke="${C.red}" stroke-width="1.2" stroke-opacity=".5" stroke-dasharray="2 6"/>`;
    if (i === 0) s += tag(c.x, c.y, "危险区", C.red);
  });
  if (k === 1) {
    s += destinationToken(316, 222);
    s += arrow(`M 246 198 Q 278 214 300 218`, "blue", { uid, w: 3, dash: "2 7" });
  } else {
    s += destinationToken(376, 242);
  }
  if (missing) s += text(350, 88, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 17 chase — 追兵（1–5 怪）咬住被点玩家，后者沿蓝弧跑到终点旗标 */
scenes.chase = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 5);
  let s = floorBase(uid);
  const tx = 310, ty = 110;
  const slots = {
    1: [[176, 110]],
    2: [[184, 78], [184, 142]],
    3: [[190, 66], [156, 110], [190, 154]],
    4: [[200, 58], [160, 86], [160, 134], [200, 162]],
    5: [[196, 58], [152, 80], [132, 110], [152, 140], [196, 162]],
  }[k];
  let nearest = null;
  slots.forEach(([x, y], i) => {
    s += addToken(x, y);
    const dx = tx - x, dy = ty - y;
    const d = Math.hypot(dx, dy);
    const ux = dx / d, uy = dy / d;
    if (i === 0) {
      nearest = [x, y];
      s += arrow(`M ${n(x + ux * 16)} ${n(y + uy * 16)} L ${n(tx - ux * 30)} ${n(ty - uy * 30)}`, "red", { uid, w: 2.8 });
    }
  });
  s += playerToken(tx, ty, { ring: C.blue });
  s += text(tx, ty - 28, "玩家", { fs: 18, anchor: "middle" });
  s += arrow(`M ${tx + 16} ${ty + 12} C 360 160 380 198 366 226`, "blue", { uid, w: 3.2, dash: "2 7" });
  s += destinationToken(360, 234);
  s += playerToken(92, 232); s += playerToken(116, 232);
  s += text(104, 254, "玩家", { fs: 18, anchor: "middle" });
  s += tag(236, 110, "追击", C.red);
  if (missing) s += text(nearest[0] - 24, nearest[1] + 24, "…", { fs: 22, fill: C.muted });
  return { svg: s, h: M };
};

/* 18 swap — 左右两座换位台，玩家按对站位，蓝色平行箭头表示换位；A/B 点标签仅在精确等值时才贴上 */
scenes.swap = ({ uid, labels, count }) => {
  const missing = count === null;
  const total = missing ? 2 : Math.max(2, count);
  const perSide = Math.max(1, Math.round(total / 2));
  let s = floorBase(uid);
  const direct = labels.filter((l) => /^\s*[A-ZＡ-Ｚa-z]\s*点\s*$/.test(l)).slice(0, 2);
  s += `<rect x="34" y="62" width="162" height="162" rx="16" fill="#6FC2FF" fill-opacity=".05" stroke="${C.blue}" stroke-opacity=".65" stroke-width="1.8" stroke-dasharray="3 7"/>`;
  s += `<rect x="252" y="62" width="162" height="162" rx="16" fill="#6FC2FF" fill-opacity=".05" stroke="${C.blue}" stroke-opacity=".65" stroke-width="1.8" stroke-dasharray="3 7"/>`;
  if (direct[0]) s += `<text x="115" y="92" font-size="21" font-weight="700" fill="${C.blue}" text-anchor="middle">${esc(direct[0])}</text>`;
  if (direct[1]) s += `<text x="333" y="92" font-size="21" font-weight="700" fill="${C.blue}" text-anchor="middle">${esc(direct[1])}</text>`;
  for (let i = 0; i < perSide; i += 1) {
    const dy = (i - (perSide - 1) / 2) * 34;
    s += playerToken(115, 154 + dy);
    s += playerToken(333, 154 + dy);
  }
  s += arrow(`M 198 104 H 248`, "blue", { uid, w: 3 });
  s += arrow(`M 250 192 H 200`, "blue", { uid, w: 3 });
  s += text(224, 252, "玩家", { fs: 18, anchor: "middle" });
  if (missing) s += text(333, 214, "…", { fs: 22, fill: C.muted, anchor: "middle" });
  return { svg: s, h: M, directLabels: direct };
};

/* 19 aoe — 全场范围：整块场地铺满危险斜纹与脉冲环，不按 count 画人数 */
scenes.aoe = ({ uid }) => {
  let s = floorBase(uid);
  s += `<path class="tm4-hazard" d="M46 15 H402 L430 43 V239 L402 267 H46 L18 239 V43 Z" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="3"/>`;
  for (const r of [70, 108, 146]) {
    s += `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${C.red}" stroke-width="1.6" stroke-opacity=".35" stroke-dasharray="2 8"/>`;
  }
  s += playerToken(92, 84); s += playerToken(360, 82); s += playerToken(360, 212);
  s += text(72, 76, "玩家", { fs: 18, anchor: "end" });
  s += bossToken(CX, CY, uid);
  s += text(CX, CY - 38, "首领", { fs: 18, anchor: "middle" });
  s += tag(CX, 216, "全场", C.red, { fs: 22 });
  return { svg: s, h: M };
};

/* 20 pillars — 只画可证明的柱体与柱体危险圈；不声称中心安全，也不放玩家 */
scenes.pillars = ({ uid, count }) => {
  const missing = count === null;
  const total = missing ? 1 : Math.max(1, count);
  const k = Math.min(total, 8);
  let s = floorBase(uid);
  const slots = [];
  if (k === 4) {
    slots.push([122, 78], [326, 78], [122, 188], [326, 188]);
  } else {
    for (let i = 0; i < k; i += 1) {
      const th = (-90 + (i * 360) / k) * Math.PI / 180;
      slots.push([CX + Math.cos(th) * 146, CY + Math.sin(th) * 90]);
    }
  }
  slots.forEach(([x, y]) => {
    s += `<circle class="tm4-hazard" cx="${n(x)}" cy="${n(y)}" r="25" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="2.2"/>`;
    s += pillarToken(x, y, { s: 11 });
  });
  return { svg: s, h: M };
};

/* 21 debuff — 紫色减益光环 + 原样 ×N 计数牌（不画 N 颗珠） */
scenes.debuff = ({ uid, labels, title, notes, count }) => {
  let s = floorBase(uid);
  const bossy = /首领|BOSS|Boss|boss/.test(title + labels.join(""));
  const cx = 224, cy = 138;
  s += `<circle cx="${cx}" cy="${cy}" r="52" fill="#CFB0FF" fill-opacity=".08" stroke="${C.violet}" stroke-width="2" stroke-dasharray="2 7"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="40" fill="none" stroke="${C.violet}" stroke-width="1.2" stroke-opacity=".55"/>`;
  if (bossy) { s += bossToken(cx, cy, uid); s += text(cx - 66, cy + 6, "首领", { fs: 18, anchor: "end" }); }
  else { s += playerToken(cx, cy, { r: 12, ring: C.violet }); s += text(cx - 48, cy + 6, "玩家", { fs: 18, anchor: "end" }); }
  s += tag(cx, cy - 66, "减益", C.violet);
  if (count !== null) s += tag(cx + 70, cy + 4, `× ${count}`, C.violet, { anchor: "start", fs: 22 });
  if (/驱散|远离|换|出人群|离开|停手|消|躲|清除|踩/.test(labels.join("") + notes)) {
    s += arrow(`M ${cx + 62} ${cy + 30} Q 288 170 336 200`, "blue", { uid, w: 3, dash: "2 7" });
    s += playerToken(358, 208, { ring: C.green });
  }
  return { svg: s, h: M };
};

/* 22 priority / 23 other — 非空间类：不做假地图，用“行动序列”面板，steps = labels 原文按数据顺序 */
function renderSequence({ uid, labels, kind }) {
  const items = labels.length ? labels : ["机制示意"];
  const fs = 22;
  const lh = 31;
  const xText = 80;
  const maxW = 356;
  const rows = items.map((l) => wrapText(l, fs, maxW));
  let y = 18;
  const boxes = [];
  rows.forEach((lines) => {
    const h = lines.length * lh + 18;
    boxes.push({ y, h, lines });
    y += h;
  });
  const h = y + 14;
  let s = `<rect x="16" y="0" width="448" height="${h}" rx="16" fill="${C.panel}"/>`;
  s += `<rect x="16.75" y="0.75" width="446.5" height="${h - 1.5}" rx="15.25" fill="none" stroke="#223E5D" stroke-width="1.5"/>`;
  const centers = boxes.map((b) => b.y + 20);
  if (boxes.length > 1) s += `<line x1="48" y1="${centers[0]}" x2="48" y2="${centers[centers.length - 1]}" stroke="#2C4B6F" stroke-width="2"/>`;
  boxes.forEach((b, i) => {
    const cy = centers[i];
    const isFirst = i === 0;
    if (i > 0) s += `<line x1="78" y1="${b.y}" x2="448" y2="${b.y}" stroke="#1B3552" stroke-width="1"/>`;
    if (isFirst) s += `<rect x="16" y="${b.y + 1}" width="4" height="${b.h - 2}" rx="2" fill="${C.blue}"/>`;
    s += `<circle cx="48" cy="${cy}" r="15" fill="${isFirst ? C.blue : "#122B45"}" stroke="${isFirst ? C.blue : "#4E7BA8"}" stroke-width="1.5"/>`;
    s += `<text class="tm4-stepno" x="48" y="${cy + 7.2}" font-size="21" font-weight="700" fill="${isFirst ? "#06131F" : "#D8E8FA"}" text-anchor="middle">${i + 1}</text>`;
    b.lines.forEach((line, li) => {
      s += text(xText, b.y + 28 + li * lh, line, { fs, fill: C.ink, weight: 500, halo: false, cls: "tm4-label" });
    });
  });
  return { svg: s, h, directLabels: [] };
}
scenes.priority = (ctx) => renderSequence(ctx);
scenes.other = (ctx) => renderSequence(ctx);


/* ─────────────────────────── v4.2 semantic gate ─────────────────────────── */
/* 只有文本给出了足够的动作/形状证据才画空间图；否则退到非空间提示卡，绝不套模板。
   gate 只用于数据属性/验证报告，不显示给用户。 */
const SPATIAL_MODEL = {
  spread: 1, stack: 1, soak: 1, cone: 1, line: 1, circle: 1, donut: 1,
  interrupt: 1, adds: 1, kite: 1, move: 1, delivery: 1, pool: 1,
  chase: 1, swap: 1, aoe: 1, pillars: 1,
};

/* soak 的 count 没有类型字段：只有原文明确给出“几处圈”才敢把它当分担区数量。
   count=1 只要有圈/落点形态即可；>=2 必须能找到明确的数量词，否则回退提示卡。 */
function soakZoneCountProvable(flat, count) {
  if (!(count > 0)) return false;
  if (count === 1) return /(圈|落点|区域|格|气场)/.test(flat);
  const numerals = { 2: "两|二", 3: "三", 4: "四", 5: "五", 6: "六" }[count];
  if (!numerals) return false;
  const q = `(?:${count}|${numerals})`;
  if (new RegExp(`${q}\\s*(?:个|处|座|块)[^，。；]{0,6}?(?:圈|落点|区域|气场|格)`).test(flat)) return true;
  if (new RegExp(`${q}\\s*枚`).test(flat) && /(圈|落点)/.test(flat)) return true;
  if (count === 2 && /(两边|两侧)/.test(flat)) return true;
  if (new RegExp(`${numerals}\\s*(?:人|名)[^，。；]{0,10}?(?:脚底|每人|各自)[^，。；]{0,10}?(?:圈|区域|范围)`).test(flat)) return true;
  return false;
}

export function analyzeDiagram(diagram) {
  const d = diagram && typeof diagram === "object" && !Array.isArray(diagram) ? diagram : {};
  const kind = KINDSET.has(d.kind) ? d.kind : "other";
  const kindLabel = V4_KIND_LABEL[kind] || V4_KIND_LABEL.other;
  const title = plainText(d.title) || "机制示意";
  const labels = (Array.isArray(d.labels) ? d.labels : []).map((x) => plainText(x)).filter((x) => x !== "");
  const notesRaw = Array.isArray(d.notes) ? d.notes.map((x) => String(x ?? "")).join("") : String(d.notes ?? "");
  const notes = notesRaw.trim();
  const count = countOf(d);
  const hasCount = count !== null && count > 0;
  const angle = angleOf(d);
  const flat = `${title}${labels.join("")}${notes}`.replace(/\s+/g, "");
  const typed = (unit) => (hasCount ? `${count} ${unit}` : null);
  const advisory = (gate, model = "advisory") => ({ kind, kindLabel, title, labels, notes, count, angle, mode: "advisory", model, gate, countText: null, angleText: null });
  const state = (model, gate, countText = null) => ({ kind, kindLabel, title, labels, notes, count, angle, mode: "state", model, gate, countText, angleText: null });
  const spatial = (model, gate, extra = {}) => ({ kind, kindLabel, title, labels, notes, count, angle, mode: "spatial", model, gate, countText: extra.countText ?? null, angleText: extra.angleText ?? null });
  const sequence = () => ({ kind, kindLabel, title, labels, notes, count, angle, mode: "sequence", model: "actionSequence", gate: "non-spatial-sequence", countText: null, angleText: null });
  const has = (re) => re.test(flat);

  if (kind === "priority" || kind === "other") return sequence();

  if (kind === "debuff") {
    return state("statusLayers", "debuff-status-card", hasCount && /层|叠到.{0,4}层|叠.{0,3}层/.test(flat) ? typed("层") : null);
  }
  if (kind === "tank") return advisory("tank-role-unknown");
  if (kind === "clockwise") return advisory("clockwise-actor-unknown");
  if (kind === "dispel") return advisory("dispel-relation-not-spatial");

  if (kind === "spread") {
    if (hasCount && count > 8) return advisory("spread-count-out-of-range");
    const marked = has(/(被点|点名|中招|锁定|各自|每人)/) &&
      has(/(各自|分头|分开|散开|出人群|离开人群|带出大团|带出人群|往外|到外|离开大团)/) &&
      has(/(圈|脚下|脚底)/);
    if (marked) return spatial("spreadMarked", "spread-marked-people", { countText: typed("人") });
    const radial = has(/(方向.{0,8}散开|向.{0,4}散开|向四周|四散|朝.{0,8}方向)/) &&
      has(/(散|喷|射|弹出|弹射)/) && !marked;
    if (radial) return spatial("spreadRadial", "spread-radial-directions", { countText: typed("个方向") });
    return advisory("spread-shape-or-action-unclear");
  }

  if (kind === "stack") {
    if (has(/(层数|叠一|叠到|叠满|叠层|骨裂|层变|最多叠|第.{0,3}层|叠.{0,3}层|每层)/)) {
      return state("stackLayers", "stack-layers-state", hasCount ? typed("层") : null);
    }
    if (hasCount && count > 9) return advisory("stack-count-out-of-range");
    if (has(/(抱团|集合|靠近|靠拢|贴紧|聚拢|合拢|站一起)/)) {
      return spatial("stackGather", "stack-gather", { countText: typed("人") });
    }
    return advisory("stack-not-gather");
  }

  if (kind === "soak") {
    if (hasCount && count > 6) return advisory("soak-count-out-of-range");
    const isSoak = has(/(分担|分摊|承伤)/) && has(/(圈|区域|站位)/) &&
      has(/(进圈|站圈|踩圈|圈里|圈内|黄圈|蓝圈|白圈|气圈|圈中|进.?圈)/) &&
      !has(/(中场|面向去挡|去挡|球|光球|白球)/);
    if (isSoak) {
      // count 没有类型字段：缺失不画；有值但原文不能证明它说的是“几处圈”也回退。
      if (!hasCount) return advisory("soak-count-missing");
      if (!soakZoneCountProvable(flat, count)) return advisory("soak-count-unit-ambiguous");
      return spatial("soakZone", "soak-circle-explicit", { countText: typed("处") });
    }
    return advisory("soak-zone-not-explicit");
  }

  if (kind === "cone") {
    if (angle === null || angle < 1 || angle > 270) return advisory("cone-angle-missing-or-full-round");
    if (has(/(六尺范围|6\s*尺范围|范围内.{0,8}所有人|所有人|全周|360|环形范围|四周)/)) return advisory("cone-not-forward-sector");
    if (has(/(进圈|站进|走进去|承伤|分担|扑|跃|跳|滚动|追击|两处|同时.{0,6}扇形|两侧.{0,4}扇形)/)) return advisory("cone-action-not-dodge-sector");
    if (has(/(正面|面前|面向|扇形|扇风|扇区)/) && has(/(躲|绕|背|侧|别站|离开|穿|退)/)) {
      return spatial("frontCone", "cone-forward-avoidance", { angleText: `${Math.round(angle)}°` });
    }
    return advisory("cone-not-forward-avoidance");
  }

  if (kind === "line") {
    if (hasCount && count > 8) return advisory("line-count-out-of-range");
    if (has(/(进.{0,8}(分担|矩形)|分担|承伤|每命中一人消|起跳|扶摇|滞空)/)) return advisory("line-soak-or-jump-not-dodge");
    const marked = has(/(最远|被点|点名|各自|朝.{0,8}方向|从首领到玩家|连线)/) &&
      has(/(直线|长条|矩形|路径|连线|弹道)/) &&
      has(/(带出|拉出|散开|别.{0,4}(穿|站)|让开|躲|离开)/) &&
      has(/(人|玩家|输出|远程|奶)/);
    if (marked) return spatial("lineMarked", "line-marked-people", { countText: typed("人") });
    const simple = has(/(直线|长条|矩形|风刃|路径)/) &&
      has(/(别站|离开|侧移|横移|穿背|躲|让开|走开|避开)/) &&
      has(/(正面|面向|直扫|扫出|方向|长条|矩形|路径|两侧)/);
    if (simple) return spatial("lineSimple", "line-straight-avoidance", { countText: typed("道") });
    return advisory("line-shape-or-action-unclear");
  }

  if (kind === "circle") {
    if (has(/(跳起来|跳跃|起跳|二段跳|扶摇|滞空|后跳|跳走|跳开)/)) return advisory("circle-jump-tip");
    // “某人进/留在圈里处理，其他人出圈”不是全员逃离红圈，不能用同一条逃生箭头。
    if (has(/(站进.{0,8}圈|站到.{0,8}圈内?|留在.{0,10}圈|待在.{0,10}圈|圈里.{0,4}待|圈内.{0,4}待|其他人.{0,8}(出圈|圈外|出去)|其他.{0,6}(出圈|圈外)|别出圈|不要出圈|圈里别动|圈内别动)/)) {
      return advisory("circle-role-stay-inside-not-escape");
    }
    if (hasCount && count > 4) return advisory("circle-count-out-of-range");
    if (has(/(圈|脚下|落雷|爆炸|点名|落点)/) && has(/(出圈|走开|离开|别站|躲|跑|散开)/) &&
        !has(/(进圈|踩圈|分担|承伤)/)) {
      return spatial("groundCircle", "circle-ground-leave", { countText: typed("个") });
    }
    return advisory("circle-not-ground-leave");
  }

  if (kind === "donut") {
    if (hasCount && count > 6) return advisory("donut-count-out-of-range");
    const whole = has(/(整片|脚底.{0,8}到环边|从.{0,6}脚底|环内全部|全部吃伤害|第一段|第二段)/);
    if (!whole && has(/(内圈安全|内圈.{0,4}安全|外圈.{0,6}环形|环形刀气|站内圈)/)) {
      return spatial("donutRing", "donut-ring-with-safe-inner", { countText: typed("波") });
    }
    return advisory("donut-not-safe-inner-ring");
  }

  if (kind === "interrupt") {
    const prereq = has(/(先.{0,12}(清|踩|打掉|破|站|给|找).{0,16}(才|再)|清完|清掉.{0,8}才|无法打断|才可以?打断|才能打断|先打掉|先踩|先清|前置|破盾后|站对.{0,10}再断)/);
    if (has(/(读条|引导)/) && has(/(打断|断掉|打退|击退|断技能)/) && !prereq) {
      return spatial("interruptCast", "interrupt-readbar");
    }
    return advisory("interrupt-prerequisite-or-unclear");
  }

  if (kind === "adds") {
    if (hasCount && count > 6) return advisory("adds-count-out-of-range");
    if (has(/(植物|式神|风球|光球)/)) return advisory("adds-not-generic-adds");
    const actor = has(/(小怪|水鬼|侍卫|木人|机甲|毒鸠|冰晶花|花|影子|刺客|傀儡|怪)/);
    const spawn = has(/(刷|召|出[一二三四五六七八九十\d]|出现|走向|靠近)/);
    const action = has(/(转火|集火|打掉|清掉|清完|击杀|先碰|打空|集火)/);
    if (actor && spawn && action) return spatial("addsGroup", "adds-spawn-and-focus", { countText: typed("只") });
    return advisory("adds-role-or-action-unclear");
  }

  if (kind === "kite") {
    if (angle === null || angle < 1 || angle > 180) return advisory("kite-angle-missing-or-over-180");
    if (has(/(滚球|滚动|扑跃|追击|追|陀螺|引导|带球|绕场|带面向|标记点)/)) return advisory("kite-not-sector-kite");
    if (has(/(扇形|面向|正面)/) && has(/(躲|离开|侧移|出扇|绕|别站正面|背面)/)) {
      return spatial("kiteSector", "kite-sector-angle", { angleText: `${Math.round(angle)}°` });
    }
    return advisory("kite-not-sector-kite");
  }

  if (kind === "move") {
    if (hasCount && count > 6) return advisory("move-count-out-of-range");
    if (has(/(锁足|不能移动|无法移动|不许移动|不可移动|定身|抓住|被捆|眩晕)/)) return advisory("move-not-allowed");
    if (has(/(跳起来|起跳|二段跳|扶摇|滞空|后跳)/)) return advisory("move-jump-not-path");
    if (has(/(走|跑|聂云|移动|去|到|带到|沿|绕|穿背|回位|离开|散开|退|回|换场|归位)/) &&
        has(/(半场|外圈|背后|位置|点|圈|场|远处|开怪点|落脚|空场|回位|原地|面向)/)) {
      return spatial("movePath", "move-path-explicit", { countText: typed("处") });
    }
    return advisory("move-destination-unclear");
  }

  if (kind === "delivery") {
    if (has(/(打掉|转火|集火|攻击|击破|拦截|撞掉|拆|射下|打空)/)) return advisory("delivery-requires-attack");
    if (hasCount && count > 4) return advisory("delivery-count-out-of-range");
    if (has(/(落|砸|爆炸|点火|火圈|冰圈|红圈|脚下|落点|落弹)/) &&
        has(/(躲|离开|出圈|散开|别.{0,3}踩|别.{0,3}站|退|走开)/) &&
        !has(/(承伤|分担|进圈)/)) {
      return spatial("deliveryDrop", "delivery-dodge-drop", { countText: typed("个落点") });
    }
    return advisory("delivery-dodge-unclear");
  }

  if (kind === "pool") {
    if (has(/(场边|角落|中间留给|往中间|沿边|靠边|两池|左右|热水|寒水|排成|一排)/)) return advisory("pool-field-layout-not-supported");
    if (hasCount && count > 4) return advisory("pool-count-out-of-range");
    if (has(/(圈|池|地面|毒|火)/) && has(/(出圈|离开|走开|躲|别站|别踩|散开|跑)/)) {
      return spatial("groundPool", "pool-ground-leave", { countText: typed("个圈") });
    }
    return advisory("pool-ground-leave-unclear");
  }

  if (kind === "chase") {
    if (hasCount && count > 5) return advisory("chase-count-out-of-range");
    if (has(/(扶摇|滞空|跳|抱团|标记点|外场.{0,6}绕|绕外场|绕圈|打断|只打真身|打错|真身|分裂|秒杀|转火|集火|打掉|击杀)/)) return advisory("chase-not-simple-kite");
    if (has(/(追|追来|追着|追击)/) && has(/(被点|被追|点名|随机.{0,6}人|目标)/) &&
        has(/(跑|带|走|离开|拉|遛|逃|往.{0,8}(外|点|场)|绕|远离)/)) {
      return spatial("chaseKite", "chase-simple-kite", { countText: typed("只") });
    }
    return advisory("chase-not-simple-kite");
  }

  if (kind === "swap") {
    if (has(/(承担.{0,8}伤害|伤害.{0,8}承担|伤害转给|转给|转移.{0,6}伤害|替.{0,6}承伤)/)) return advisory("swap-damage-transfer-not-swap");
    const swap = has(/(换位|换仇|换T|换坦|换点|换边|换组|交换|互换|对调|接仇|接走)/);
    if (!swap) return advisory("swap-not-swap-language");
    if (count === null) return advisory("swap-count-missing");
    let total = null;
    if (count === 4 && has(/(四个人|四人)/)) total = 4;
    else if (count === 2 && has(/(两个人|两人|一对|二个)/)) total = 2;
    if (total === null || total % 2 !== 0 || total > 6) return advisory("swap-count-ambiguous");
    return spatial("swapPairs", "swap-explicit-people", { countText: `${total} 人` });
  }

  if (kind === "aoe") {
    // “各炸各的/各自/每人自己/以自己为圆心/两两间隔”是个人脚下爆炸，不是整场红斜纹。
    if (has(/(各炸各的|各炸|各自|每个人自己|每人自己|以自己为圆心|以自身为圆心|玩家自己为圆心|自己为圆心|两两.{0,4}间隔)/)) {
      return advisory("aoe-personal-centered-not-full-field");
    }
    const full = has(/(全场|全团|全体|全屏|所有人)/);
    const damage = has(/(伤害|攻击|炸|烧|打|扫|穿透|扣血)/);
    const notTableOrJump = !has(/(认招|跳不跳|决定跳|扶摇|二段跳|起跳|跳跃|跳起来|跳一下|红破|四种|判断|看.{0,8}再)/);
    if (full && damage && notTableOrJump) return spatial("aoeFullField", "aoe-full-field-damage");
    return advisory("aoe-not-full-field-or-judgement-table");
  }

  if (kind === "pillars") {
    if (hasCount && count > 8) return advisory("pillars-count-out-of-range");
    // 柱子是“要跳上去站的平台”时，不能把它画成红色危险区。
    if (has(/(跳上|跳柱|上柱|柱顶|踩柱|站上.{0,4}柱|柱子.{0,4}可站|可站.{0,4}柱|跟着跳|柱子上|周围柱子|落脚)/)) {
      return advisory("pillars-standable-platform-not-hazard");
    }
    if (has(/(风球|球|光剑|剑|躲到|躲在|柱子后|屏风|打掉|单点掉|破坏|清除)/)) return advisory("pillars-not-pillar-hazard");
    if (has(/(立柱|火柱|柱子|冰柱)/) && has(/(别站|危险|伤害|喷发|爆炸|避开|绕开|走开)/)) {
      return spatial("pillarsHazard", "pillars-column-hazard", { countText: typed("根") });
    }
    return advisory("pillars-not-pillar-hazard");
  }

  return advisory("unknown-kind");
}

function legendItemsFor(model, angleText) {
  const hazardModels = new Set(["spreadMarked","spreadRadial","frontCone","lineMarked","lineSimple","groundCircle","donutRing","kiteSector","deliveryDrop","groundPool","aoeFullField","pillarsHazard"]);
  const playerModels = new Set(["spreadMarked","spreadRadial","stackGather","soakZone","frontCone","lineMarked","lineSimple","groundCircle","donutRing","kiteSector","movePath","deliveryDrop","groundPool","chaseKite","swapPairs","aoeFullField"]);
  const items = [];
  if (hazardModels.has(model)) items.push({ k: "hazard", label: "危险区" });
  if (playerModels.has(model)) items.push({ k: "player", label: "玩家" });
  if (new Set(["movePath","kiteSector","circleGround","deliveryDrop","groundPool","chaseKite"]).has(model)) items.push({ k: "dest", label: "终点" });
  if (model === "interruptCast") { items.push({ k: "text", label: "读条", color: C.amber }); items.push({ k: "text", label: "打断", color: C.blue }); }
  if (model === "addsGroup") items.push({ k: "text", label: "转火", color: C.blue });
  if (model === "aoeFullField") items.push({ k: "text", label: "全场", color: C.red });
  if (model === "soakZone") items.push({ k: "text", label: "分担区", color: C.blue });
  if (model === "frontCone" || model === "kiteSector") items.push({ k: "text", label: "正面", color: C.red });
  if (model === "groundPool" || model === "circleGround") items.push({ k: "text", label: "圈外", color: C.green });
  if (model === "chaseKite") items.push({ k: "text", label: "追击", color: C.red });
  if (model === "swapPairs") items.push({ k: "text", label: "换位", color: C.blue });
  if (model === "movePath") items.push({ k: "text", label: "路径", color: C.blue });
  if (angleText) items.push({ k: "angle", label: angleText });
  return items;
}

function legendWidth(item) {
  const icon = item.k === "hazard" || item.k === "player" || item.k === "dest" ? 17 : 0;
  return icon + tw(item.label, LEGEND_FS) + 18;
}

function renderLegend(items, uid) {
  const maxW = 430;
  const gap = 18;
  let x = 24, y = 0, row = 0;
  let s = `<g class="tm4-legend">`;
  for (const item of items) {
    const iw = legendWidth(item) - gap;
    if (x > 24 && x + iw > maxW + 24) { x = 24; row += 1; }
    if (item.k === "hazard") {
      s += `<rect x="${n(x)}" y="${n(y + 2)}" width="15" height="15" rx="3" fill="url(#${uid}-haz)" stroke="${C.red}" stroke-width="1.3"/>`;
      x += 22;
    } else if (item.k === "player") {
      s += `<circle cx="${n(x + 7)}" cy="${n(y + 10)}" r="6" fill="#F2F8FF" stroke="#07101C" stroke-width="2"/>`;
      x += 22;
    } else if (item.k === "dest") {
      s += `<path d="M ${n(x + 7)} ${n(y + 1)} L ${n(x + 14)} ${n(y + 9)} L ${n(x + 7)} ${n(y + 17)} L ${n(x + 0)} ${n(y + 9)} Z" fill="#0A2A24" stroke="${C.green}" stroke-width="1.6"/>`;
      x += 22;
    }
    const yText = y + 23;
    if (item.k === "angle") {
      s += `<g class="tm4-angle"><text x="${n(x)}" y="${n(yText)}" font-size="${LEGEND_FS}" font-weight="700" fill="#FFD9D9">${esc(item.label)}</text></g>`;
    } else {
      s += `<text x="${n(x)}" y="${n(yText)}" font-size="${LEGEND_FS}" font-weight="600" fill="${item.color || C.ink2}">${esc(item.label)}</text>`;
    }
    x += tw(item.label, LEGEND_FS) + gap;
  }
  s += `</g>`;
  return { svg: s, h: (row + 1) * 30 + 8 };
}

/* 非空间提示卡 / 状态层数卡：只按原文编号呈现 labels 与注意事项，不含几何、箭头或安全宣称。 */
function renderAdvisory({ variant, labels, notes }) {
  const isState = variant === "state";
  const accent = isState ? C.violet : C.blue;
  const rowFs = 22, rowLh = 30;
  const noteFs = 21, noteLh = 29;
  const rowItems = labels.map((label) => ({ lines: wrapText(label, rowFs, 356) }));
  let y = 42;
  rowItems.forEach((item) => { item.top = y; y += item.lines.length * rowLh + 14; });
  let noteLines = [];
  let noteTop = y;
  if (notes) {
    noteLines = wrapText(notes, noteFs, 388);
    noteTop = y + 10;
    y = noteTop + 34 + noteLines.length * noteLh + 14;
  }
  const h = Math.max(118, y + 10);
  let s = `<g class="tm4-advisory" data-advisory-variant="${isState ? "state" : "advisory"}">`;
  s += `<rect x="16" y="0" width="448" height="${h}" rx="16" fill="${C.panel}"/>`;
  s += `<rect x="16.75" y="0.75" width="446.5" height="${h - 1.5}" rx="15.25" fill="none" stroke="#223E5D" stroke-width="1.5"/>`;
  s += `<rect x="16" y="18" width="4" height="26" rx="2" fill="${accent}"/>`;
  s += text(32, 36, "按原文编号", { fs: 21, fill: accent, weight: 700, halo: false, cls: "tm4-advisory-kicker" });
  s += text(448, 36, "非空间示意", { fs: 21, fill: C.muted, weight: 500, anchor: "end", halo: false });
  if (!rowItems.length) {
    s += text(34, 82, "未提供编号标签", { fs: 21, fill: C.muted, weight: 500, halo: false, cls: "tm4-emptyhint" });
  }
  rowItems.forEach((item, i) => {
    const cy = item.top + 16;
    s += `<circle cx="42" cy="${n(cy)}" r="13" fill="#102842" stroke="${accent}" stroke-opacity=".55" stroke-width="1.3"/>`;
    s += `<text class="tm4-listno" x="42" y="${n(cy + 7)}" font-size="21" font-weight="700" fill="#E6F0FC" text-anchor="middle">${i + 1}</text>`;
    item.lines.forEach((line, li) => {
      s += text(68, item.top + 23 + li * rowLh, line, { fs: rowFs, fill: C.ink2, weight: 500, halo: false, cls: "tm4-label" });
    });
    if (i < rowItems.length - 1) s += `<line x1="68" y1="${n(item.top + item.lines.length * rowLh + 8)}" x2="448" y2="${n(item.top + item.lines.length * rowLh + 8)}" stroke="#1B3552" stroke-width="1"/>`;
  });
  if (notes) {
    const nh = 34 + noteLines.length * noteLh + 8;
    s += `<rect x="32" y="${n(noteTop)}" width="416" height="${n(nh)}" rx="11" fill="#0B1B2E" stroke="#29415B" stroke-width="1.2"/>`;
    s += text(46, noteTop + 25, "注意事项", { fs: 21, fill: isState ? C.violet : C.amber, weight: 700, halo: false, cls: "tm4-notehead" });
    noteLines.forEach((line, li) => {
      s += text(46, noteTop + 55 + li * noteLh, line, { fs: noteFs, fill: C.ink2, weight: 500, halo: false, cls: "tm4-note" });
    });
  }
  s += `</g>`;
  return { svg: s, h };
}

/* 读屏 <desc> / HTML 图注 / 放大按钮 aria-describedby 共用的完整描述：
   kind 中文名、标题、按数据顺序的全部 labels 原文、notes 原文与“示意”边界。 */
export function diagramDescription(diagram) {
  if (isVisualV5(diagram)) return visualDescription(diagram);
  const info = analyzeDiagram(diagram);
  const parts = [];
  if (info.mode === "spatial") parts.push(`${info.kindLabel}机制示意图。`);
  else if (info.mode === "sequence") parts.push("行动序列。");
  else if (info.mode === "state") parts.push("状态层数卡。");
  else parts.push("机制提示卡。");
  parts.push(`${info.title}。`);
  if (info.labels.length) parts.push(`按编号：${info.labels.map((label, i) => `${i + 1}、${label}`).join("；")}。`);
  else parts.push("本图未提供编号标签。");
  if (info.notes) parts.push(`${info.notes}${/[。！？.!?]$/.test(info.notes) ? "" : "。"}`);
  if (info.mode === "spatial") parts.push("俯视战术示意图，非等比；站位和数量为示意。");
  else if (info.mode === "sequence") parts.push("按数据顺序的行动序列，不含空间几何，不绘制空间示意。");
  else parts.push("本条为机制提示卡，不绘制空间示意；按原文编号阅读。");
  return parts.join("");
}

/* ────────────────────────────── renderDiagram ────────────────────────────── */

export function renderDiagram(diagram) {
  if (diagram && diagram.visual !== undefined && diagram.visual !== null) {
    if (!isVisualV5(diagram)) {
      throw new Error("diagram.visual.schema 必须严格等于 tactical.visual/v5；拒绝回退旧模板猜图");
    }
    return renderVisualV5(diagram);
  }
  const info = analyzeDiagram(diagram);
  const { kind, kindLabel, title, labels, notes, mode, model, gate, countText, angleText } = info;
  const uid = `tm4-${++uidSeq}`;
  const isSeq = mode === "sequence";
  const isSpatial = mode === "spatial";
  const isAdvisory = mode === "advisory" || mode === "state";
  const suffix = isSeq ? "行动序列" : isAdvisory ? (mode === "state" ? "状态层数卡" : "机制提示卡") : undefined;
  const header = renderHeader(kind, title, countText, suffix);
  const mapY = Math.round(header.bottom + 12);

  let body;
  if (isSeq) {
    body = renderSequence({ uid, labels, kind });
  } else if (isAdvisory) {
    body = renderAdvisory({ variant: mode === "state" ? "state" : "advisory", labels, notes });
  } else {
    suppressAnnotations = true;
    try {
      const sceneName = model === "lineMarked" ? "lineMarked" : model === "spreadMarked" ? "spreadMarked" : kind;
      body = scenes[sceneName]({ d: info, kind, uid, labels, notes, count: info.count, angle: info.angle });
    } finally {
      suppressAnnotations = false;
    }
    const legend = renderLegend(legendItemsFor(model, angleText), uid);
    body = { svg: `${legend.svg}<g transform="translate(0 ${legend.h})">${body.svg}</g>`, h: legend.h + (body.h || M) };
  }

  const rows = isSpatial ? briefLines(labels) : [];
  const briefTop = mapY + body.h + 16;
  const briefH = isSpatial ? briefHeight(rows) : 0;
  const hintY = briefTop + briefH + 26;
  const H = Math.round(hintY + 14);

  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const titleSuffix = isSpatial ? "机制示意图" : isSeq ? "行动序列" : "机制提示卡";
  const titleText = `${title}（${titleSuffix}）`;
  const descText = diagramDescription(diagram);

  const countAttr = countText ? ` data-v4-count="${parseInt(countText, 10)}"` : "";
  const angleAttr = angleText ? ` data-v4-angle="${Math.round(info.angle)}"` : "";
  const defsBlock = isSpatial ? defs(uid) : "";
  const footer = isSpatial
    ? text(458, hintY, "非等比示意", { fs: MIN_FS, fill: C.muted, anchor: "end", halo: false })
    : isSeq
      ? text(22, hintY, "按数据顺序 · 示意", { fs: MIN_FS, fill: C.muted, halo: false })
      : text(22, hintY, "按原文编号 · 非空间示意", { fs: MIN_FS, fill: C.muted, halo: false });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="${titleId} ${descId}" font-family='${FONT}' data-diagram-version="${V4_RENDER_VERSION}" data-diagram-kind="${kind}" data-v4="${V4_RENDER_VERSION}" data-v4-kind="${kind}" data-v4-mode="${mode}" data-v4-model="${model}" data-v4-gate="${gate}"${countAttr}${angleAttr} class="diagram-svg diagram-svg--${kind} tm4-svg">
  <title id="${titleId}">${esc(titleText)}</title>
  <desc id="${descId}">${esc(descText)}</desc>
  ${defsBlock}
  <rect width="${W}" height="${H}" rx="20" fill="${C.sheet}"/>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="19.25" fill="none" stroke="#23405F" stroke-width="1.5"/>
  ${header.svg}
  ${isSpatial ? `<g class="tm4-map" transform="translate(0 ${mapY})">${body.svg}</g>` : `<g class="tm4-body" transform="translate(0 ${mapY})">${body.svg}</g>`}
  ${isSpatial ? renderBrief(rows, briefTop).svg : ""}
  ${footer}
</svg>`;
  return svg;
}

/* 兼容导出：旧调用方按 DIAGRAM_KINDS / DIAGRAM_KIND_LABEL / ANGLE_KINDS / DIAGRAM_GENERIC_TEXT 消费。 */
export const DIAGRAM_KINDS = V4_KINDS;
export const DIAGRAM_KIND_LABEL = V4_KIND_LABEL;
export const ANGLE_KINDS = ["cone", "kite"];
export const DIAGRAM_GENERIC_TEXT = V4_LEXICON;

export const _internals = { wrapText, wrapTextBalanced, textWidth: tw, atomize };

export default renderDiagram;
