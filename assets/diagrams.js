/* 机制示意图 · Tactical Board v3 · 原生 ES Module · 零依赖
 *
 * 导出 renderDiagram(diagram) → 完整 SVG 字符串。
 * 构图口径：docs/verification/redesign-audit-and-spec.md §4.9。
 * count 语义（点阵 / 仅徽标 / 忽略）见同节表；angle 只由 cone / kite 消费。
 *
 * 设计不变量：480 宽动态高；白底纯几何；无渐变/纹理/阴影/动画/职业令牌；
 * 可见文字只来自当前 diagram 的 labels/count 与受控的方向结构词；
 * title / notes 只进 <title>/<desc> 与 HTML 图注，不在 SVG 画面重复。
 */

export const DIAGRAM_SPEC_VERSION = "tactical-3";

export const DIAGRAM_KINDS = [
  "spread",
  "stack",
  "soak",
  "cone",
  "line",
  "circle",
  "donut",
  "tank",
  "interrupt",
  "adds",
  "kite",
  "dispel",
  "move",
  "clockwise",
  "priority",
  "delivery",
  "pool",
  "debuff",
  "other",
  "chase",
  "swap",
  "aoe",
  "pillars",
];

export const DIAGRAM_KIND_LABEL = {
  spread: "散开",
  stack: "集合承伤",
  soak: "分担承伤",
  cone: "扇形",
  line: "矩形",
  circle: "圆形点名",
  donut: "环形范围",
  tank: "换仇目标",
  interrupt: "打断互动",
  adds: "转火",
  kite: "引导",
  dispel: "对消驱散",
  move: "位移跳跃",
  clockwise: "绕场",
  priority: "处理顺序",
  delivery: "落弹",
  pool: "地面区域",
  debuff: "减益",
  other: "步骤/处理示意",
  chase: "追击",
  swap: "换位",
  aoe: "全场范围",
  pillars: "立柱",
};

export const ANGLE_KINDS = ["cone", "kite"];

/* 构图函数可以使用的全部固定可见文字。动作词、后果词、职业字一概不在其中。 */
export const DIAGRAM_GENERIC_TEXT = [
  "示意",
  "正面",
  "背面",
  "侧面",
  "外圈",
  "内圈",
  "全场",
  "中央",
  "危险区",
  "安全区",
  "首领",
  "玩家",
  "首",
  "怪",
  "✓",
  "机制示意",
];

const C = {
  ink: "#111827",
  ink2: "#374151",
  muted: "#6B7280",
  line: "#D0D5DD",
  stage: "#F8FAFC",
  danger: "#C81E1E",
  safe: "#067647",
  action: "#155EEF",
  time: "#B54708",
  status: "#6941C6",
  white: "#FFFFFF",
};

const W = 480;
const STAGE = { x: 16, y: 36, w: 448, h: 268 };
const LEGEND_Y = 318;
const LEGEND_TEXT_X = 46;
const LEGEND_WIDTH = 418;
const DIRECT_KINDS = new Set(["priority", "other", "dispel"]);
const SAFE_BOX = { x1: 36, x2: 444, y1: 56, y2: 284 };

