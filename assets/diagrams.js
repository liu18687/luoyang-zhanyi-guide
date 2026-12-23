/* 原创机制示意图 · 原生 ES Module · 零依赖
 *
 * 导出 renderDiagram(diagram) → 完整 SVG 字符串。
 * 统一纸本 / 朱砂 / 黛青 / 鎏金配色：淡网格场地、圆角纸边、朱砂印章、
 * 编号图例（与图内序号一一对应）、人数计数、方向箭头、安全区（黛青）与危险区（朱砂）。
 *
 * 文字策略：图内可见文字只取当前 diagram 的 title / labels / notes / count，
 * 再加上 kind 的通用图形语义词与方位词（见 DIAGRAM_GENERIC_TEXT）。
 * 构图函数里不写任何首领、技能、副本、数值或机制解释句；装饰性底纹不带文字。
 * 23 种 kind 各有独立构图；未知 kind 回退为通用场地示意，不空白、不抛错。
 */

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

const KIND_SEAL = {
  spread: "散",
  stack: "聚",
  soak: "分",
  cone: "扇",
  line: "线",
  circle: "圈",
  donut: "环",
  tank: "坦",
  interrupt: "断",
  adds: "火",
  kite: "引",
  dispel: "消",
  move: "跳",
  clockwise: "绕",
  priority: "序",
  delivery: "弹",
  pool: "池",
  debuff: "威",
  other: "示",
  chase: "追",
  swap: "换",
  aoe: "全",
  pillars: "柱",
};

/* 构图函数允许使用的全部固定词语。任何不在当前 diagram 字段里的可见文字，
 * 都必须在这个词表内；测试会把该词表当独立白名单逐字审计。 */
export const DIAGRAM_GENERIC_TEXT = [
  ...Object.values(DIAGRAM_KIND_LABEL),
  ...Object.values(KIND_SEAL),
  "机制示意图",
  "机制示意",
  "通用场地",
  "序号对应图例",
  "原创示意",
  "鉴",
  "步骤/处理示意",
  "追击",
  "换位",
  "全场范围",
  "立柱",
  "示",
  "追",
  "换",
  "全",
  "柱",
  "被追者",
  "移动方向",
  "爆炸",
  "全场",
  "场边",
  "处理",
  "锁链",
  "A",
  "B",
  "驱散",
  "安全区",
  "危险区",
  "首领",
  "首",
  "关注目标",
  "被点者",
  "集合",
  "散开",
  "远离",
  "分担",
  "打断",
  "转火",
  "搬运",
  "路径",
  "障碍",
  "起点",
  "来袭方向",
  "终点",
  "正面",
  "背后",
  "侧面",
  "内圈",
  "外圈",
  "场边",
  "中央",
  "脚下",
  "左侧",
  "右侧",
  "上方",
  "下方",
  "预警",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "−",
  "＋",
  "!",
];

const T = {
  paper: "#f6f0e2",
  paper2: "#fbf7ec",
  paper3: "#efe6d2",
  ink: "#2b2822",
  soft: "#6f6452",
  mute: "#948773",
  rule: "#cbbea3",
  grid: "#2b2822",
  red: "#b23b2a",
  redSoft: "#d98a70",
  teal: "#2f5d62",
  tealSoft: "#7fa6a3",
  gold: "#a9823f",
  goldSoft: "#d9b36d",
  white: "#fffaf0",
};

const CALL_COLORS = [T.red, T.teal, T.gold, "#4a4033", "#7c5a86"];

/* 场地坐标：viewBox 480 × 440，场地 x 14–466 / y 68–290，中心 (240,179)。 */
const AX = 14;
const AY = 68;
const AW = 452;
const AH = 222;
const CX = 240;
const CY = 179;

let uidSeq = 0;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function n(value) {
  return Math.round(Number(value) * 10) / 10;
}

function clamp(value, min, max) {
  const v = Number(value);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function polar(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function wedge(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${n(cx)} ${n(cy)} L${n(x0)} ${n(y0)} A${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)} Z`;
}

function arcPath(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${n(x0)} ${n(y0)} A${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)}`;
}

/* 扇形半径随数据角度收缩，保证任意 1–360° 的扇区都完整落在场地框内。 */
function coneRadius(bossX, deg) {
  const half = Math.max(1, Math.min(360, Number(deg) || 90)) / 2;
  const sinMax = Math.sin((Math.min(half, 90) * Math.PI) / 180);
  const rVertical = sinMax > 0.0001 ? (CY - (AY + 10)) / sinMax : 400;
  const rHorizontal = AX + AW - 10 - bossX;
  /* 超过 180° 的扇区会向左伸出，弧线两端是离首领最远的左侧点；按左侧余量再收一次。 */
  const cosAbs = Math.abs(Math.cos((half * Math.PI) / 180));
  const rLeft = half > 90 && cosAbs > 0.0001 ? (bossX - (AX + 10)) / cosAbs : 400;
  return Math.max(24, Math.min(232, rVertical, rHorizontal, rLeft));
}

function arrow(x1, y1, x2, y2, color, options = {}) {
  const width = options.width ?? 2.2;
  const head = options.head ?? 8;
  const dashed = options.dash ? ` stroke-dasharray="${options.dash}"` : "";
  const cls = options.cls || "dg-arrow";
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(ang) * head * 0.8;
  const by = y2 - Math.sin(ang) * head * 0.8;
  const p2 = [x2 - Math.cos(ang - 0.5) * head, y2 - Math.sin(ang - 0.5) * head];
  const p3 = [x2 - Math.cos(ang + 0.5) * head, y2 - Math.sin(ang + 0.5) * head];
  return `<g class="${cls}"><line x1="${n(x1)}" y1="${n(y1)}" x2="${n(bx)}" y2="${n(by)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed}/><path d="M${n(x2)} ${n(y2)} L${n(p2[0])} ${n(p2[1])} L${n(p3[0])} ${n(p3[1])} Z" fill="${color}"/></g>`;
}

function person(x, y, fill, scale = 1, opacity = 1) {
  const tr = scale === 1 ? `translate(${n(x)} ${n(y)})` : `translate(${n(x)} ${n(y)}) scale(${scale})`;
  return `<g class="dg-person" transform="${tr}" opacity="${opacity}"><circle cx="0" cy="-5.4" r="3.3" fill="${fill}"/><path d="M-5.8 3.4 C-5.8 -2.4 5.8 -2.4 5.8 3.4 Z" fill="${fill}"/></g>`;
}

function dot(x, y, r, fill, opacity = 1) {
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" opacity="${opacity}"/>`;
}

function playerDots(cx, cy, count, radius, fill, rDot = 3.6, start = -90) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const ang = start + (360 / count) * i;
    const [x, y] = polar(cx, cy, radius, ang);
    parts.push(dot(x, y, rDot, fill));
  }
  return parts.join("");
}

function text(x, y, value, options = {}) {
  const size = options.size ?? 12;
  const fill = options.fill ?? T.soft;
  const anchor = options.anchor ?? "middle";
  const weight = options.weight ?? 500;
  const family = options.serif ? "Songti SC, STSong, Noto Serif SC, serif" : "PingFang SC, Microsoft YaHei, Noto Sans SC, sans-serif";
  const extra = options.extra ?? "";
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="${family}"${extra}>${esc(value)}</text>`;
}

function tag(x, y, value, fill, textFill = T.white, size = 11.5) {
  const width = Math.max(28, Array.from(String(value)).length * size * 0.92 + 16);
  return `<g class="dg-tag"><rect x="${n(x - width / 2)}" y="${n(y - size - 4)}" width="${n(width)}" height="${n(size + 10)}" rx="${n((size + 10) / 2)}" fill="${fill}"/>${text(x, y, value, { size, fill: textFill, weight: 600 })}</g>`;
}

function safeZone(x, y, rx, ry, label) {
  return `<g class="dg-safe"><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${T.teal}" fill-opacity=".13" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="4 5"/>${label ? text(x, y + 4, label, { size: 12.5, fill: T.teal, weight: 600 }) : ""}</g>`;
}

function sword(cx, cy, length, color, options = {}) {
  const s = length / 100;
  const tr = `translate(${n(cx)} ${n(cy)}) scale(${n(s)}) rotate(${options.rotate ?? 0})`;
  const op = options.opacity ?? 1;
  const dash = options.dashed ? ' stroke-dasharray="5 4"' : "";
  return `<g class="dg-sword" transform="${tr}" opacity="${op}"><path d="M0 -48 L9 -24 L6 30 L-6 30 L-9 -24 Z" fill="${color}"${dash}/><rect x="-24" y="30" width="48" height="6" rx="3" fill="${T.gold}"/><rect x="-4" y="36" width="8" height="22" rx="3" fill="${T.ink}"/><circle cx="0" cy="-48" r="3" fill="${color}"/></g>`;
}