let uidSeq = 0;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function n(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function polar(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function plainText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

/* 按实际字宽估算折行：保留连续的数字/百分号/区间，不在它们中间断行。 */
function charWidth(ch, size = 20) {
  if (/\s/.test(ch)) return size * 0.3;
  if (/[0-9A-Za-z.%:–—+×°\/-]/.test(ch)) return size * (ch === "." || ch === ":" ? 0.3 : 0.58);
  if (/[，。、；：！？）\]」』》]/.test(ch)) return size * 0.62;
  if (/[（\[「『《]/.test(ch)) return size * 0.62;
  return size;
}

function measureText(text, size = 20) {
  let width = 0;
  for (const ch of String(text)) width += charWidth(ch, size);
  return width;
}

function wrapText(text, maxWidth, maxLines = 2, size = 20) {
  const value = plainText(text);
  if (!value) return [];
  if (measureText(value, size) <= maxWidth) return [value];
  const tokens = value.match(/\s+|[0-9A-Za-z.%:–—+×°\/-]+|[\s\S]/gu) || [value];
  const starts = [];
  let pos = 0;
  for (const token of tokens) {
    starts.push(pos);
    pos += token.length;
  }
  starts.push(value.length);
  const lineWidth = (a, b) => measureText(value.slice(a, b).trim(), size);
  const boundaries = [0];
  for (let i = 1; i < tokens.length; i += 1) {
    if (!/^\s+$/.test(tokens[i])) boundaries.push(starts[i]);
  }
  boundaries.push(value.length);

  for (let lineCount = 2; lineCount <= maxLines; lineCount += 1) {
    let best = null;
    const walk = (startIdx, used, acc, maxUsed) => {
      const remaining = lineCount - used;
      for (let endIdx = startIdx + 1; endIdx <= tokens.length; endIdx += 1) {
        if (remaining === 1 && endIdx !== tokens.length) continue;
        const a = boundaries[startIdx];
        const b = boundaries[endIdx];
        const w = lineWidth(a, b);
        if (w > maxWidth + 0.5) break;
        const next = acc.concat([[a, b]]);
        const nextMax = Math.max(maxUsed, w);
        if (remaining === 1) {
          if (!best || nextMax < best.max) best = { max: nextMax, cuts: next };
        } else {
          walk(endIdx, used + 1, next, nextMax);
        }
      }
    };
    walk(0, 0, [], 0);
    if (best) return best.cuts.map(([a, b]) => value.slice(a, b).trim()).filter(Boolean);
  }
  // 极端兜底：只按宽度贪心，不截断、不加省略号。
  const out = [];
  let rest = value;
  while (rest) {
    let cut = rest.length;
    while (cut > 1 && measureText(rest.slice(0, cut), size) > maxWidth) cut -= 1;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trimStart();
  }
  return out;
}

function textEl(x, y, value, { size = 20, weight = 500, fill = C.ink, anchor = "start", cls = "", extra = "" } = {}) {
  return `<text${cls ? ` class="${cls}"` : ""} x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${extra}>${esc(value)}</text>`;
}

function multiline(x, firstBaseline, lines, { size = 20, weight = 500, fill = C.ink, lineHeight = 28, cls = "" } = {}) {
  if (lines.length === 1) return textEl(x, firstBaseline, lines[0], { size, weight, fill, cls });
  const spans = lines
    .map((line, i) => `<tspan x="${n(x)}" dy="${i === 0 ? 0 : lineHeight}">${esc(line)}</tspan>`)
    .join("");
  return `<text${cls ? ` class="${cls}"` : ""} x="${n(x)}" y="${n(firstBaseline)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="start">${spans}</text>`;
}

function rectDanger(x, y, w, h, rx = 0, cls = "dg-danger") {
  return `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${C.danger}" fill-opacity=".10" stroke="${C.danger}" stroke-width="2"/>`;
}

function rectAction(x, y, w, h, rx = 0) {
  return `<rect class="dg-action" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${C.action}" fill-opacity=".08" stroke="${C.action}" stroke-width="2"/>`;
}

function circleDanger(cx, cy, r) {
  return `<circle class="dg-danger" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${C.danger}" fill-opacity=".10" stroke="${C.danger}" stroke-width="2"/>`;
}

function circleAction(cx, cy, r) {
  return `<circle class="dg-action" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${C.action}" fill-opacity=".08" stroke="${C.action}" stroke-width="2"/>`;
}

function player(x, y, { halo = false } = {}) {
  const ring = halo
    ? `<circle class="dg-target" cx="${n(x)}" cy="${n(y)}" r="15" fill="none" stroke="${C.action}" stroke-width="2"/>`
    : "";
  return `${ring}<circle class="dg-player" cx="${n(x)}" cy="${n(y)}" r="11" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>`;
}

function boss(x, y) {
  return `<g class="dg-boss"><rect x="${n(x - 20)}" y="${n(y - 20)}" width="40" height="40" rx="8" fill="${C.ink}"/>${textEl(x, y + 7, "首", { size: 20, weight: 700, fill: C.white, anchor: "middle" })}</g>`;
}

function add(x, y, size = 32, showText = true) {
  const half = size / 2;
  return `<g class="dg-add"><rect x="${n(x - half)}" y="${n(y - half)}" width="${size}" height="${size}" rx="${size >= 32 ? 6 : 5}" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>${showText ? textEl(x, y + 6.5, "怪", { size: 18, weight: 600, anchor: "middle" }) : ""}</g>`;
}

function squareObject(x, y, size = 36, cls = "") {
  return `<rect${cls ? ` class="${cls}"` : ""} x="${n(x - size / 2)}" y="${n(y - size / 2)}" width="${size}" height="${size}" rx="6" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>`;
}

function arrowHead(tipX, tipY, fromX, fromY, color, size = 10) {
  const dx = tipX - fromX;
  const dy = tipY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = tipX - ux * size;
  const by = tipY - uy * size;
  const px = -uy * size * 0.55;
  const py = ux * size * 0.55;
  return `<polygon points="${n(tipX)},${n(tipY)} ${n(bx + px)},${n(by + py)} ${n(bx - px)},${n(by - py)}" fill="${color}"/>`;
}

function arrow(x1, y1, x2, y2, color, { dashed = false, width = 3, cls = "dg-arrow", head = 10 } = {}) {
  return `<g class="${cls}"><path d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(y2)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed ? ` stroke-dasharray="5 4"` : ""}/>${arrowHead(x2, y2, x1, y1, color, head)}</g>`;
}

function qArrow(x1, y1, cx, cy, x2, y2, color, { dashed = false, width = 3, cls = "dg-arrow", head = 10 } = {}) {
  return `<g class="${cls}"><path d="M${n(x1)} ${n(y1)} Q${n(cx)} ${n(cy)} ${n(x2)} ${n(y2)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed ? ` stroke-dasharray="5 4"` : ""}/>${arrowHead(x2, y2, cx, cy, color, head)}</g>`;
}

function polyArrow(points, color, { dashed = false, width = 3, cls = "dg-arrow", head = 10 } = {}) {
  const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${n(x)} ${n(y)}`).join(" ");
  const [tx, ty] = points[points.length - 1];
  const [fx, fy] = points[points.length - 2];
  return `<g class="${cls}"><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dashed ? ` stroke-dasharray="5 4"` : ""}/>${arrowHead(tx, ty, fx, fy, color, head)}</g>`;
}

function arcArrow(cx, cy, r, a0, a1, color, { width = 3, head = 10, cls = "dg-arrow" } = {}) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const [tx, ty] = polar(cx, cy, r, a1 + 4);
  return `<g class="${cls}"><path d="M${n(x0)} ${n(y0)} A${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>${arrowHead(x1, y1, tx, ty, color, head)}</g>`;
}

function pin(index, x, y, extraCls = "") {
  return `<g class="dg-pin${extraCls ? ` ${extraCls}` : ""}" transform="translate(${n(x)} ${n(y)})"><circle r="13" fill="${C.white}"/><circle r="11" fill="${C.ink}"/>${textEl(0, 6, String(index), { size: 18, weight: 700, fill: C.white, anchor: "middle" })}</g>`;
}

function countBadge(count) {
  return `<text class="dg-count" x="464" y="23" text-anchor="end" font-size="20" font-weight="600" fill="${C.ink2}">× ${esc(count)}</text>`;
}

function arcWedge(cx, cy, r, half, large) {
  const [x0, y0] = polar(cx, cy, r, -half);
  const [x1, y1] = polar(cx, cy, r, half);
  return `M${n(cx)} ${n(cy)} L${n(x0)} ${n(y0)} A${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)} Z`;
}

function inSafeAnchor(p) {
  return p[0] >= SAFE_BOX.x1 && p[0] <= SAFE_BOX.x2 && p[1] >= SAFE_BOX.y1 && p[1] <= SAFE_BOX.y2;
}

function farEnough(p, chosen, min = 26) {
  return chosen.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= min);
}

function candidateOffsets(obj) {
  const r = obj.r || 12;
  const x = obj.x;
  const y = obj.y;
  return [
    [x + r + 15, y],
    [x - r - 15, y],
    [x, y - r - 16],
    [x, y + r + 16],
    [x + r + 11, y - r - 11],
    [x - r - 11, y - r - 11],
    [x + r + 11, y + r + 11],
    [x - r - 11, y + r + 11],
  ];
}

/* 围绕真实图元外侧找 pin 落点；只做避碰与画布内避让，不改变图元语义。 */
function autoAnchors(objects, count, { min = 26 } = {}) {
  const chosen = [];
  if (!objects.length) return chosen;
  for (let i = 0; i < count; i += 1) {
    let placed = null;
    const start = i % objects.length;
    for (let step = 0; step < objects.length * 6 && !placed; step += 1) {
      const obj = objects[(start + step) % objects.length];
      const offsets = candidateOffsets(obj);
      for (let k = 0; k < offsets.length; k += 1) {
        const order = (k + Math.floor(i / objects.length) * 3 + step) % offsets.length;
        const p = offsets[order];
        if (inSafeAnchor(p) && farEnough(p, chosen, min)) {
          placed = p;
          break;
        }
      }
    }
    if (!placed) {
      // 最后才在安全框内找空位；正常数据不会走到这里。
      const grid = [
        [62, 72], [416, 72], [62, 268], [416, 268], [130, 62], [350, 62], [130, 278], [350, 278],
        [240, 62], [240, 278], [54, 170], [426, 170], [90, 110], [390, 110], [90, 230], [390, 230],
      ];
      placed = grid.find((p) => farEnough(p, chosen, min)) || grid[Math.min(i, grid.length - 1)];
    }
    chosen.push(placed);
  }
  return chosen;
}

function wrapLegend(labels) {
  let top = LEGEND_Y;
  const rows = labels.map((label, index) => {
    const lines = wrapText(label, LEGEND_WIDTH, 2, 20);
    const height = lines.length * 28 + 6;
    const row = { index: index + 1, label, lines, top, height, cy: top + height / 2 };
    top += height;
    return row;
  });
  return { rows, bottom: top };
}

function legendSvg(layout, uid) {
  if (!layout || !layout.rows.length) return "";
  const rows = layout.rows
    .map((row) => {
      const baseline = row.top + 24;
      const text = multiline(LEGEND_TEXT_X, baseline, row.lines, { size: 20, weight: 500, lineHeight: 28, cls: "dg-label" });
      return `<g class="dg-legend__row">${pin(row.index, 27, row.cy)}${text}</g>`;
    })
    .join("");
  return `<g class="dg-legend" data-legend-for="${uid}">${rows}</g>`;
}

function directRowLayout(labels, { startY = 54, width = 416, x = 32 } = {}) {
  const rows = [];
  let top = startY;
  for (const label of labels) {
    const lines = wrapText(label, width - 76, 2, 20);
    const height = Math.max(36, lines.length * 28 + 8);
    rows.push({ label, lines, top, height });
    top += height + 4;
  }
  return { rows, bottom: top - 4 };
}

function stepRowsSvg(labels, { startY = 54, accentFirst = false } = {}) {
  if (!labels.length) return { body: "", bottom: startY };
  const compact = labels.length >= 6;
  const rows = [];
  let top = startY;
  for (let i = 0; i < labels.length; i += 1) {
    const lines = wrapText(labels[i], 372, 2, 20);
    let height = Math.max(compact ? 30 : 34, lines.length * 28 + 8);
    rows.push({ label: labels[i], lines, top, height });
    top += height + (compact ? 2 : 4);
  }
  // 极端长句把行撑出舞台时，舞台跟着内容增长，绝不裁切文字。
  const bottom = top - (compact ? 2 : 4);
  const body = rows
    .map((row, i) => {
      const one = row.lines.length === 1;
      const baseline = row.top + (one ? (row.height >= 34 ? 24 : 21) : 24);
      const pinY = row.top + row.height / 2;
      const accent = accentFirst && i === 0 ? `<rect x="32" y="${n(row.top)}" width="3" height="${n(row.height)}" fill="${C.action}"/>` : "";
      const divider = i < rows.length - 1 ? `<line x1="32" y1="${n(row.top + row.height + 2)}" x2="448" y2="${n(row.top + row.height + 2)}" stroke="${C.line}" stroke-width="1"/>` : "";
      return `<g class="dg-step">${accent}<rect x="32" y="${n(row.top)}" width="416" height="${n(row.height)}" rx="5" fill="${C.white}"/>${pin(i + 1, 50, pinY, "dg-step__pin")}${multiline(68, baseline, row.lines, { size: 20, weight: 500, lineHeight: 28, cls: "dg-label" })}${divider}</g>`;
    })
    .join("");
  return { body, bottom };
}

/* ------------------------------ 23 kind ------------------------------ */

function drawSpread(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 12) : 3;
  const r = total <= 8 ? 24 : 20;
  const positions = [];
  for (let i = 0; i < total; i += 1) {
    const angle = -90 + (i * 360) / total;
    const rad = total <= 8 ? 76 : i % 2 === 0 ? 64 : 96;
    positions.push({ x: 240 + rad * Math.cos((angle * Math.PI) / 180), y: 170 + rad * Math.sin((angle * Math.PI) / 180), r });
  }
  const arrows = positions
    .map((p) => {
      const dx = p.x - 240;
      const dy = p.y - 170;
      const len = Math.hypot(dx, dy) || 1;
      return arrow(240 + (dx / len) * 22, 170 + (dy / len) * 22, p.x - (dx / len) * (p.r + 3), p.y - (dy / len) * (p.r + 3), C.action, { head: 8 });
    })
    .join("");
  const circles = positions
    .map((p, i) => `${i === 0 ? `<circle class="dg-target" cx="${n(p.x)}" cy="${n(p.y)}" r="${p.r + 6}" fill="none" stroke="${C.action}" stroke-width="2"/>` : ""}${circleDanger(p.x, p.y, p.r)}`)
    .join("");
  const cluster = [[225, 170], [240, 170], [255, 170]].map(([x, y]) => player(x, y)).join("");
  const chosen = [];
  const add = (candidates) => {
    for (const p of candidates) {
      if (inSafeAnchor(p) && farEnough(p, chosen, 26)) {
        chosen.push(p);
        return true;
      }
    }
    return false;
  };
  add([[positions[0].x + r + 15, positions[0].y], [positions[0].x, positions[0].y - r - 16]]);
  add([[240, 134], [212, 146], [268, 146]]);
  const second = positions[1] || positions[0];
  add([
    [second.x + r + 15, second.y],
    [second.x - r - 15, second.y],
    [second.x, second.y + r + 16],
    [second.x, second.y - r - 16],
  ]);
  add([[266, 194], [214, 194], [270, 146], [210, 146]]);
  const extra = autoAnchors(positions, ctx.labels.length + 4);
  for (const p of extra) {
    if (chosen.length >= ctx.labels.length) break;
    if (farEnough(p, chosen, 26)) chosen.push(p);
  }
  return { body: arrows + circles + cluster, anchors: chosen.slice(0, ctx.labels.length) };
}

function drawStack(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 9) : 3;
  const centerX = 240;
  const centerY = 200;
  const cols = total <= 3 ? total : 3;
  const rows = Math.ceil(total / cols);
  const gapX = 34;
  const gapY = 34;
  const players = [];
  for (let i = 0; i < total; i += 1) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const rowCount = r === rows - 1 ? total - r * cols : cols;
    const startX = centerX - ((rowCount - 1) * gapX) / 2;
    players.push([startX + c * gapX, centerY + (r - (rows - 1) / 2) * gapY]);
  }
  const main = circleAction(centerX, centerY, 62) + boss(centerX, 80);
  const arrows =
    arrow(124, centerY, 170, centerY, C.action, { head: 9 }) + arrow(356, centerY, 310, centerY, C.action, { head: 9 });
  const playersSvg = players.map(([x, y]) => player(x, y)).join("");
  const base = [[240, 121], [271, 112], [130, 180], [306, 180]];
  const chosen = base.filter(inSafeAnchor);
  for (let i = chosen.length; i < ctx.labels.length; i += 1) {
    const pool = players.map(([x, y]) => ({ x, y, r: 11 }));
    const extra = autoAnchors(pool, ctx.labels.length - 4, { min: 26 });
    const p = extra[i - 4];
    if (p && farEnough(p, chosen, 25)) chosen.push(p);
  }
  const fallback = autoAnchors([{ x: centerX, y: centerY, r: 62 }, { x: centerX, y: 80, r: 24 }], ctx.labels.length);
  for (let i = chosen.length; i < ctx.labels.length; i += 1) chosen.push(fallback[i]);
  return { body: main + arrows + playersSvg, anchors: chosen.slice(0, ctx.labels.length) };
}