/* ------------------------------------------------------------------ *
 * 图例、编号、底纹
 * ------------------------------------------------------------------ */

function buildCallout(labels) {
  return (index, x, y) => {
    if (index >= labels.length) return "";
    const color = CALL_COLORS[index % CALL_COLORS.length];
    return `<g class="dg-callout"><circle cx="${n(x)}" cy="${n(y)}" r="10.5" fill="${color}" stroke="${T.paper2}" stroke-width="2"/><text x="${n(x)}" y="${n(y) + 4}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${T.white}" font-family="PingFang SC, Microsoft YaHei, sans-serif">${index + 1}.</text></g>`;
  };
}

function legendSvg(labels) {
  const list = labels.slice(0, 6);
  const parts = [];
  list.forEach((label, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 20 + col * 228;
    const y = 308 + row * 28;
    const color = CALL_COLORS[index % CALL_COLORS.length];
    parts.push(
      `<g class="dg-legend__row"><circle cx="${x + 10}" cy="${y - 4}" r="9.5" fill="${color}"/><text x="${x + 10}" y="${y}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${T.white}" font-family="PingFang SC, Microsoft YaHei, sans-serif">${index + 1}.</text>${text(x + 26, y, label, { size: 14, fill: T.ink, anchor: "start", weight: 500 })}</g>`,
    );
  });
  return `<g class="dg-legend" aria-hidden="true">${parts.join("")}</g>`;
}

/* ------------------------------------------------------------------ *
 * 23 种机制构图：固定文字只允许 DIAGRAM_GENERIC_TEXT 中的通用图形词
 * ------------------------------------------------------------------ */