function drawSoak(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 6) : 2;
  const slots = [];
  if (total === 1) slots.push([240, 170]);
  else if (total === 2) slots.push([190, 170], [290, 170]);
  else if (total === 3) slots.push([140, 170], [240, 170], [340, 170]);
  else if (total === 4) slots.push([190, 118], [290, 118], [190, 208], [290, 208]);
  else if (total === 5) slots.push([140, 118], [240, 118], [340, 118], [190, 208], [290, 208]);
  else slots.push([140, 118], [240, 118], [340, 118], [140, 208], [240, 208], [340, 208]);
  const circles = slots
    .map(([x, y], i) => `${i === 0 ? `<circle class="dg-target" cx="${x}" cy="${y}" r="41" fill="none" stroke="${C.action}" stroke-width="2"/>` : ""}${circleAction(x, y, 34)}`)
    .join("");
  const players = slots
    .map(([x, y]) => [x - 17, x, x + 17].map((px) => player(px, y)).join(""))
    .join("");
  const first = slots[0];
  const last = slots[slots.length - 1];
  const anchors = [];
  const add = (p) => {
    if (p && inSafeAnchor(p) && farEnough(p, anchors, 26)) {
      anchors.push(p);
      return true;
    }
    return false;
  };
  add([first[0], first[1] - 52]);
  add([first[0] - 52, first[1]]);
  if (total === 1) add([first[0], first[1] + 52]);
  else add([first[0] + 52, first[1]]);
  if (total === 1) add([first[0] + 52, first[1]]);
  else add([last[0] + 52, last[1]]);
  const extra = autoAnchors(slots.map(([x, y]) => ({ x, y, r: 34 })), ctx.labels.length + 4);
  for (const p of extra) {
    if (anchors.length >= ctx.labels.length) break;
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  }
  return { body: circles + players, anchors: anchors.slice(0, ctx.labels.length) };
}

function fitConeRadius(cx, cy, half) {
  let lo = 20;
  let hi = 170;
  for (let step = 0; step < 26; step += 1) {
    const mid = (lo + hi) / 2;
    let ok = true;
    for (let k = 0; k <= 48; k += 1) {
      const a = -half + (2 * half * k) / 48;
      const [x, y] = polar(cx, cy, mid, a);
      if (x < 26 || x > 454 || y < 46 || y > 294) {
        ok = false;
        break;
      }
    }
    if (ok) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo);
}

function coneGeometry(kind, angle) {
  const cx = kind === "kite" ? 104 : 108;
  const cy = 170;
  if (angle === 360) return { cx: 240, cy: 170, r: 150, half: 180, full: true, validAngle: true };
  const hasAngle = Number.isFinite(angle) && angle >= 1 && angle <= 360;
  const sweep = hasAngle ? angle : 90;
  const half = sweep / 2;
  const r = fitConeRadius(cx, cy, half);
  return { cx, cy, r, half, sweep, full: false, validAngle: hasAngle };
}

function insideWedge(px, py, g) {
  if (g.full) return Math.hypot(px - g.cx, py - g.cy) <= g.r;
  const dx = px - g.cx;
  const dy = py - g.cy;
  if (Math.hypot(dx, dy) > g.r) return false;
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  return a >= -g.half - 0.01 && a <= g.half + 0.01;
}

function coneArcAnchors(g, bossPin) {
  const out = [];
  const candidates = [];
  if (g.full) {
    for (const angle of [0, 60, 120, 180, 240, 300, 30, 90, 150]) candidates.push(polar(g.cx, g.cy, g.r + 15, angle));
  } else {
    const fractions = [0.24, 0.5, 0.76, 0.36, 0.64, 0.12, 0.88];
    for (const f of fractions) {
      const a = -g.half + 2 * g.half * f;
      candidates.push(polar(g.cx, g.cy, g.r + 15, a));
    }
    for (const f of [0.55, 0.82]) {
      const a0 = -g.half;
      const a1 = g.half;
      candidates.push(polar(g.cx, g.cy, g.r * f, a0 - 8));
      candidates.push(polar(g.cx, g.cy, g.r * f, a1 + 8));
    }
  }
  const chosen = [bossPin];
  for (const p of candidates) {
    if (chosen.length >= 7) break;
    if (!inSafeAnchor(p)) continue;
    if (g.full ? Math.hypot(p[0] - g.cx, p[1] - g.cy) < g.r - 10 : insideWedge(p[0], p[1], g)) continue;
    if (!farEnough(p, chosen, 26)) continue;
    chosen.push(p);
  }
  if (chosen.length < 7) {
    const fallback = [
      [392, 74], [408, 132], [410, 244], [338, 276], [96, 282], [62, 258], [62, 104], [134, 260], [350, 60],
    ];
    for (const p of fallback) {
      if (chosen.length >= 7) break;
      if (inSafeAnchor(p) && farEnough(p, chosen, 26)) chosen.push(p);
    }
  }
  return chosen;
}

function drawCone(ctx) {
  const g = coneGeometry("cone", ctx.angle);
  let body = "";
  if (g.full) {
    body += circleDanger(g.cx, g.cy, g.r);
    body += textEl(g.cx, g.cy + 62, "360°", { size: 20, weight: 600, anchor: "middle", cls: "dg-angle" });
  } else {
    const d = arcWedge(g.cx, g.cy, g.r, g.half, g.sweep > 180 ? 1 : 0);
    body += `<path class="dg-danger" d="${d}" fill="${C.danger}" fill-opacity=".10" stroke="${C.danger}" stroke-width="2"${g.validAngle ? "" : ` stroke-dasharray="6 4"`}/>`;
    if (g.validAngle) body += textEl(g.cx + Math.min(g.r * 0.62, 82), g.cy + 7, `${Math.round(ctx.angle)}°`, { size: 20, weight: 600, anchor: "middle", cls: "dg-angle" });
  }
  body += boss(88, 170);
  const anchors = coneArcAnchors(g, [70, 136]);
  return { body, anchors };
}

function drawKite(ctx) {
  const g = coneGeometry("kite", ctx.angle);
  let body = "";
  const safeText = /安全/.test(ctx.labelsText);
  if (g.full) {
    body += circleDanger(g.cx, g.cy, g.r);
  } else {
    const d = arcWedge(g.cx, g.cy, g.r, g.half, g.sweep > 180 ? 1 : 0);
    body += `<path class="dg-danger" d="${d}" fill="${C.danger}" fill-opacity=".10" stroke="${C.danger}" stroke-width="2"${g.validAngle ? "" : ` stroke-dasharray="6 4"`}/>`;
    if (g.validAngle) body += textEl(g.cx + Math.min(g.r * 0.55, 72), g.cy - 28, `${Math.round(ctx.angle)}°`, { size: 20, weight: 600, anchor: "middle", cls: "dg-angle" });
  }
  if (safeText) {
    body += `<rect class="dg-safe" x="34" y="56" width="68" height="34" rx="8" fill="${C.safe}" fill-opacity=".08" stroke="${C.safe}" stroke-width="2"/><path d="M55 74 l7 7 l14 -15" fill="none" stroke="${C.safe}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  body += boss(84, 170);
  const cluster = [[58, 258], [84, 258], [110, 258]].map(([x, y]) => player(x, y)).join("");
  body += polyArrow([[158, 186], [152, 258], [340, 258]], C.action, { cls: "dg-action dg-arrow" });
  body += cluster;
  body += player(158, 170, { halo: true });
  const arcAnchors = coneArcAnchors(g, [66, 136]);
  const base = [[158, 138], ...arcAnchors.slice(1), [250, 238], [56, 228]];
  const chosen = [];
  for (const p of base) {
    if (chosen.length >= ctx.labels.length) break;
    if (inSafeAnchor(p) && farEnough(p, chosen, 26) && !(g.full ? Math.hypot(p[0] - g.cx, p[1] - g.cy) < g.r - 8 : insideWedge(p[0], p[1], g) && !(p[0] === 158 && p[1] === 138))) chosen.push(p);
  }
  if (chosen.length < ctx.labels.length) {
    for (const p of [[360, 278], [128, 88], [238, 276], [380, 226], [120, 212]]) {
      if (chosen.length >= ctx.labels.length) break;
      if (inSafeAnchor(p) && farEnough(p, chosen, 26)) chosen.push(p);
    }
  }
  return { body, anchors: chosen };
}

function drawLine(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 6) : 1;
  const ox = 112;
  const oy = 170;
  const length = 250;
  const angles = [];
  if (total === 1) angles.push(0);
  else for (let i = 0; i < total; i += 1) angles.push(-10 + (20 * i) / (total - 1));
  let body = "";
  for (const deg of angles) {
    const group = `<g transform="translate(${ox} ${oy}) rotate(${n(deg)})"><rect class="dg-danger" x="0" y="-11" width="${length}" height="22" rx="5" fill="${C.danger}" fill-opacity=".10" stroke="${C.danger}" stroke-width="2"/></g>`;
    const [x1, y1] = polar(ox, oy, length - 2, deg);
    const [x2, y2] = polar(ox, oy, length + 26, deg);
    body += group + arrow(x1, y1, x2, y2, C.danger, { cls: "dg-arrow dg-attack", head: 10 });
  }
  body += boss(88, 170);
  const anchors = [[70, 140]];
  const laneDeg = angles[0];
  const a = (laneDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  for (const localX of [48, 106, 164, 222]) {
    const lx = localX;
    const ly = -11 - 15;
    const p = [ox + lx * cos - ly * sin, oy + lx * sin + ly * cos];
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  }
  if (anchors.length < ctx.labels.length) {
    const extra = autoAnchors([{ x: 80, y: 170, r: 24 }, { x: 200, y: 170, r: 40 }, { x: 330, y: 170, r: 40 }], ctx.labels.length);
    for (const p of extra) {
      if (anchors.length >= ctx.labels.length) break;
      if (farEnough(p, anchors, 26)) anchors.push(p);
    }
  }
  return { body, anchors: anchors.slice(0, ctx.labels.length) };
}

function drawCircle(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 12) : 1;
  const slots = [];
  if (total > 8) {
    for (let i = 0; i < total; i += 1) slots.push({ x: 72 + (i % 4) * 112, y: 86 + Math.floor(i / 4) * 84, r: 18 });
  } else if (total <= 3) {
    for (let i = 0; i < total; i += 1) slots.push({ x: 240 + (i - (total - 1) / 2) * 112, y: 170, r: 38 });
  } else {
    const cols = total <= 4 ? 2 : total <= 6 ? 3 : 4;
    const rows = Math.ceil(total / cols);
    for (let i = 0; i < total; i += 1) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const inRow = Math.min(cols, total - r * cols);
      const gapX = cols === 2 ? 120 : 96;
      const gapY = rows === 2 ? 116 : 96;
      slots.push({ x: 240 + (c - (inRow - 1) / 2) * gapX, y: 170 + (r - (rows - 1) / 2) * gapY, r: 26 });
    }
  }
  const marked = ctx.hasCount && total <= 8 && /被点|点名|点中|标记|被追|盯/.test(ctx.labelsText);
  const circles = slots
    .map((p, i) => `${circleDanger(p.x, p.y, p.r)}${i === 0 && marked ? player(p.x, p.y) : ""}`)
    .join("");
  const anchors = autoAnchors(slots.map((p) => ({ x: p.x, y: p.y, r: p.r })), ctx.labels.length);
  return { body: circles, anchors };
}

function drawDonut(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 4) : 1;
  const cx = 240;
  const cy = 170;
  const outer = 108;
  const inner = 62;
  let body = `<path class="dg-danger" d="M${cx} ${cy - outer} A${outer} ${outer} 0 1 0 ${cx} ${cy + outer} A${outer} ${outer} 0 1 0 ${cx} ${cy - outer} Z M${cx} ${cy - inner} A${inner} ${inner} 0 1 0 ${cx} ${cy + inner} A${inner} ${inner} 0 1 0 ${cx} ${cy - inner} Z" fill="${C.danger}" fill-opacity=".10" fill-rule="evenodd" stroke="none"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="${outer}" fill="none" stroke="${C.danger}" stroke-width="2"/>`;
  if (total >= 2) {
    const rings = total === 2 ? [88] : total === 3 ? [94, 78] : [98, 86, 74];
    for (const r of rings) body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.danger}" stroke-opacity=".5" stroke-width="1"/>`;
  }
  body += `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="none" stroke="${C.danger}" stroke-width="1" stroke-opacity=".7"/>`;
  const outward = /扩|向外|外扩|扩散/.test(ctx.labelsText);
  const inward = /缩|向内|收缩/.test(ctx.labelsText);
  if (outward || inward) {
    const x1 = outward ? 240 + 68 : 240 + 100;
    const x2 = outward ? 240 + 100 : 240 + 68;
    body += arrow(x1, 170, x2, 170, C.danger, { cls: "dg-arrow dg-attack", head: 9 });
  }
  const anchors = [[150, 74], [278, 132], [363, 170], [190, 280], [350, 260], [130, 240]];
  return { body, anchors };
}

function drawTank(ctx) {
  const hasSwap = /换仇|换T|强仇|接回/i.test(ctx.labelsText);
  let body = boss(296, 120);
  body += arrow(282, 143, 229, 200, C.danger, { cls: "dg-arrow dg-attack", head: 10 });
  body += player(216, 214);
  if (hasSwap) {
    body += player(132, 214);
    body += qArrow(150, 230, 176, 253, 202, 230, C.action, { head: 8 });
    body += qArrow(198, 198, 176, 180, 150, 198, C.action, { head: 8 });
  }
  const anchors = [[330, 106], [243, 232], [274, 162]];
  anchors.push(hasSwap ? [104, 228] : [232, 272]);
  anchors.push(hasSwap ? [160, 242] : [158, 248], [72, 250]);
  return { body, anchors };
}

function drawInterrupt(ctx) {
  let body = `<rect x="90" y="70" width="300" height="14" rx="7" fill="${C.time}"/>`;
  const stopPts = Array.from({ length: 8 }, (_, i) => polar(412, 77, 11, 22.5 + i * 45).map(n).join(",")).join(" ");
  body += `<polygon points="${stopPts}" fill="${C.time}"/><rect x="407" y="72" width="10" height="10" rx="1" fill="${C.white}"/>`;
  body += arrow(108, 188, 108, 94, C.action, { head: 10 });
  body += boss(88, 190);
  body += player(360, 200) + player(400, 232);
  const anchors = [[70, 62], [430, 77], [74, 228], [386, 176], [430, 200], [164, 62]];
  return { body, anchors };
}