function drawSpread(labels, count, co) {
  const num = count ?? 4;
  const parts = [safeZone(CX, CY, 38, 38, "集合")];
  parts.push(playerDots(CX, CY, 5, 18, T.teal, 3.6));
  for (let i = 0; i < num; i += 1) {
    const ang = -90 + (360 / num) * i + 180 / num;
    const [x, y] = polar(CX, CY, 96, ang);
    const [sx, sy] = polar(CX, CY, 42, ang);
    parts.push(arrow(sx, sy, x - Math.cos((ang * Math.PI) / 180) * 24, y - Math.sin((ang * Math.PI) / 180) * 24, T.red, { dash: "3 4", width: 1.8, head: 7 }));
    parts.push(`<circle class="dg-spread-target" cx="${n(x)}" cy="${n(y)}" r="26" fill="${T.red}" fill-opacity=".14" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
    parts.push(person(x, y, T.red, 1.05));
    if (i === 0) parts.push(text(x + 34, y - 22, "远离", { size: 11, fill: T.red, anchor: "start", weight: 600 }));
  }
  const first = polar(CX, CY, 96, -90 + 180 / num);
  parts.push(co(0, first[0] - 18, first[1] - 20));
  parts.push(co(1, first[0] + 24, first[1] + 6));
  const second = polar(CX, CY, 96, -90 + 180 / num + 360 / num);
  parts.push(co(2, second[0] + 24, second[1] - 14));
  parts.push(co(3, CX, CY + 22));
  return parts.join("");
}

function drawCircle(labels, count, co) {
  const num = count ?? 1;
  const base = [
    [104, 132],
    [376, 128],
    [112, 234],
    [368, 232],
    [240, 110],
    [184, 250],
  ];
  const spots = [];
  if (num === 1) {
    spots.push([240, 164]);
  } else if (num <= base.length) {
    spots.push(...base.slice(0, num));
  } else {
    const cols = Math.ceil(Math.sqrt(num));
    const rows = Math.ceil(num / cols);
    for (let i = 0; i < num; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      spots.push([66 + (col / Math.max(1, cols - 1)) * 348, 104 + (row / Math.max(1, rows - 1)) * 140]);
    }
  }
  const big = num <= 6;
  const parts = [
    `<rect x="148" y="76" width="184" height="9" rx="4.5" fill="${T.paper3}" stroke="${T.rule}" stroke-width="1"/><rect x="148" y="76" width="118" height="9" rx="4.5" fill="${T.goldSoft}"/>`,
    text(240, 104, "关注目标", { size: 11, fill: T.soft }),
  ];
  const radius = big ? 31 : 19;
  const inner = big ? 20 : 12;
  for (let i = 0; i < num; i += 1) {
    const [x, y] = spots[i];
    parts.push(`<circle class="dg-target" cx="${n(x)}" cy="${n(y)}" r="${radius}" fill="${T.red}" fill-opacity=".12" stroke="${T.red}" stroke-width="1.8"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${inner}" fill="none" stroke="${T.gold}" stroke-width="${big ? 2.4 : 1.7}" stroke-dasharray="${big ? "22 8" : "12 6"}" opacity=".9"/>`);
    parts.push(person(x, y, T.red, big ? 1.05 : 0.72));
  }
  /* 编号贴着图形但不压进红圈：单圈放四角外侧，2–6 圈放中间留白，多目标放场地四角。 */
  let callouts;
  if (num === 1) callouts = [[200, 130], [280, 130], [196, 246], [240, 262]];
  else if (num <= 6) callouts = [[204, 155], [276, 155], [204, 201], [276, 201]];
  else callouts = [[36, 82], [444, 82], [36, 274], [444, 274]];
  callouts.forEach(([x, y], index) => parts.push(co(index, x, y)));
  return parts.join("");
}

function drawPool(labels, count, co) {
  const num = count ?? 1;
  const parts = [];
  if (num > 4) {
    const cols = Math.ceil(Math.sqrt(num));
    const rows = Math.ceil(num / cols);
    const radius = Math.min(22, Math.max(7, 132 / cols));
    const half = Math.ceil(num / 2);
    for (let i = 0; i < num; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = cols === 1 ? CX : 66 + (col / (cols - 1)) * 348;
      const y = rows === 1 ? CY : 104 + (row / (rows - 1)) * 150;
      const color = i < half ? T.red : T.ink;
      parts.push(`<circle class="dg-pool" cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="${color}" fill-opacity=".13" stroke="${color}" stroke-width="1.6" stroke-dasharray="4 3"/>`);
    }
    const first = [cols === 1 ? CX : 66, rows === 1 ? CY : 104];
    const hi = Math.floor(half / cols);
    const black = [cols === 1 ? CX : 66 + (((half % cols) || 0) / Math.max(1, cols - 1)) * 348, rows === 1 ? CY : 104 + (hi / Math.max(1, rows - 1)) * 150];
    parts.push(co(0, first[0], first[1]));
    parts.push(co(1, black[0], black[1]));
    parts.push(co(2, CX, CY - radius - 12));
    parts.push(co(3, CX, 276));
    return parts.join("");
  }
  const fills = [T.red, T.gold, T.soft, T.red];
  for (let i = 0; i < num; i += 1) {
    const angle = i % 2 === 0 ? -4 : 4;
    const x = 60 + i * 38;
    const y = 92 + i * 8;
    const color = fills[i % fills.length];
    parts.push(`<g class="dg-pool" transform="rotate(${angle} ${n(x + 85)} ${n(y + 80)})"><rect x="${n(x)}" y="${n(y)}" width="170" height="${i === 0 ? 160 : 156}" rx="8" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="2" stroke-dasharray="${i === 0 ? "none" : "7 4"}"/></g>`);
    if (i === 0 && num >= 2) {
      parts.push(`<rect x="172" y="108" width="56" height="134" rx="4" fill="${T.red}" fill-opacity=".28"/>`);
      for (let y2 = 118; y2 < 240; y2 += 12) parts.push(`<line x1="174" y1="${y2}" x2="226" y2="${y2}" stroke="${T.red}" stroke-width="1.4" opacity=".45"/>`);
    }
  }
  parts.push(tag(92, 112, "危险区", T.red));
  if (num >= 2) {
    parts.push(tag(268, 120, "危险区", T.gold));
    parts.push(arrow(148, 100, 180, 104, T.soft, { width: 1.8, head: 7 }));
  }
  parts.push(`<rect x="348" y="222" width="104" height="52" rx="10" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(text(400, 253, "安全区", { size: 15, fill: T.teal, weight: 700 }));
  parts.push(co(0, 92, 140));
  parts.push(co(1, 262, 152));
  parts.push(co(2, 200, 238));
  parts.push(co(3, 430, 252));
  return parts.join("");
}

function drawOther(labels, count, co, fallback) {
  const num = labels.length || 4;
  const parts = [];
  if (fallback) {
    parts.push(text(CX, 86, "通用场地", { size: 12, fill: T.soft }));
  }
  const top = fallback ? 98 : 84;
  const gap = num > 1 ? Math.min(8, Math.max(2, 90 / num)) : 0;
  const rowH = Math.max(10, Math.min(46, (184 - (num - 1) * gap) / Math.max(1, num)));
  const totalH = num * rowH + (num - 1) * gap;
  const startY = top + Math.max(0, (184 - totalH) / 2);
  for (let i = 0; i < num; i += 1) {
    const y = startY + i * (rowH + gap);
    const middle = y + rowH / 2;
    parts.push(`<rect class="dg-step" x="62" y="${n(y)}" width="366" height="${n(rowH)}" rx="12" fill="${T.paper2}" stroke="${i === 0 ? T.red : T.gold}" stroke-width="${i === 0 ? 2.2 : 1.6}"/>`);
    parts.push(co(i, 86, middle));
    if (labels[i]) {
      const size = rowH < 38 ? 11.5 : 13.5;
      parts.push(text(108, middle + size * 0.36, labels[i], { size, fill: T.ink, anchor: "start", weight: 600 }));
    }
  }
  parts.push(text(CX, AY + AH - 12, "机制示意", { size: 11, fill: T.mute }));
  return parts.join("");
}

function drawMove(labels, count, co) {
  const num = count ?? 1;
  const parts = [];
  const startX = 96;
  const endX = 384;
  const lineY = 240;
  /* 只画一段中性起点→终点位移；不预设墙、抛物线或障碍。 */
  parts.push(`<path d="M${startX + 22} ${lineY} C${startX + 120} ${lineY - 54} ${endX - 120} ${lineY - 54} ${endX - 28} ${lineY}" fill="none" stroke="${T.gold}" stroke-width="2.6" stroke-dasharray="7 5"/>`);
  parts.push(arrow(endX - 54, lineY - 24, endX - 26, lineY - 2, T.gold, { width: 2.6, head: 9 }));
  parts.push(person(startX, lineY, T.ink));
  parts.push(text(startX, lineY + 32, "关注目标", { size: 11, fill: T.soft, weight: 600 }));
  parts.push(person(endX, lineY, T.teal));
  parts.push(`<circle cx="${endX}" cy="${lineY}" r="26" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(text(endX, lineY + 40, "终点", { size: 11.5, fill: T.teal, weight: 600 }));
  const ringCount = Math.max(1, num);
  for (let i = 0; i < ringCount; i += 1) {
    const t = ringCount === 1 ? 0.5 : 0.12 + (0.78 * i) / (ringCount - 1);
    const x = startX + 44 + (endX - startX - 88) * t;
    const y = lineY - 28 - Math.sin(Math.PI * t) * 18;
    parts.push(`<circle class="dg-move-stop" cx="${n(x)}" cy="${n(y)}" r="${ringCount > 6 ? 8 : 12}" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
  }
  parts.push(text(CX, 112, "路径", { size: 11.5, fill: T.gold, weight: 600 }));
  parts.push(co(0, startX - 6, lineY - 30));
  parts.push(co(1, CX + 60, 136));
  parts.push(co(2, endX + 24, lineY - 18));
  parts.push(co(3, endX + 28, lineY + 26));
  return parts.join("");
}

function drawDonut(labels, count, co) {
  const parts = [];
  parts.push(`<circle cx="${CX}" cy="${CY}" r="92" fill="${T.red}" fill-opacity=".06"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="64" fill="none" stroke="${T.redSoft}" stroke-width="2" stroke-dasharray="6 6"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="92" fill="none" stroke="${T.red}" stroke-width="6" opacity=".8"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="34" fill="${T.paper2}" stroke="${T.ink}" stroke-width="1.6" stroke-dasharray="5 4"/>`);
  /* 不画方向箭头，也不在中心写死安全/危险，避免替数据臆断扩散或收缩。 */
  parts.push(text(356, 122, "危险区", { size: 11.5, fill: T.red, weight: 600 }));
  parts.push(text(110, 122, "外圈", { size: 11.5, fill: T.soft, weight: 600 }));
  const outer = polar(CX, CY, 92, -140);
  parts.push(co(0, outer[0], outer[1]));
  parts.push(co(1, CX, CY + 4));
  const route = polar(CX, CY, 50, 38);
  parts.push(co(2, route[0], route[1]));
  parts.push(co(3, CX + 72, CY + 72));
  return parts.join("");
}

function drawStack(labels, count, co) {
  const num = count ?? 1;
  const cols = num <= 5 ? num : Math.ceil(num / 2);
  const rows = Math.ceil(num / cols);
  const cellW = Math.min(60, 300 / cols);
  const startX = CX - (cols * cellW) / 2 + cellW / 2;
  const rowY = rows === 1 ? [210] : [184, 246];
  const parts = [];
  parts.push(`<circle cx="${CX}" cy="112" r="22" fill="${T.ink}"/>`);
  parts.push(text(CX, 117, "首", { size: 15, fill: T.white, weight: 700, serif: true }));
  parts.push(text(CX, 152, "首领", { size: 11, fill: T.soft }));
  for (let i = 0; i < num; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * cellW;
    const y = rowY[row] ?? 246;
    const w = Math.max(4, Math.min(48, cellW - 8));
    parts.push(arrow(CX + (x - CX) * 0.25, 136, x, y - 28, T.gold, { width: 1.5, head: 6, dash: "3 4" }));
    parts.push(`<rect class="dg-stack-cell" x="${n(x - w / 2)}" y="${n(y - 24)}" width="${n(w)}" height="48" rx="9" fill="${T.paper2}" stroke="${T.gold}" stroke-width="2"/>`);
    parts.push(person(x, y + 4, T.teal, 0.85));
  }
  parts.push(text(CX, 286, "集合", { size: 11.5, fill: T.teal, weight: 600 }));
  /* 编号只作为四角标注，不贴在人物格上；人物格数量只由 count 决定。 */
  parts.push(co(0, 42, 98));
  parts.push(co(1, 438, 98));
  parts.push(co(2, 42, 272));
  parts.push(co(3, 438, 272));
  return parts.join("");
}

function drawCone(labels, count, co, angle) {
  const bossX = 74;
  const deg = clamp(angle ?? 90, 1, 360);
  const half = deg / 2;
  const radius = coneRadius(bossX, deg);
  const parts = [];
  if (deg >= 359.5) {
    parts.push(`<circle cx="${bossX}" cy="${CY}" r="${n(radius)}" fill="${T.red}" fill-opacity=".15" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="7 5"/>`);
  } else {
    parts.push(`<path d="${wedge(bossX, CY, radius, -half, half)}" fill="${T.red}" fill-opacity=".15" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="7 5"/>`);
    parts.push(`<path d="${arcPath(bossX, CY, radius * 0.46, -half, half)}" fill="none" stroke="${T.red}" stroke-width="1.6"/>`);
  }
  parts.push(`<circle cx="${bossX}" cy="${CY}" r="26" fill="${T.ink}"/>`);
  parts.push(text(bossX, CY + 6, "首领", { size: 12.5, fill: T.white, weight: 700 }));
  parts.push(arrow(bossX + 30, CY, bossX + Math.min(radius - 18, 96), CY, T.red, { width: 2.4, head: 8 }));
  parts.push(text(bossX + radius * 0.56, CY - 12, "正面", { size: 11.5, fill: T.red, weight: 600 }));
  if (deg < 359.5) {
    const zoneX = 60;
    const zoneY = 254;
    parts.push(safeZone(zoneX, zoneY, 38, 24, "安全区"));
    parts.push(playerDots(zoneX, zoneY, 4, 13, T.teal, 3));
  }
  if (deg >= 359.5) {
    parts.push(co(0, 210, 104));
    parts.push(co(1, 220, 154));
    parts.push(co(2, 220, 204));
    parts.push(co(3, 210, 254));
  } else if (deg > 180) {
    /* 大角度扇区把有效范围压在首领右侧与上下方，编号放到半径外、仍留在场地框内。 */
    parts.push(co(0, 210, 104));
    parts.push(co(1, 220, 154));
    parts.push(co(2, 220, 204));
    parts.push(co(3, 210, 254));
  } else {
    /* 弧外上下各放一个编号，背面安全侧放一个；所有编号都落在红色扇区之外。 */
    const upper = polar(bossX, CY, radius + 20, -half * 0.55);
    const lower = polar(bossX, CY, radius + 20, half * 0.55);
    parts.push(co(0, bossX - 16, CY - 36));
    parts.push(co(1, upper[0], upper[1]));
    parts.push(co(2, 38, 212));
    parts.push(co(3, lower[0], lower[1]));
  }
  return parts.join("");
}

function drawLine(labels, count, co, angle, options = {}) {
  const num = count ?? 1;
  const bx = 100;
  const by = CY;
  const parts = [];
  const originLabel = options.startLabel || (labels.some((label) => String(label).includes("首领")) ? "首领" : "起点");
  parts.push(`<circle cx="${bx}" cy="${by}" r="20" fill="${T.ink}"/>`);
  parts.push(text(bx, by + (originLabel.length > 2 ? 3.5 : 5), originLabel, { size: originLabel.length > 2 ? 8.5 : 10.5, fill: T.white, weight: 700 }));
  const spread = num <= 1 ? 0 : Math.min(48, 12 + num * 7);
  const endRadius = spread > 0 ? Math.min(250, 101 / Math.sin((spread * Math.PI) / 180)) : 250;
  const laneWidth = endRadius - 30;
  const thickness = Math.min(28, Math.max(12, 26 - Math.floor(num / 4) * 2));
  for (let i = 0; i < num; i += 1) {
    const ang = num === 1 ? 0 : -spread + (2 * spread * i) / (num - 1);
    const [tx, ty] = polar(bx, by, 30, ang);
    parts.push(`<g class="dg-lane" transform="translate(${n(tx)} ${n(ty)}) rotate(${n(ang)})"><rect x="0" y="${-thickness / 2}" width="${n(laneWidth - 10)}" height="${thickness}" rx="5" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="1.8"/><path d="M${n(laneWidth - 16)} ${-thickness / 2 + 4} L${n(laneWidth - 4)} 0 L${n(laneWidth - 16)} ${thickness / 2 - 4} Z" fill="${T.red}"/></g>`);
    const [ex, ey] = polar(bx, by, endRadius, ang);
    parts.push(person(ex, ey, T.red, 0.9));
  }
  parts.push(safeZone(66, 258, 38, 20, "安全区"));
  /* 编号放在所有矩形之外：上/下跟着最外侧的线走，安全格旁留一个提示位。 */
  const probe = Math.max(70, Math.min(endRadius * 0.7, 150));
  const offset = thickness / 2 + 18;
  const firstAngle = num === 1 ? 0 : -spread;
  const lastAngle = num === 1 ? 0 : spread;
  const firstAnchor = polar(bx, by, probe, firstAngle);
  const lastAnchor = polar(bx, by, probe, lastAngle);
  const firstNormal = polar(0, 0, offset, firstAngle - 90);
  const lastNormal = polar(0, 0, offset, lastAngle + 90);
  parts.push(co(0, bx - 10, by - 34));
  parts.push(co(1, firstAnchor[0] + firstNormal[0], firstAnchor[1] + firstNormal[1]));
  parts.push(co(2, lastAnchor[0] + lastNormal[0], lastAnchor[1] + lastNormal[1]));
  parts.push(co(3, 114, 270));
  return parts.join("");
}

function drawTank(labels, count, co) {
  const num = count ?? 1;
  const parts = [];
  const spacing = num === 1 ? 0 : Math.min(118, 300 / (num - 1));
  const startX = CX - ((num - 1) * spacing) / 2;
  for (let i = 0; i < num; i += 1) {
    const x = startX + i * spacing;
    const facing = num === 1 ? -90 : i < num / 2 ? 180 : 0;
    const a0 = facing - 48;
    const a1 = facing + 48;
    parts.push(`<path d="${wedge(x, 156, 92, a0, a1)}" fill="${T.red}" fill-opacity=".15" stroke="${T.red}" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    parts.push(`<circle class="dg-tank-target" cx="${n(x)}" cy="156" r="23" fill="${T.ink}"/>`);
    parts.push(text(x, 161, String(i + 1), { size: 12.5, fill: T.white, weight: 700 }));
    parts.push(arrow(x, 156, ...polar(x, 156, 70, facing), T.red, { width: 2, head: 7 }));
  }
  parts.push(`<ellipse cx="${CX}" cy="252" rx="76" ry="26" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(playerDots(CX, 252, 5, 22, T.teal, 3.4));
  parts.push(text(CX, 286, "安全区", { size: 11.5, fill: T.teal, weight: 600 }));
  const lastX = startX + (num - 1) * spacing;
  if (num === 1) {
    parts.push(co(0, startX - 52, 156));
    parts.push(co(1, startX + 56, 156));
    parts.push(co(2, startX + 78, 112));
  } else {
    parts.push(co(0, startX - 16, 110));
    parts.push(co(1, CX, 116));
    parts.push(co(2, lastX + 16, 110));
  }
  parts.push(co(3, 336, 238));
  return parts.join("");
}

function drawInterrupt(labels, count, co) {
  const parts = [];
  parts.push(`<rect x="96" y="84" width="286" height="16" rx="8" fill="${T.paper3}" stroke="${T.rule}"/>`);
  parts.push(`<rect x="96" y="84" width="222" height="16" rx="8" fill="${T.red}" opacity=".78"/>`);
  parts.push(text(96, 116, "打断", { size: 12, fill: T.red, anchor: "start", weight: 700 }));
  parts.push(`<circle cx="112" cy="196" r="24" fill="${T.ink}"/>`);
  parts.push(text(112, 201, "首领", { size: 11.5, fill: T.white, weight: 700 }));
  parts.push(playerDots(112, 252, 4, 18, T.teal, 3));
  parts.push(arrow(150, 240, 250, 216, T.gold, { width: 2, head: 8, dash: "5 4" }));
  parts.push(`<g transform="rotate(45 282 196)"><rect x="268" y="182" width="28" height="28" rx="6" fill="${T.gold}" stroke="${T.goldSoft}" stroke-width="2"/></g>`);
  parts.push(text(282, 200, "!", { size: 16, fill: T.white, weight: 800 }));
  parts.push(person(282, 238, T.gold, 1.05));
  parts.push(`<circle cx="282" cy="244" r="24" fill="none" stroke="${T.gold}" stroke-width="1.6" stroke-dasharray="3 4"/>`);
  parts.push(sword(408, 158, 108, T.ink, { rotate: 24, opacity: 0.85 }));
  parts.push(co(0, 396, 92));
  parts.push(co(1, 314, 180));
  parts.push(co(2, 322, 238));
  parts.push(co(3, 420, 196));
  return parts.join("");
}

function drawAdds(labels, count, co) {
  const num = count ?? 1;
  const parts = [];
  parts.push(`<circle cx="240" cy="176" r="88" fill="none" stroke="${T.gold}" stroke-width="1.4" stroke-dasharray="4 6"/>`);
  const positions = [];
  if (num === 1) {
    positions.push([240, 172]);
  } else {
    const cols = num <= 6 ? Math.ceil(num / 2) : Math.ceil(Math.sqrt(num));
    const rows = Math.ceil(num / cols);
    for (let i = 0; i < num; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = cols === 1 ? 240 : 132 + (col / (cols - 1)) * 216;
      const y = rows === 1 ? 172 : 128 + (row / (rows - 1)) * 96;
      positions.push([x, y]);
    }
  }
  positions.forEach(([x, y], i) => {
    const length = num === 1 ? 130 : num <= 4 ? 74 : Math.max(36, 90 - num * 4);
    parts.push(sword(x, y, length, i === 0 ? T.ink : T.redSoft, { opacity: i === 0 ? 1 : 0.88 }));
  });
  parts.push(`<circle cx="404" cy="118" r="33" fill="${T.paper2}" stroke="${T.gold}" stroke-width="2.4" stroke-dasharray="30 9"/>`);
  parts.push(text(404, 123, "转火", { size: 13, fill: T.red, weight: 700 }));
  parts.push(`<circle cx="360" cy="250" r="18" fill="${T.teal}" fill-opacity=".16" stroke="${T.teal}" stroke-width="1.8"/>`);
  parts.push(text(360, 256, "＋", { size: 16, fill: T.teal, weight: 800 }));
  parts.push(playerDots(144, 248, 5, 20, T.gold, 3.2));
  parts.push(arrow(178, 240, 214, 208, T.red, { width: 2, head: 8 }));
  parts.push(text(240, 252, "首领", { size: 11, fill: T.soft, weight: 600 }));
  const first = positions[0];
  parts.push(co(0, first[0] + 34, first[1] - 38));
  parts.push(co(1, 444, 118));
  parts.push(co(2, 360, 282));
  parts.push(co(3, 144, 282));
  return parts.join("");
}

function drawKite(labels, count, co, angle) {
  const bx = 132;
  const deg = clamp(angle ?? 90, 1, 360);
  const half = deg / 2;
  const radius = coneRadius(bx, deg);
  const parts = [];
  if (deg >= 359.5) {
    parts.push(`<circle cx="${bx}" cy="${CY}" r="${n(radius)}" fill="${T.red}" fill-opacity=".15" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="7 5"/>`);
  } else {
    parts.push(`<path d="${wedge(bx, CY, radius, -half, half)}" fill="${T.red}" fill-opacity=".15" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="7 5"/>`);
  }
  parts.push(`<circle cx="${bx}" cy="${CY}" r="25" fill="${T.ink}"/>`);
  parts.push(text(bx, CY + 5, "首领", { size: 11, fill: T.white, weight: 700 }));
  parts.push(arrow(bx + 30, CY, bx + Math.min(radius - 16, 96), CY, T.red, { width: 2.2, head: 8 }));
  parts.push(`<circle cx="206" cy="${CY}" r="21" fill="${T.gold}" fill-opacity=".2" stroke="${T.gold}" stroke-width="2.2"/>`);
  parts.push(person(206, CY, T.gold, 1.05));
  parts.push(text(206, CY - 30, "被点者", { size: 10.5, fill: T.gold, weight: 700 }));
  parts.push(arrow(206, CY + 22, 206, CY + 66, T.gold, { width: 2, head: 8, dash: "4 4" }));
  parts.push(safeZone(64, 252, 36, 22, "安全区"));
  parts.push(playerDots(64, 252, 4, 13, T.teal, 3));
  parts.push(text(316, 118, "远离", { size: 12, fill: T.red, weight: 700 }));
  if (deg >= 359.5) {
    parts.push(co(0, 238, 104));
    parts.push(co(1, 248, 154));
    parts.push(co(2, 248, 204));
    parts.push(co(3, 238, 254));
  } else {
    const upper = polar(bx, CY, radius + 20, -half * 0.55);
    const lower = polar(bx, CY, radius + 20, half * 0.55);
    parts.push(co(0, bx - 28, CY - 34));
    parts.push(co(1, upper[0], upper[1]));
    parts.push(co(2, lower[0], lower[1]));
    parts.push(co(3, 120, 270));
  }
  return parts.join("");
}

function drawDispel(labels, count, co) {
  const parts = [];
  parts.push(`<circle cx="176" cy="168" r="64" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="2.2"/>`);
  parts.push(`<circle cx="240" cy="168" r="64" fill="${T.teal}" fill-opacity=".17" stroke="${T.teal}" stroke-width="2.2"/>`);
  parts.push(`<path d="M208 118 A64 64 0 0 1 208 218 A64 64 0 0 1 208 118 Z" fill="${T.goldSoft}" fill-opacity=".55"/>`);
  for (const r of [30, 46]) {
    parts.push(`<circle cx="176" cy="168" r="${r}" fill="none" stroke="${T.red}" stroke-width="1.2" opacity=".4" stroke-dasharray="3 5"/>`);
    parts.push(`<circle cx="240" cy="168" r="${r}" fill="none" stroke="${T.teal}" stroke-width="1.2" opacity=".4" stroke-dasharray="3 5"/>`);
  }
  parts.push(text(208, 174, "−", { size: 26, fill: T.white, weight: 800 }));
  parts.push(`<rect x="326" y="98" width="124" height="42" rx="10" fill="${T.paper2}" stroke="${T.teal}" stroke-width="1.8"/>`);
  parts.push(text(388, 124, "驱散", { size: 13, fill: T.teal, weight: 700 }));
  parts.push(`<rect x="326" y="152" width="124" height="46" rx="10" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="1.8"/>`);
  parts.push(text(388, 180, "远离", { size: 13, fill: T.red, weight: 700 }));
  parts.push(`<rect x="326" y="214" width="124" height="42" rx="10" fill="${T.ink}"/>`);
  parts.push(text(388, 240, "关注目标", { size: 13, fill: T.goldSoft, weight: 700 }));
  parts.push(co(0, 210, 196));
  parts.push(co(1, 448, 118));
  parts.push(co(2, 448, 172));
  parts.push(co(3, 448, 236));
  return parts.join("");
}

function drawClockwise(labels, count, co) {
  const num = count ?? 4;
  const parts = [];
  parts.push(`<circle cx="232" cy="172" r="96" fill="none" stroke="${T.gold}" stroke-width="2" stroke-dasharray="8 6"/>`);
  parts.push(`<circle cx="232" cy="172" r="78" fill="none" stroke="${T.goldSoft}" stroke-width="1.2" opacity=".7"/>`);
  for (const ang of [-58, 22, 112, 202]) {
    const [x0, y0] = polar(232, 172, 96, ang);
    const [x1, y1] = polar(232, 172, 96, ang + 12);
    parts.push(arrow(x0, y0, x1, y1, T.gold, { width: 2.2, head: 7 }));
  }
  const marks = [];
  for (let i = 0; i < num; i += 1) {
    const ang = -90 - (360 / Math.max(1, num)) * i;
    const [x, y] = polar(232, 172, 96, ang);
    marks.push([x, y]);
    if (i === 0) {
      parts.push(`<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="21" fill="${T.gold}" fill-opacity=".25" stroke="${T.gold}" stroke-width="2.2"/>`);
      parts.push(person(x, y, T.gold, 1.05));
      parts.push(text(x + 4, y - 30, "被点者", { size: 11, fill: T.gold, weight: 700 }));
    } else {
      parts.push(`<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="${num > 6 ? 11 : 15}" fill="${T.red}" fill-opacity=".22" stroke="${T.red}" stroke-width="1.4" stroke-dasharray="3 3"/>`);
    }
  }
  parts.push(`<circle cx="232" cy="172" r="25" fill="${T.teal}"/>`);
  parts.push(text(232, 177, "中央", { size: 11.5, fill: T.white, weight: 700 }));
  parts.push(text(232, 286, "绕场", { size: 11, fill: T.soft }));
  const first = marks[0];
  const second = marks[1] || [280, 248];
  const third = marks[2] || [358, 172];
  parts.push(co(0, first[0] + 28, first[1] - 12));
  parts.push(co(1, second[0] + 22, second[1] + 16));
  parts.push(co(2, third[0] + 24, third[1] - 10));
  parts.push(co(3, 232, 142));
  return parts.join("");
}

function drawPriority(labels, count, co) {
  const num = count ?? labels.length;
  const parts = [];
  parts.push(`<circle cx="132" cy="150" r="56" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="2.2" stroke-dasharray="7 4"/>`);
  parts.push(`<path d="${wedge(132, 150, 112, -32, 26)}" fill="${T.gold}" fill-opacity=".22" stroke="${T.gold}" stroke-width="2"/>`);
  parts.push(`<circle cx="132" cy="150" r="17" fill="${T.ink}"/>`);
  parts.push(text(132, 155, "首", { size: 11, fill: T.white, weight: 700 }));
  parts.push(text(132, 234, "预警", { size: 11.5, fill: T.red, weight: 600 }));
  const total = Math.max(1, num);
  const step = Math.min(44, 200 / total);
  const rowH = Math.min(32, step - 8);
  const startY = 82 + Math.max(0, (204 - step * total) / 2);
  for (let i = 0; i < total; i += 1) {
    const y = startY + i * step;
    const color = i === 1 ? T.red : i === 2 ? T.gold : T.teal;
    parts.push(`<rect x="262" y="${n(y)}" width="204" height="${n(rowH)}" rx="${n(rowH / 2)}" fill="${T.paper2}" stroke="${color}" stroke-width="1.8"/>`);
    parts.push(co(i, 280, y + rowH / 2));
    if (labels[i]) parts.push(text(300, y + rowH / 2 + 5, labels[i], { size: rowH < 26 ? 11 : 12.5, fill: T.ink, anchor: "start", weight: 600 }));
    if (i < total - 1) parts.push(arrow(364, y + rowH + 1, 364, y + step - 2, T.soft, { width: 1.6, head: 6 }));
  }
  return parts.join("");
}

function drawDelivery(labels, count, co) {
  const num = count ?? 1;
  const cx = 212;
  const cy = 176;
  const parts = [];
  parts.push(`<circle cx="${cx}" cy="${cy}" r="92" fill="${T.teal}" fill-opacity=".07" stroke="${T.teal}" stroke-width="9"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="64" fill="none" stroke="${T.tealSoft}" stroke-width="2" stroke-dasharray="6 6"/>`);
  const marks = [];
  if (num === 1) {
    marks.push(polar(cx, cy, 92, -38));
  } else {
    const ringR = num <= 4 ? 56 : 60;
    for (let i = 0; i < num; i += 1) marks.push(polar(cx, cy, ringR, -90 + (360 / num) * i));
  }
  marks.forEach(([ex, ey], i) => {
    const r = num === 1 ? 22 : num <= 4 ? 17 : 10;
    parts.push(`<circle class="dg-landing" cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="${T.red}" fill-opacity=".14" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
    if (num <= 3) parts.push(person(ex, ey, T.gold, 1.05));
    const dropY = ey - (num === 1 ? 58 : 28);
    parts.push(`<circle cx="${n(ex)}" cy="${n(dropY)}" r="${num === 1 ? 9 : 5}" fill="${T.red}"/>`);
    parts.push(arrow(ex, dropY + (num === 1 ? 10 : 5), ex, ey - r - 4, T.red, { width: num === 1 ? 2 : 1.5, head: 7, dash: "3 3" }));
    if (i === 0) {
      parts.push(`<circle class="dg-delivery-mark" data-delivery-mark="${i}" cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="none" stroke="${T.gold}" stroke-width="1.5"/>`);
    }
  });
  const first = marks[0];
  if (num === 1) parts.push(text(first[0] + 38, first[1] - 52, "被点者", { size: 11.5, fill: T.red, weight: 700 }));
  parts.push(arrow(cx + 98, cy + 36, 372, 236, T.teal, { width: 2, head: 8 }));
  parts.push(`<circle cx="406" cy="246" r="27" fill="${T.teal}" fill-opacity=".15" stroke="${T.teal}" stroke-width="2"/>`);
  parts.push(text(406, 251, "安全区", { size: 11, fill: T.teal, weight: 700 }));
  if (num <= 4) parts.push(text(cx, 250, "危险区", { size: 13, fill: T.red, weight: 700 }));
  parts.push(co(0, first[0] + 26, first[1] + 4));
  parts.push(co(1, first[0] - 22, first[1] - 62));
  parts.push(co(2, first[0] + 28, first[1] - 24));
  parts.push(co(3, 406, 284));
  return parts.join("");
}

function drawDebuff(labels, count, co) {
  const parts = [];
  parts.push(`<circle cx="132" cy="170" r="46" fill="${T.red}" fill-opacity=".09" stroke="${T.red}" stroke-width="2" stroke-dasharray="5 4"/>`);
  parts.push(`<circle cx="132" cy="170" r="34" fill="none" stroke="${T.gold}" stroke-width="4" stroke-dasharray="168 34" transform="rotate(-90 132 170)"/>`);
  parts.push(person(132, 170, T.ink, 1.15));
  parts.push(text(132, 138, "减益", { size: 12.5, fill: T.gold, weight: 700 }));
  parts.push(text(132, 242, "关注目标", { size: 11.5, fill: T.soft, weight: 600 }));
  parts.push(arrow(182, 170, 250, 170, T.teal, { width: 2.2, head: 8 }));
  parts.push(`<circle cx="286" cy="170" r="26" fill="${T.teal}" fill-opacity=".15" stroke="${T.teal}" stroke-width="2.2"/>`);
  parts.push(person(286, 170, T.teal, 1.05));
  parts.push(text(286, 214, "远离", { size: 11.5, fill: T.teal, weight: 700 }));
  parts.push(`<circle cx="388" cy="170" r="38" fill="none" stroke="${T.redSoft}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(text(388, 175, "危险区", { size: 11.5, fill: T.red, weight: 600 }));
  parts.push(`<path d="M222 188 L266 232 M266 188 L222 232" stroke="${T.red}" stroke-width="3.2" stroke-linecap="round"/>`);
  if (count != null) {
    const pipGap = count > 8 ? 5 : 8;
    const startX = 132 - ((count - 1) * pipGap) / 2;
    for (let i = 0; i < count; i += 1) {
      parts.push(`<circle class="dg-stack-pip" cx="${n(startX + i * pipGap)}" cy="201" r="${count > 8 ? 2.4 : 3.4}" fill="${T.gold}"/>`);
    }
  }
  parts.push(co(0, 102, 138));
  parts.push(co(1, 160, 140));
  parts.push(co(2, 320, 170));
  parts.push(co(3, 424, 150));
  return parts.join("");
}

function drawSoak(labels, count, co) {
  const num = count ?? 2;
  const parts = [];
  let spots;
  if (num === 1) spots = [[240, 170]];
  else if (num === 2) spots = [[158, 166], [330, 166]];
  else if (num === 3) spots = [[104, 168], [244, 152], [384, 178]];
  else {
    spots = [];
    const cols = num <= 4 ? 2 : Math.ceil(Math.sqrt(num));
    const rows = Math.ceil(num / cols);
    for (let i = 0; i < num; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      spots.push([cols === 1 ? 240 : 104 + (col / (cols - 1)) * 272, 124 + (row / Math.max(1, rows - 1)) * 112]);
    }
  }
  const halo = num <= 3 ? 52 : num <= 6 ? 34 : 24;
  const near = num <= 3 ? 38 : num <= 6 ? 24 : 15;
  spots.forEach(([x, y], i) => {
    parts.push(`<circle class="dg-soak" cx="${n(x)}" cy="${n(y)}" r="${halo}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="2" stroke-dasharray="6 4"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${num <= 3 ? 18 : 12}" fill="none" stroke="${T.gold}" stroke-width="2.2"/>`);
    parts.push(person(x, y, T.red, num <= 3 ? 1.12 : 0.8));
    for (let k = 0; k < 3; k += 1) {
      const ang = -90 + k * 120 + i * 25;
      const [hx, hy] = polar(x, y, near, ang);
      parts.push(person(hx, hy, T.teal, num <= 3 ? 0.86 : 0.62));
    }
    for (let k = 0; k < 3; k += 1) {
      const ang = -90 + k * 120 + i * 25;
      const [ax, ay] = polar(x, y, num <= 3 ? 92 : near + 26, ang);
      const [bx, by] = polar(x, y, num <= 3 ? 64 : near + 12, ang);
      parts.push(arrow(ax, ay, bx, by, T.teal, { width: 1.8, head: 7, dash: "4 3" }));
    }
    if (i === 0) {
      parts.push(text(x, y - halo - 10, "分担", { size: 11.5, fill: T.teal, weight: 700 }));
    }
  });
  parts.push(co(0, spots[0][0] - halo + 12, spots[0][1] - halo - 4));
  parts.push(co(1, spots[0][0] + 56, spots[0][1] - 58));
  parts.push(co(2, spots[0][0] + 20, spots[0][1] + halo + 26));
  if (num > 1) parts.push(co(3, spots[num - 1][0] + 30, spots[num - 1][1] + halo + 22));
  else parts.push(co(3, CX, 276));
  return parts.join("");
}

function drawChase(labels, count, co) {
  const num = Math.max(1, count ?? 1);
  const parts = [];
  const left = 70;
  const top = 104;
  const right = 410;
  const bottom = 262;
  const runnerX = 348;
  parts.push(`<rect class="dg-chase-path" x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" rx="44" fill="none" stroke="${T.gold}" stroke-width="2.4" stroke-dasharray="9 6"/>`);
  parts.push(arrow(104, top, 136, top, T.gold, { width: 2.2, head: 7 }));
  parts.push(arrow(right, 148, right, 182, T.gold, { width: 2.2, head: 7 }));
  parts.push(arrow(340, bottom, 308, bottom, T.gold, { width: 2.2, head: 7 }));
  parts.push(arrow(left, 222, left, 188, T.gold, { width: 2.2, head: 7 }));
  parts.push(`<circle cx="232" cy="190" r="34" fill="${T.teal}" fill-opacity=".08" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="5 5"/>`);
  parts.push(playerDots(232, 190, 5, 19, T.teal, 3.2));
  parts.push(text(232, 242, "远离", { size: 11.5, fill: T.teal, weight: 600 }));
  parts.push(`<circle class="dg-chased-halo" cx="${runnerX}" cy="${top}" r="22" fill="${T.teal}" fill-opacity=".16" stroke="${T.teal}" stroke-width="2"/>`);
  parts.push(person(runnerX, top, T.teal, 1.1));
  parts.push(text(runnerX, top + 32, "被追者", { size: 11.5, fill: T.teal, weight: 700 }));
  const leadX = 262;
  const span = leadX - (left + 34);
  const gap = num <= 1 ? 0 : Math.min(46, span / (num - 1));
  for (let i = 0; i < num; i += 1) {
    const x = leadX - i * gap;
    parts.push(`<g class="dg-chase" transform="translate(${n(x)} ${n(top)})"><circle r="18" fill="${T.red}" fill-opacity=".18" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M0 -14 C8 -8 12 0 8 9 C5 14 -5 14 -8 9 C-12 0 -8 -8 0 -14 Z" fill="${T.red}"/>${text(0, 5, "追", { size: 12.5, fill: T.white, weight: 700 })}</g>`);
  }
  parts.push(arrow(leadX + 24, top, runnerX - 27, top, T.red, { width: 2.2, head: 8 }));
  parts.push(co(0, leadX, 84));
  parts.push(co(1, 394, 128));
  parts.push(co(2, 432, 166));
  parts.push(co(3, 170, 232));
  return parts.join("");
}

function drawSwap(labels, count, co) {
  const num = Math.max(1, count ?? 1);
  const parts = [];
  if (num > 4) {
    /* 换位对象多（如 12 人进内场）时改为按场地比例铺网格，A/B 与双箭头保持可读，不挤成一条竖线。 */
    const gx = AX + 32;
    const gy = AY + 22;
    const gw = AW - 64;
    const gh = AH - 44;
    const cols = Math.max(1, Math.ceil(Math.sqrt(num * (gw / gh))));
    const rows = Math.ceil(num / cols);
    const cellW = gw / cols;
    const cellH = gh / rows;
    for (let i = 0; i < num; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = gx + cellW * (col + 0.5);
      const cy = gy + cellH * (row + 0.5);
      const tr = Math.min(11, cellW * 0.16, cellH * 0.17);
      const spread = Math.min(cellW * 0.3, 44);
      const ax = cx - spread;
      const bx = cx + spread;
      const ay = Math.min(cellH * 0.3, 38);
      const s = Math.min(1, tr / 10);
      parts.push(`<g class="dg-swap-pair">`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(ax)}" cy="${n(cy)}" r="${n(tr)}" fill="${T.ink}" stroke="${T.white}" stroke-width="2"/>${text(ax, cy + 3.2 * s, "A", { size: Math.max(7.5, 9.2 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(bx)}" cy="${n(cy)}" r="${n(tr)}" fill="${T.gold}" stroke="${T.white}" stroke-width="2"/>${text(bx, cy + 3.2 * s, "B", { size: Math.max(7.5, 9.2 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(arrow(ax + tr + 3 * s, cy - ay, bx - tr - 3 * s, cy - ay, T.red, { width: Math.max(1.2, 1.7 * s), head: Math.max(4.5, 6 * s), cls: "dg-arrow dg-swap-arrow" }));
      parts.push(arrow(bx - tr - 3 * s, cy + ay, ax + tr + 3 * s, cy + ay, T.gold, { width: Math.max(1.2, 1.7 * s), head: Math.max(4.5, 6 * s), cls: "dg-arrow dg-swap-arrow" }));
      const dr = Math.min(9, tr * 0.8);
      const star = [];
      for (let k = 0; k < 16; k += 1) {
        const ang = (Math.PI * 2 * k) / 16 - Math.PI / 2;
        const rr = (k % 2 === 0 ? dr : dr * 0.45);
        star.push(`${n(cx + rr * Math.cos(ang))} ${n(cy + rr * Math.sin(ang))}`);
      }
      parts.push(`<g class="dg-swap-danger"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(dr)}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M${star.join(" L")} Z" fill="${T.red}" fill-opacity=".25" stroke="${T.red}" stroke-width="1.1"/></g>`);
      parts.push(`</g>`);
    }
  } else {
    const rowH = AH / num;
    for (let i = 0; i < num; i += 1) {
      const cy = AY + rowH * (i + 0.5);
      const s = Math.min(1, rowH / 112);
      const spread = 118 * s;
      const ax = CX - spread;
      const bx = CX + spread;
      const tr = 24 * s;
      parts.push(`<g class="dg-swap-pair">`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(ax)}" cy="${n(cy)}" r="${n(tr)}" fill="${T.ink}" stroke="${T.white}" stroke-width="2"/>${text(ax, cy + 5 * s, "A", { size: Math.max(11, 16 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(bx)}" cy="${n(cy)}" r="${n(tr)}" fill="${T.gold}" stroke="${T.white}" stroke-width="2"/>${text(bx, cy + 5 * s, "B", { size: Math.max(11, 16 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(arrow(ax + tr + 8 * s, cy - 50 * s, bx - tr - 8 * s, cy - 50 * s, T.red, { width: Math.max(1.6, 2.2 * s), head: Math.max(6, 8 * s), cls: "dg-arrow dg-swap-arrow" }));
      parts.push(arrow(bx - tr - 8 * s, cy + 50 * s, ax + tr + 8 * s, cy + 50 * s, T.gold, { width: Math.max(1.6, 2.2 * s), head: Math.max(6, 8 * s), cls: "dg-arrow dg-swap-arrow" }));
      const star = [];
      for (let k = 0; k < 16; k += 1) {
        const ang = (Math.PI * 2 * k) / 16 - Math.PI / 2;
        const rr = (k % 2 === 0 ? 33 : 15) * s;
        star.push(`${n(CX + rr * Math.cos(ang))} ${n(cy + rr * Math.sin(ang))}`);
      }
      parts.push(`<g class="dg-swap-danger"><circle cx="${CX}" cy="${n(cy)}" r="${n(34 * s)}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="5 4"/><path d="M${star.join(" L")} Z" fill="${T.red}" fill-opacity=".2" stroke="${T.red}" stroke-width="1.4"/>${text(CX, cy - 1, "爆炸", { size: Math.max(9, 12.5 * s), fill: T.red, weight: 700 })}${text(CX, cy + 14 * s + 3, "危险区", { size: Math.max(7.5, 9.5 * s), fill: T.red, weight: 600 })}</g>`);
      parts.push(`</g>`);
    }
  }
  /* 换位对数多时逐行编号会挤在一起，编号固定放在场地四角，始终不出框、不重叠。 */
  parts.push(co(0, 40, 96));
  parts.push(co(1, 440, 96));
  parts.push(co(2, 40, 262));
  parts.push(co(3, 440, 262));
  return parts.join("");
}

function drawAoe(labels, count, co) {
  const num = Math.max(1, count ?? 5);
  const parts = [];
  parts.push(`<rect x="${AX + 8}" y="${AY + 8}" width="${AW - 16}" height="${AH - 16}" rx="12" fill="${T.red}" fill-opacity=".09"/>`);
  parts.push(`<rect x="${AX + 5}" y="${AY + 5}" width="${AW - 10}" height="${AH - 10}" rx="12" fill="none" stroke="${T.red}" stroke-width="5" opacity=".5"/>`);
  parts.push(`<rect x="${AX + 15}" y="${AY + 15}" width="${AW - 30}" height="${AH - 30}" rx="10" fill="none" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>`);
  [36, 68, 100, 132].forEach((r, i) => {
    parts.push(`<circle class="dg-aoe-ripple" cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${T.red}" stroke-width="${i === 0 ? 2.4 : 2}" opacity="${n(0.46 - i * 0.08)}" stroke-dasharray="${i % 2 === 0 ? "10 5" : "4 5"}"/>`);
  });
  parts.push(text(CX, AY + 28, "全场", { size: 14, fill: T.red, weight: 700 }));
  parts.push(text(CX, AY + AH - 12, "场边", { size: 11, fill: T.teal, weight: 600 }));
  const ringX = 80;
  const ringY = 56;
  for (let i = 0; i < num; i += 1) {
    const ang = num === 1 ? -90 : -90 + (360 / num) * i;
    const rad = (ang * Math.PI) / 180;
    const x = num === 1 ? CX : CX + ringX * Math.cos(rad);
    const y = num === 1 ? 186 : 186 + ringY * Math.sin(rad);
    parts.push(`<g class="dg-aoe-member"><circle cx="${n(x)}" cy="${n(y)}" r="16" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="1.5" stroke-dasharray="4 3"/>${person(x, y, T.teal, 0.95)}</g>`);
  }
  parts.push(co(0, 62, 96));
  parts.push(co(1, 410, 198));
  parts.push(co(2, 66, 254));
  parts.push(co(3, 412, 254));
  return parts.join("");
}

function drawPillars(labels, count, co) {
  const num = Math.max(1, count ?? 1);
  const parts = [];
  parts.push(safeZone(68, 258, 38, 20, "安全区"));
  parts.push(playerDots(68, 258, 3, 11, T.teal, 2.8));
  const rx = 100;
  const ry = 76;
  const scale = num > 8 ? 0.72 : 1;
  const pts = [];
  for (let i = 0; i < num; i += 1) {
    const ang = -90 + (360 / num) * i;
    const rad = (ang * Math.PI) / 180;
    pts.push([CX + rx * Math.cos(rad), CY + ry * Math.sin(rad)]);
  }
  pts.forEach(([px, py]) => {
    const dx = CX - px;
    const dy = CY - py;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const x2 = CX - ux * 28;
    const y2 = CY - uy * 28;
    parts.push(`<line class="dg-chain-link" x1="${n(px + ux * 22)}" y1="${n(py + uy * 22)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${T.gold}" stroke-width="2" stroke-dasharray="5 4" opacity=".85"/>`);
    parts.push(`<circle class="dg-chain-node" cx="${n((px + x2) / 2)}" cy="${n((py + y2) / 2)}" r="3.4" fill="${T.gold}"/>`);
  });
  pts.forEach(([px, py]) => {
    parts.push(`<g class="dg-pillar" transform="translate(${n(px)} ${n(py)}) scale(${scale})"><circle r="20" fill="${T.red}" fill-opacity=".12"/><rect x="-8" y="-20" width="16" height="38" rx="3" fill="${T.gold}" fill-opacity=".85" stroke="${T.ink}" stroke-width="1.2"/><rect x="-11" y="-25" width="22" height="8" rx="2" fill="${T.ink}"/><circle cx="0" cy="-28" r="5" fill="${T.red}"/><rect x="-12" y="16" width="24" height="5" rx="2" fill="${T.gold}" stroke="${T.ink}" stroke-width="1"/><line x1="-3" y1="-12" x2="-3" y2="8" stroke="${T.paper2}" stroke-width="1.2" opacity=".6"/></g>`);
  });
  parts.push(`<g class="dg-pillar-target"><circle cx="${CX}" cy="${CY}" r="30" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="2" stroke-dasharray="5 4"/><circle cx="${CX}" cy="${CY}" r="20" fill="${T.paper2}" stroke="${T.ink}" stroke-width="1.4"/>${person(CX, CY, T.ink, 1.05)}</g>`);
  parts.push(text(CX, CY + 47, "被点者", { size: 11, fill: T.teal, weight: 700 }));
  parts.push(co(0, pts[0][0] + 32, 98));
  parts.push(co(1, 272, 132));
  parts.push(co(2, 198, 140));
  parts.push(co(3, 68, 222));
  return parts.join("");
}

const DRAWERS = {
  spread: drawSpread,
  soak: drawSoak,
  circle: drawCircle,
  pool: drawPool,
  other: (labels, count, co) => drawOther(labels, count, co, false),
  move: drawMove,
  donut: drawDonut,
  stack: drawStack,
  cone: drawCone,
  line: drawLine,
  tank: drawTank,
  interrupt: drawInterrupt,
  adds: drawAdds,
  kite: drawKite,
  dispel: drawDispel,
  clockwise: drawClockwise,
  priority: drawPriority,
  delivery: drawDelivery,
  debuff: drawDebuff,
  chase: drawChase,
  swap: drawSwap,
  aoe: drawAoe,
  pillars: drawPillars,
};

/* ------------------------------------------------------------------ *
 * 主入口
 * ------------------------------------------------------------------ */

function splitTitle(title) {
  const chars = Array.from(title);
  if (chars.length <= 17) return [title];
  if (chars.length > 34) return [chars.slice(0, 17).join(""), chars.slice(17, 34).join("")];
  const mid = Math.ceil(chars.length / 2);
  const punct = "，、；：,;: ";
  let cut = mid;
  let bestDelta = 99;
  for (let i = Math.max(4, mid - 5); i <= Math.min(chars.length - 4, mid + 5); i += 1) {
    if (punct.includes(chars[i - 1])) {
      const delta = Math.abs(i - mid);
      if (delta < bestDelta) {
        bestDelta = delta;
        cut = i;
      }
    }
  }
  return [chars.slice(0, cut).join(""), chars.slice(cut).join("")];
}

export function renderDiagram(diagram) {
  const raw = diagram && typeof diagram === "object" ? diagram : {};
  const known = typeof raw.kind === "string" && DIAGRAM_KINDS.includes(raw.kind);
  const kind = known ? raw.kind : "other";
  const title = String(raw.title || (known ? `${DIAGRAM_KIND_LABEL[kind]}机制示意` : "机制示意")).trim() || "机制示意";
  const notes = String(raw.notes || "").trim();
  const labels = (Array.isArray(raw.labels) ? raw.labels : []).map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, 6);
  const rawCount = Number(raw.count);
  const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : null;
  const rawAngle = Number(raw.angle);
  const angle = Number.isFinite(rawAngle) && rawAngle > 0 ? Math.min(360, rawAngle) : null;
  const rawStartLabel = String(raw.startLabel ?? raw.originLabel ?? "").trim();
  const startLabel = ["起点", "来袭方向", "首领"].includes(rawStartLabel) ? rawStartLabel : undefined;
  const seal = KIND_SEAL[kind] || "机";
  const baseKindLabel = known ? DIAGRAM_KIND_LABEL[kind] : "通用场地";
  const kindLabel = known && kind === "tank" && count != null && count > 1 ? "多目标" : baseKindLabel;
  const caption = notes ? `${title}。${notes}` : title;
  const aria = `${title}（${kindLabel}示意图）`;
  const co = buildCallout(labels);
  const drawer = known ? DRAWERS[kind] : (l, c, call) => drawOther(l, c, call, true);
  const art = drawer(labels, count, co, angle, { startLabel });
  uidSeq += 1;
  const gridId = `dg-grid-${uidSeq}`;
  const titleLines = splitTitle(title);
  const titleSize = titleLines.length === 1 ? 19 : 16.5;
  const titleMarks = titleLines
    .map((line, i) => `<text class="dg-title" x="54" y="${titleLines.length === 1 ? 43 : 37 + i * 19}" font-size="${titleSize}" font-weight="700" fill="${T.ink}" font-family="Songti SC, STSong, Noto Serif SC, serif">${esc(line)}</text>`)
    .join("");
  const countBadge = count != null
    ? `<g class="dg-count"><rect x="404" y="14" width="62" height="24" rx="12" fill="${T.paper2}" stroke="${T.gold}" stroke-width="1.3"/><text x="435" y="30.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="${T.gold}" font-family="PingFang SC, Microsoft YaHei, sans-serif">× ${count}</text></g>`
    : "";
  const lines = Array.from({ length: 9 }, (_, i) => `<line x1="${AX + 1}" y1="${AY + 22 + i * 22}" x2="${AX + AW - 1}" y2="${AY + 22 + i * 22}"/>`).join("");
  const vlines = Array.from({ length: 18 }, (_, i) => `<line x1="${AX + 24 + i * 24}" y1="${AY + 1}" x2="${AX + 24 + i * 24}" y2="${AY + AH - 1}"/>`).join("");

  return `<svg class="diagram-svg diagram-svg--${kind}" viewBox="0 0 480 440" role="img" aria-label="${esc(aria)}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
  <title>${esc(aria)}</title>
  <desc>${esc(caption)}</desc>
  <defs><clipPath id="${gridId}-clip"><rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" rx="14"/></clipPath></defs>
  <rect x="1.5" y="1.5" width="477" height="437" rx="20" fill="${T.paper}" stroke="${T.rule}" stroke-width="1.4"/>
  <rect x="8" y="8" width="464" height="424" rx="15" fill="none" stroke="${T.gold}" stroke-opacity=".3"/>
  <g class="dg-header">
    <g transform="rotate(-2 30 28)"><rect x="14" y="12" width="33" height="33" rx="6" fill="${T.red}"/><rect x="17.5" y="15.5" width="26" height="26" rx="3" fill="none" stroke="${T.white}" stroke-opacity=".5"/><text x="30.5" y="35" text-anchor="middle" font-size="19" font-weight="700" fill="${T.white}" font-family="Songti SC, STSong, Noto Serif SC, serif">${esc(seal)}</text></g>
    <text x="54" y="23" font-size="10.5" letter-spacing="1.2" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">机制示意图 · ${esc(kindLabel)}</text>
    ${titleMarks}
    ${countBadge}
  </g>
  <rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" rx="14" fill="${T.paper2}" stroke="${T.rule}" stroke-width="1.2"/>
  <g class="dg-grid" clip-path="url(#${gridId}-clip)" stroke="${T.grid}" stroke-width="1" opacity=".38">${lines}${vlines}</g>
  <g clip-path="url(#${gridId}-clip)">${art}</g>
  ${legendSvg(labels)}
  <g class="dg-foot">
    <rect x="18" y="408" width="13" height="13" rx="3" fill="${T.teal}" fill-opacity=".22" stroke="${T.teal}" stroke-width="1.4"/>
    <text x="36" y="419.5" font-size="11" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">安全区</text>
    <rect x="88" y="408" width="13" height="13" rx="2" fill="${T.red}" fill-opacity=".2" stroke="${T.red}" stroke-width="1.4"/>
    <text x="106" y="419.5" font-size="11" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">危险区</text>
    <text x="156" y="419.5" font-size="11" fill="${T.mute}" font-family="PingFang SC, Microsoft YaHei, sans-serif">序号对应图例</text>
    <g transform="translate(372 406)"><rect width="22" height="22" rx="5" fill="none" stroke="${T.red}" stroke-width="1.4"/><text x="11" y="16.5" text-anchor="middle" font-size="13" font-weight="700" fill="${T.red}" font-family="Songti SC, STSong, serif">鉴</text></g>
    <text x="402" y="421" font-size="10.5" fill="${T.mute}" font-family="PingFang SC, Microsoft YaHei, sans-serif">原创示意</text>
  </g>
</svg>`;
}

export default renderDiagram;