function addLayout(total) {
  if (total <= 1) return [[200, 156]];
  if (total === 2) return [[138, 156], [254, 156]];
  if (total === 3) return [[92, 134], [188, 134], [284, 134]];
  const out = [];
  const xs = [80, 180, 280];
  const ys = [118, 222];
  for (let i = 0; i < Math.min(total, 6); i += 1) out.push([xs[i % 3], ys[Math.floor(i / 3)]]);
  return out;
}

function drawAdds(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 6) : 1;
  const positions = addLayout(total);
  const clusterAt = total >= 4 ? [54, 268] : [84, 254];
  const cluster = [
    [clusterAt[0] - 18, clusterAt[1]],
    [clusterAt[0], clusterAt[1]],
    [clusterAt[0] + 18, clusterAt[1]],
  ];
  let body = "";
  const textLimit = ctx.hasCount ? 1 : 2;
  for (let i = 0; i < positions.length; i += 1) body += add(positions[i][0], positions[i][1], 32, i < textLimit);
  body += boss(368, 170);
  const first = positions[0];
  body += `<rect class="dg-target" x="${n(first[0] - 22)}" y="${n(first[1] - 22)}" width="44" height="44" rx="8" fill="none" stroke="${C.action}" stroke-width="2"/>`;
  const clusterPlayers = cluster.map(([x, y]) => player(x, y)).join("");
  if (total >= 4) body += qArrow(44, 249, 32, 178, 55, 140, C.action, { head: 9 });
  else if (total === 1) body += arrow(100, 238, 186, 171, C.action, { head: 9 });
  else body += arrow(clusterAt[0] + 26, 240, first[0], first[1] + 25, C.action, { head: 9 });
  body += clusterPlayers;
  const objs = [
    { x: first[0], y: first[1], r: 20 },
    { x: 368, y: 170, r: 24 },
    ...(positions[1] ? [{ x: positions[1][0], y: positions[1][1], r: 20 }] : []),
    { x: clusterAt[0], y: clusterAt[1], r: 20 },
    ...(positions[2] ? [{ x: positions[2][0], y: positions[2][1], r: 20 }] : []),
    ...(positions[3] ? [{ x: positions[3][0], y: positions[3][1], r: 20 }] : []),
  ];
  return { body, anchors: autoAnchors(objs, ctx.labels.length) };
}

function drawDispel(ctx) {
  const labels = ctx.labels;
  const count = labels.length;
  if (!count) return { body: "", bottom: 210, empty: true };
  /* P1-8：labels 之间没有通用的“状态 → 动作”配对关系。原实现按前后两半
   * 强行分栏、逐行画箭头，会把无关条目配成一对（std-368 / std-517）。
   * 这里只按 labels 原顺序输出单列编号卡片：不 slice、不重排、不画任何
   * 跨栏连接线，也不猜每一条是状态还是动作。 */
  const rows = [];
  let top = 54;
  for (let i = 0; i < count; i += 1) {
    const lines = wrapText(labels[i], 344, 2, 20);
    const height = Math.max(46, lines.length * 28 + 18);
    rows.push({ label: labels[i], lines, top, height });
    top += height + 8;
  }
  const bottom = top - 8;
  const body = rows
    .map((row, i) => {
      const baseline = row.top + (row.height - row.lines.length * 28) / 2 + 21;
      return `<g class="dg-step"><rect x="32" y="${n(row.top)}" width="416" height="${n(row.height)}" rx="6" fill="${C.white}" stroke="${C.line}" stroke-width="1"/><rect x="33" y="${n(row.top + 9)}" width="4" height="${n(row.height - 18)}" rx="2" fill="${C.ink2}"/>${pin(i + 1, 58, row.top + row.height / 2, "dg-step__pin")}${multiline(80, baseline, row.lines, { size: 20, weight: 500, lineHeight: 28, cls: "dg-label" })}</g>`;
    })
    .join("");
  return { body, bottom };
}

function drawMove(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 6) : 0;
  let body = "";
  body += player(88, 204) + player(384, 204);
  body += qArrow(102, 198, 240, 96, 370, 198, C.action, { head: 11 });
  const stops = [];
  for (let i = 0; i < total; i += 1) {
    const t = (i + 1) / (total + 1);
    const x = (1 - t) ** 2 * 102 + 2 * (1 - t) * t * 240 + t * t * 370;
    const y = (1 - t) ** 2 * 198 + 2 * (1 - t) * t * 96 + t * t * 198;
    stops.push([x, y]);
    body += `<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="6" fill="${C.action}" stroke="${C.white}" stroke-width="2"/>`;
  }
  const firstStop = stops[0] || [240, 147];
  const anchors = [[64, 180], [240, 124], [firstStop[0], firstStop[1] + 20], [408, 180], [122, 156], [354, 156]];
  return { body, anchors };
}

function drawClockwise(ctx) {
  const total = ctx.hasCount ? Math.min(Math.floor(ctx.count), 12) : 4;
  const cx = 240;
  const cy = 170;
  let body = `<circle cx="${cx}" cy="${cy}" r="84" fill="none" stroke="${C.action}" stroke-width="2" stroke-opacity=".35"/>`;
  for (const start of [-78, 12, 102, 192]) body += arcArrow(cx, cy, 98, start, start + 28, C.action, { head: 9 });
  const stopPositions = [];
  for (let i = 0; i < total; i += 1) {
    const angle = -90 + (i * 360) / total;
    const [x, y] = polar(cx, cy, 78, angle);
    stopPositions.push([x, y, angle]);
    if (i === 0) body += `<circle class="dg-target" cx="${n(x)}" cy="${n(y)}" r="15" fill="none" stroke="${C.action}" stroke-width="2"/>`;
    body += `<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="${i === 0 ? 10 : 8}" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>`;
  }
  const anchors = [];
  for (const idx of [0, 1, 3, 2, 4, 5]) {
    const stop = stopPositions[idx % stopPositions.length];
    if (!stop) continue;
    const p = polar(cx, cy, 110, stop[2]);
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  }
  const ordered = [anchors[0], anchors[1], [240, 170], ...anchors.slice(2)];
  const chosen = [];
  for (const p of ordered) {
    if (!p) continue;
    if (chosen.length < 4 && chosen.length === 2) {
      chosen.push(p);
      continue;
    }
    if (chosen.length >= 4 && chosen.includes(p)) continue;
    if (inSafeAnchor(p) && farEnough(p, chosen, 26)) chosen.push(p);
  }
  while (chosen.length < ctx.labels.length) {
    for (const p of [[62, 258], [376, 250], [374, 82], [104, 88]]) {
      if (chosen.length >= ctx.labels.length) break;
      if (inSafeAnchor(p) && farEnough(p, chosen, 26)) chosen.push(p);
    }
    break;
  }
  return { body, anchors: chosen.slice(0, ctx.labels.length) };
}

function drawPriority(ctx) {
  const { body, bottom } = stepRowsSvg(ctx.labels, { accentFirst: true });
  return { body, bottom: ctx.labels.length ? bottom : 210, direct: true };
}

function drawOther(ctx) {
  if (!ctx.labels.length) {
    return { body: textEl(240, 176, "机制示意", { size: 18, weight: 500, fill: C.ink2, anchor: "middle", cls: "dg-empty" }), bottom: 210, direct: true };
  }
  const { body, bottom } = stepRowsSvg(ctx.labels, { accentFirst: false });
  return { body, bottom, direct: true };
}

function drawDelivery(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 8) : 1;
  const cx = 240;
  const cy = 160;
  let body = `<circle class="dg-field" cx="${cx}" cy="${cy}" r="100" fill="none" stroke="${C.line}" stroke-width="1.5" stroke-dasharray="5 5"/>`;
  const landings = [];
  for (let i = 0; i < total; i += 1) {
    const angle = -90 + (i * 360) / total;
    const [x, y] = polar(cx, cy, 76, angle);
    landings.push([x, y]);
    if (i === 0) body += `<circle class="dg-target" cx="${n(x)}" cy="${n(y)}" r="20" fill="none" stroke="${C.action}" stroke-width="2"/>`;
    body += arrow(x, y - 36, x, y - 18, C.danger, { cls: "dg-arrow dg-attack", head: 8 });
    body += circleDanger(x, y, 14);
  }
  const anchors = [];
  const first = landings[0];
  const pool = [[first[0] - 34, first[1] - 12], [first[0] + 32, first[1] - 24], [first[0] + 32, first[1] + 14], [240, 282]];
  for (const p of pool) if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  for (const p of landings.slice(1)) {
    const cand = [p[0] + 32, p[1]];
    if (inSafeAnchor(cand) && farEnough(cand, anchors, 26)) anchors.push(cand);
    else if (inSafeAnchor([p[0] - 32, p[1]]) && farEnough([p[0] - 32, p[1]], anchors, 26)) anchors.push([p[0] - 32, p[1]]);
  }
  for (const p of [[66, 270], [410, 270], [408, 84], [70, 82]]) {
    if (anchors.length >= ctx.labels.length) break;
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  }
  return { body, anchors: anchors.slice(0, ctx.labels.length) };
}

function drawPool(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 8) : 1;
  const centers = [];
  if (total === 1) centers.push([240, 170]);
  else if (total === 2) centers.push([122, 170], [358, 170]);
  else if (total === 3) centers.push([122, 120], [358, 120], [240, 226]);
  else if (total === 4) centers.push([122, 126], [358, 126], [122, 220], [358, 220]);
  else if (total <= 6) {
    const ys = total === 5 ? [108, 180, 252] : [106, 180, 254];
    for (let i = 0; i < total; i += 1) centers.push([i % 2 === 0 ? 122 : 358, ys[Math.floor(i / 2)]]);
  } else {
    const ys = [118, 222];
    for (let i = 0; i < total; i += 1) centers.push([86 + (i % 4) * 102, ys[Math.floor(i / 4)]]);
  }
  const body = centers.map(([x, y]) => rectDanger(x - 44, y - 23, 88, 46, 11)).join("");
  const last = centers[centers.length - 1];
  const anchors = [];
  const add = (p) => {
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  };
  add([centers[0][0] - 58, centers[0][1] - 35]);
  add([centers[0][0], centers[0][1]]);
  add(centers[1] ? [centers[1][0] - 58, centers[1][1] - 35] : [centers[0][0] + 59, centers[0][1]]);
  add([clamp(last[0] + (centers.length > 6 ? 58 : 60), 36, 444), clamp(last[1] + 35, 56, 284)]);
  for (const c of centers.slice(2)) add([c[0], c[1]]);
  add([centerXSafe(centers), 280]);
  add([300, 80]);
  return { body, anchors: anchors.slice(0, ctx.labels.length) };
}

function centerXSafe(centers) {
  return centers.length % 2 === 0 ? 240 : 70;
}

function drawDebuff(ctx) {
  let body = `<circle cx="240" cy="128" r="24" fill="none" stroke="${C.status}" stroke-width="2"/>`;
  body += player(240, 128);
  if (ctx.hasCount) {
    body += `<rect x="204" y="160" width="72" height="36" rx="7" fill="${C.white}" stroke="${C.status}" stroke-width="2"/>`;
    body += textEl(240, 185, `× ${ctx.count}`, { size: 20, weight: 600, fill: C.ink, anchor: "middle", cls: "dg-status-count" });
  }
  const action = /驱散|远离|换|出人群/.test(ctx.labelsText);
  if (action) body += qArrow(266, 150, 316, 164, 360, 234, C.action, { head: 10 });
  const anchors = [[270, 96], ctx.hasCount ? [292, 178] : [290, 128], [200, 128], action ? [336, 194] : [240, 246], [178, 216], [382, 254]];
  return { body, anchors };
}

function drawChase(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 5) : 1;
  let body = "";
  const adds = [];
  const textLimit = ctx.hasCount ? 2 : 3;
  for (let i = 0; i < total; i += 1) {
    const x = 292 - i * 42;
    adds.push([x, 94]);
    body += add(x, 94, 24, i < textLimit);
  }
  body += arrow(306, 94, 328, 94, C.danger, { cls: "dg-arrow dg-attack", head: 8 });
  body += `<g class="dg-escape">${polyArrow([[352, 108], [406, 172], [352, 248]], C.action, { dashed: true, cls: "dg-action dg-arrow", head: 10 })}</g>`;
  body += [[210, 258], [240, 258], [270, 258]].map(([x, y]) => player(x, y)).join("");
  body += player(344, 94, { halo: true });
  const anchors = [[368, 72]];
  const add2 = adds[1] || adds[0];
  anchors.push([add2[0] + 27, add2[1] - 22]);
  anchors.push([312, 118], [374, 268]);
  const extras = [];
  for (let i = 1; i < adds.length; i += 1) extras.push([adds[i][0] + 27, adds[i][1] - 22]);
  extras.push([210, 232], [270, 232], [92, 120]);
  for (const p of extras) {
    if (anchors.length >= ctx.labels.length) break;
    if (inSafeAnchor(p) && farEnough(p, anchors, 26)) anchors.push(p);
  }
  return { body, anchors: anchors.slice(0, ctx.labels.length) };
}

function drawSwap(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 4) : 1;
  const rows = total === 1 ? [170] : total === 2 ? [139, 201] : total === 3 ? [108, 170, 232] : [86, 144, 200, 254];
  const topY = rows[0] - 22;
  const bottomY = rows[rows.length - 1] + 22;
  let body = "";
  for (const y of rows) body += player(150, y) + player(330, y);
  body += arrow(182, topY, 302, topY, C.action, { head: 10 });
  body += arrow(298, bottomY, 178, bottomY, C.action, { head: 10 });
  body += `<g class="dg-swap-center">${arrow(228, 163, 252, 163, C.ink2, { width: 2, head: 6, cls: "dg-swap-mini" })}${arrow(252, 177, 228, 177, C.ink2, { width: 2, head: 6, cls: "dg-swap-mini" })}</g>`;
  const anchors = [[122, rows[0]], [358, rows[0]], [264, Math.max(58, topY - 14)], [206, Math.min(284, bottomY + 13)]];
  if (total >= 2) anchors.push([358, rows[1]]);
  else anchors.push([240, 108]);
  anchors.push([122, rows[Math.min(1, rows.length - 1)]]);
  return { body, anchors };
}

function drawAoe(ctx) {
  const body =
    rectDanger(24, 44, 432, 252, 12) +
    [[325, 83], [387, 220], [93, 220]].map(([x, y]) => player(x, y)).join("") +
    `<rect x="201" y="150" width="78" height="40" rx="6" fill="${C.white}"/>` +
    textEl(240, 178, "全场", { size: 20, weight: 600, anchor: "middle" });
  const anchors = [[240, 58], [294, 170], [352, 72], [240, 284], [412, 244], [62, 244]];
  return { body, anchors };
}

function drawPillars(ctx) {
  const total = ctx.hasCount ? Math.min(Math.max(1, Math.floor(ctx.count)), 8) : 1;
  const objs = [];
  for (let i = 0; i < total; i += 1) {
    const angle = -90 + (i * 360) / total;
    const rad = (angle * Math.PI) / 180;
    const x = 240 + 140 * Math.cos(rad);
    const y = 170 + 78 * Math.sin(rad);
    objs.push([x, y]);
  }
  let body = "";
  if (/连|被点/.test(ctx.labelsText)) {
    body += `<line x1="240" y1="170" x2="${n(objs[0][0])}" y2="${n(objs[0][1])}" stroke="${C.muted}" stroke-width="1" stroke-dasharray="4 4"/>`;
  }
  for (const [x, y] of objs) body += squareObject(x, y, 36, "dg-pillar");
  body += player(240, 170, { halo: true });
  const anchors = [[objs[0][0] + 32, objs[0][1] - 28], [270, 188]];
  anchors.push(objs[1] ? [objs[1][0] + 28, objs[1][1] - 26] : [208, 64]);
  anchors.push([292, 234]);
  anchors.push(objs[2] ? [objs[2][0] + 28, objs[2][1] - 26] : [190, 238]);
  anchors.push(objs[3] ? [objs[3][0] + 28, objs[3][1] - 26] : [310, 104]);
  return { body, anchors };
}

const DRAW = {
  spread: drawSpread,
  stack: drawStack,
  soak: drawSoak,
  cone: drawCone,
  line: drawLine,
  circle: drawCircle,
  donut: drawDonut,
  tank: drawTank,
  interrupt: drawInterrupt,
  adds: drawAdds,
  kite: drawKite,
  dispel: drawDispel,
  move: drawMove,
  clockwise: drawClockwise,
  priority: drawPriority,
  delivery: drawDelivery,
  pool: drawPool,
  debuff: drawDebuff,
  other: drawOther,
  chase: drawChase,
  swap: drawSwap,
  aoe: drawAoe,
  pillars: drawPillars,
};

function normalizeAngle(kind, value) {
  if (!ANGLE_KINDS.includes(kind)) return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.round(num);
  if (rounded < 1 || rounded > 360) return null;
  return rounded;
}

export function renderDiagram(diagram) {
  const raw = diagram && typeof diagram === "object" && !Array.isArray(diagram) ? diagram : {};
  const kind = DIAGRAM_KINDS.includes(raw.kind) ? raw.kind : "other";
  const kindLabel = DIAGRAM_KIND_LABEL[kind] || DIAGRAM_KIND_LABEL.other;
  const uid = `c-${++uidSeq}`;
  const title = plainText(raw.title) || "机制示意图";
  const notes = Array.isArray(raw.notes) ? raw.notes.map((v) => String(v ?? "")).join("") : String(raw.notes ?? "");
  const cleanNotes = notes.trim();
  const labels = (Array.isArray(raw.labels) ? raw.labels : []).map((v) => plainText(v)).filter(Boolean);
  const countNum = Number(raw.count);
  const hasCount = Number.isFinite(countNum) && countNum > 0;
  const count = hasCount ? (Number.isInteger(countNum) ? countNum : Math.round(countNum * 10) / 10) : null;
  const angle = normalizeAngle(kind, raw.angle);
  const useLabels = labels.length >= 2;
  const labelsForLayout = useLabels ? labels : [];
  const labelsText = labels.join(" ");

  const ctx = { kind, kindLabel, labels: labelsForLayout, labelsText: `${labels.join(" ")} ${cleanNotes}`, count, hasCount, angle };
  const drawing = DRAW[kind](ctx);
  const direct = DIRECT_KINDS.has(kind);
  const withCount = hasCount && kind !== "priority" && kind !== "other";

  let stageH = STAGE.h;
  let H;
  let pins = "";
  let legend = "";
  if (direct) {
    const bottom = drawing.bottom || 210;
    const stageBottom = Math.max(150, bottom + 12);
    stageH = stageBottom - STAGE.y;
    H = stageBottom + 16;
  } else {
    const layout = useLabels ? wrapLegend(labelsForLayout) : { rows: [], bottom: LEGEND_Y };
    legend = legendSvg(layout, uid);
    H = Math.max(330, layout.bottom + 12);
    const anchors = Array.isArray(drawing.anchors) ? drawing.anchors : [];
    pins = useLabels ? labelsForLayout.map((_, i) => pin(i + 1, anchors[i] ? anchors[i][0] : 60 + i * 36, anchors[i] ? anchors[i][1] : 80)).join("") : "";
  }

  const stage = `<rect class="dg-stage" x="${STAGE.x}" y="${STAGE.y}" width="${STAGE.w}" height="${n(stageH)}" rx="10" fill="${C.stage}" stroke="${C.line}" stroke-width="1"/>`;
  const titleText = `${title}（${kindLabel}示意图）`;
  const descParts = [`${kindLabel}示意图。`];
  if (labels.length) descParts.push(`按编号：${labels.map((label, i) => `${i + 1}、${label}`).join("；")}。`);
  else descParts.push("本图未提供编号标签。");
  if (cleanNotes) descParts.push(`${cleanNotes}${/[。！？.!?]$/.test(cleanNotes) ? "" : "。"}`);
  descParts.push("站位和数量为示意。");
  const descText = descParts.join("");
  const countText = withCount ? countBadge(count) : "";
  const svg = `<svg class="diagram-svg diagram-svg--${kind}" data-diagram-version="${DIAGRAM_SPEC_VERSION}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="${uid}-title ${uid}-desc" font-family="PingFang SC, Noto Sans SC, Microsoft YaHei, system-ui, sans-serif">` +
    `<title id="${uid}-title">${esc(titleText)}</title>` +
    `<desc id="${uid}-desc">${esc(descText)}</desc>` +
    countText +
    stage +
    drawing.body +
    pins +
    legend +
    `</svg>`;
  return svg;
}

export default renderDiagram;
