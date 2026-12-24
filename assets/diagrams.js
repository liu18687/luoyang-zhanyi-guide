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
  inkBlue: "#243447",
  soft: "#6f6452",
  mute: "#948773",
  rule: "#cbbea3",
  grid: "#2b2822",
  red: "#b23b2a",
  redSoft: "#d98a70",
  redDeep: "#7e2a1f",
  teal: "#2f5d62",
  tealSoft: "#7fa6a3",
  jade: "#3f8a78",
  jadeGlow: "#9fd8c2",
  gold: "#a9823f",
  goldSoft: "#d9b36d",
  goldDeep: "#7d5f2c",
  indigo: "#3f4f78",
  plum: "#7c5a86",
  white: "#fffaf0",
};

const CALL_COLORS = [T.red, T.teal, T.gold, "#4a4033", T.plum];

/* 场地坐标仍是 viewBox 480 × 440 内的 x 14–466 / y 68–290，中心 (240,179)。
 * 整块战术场地由 renderDiagram 用 scale(1.72) 投到 960 × 640 宽幅海报上；
 * 所有图元、角度、编号的位置都在这套坐标里定义，测试也按同一坐标核对。 */
const AX = 14;
const AY = 68;
const AW = 452;
const AH = 222;
const CX = 240;
const CY = 179;

/* 宽幅海报几何 */
const VW = 960;
const VH = 640;
const STAGE_SCALE = 1.72;
const STAGE_TX = (VW - AW * STAGE_SCALE) / 2 - AX * STAGE_SCALE;
const STAGE_TY = 104 - AY * STAGE_SCALE;
const STAGE_X = STAGE_TX + AX * STAGE_SCALE;
const STAGE_Y = 104;
const STAGE_W = AW * STAGE_SCALE;
const STAGE_H = AH * STAGE_SCALE;

let uidSeq = 0;
let activeUid = "dg0";

/* 每个 SVG 的渐变、纹理、印章底色都带唯一 uid，内联到同一页面时不会互相串。 */
function ref(name) {
  return `url(#${activeUid}-${name})`;
}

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

/* ------------------------------------------------------------------ *
 * 通用矢量笔触：纸纹、渐变、危险区纹理、流边
 * ------------------------------------------------------------------ */

function defsSvg(uid) {
  return `<defs>
    <linearGradient id="${uid}-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf7ec"/><stop offset=".52" stop-color="#f6f0e2"/><stop offset="1" stop-color="#eadfc8"/></linearGradient>
    <linearGradient id="${uid}-stage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf9ef"/><stop offset=".55" stop-color="#fbf7ec"/><stop offset="1" stop-color="#efe3cb"/></linearGradient>
    <radialGradient id="${uid}-vignette" cx=".5" cy=".46" r=".72"><stop offset=".5" stop-color="#7a5a30" stop-opacity="0"/><stop offset="1" stop-color="#7a5a30" stop-opacity=".2"/></radialGradient>
    <radialGradient id="${uid}-sun" cx=".82" cy=".1" r=".7"><stop offset="0" stop-color="#e3b46b" stop-opacity=".15"/><stop offset="1" stop-color="#e3b46b" stop-opacity="0"/></radialGradient>
    <radialGradient id="${uid}-danger" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#d65b40"/><stop offset=".58" stop-color="#b23b2a"/><stop offset="1" stop-color="#7e2a1f"/></radialGradient>
    <radialGradient id="${uid}-jade" cx=".4" cy=".34" r=".75"><stop offset="0" stop-color="#64b79d"/><stop offset=".55" stop-color="#2f6d68"/><stop offset="1" stop-color="#21484c"/></radialGradient>
    <radialGradient id="${uid}-aurum" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#e7c47c"/><stop offset=".52" stop-color="#c1964b"/><stop offset="1" stop-color="#846333"/></radialGradient>
    <radialGradient id="${uid}-indigo" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#6e80b3"/><stop offset=".55" stop-color="#3f4f78"/><stop offset="1" stop-color="#283455"/></radialGradient>
    <radialGradient id="${uid}-ink" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#52493d"/><stop offset=".55" stop-color="#2f2a24"/><stop offset="1" stop-color="#191713"/></radialGradient>
    <radialGradient id="${uid}-inkblue" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#3b5364"/><stop offset=".6" stop-color="#243447"/><stop offset="1" stop-color="#16222e"/></radialGradient>
    <linearGradient id="${uid}-redseal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c84a33"/><stop offset=".55" stop-color="#b23b2a"/><stop offset="1" stop-color="#8e2c21"/></linearGradient>
    <linearGradient id="${uid}-goldline" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7cd94"/><stop offset=".5" stop-color="#b99352"/><stop offset="1" stop-color="#876633"/></linearGradient>
    <radialGradient id="${uid}-jadesoft" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#f0fbf4" stop-opacity=".95"/><stop offset=".65" stop-color="#cfeade" stop-opacity=".65"/><stop offset="1" stop-color="#8fcbb9" stop-opacity=".45"/></radialGradient>
    <radialGradient id="${uid}-jadeglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fd8c2" stop-opacity=".5"/><stop offset="1" stop-color="#9fd8c2" stop-opacity="0"/></radialGradient>
    <linearGradient id="${uid}-goldshine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e2b6" stop-opacity=".75"/><stop offset="1" stop-color="#f3e2b6" stop-opacity="0"/></linearGradient>
    <pattern id="${uid}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0 V7" stroke="#b23b2a" stroke-width="1.15" stroke-opacity=".46"/></pattern>
    <pattern id="${uid}-hatchfine" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 0 V5" stroke="#b23b2a" stroke-width=".8" stroke-opacity=".4"/></pattern>
    <pattern id="${uid}-hatchjade" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(36)"><path d="M0 0 V8" stroke="#2f7f71" stroke-width=".9" stroke-opacity=".3"/></pattern>
    <pattern id="${uid}-fiber" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M5 13 C22 10 40 16 67 12" stroke="#6b5536" stroke-width=".55" fill="none" opacity=".55"/><path d="M8 38 C26 35 44 41 66 36" stroke="#6b5536" stroke-width=".45" fill="none" opacity=".38"/><path d="M3 58 C24 55 38 61 62 57" stroke="#6b5536" stroke-width=".5" fill="none" opacity=".45"/><circle cx="18" cy="24" r=".8" fill="#6b5536" opacity=".38"/><circle cx="48" cy="52" r=".7" fill="#6b5536" opacity=".32"/><circle cx="58" cy="22" r=".55" fill="#6b5536" opacity=".3"/><circle cx="32" cy="64" r=".5" fill="#6b5536" opacity=".26"/></pattern>
    <pattern id="${uid}-cloud" width="56" height="30" patternUnits="userSpaceOnUse"><path d="M2 20 C8 10 16 10 18 16 C22 8 32 8 34 16 C40 10 48 12 50 18 C44 16 40 18 38 22 C32 18 26 18 22 22 C16 18 10 18 6 24 Z" fill="none" stroke="${T.gold}" stroke-width=".8" stroke-opacity=".34"/></pattern>
  </defs>`;
}

/* 朱砂危险区的叠层：渐变 + 斜线纹理 + 流光描边（在基础形状之上叠加，不改变基础形状属性）。 */
function dangerRimCircle(cx, cy, r) {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${ref("hatch")}" opacity=".85"/><circle class="dg-flow" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${T.red}" stroke-width="2" opacity=".9"/>`;
}

function dangerRimEllipse(cx, cy, rx, ry) {
  return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${ref("hatch")}" opacity=".8"/><ellipse class="dg-flow" cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${T.red}" stroke-width="1.8"/>`;
}

/* 扇形危险区的叠层。基础楔形仍由 wedge() 输出，保证几何断言不变。 */
function dangerWedgeLayers(cx, cy, r, a0, a1) {
  const d = wedge(cx, cy, r, a0, a1);
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `<path d="${d}" fill="${ref("hatch")}" opacity=".88"/><path d="${d}" fill="${ref("danger")}" opacity=".22"/><path class="dg-flow" d="M${n(x0)} ${n(y0)} A${n(r)} ${n(r)} 0 ${large} 1 ${n(x1)} ${n(y1)}" fill="none" stroke="${T.red}" stroke-width="2.6" stroke-linecap="round"/><path d="M${n(cx)} ${n(cy)} L${n(x0)} ${n(y0)} M${n(cx)} ${n(cy)} L${n(x1)} ${n(y1)}" fill="none" stroke="${T.red}" stroke-width="1.1" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
}

/* 危险区圆环装饰（不含基础 .dg-target 圆）：内纹理、内金环、外脉冲环。 */
function dangerDisc(cx, cy, r) {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${ref("hatch")}" opacity=".9"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="url(#${activeUid}-danger)" opacity=".16"/>`;
}

function arrow(x1, y1, x2, y2, color, options = {}) {
  const width = options.width ?? 2.2;
  const head = options.head ?? 8;
  const dashed = options.dash ? ` stroke-dasharray="${options.dash}"` : "";
  const cls = options.cls || "dg-arrow";
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(ang) * head * 0.9;
  const by = y2 - Math.sin(ang) * head * 0.9;
  const p2 = [x2 - Math.cos(ang - 0.46) * head, y2 - Math.sin(ang - 0.46) * head];
  const p3 = [x2 - Math.cos(ang + 0.46) * head, y2 - Math.sin(ang + 0.46) * head];
  return `<g class="${cls}"><line x1="${n(x1)}" y1="${n(y1)}" x2="${n(bx)}" y2="${n(by)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed}/><line x1="${n(x1)}" y1="${n(y1)}" x2="${n(bx)}" y2="${n(by)}" stroke="${color}" stroke-width="${n(width + 3)}" stroke-linecap="round" opacity=".1"${dashed}/><path d="M${n(x2)} ${n(y2)} L${n(p2[0])} ${n(p2[1])} L${n(bx)} ${n(by)} L${n(p3[0])} ${n(p3[1])} Z" fill="${color}" stroke="${color}" stroke-width=".5" stroke-linejoin="round"/></g>`;
}

/* 光滑曲线箭头：二次贝塞尔 + 末端切向箭头。 */
function curveArrow(x1, y1, cx, cy, x2, y2, color, options = {}) {
  const width = options.width ?? 2.2;
  const head = options.head ?? 8;
  const dashed = options.dash ? ` stroke-dasharray="${options.dash}"` : "";
  const cls = options.cls || "dg-arrow";
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const bx = x2 - Math.cos(ang) * head * 0.9;
  const by = y2 - Math.sin(ang) * head * 0.9;
  const p2 = [x2 - Math.cos(ang - 0.46) * head, y2 - Math.sin(ang - 0.46) * head];
  const p3 = [x2 - Math.cos(ang + 0.46) * head, y2 - Math.sin(ang + 0.46) * head];
  const d = `M${n(x1)} ${n(y1)} Q${n(cx)} ${n(cy)} ${n(bx)} ${n(by)}`;
  return `<g class="${cls}"><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed}/><path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width + 3)}" stroke-linecap="round" opacity=".1"${dashed}/><path d="M${n(x2)} ${n(y2)} L${n(p2[0])} ${n(p2[1])} L${n(bx)} ${n(by)} L${n(p3[0])} ${n(p3[1])} Z" fill="${color}" stroke="${color}" stroke-width=".5" stroke-linejoin="round"/></g>`;
}

const ROLE_META = {
  melee: { grad: "danger", ring: "#efb7a4", glow: "#b23b2a", ink: "#7e2a1f" },
  healer: { grad: "jade", ring: "#bfe5d2", glow: "#2f8a76", ink: "#21484c" },
  tank: { grad: "aurum", ring: "#f0d8a2", glow: "#c79a47", ink: "#7d5f2c" },
  ranged: { grad: "indigo", ring: "#bcc8e8", glow: "#4a5b8a", ink: "#283455" },
};

function roleOfFill(fill) {
  const value = String(fill || "").toLowerCase();
  if (value === T.gold || value === "#a9823f") return "tank";
  if (value === T.teal || value === "#2f5d62") return "healer";
  if (value === T.red || value === "#b23b2a") return "melee";
  return "ranged";
}

function roleGlyph(role) {
  if (role === "tank") {
    /* 鎏金盾牌 */
    return `<path d="M0 -6 L5.2 -3.5 V.5 C5.2 3.3 2.6 5.2 0 6.3 C-2.6 5.2 -5.2 3.3 -5.2 .5 V-3.5 Z" fill="${T.white}" fill-opacity=".94"/><path d="M0 -3.4 V3.3 M-2.2 -1.1 H2.2" stroke="${T.goldDeep}" stroke-width="1" stroke-linecap="round"/>`;
  }
  if (role === "healer") {
    /* 玉叶回春 */
    return `<path d="M0 -6.1 C3.6 -2.4 3.6 2.2 0 5.9 C-3.6 2.2 -3.6 -2.4 0 -6.1 Z" fill="${T.white}" fill-opacity=".92"/><path d="M0 -2.4 V3.2 M-2.3 .4 H2.3" stroke="${T.teal}" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  if (role === "melee") {
    /* 朱砂长刀 */
    return `<g transform="rotate(32)"><path d="M0 -6.6 L2.3 .4 L1.3 5.1 L-1.3 5.1 L-2.3 .4 Z" fill="${T.white}" fill-opacity=".94"/><path d="M-3.3 2.2 H3.3" stroke="${T.white}" stroke-width="1" stroke-linecap="round" opacity=".85"/></g>`;
  }
  /* 远程 · 星芒弓 */
  return `<path d="M0 -6.4 L1.45 -1.45 L6.4 0 L1.45 1.45 L0 6.4 L-1.45 1.45 L-6.4 0 L-1.45 -1.45 Z" fill="${T.white}" fill-opacity=".94"/><circle r="1.4" fill="${T.indigo}"/>`;
}

function heroToken(x, y, role, scale = 1, opacity = 1) {
  const meta = ROLE_META[role] || ROLE_META.melee;
  const tr = scale === 1 ? `translate(${n(x)} ${n(y)})` : `translate(${n(x)} ${n(y)}) scale(${n(scale)})`;
  return `<g class="dg-person dg-hero dg-hero--${role}" transform="${tr}" opacity="${opacity}"><ellipse cx=".6" cy="9.4" rx="9" ry="3" fill="${T.ink}" opacity=".16"/><circle r="13.6" fill="${meta.glow}" opacity=".12"/><circle r="10.6" fill="${ref(meta.grad)}" stroke="${meta.ring}" stroke-width="1.5"/><circle r="8.2" fill="none" stroke="${T.white}" stroke-opacity=".42" stroke-width=".7"/>${roleGlyph(role)}</g>`;
}

/* 旧构图里填色即职责：朱砂=近战 / 黛青=治疗 / 鎏金=坦克 / 墨色=远程。 */
function person(x, y, fill, scale = 1, opacity = 1) {
  return heroToken(x, y, roleOfFill(fill), scale, opacity);
}

function dot(x, y, r, fill, opacity = 1) {
  return `<g opacity="${opacity}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/><circle cx="${n(x - r * 0.28)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.34)}" fill="${T.white}" opacity=".55"/></g>`;
}

function playerDots(cx, cy, count, radius, fill, rDot = 3.6, start = -90) {
  const parts = [];
  const role = roleOfFill(fill);
  const scale = Math.max(0.34, Math.min(0.56, rDot / 6.4));
  for (let i = 0; i < count; i += 1) {
    const ang = start + (360 / count) * i;
    const [x, y] = polar(cx, cy, radius, ang);
    parts.push(heroToken(x, y, role, scale));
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
  const width = Math.max(30, Array.from(String(value)).length * size * 0.96 + 18);
  const h = size + 10;
  return `<g class="dg-tag"><rect x="${n(x - width / 2)}" y="${n(y - size - 4)}" width="${n(width)}" height="${n(h)}" rx="${n(h / 2)}" fill="${fill}" stroke="${T.white}" stroke-opacity=".28" stroke-width=".8"/><path d="M${n(x - width / 2 + 8)} ${n(y - size + 1)} H${n(x + width / 2 - 8)}" stroke="${T.white}" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/>${text(x, y, value, { size, fill: textFill, weight: 600 })}</g>`;
}

/* 祥云小卷：只作底纹，不带文字。 */
function cloudCurl(x, y, r, dir = 1) {
  const a = n(r * dir);
  return `<path d="M${n(x)} ${n(y)} c${n(a * 0.24)} ${n(-r * 0.56)} ${n(a * 0.82)} ${n(-r * 0.56)} ${n(a * 0.86)} ${n(-r * 0.04)} c${n(a * 0.02)} ${n(r * 0.34)} ${n(-a * 0.48)} ${n(r * 0.4)} ${n(-a * 0.6)} ${n(r * 0.08)}" fill="none" stroke="${T.teal}" stroke-width="1" stroke-opacity=".32" stroke-linecap="round"/>`;
}

function safeZone(x, y, rx, ry, label, options = {}) {
  const labelY = options.labelBottom ? y + ry - 6 : y + 4;
  const labelSize = options.labelSize ?? 10.5;
  return `<g class="dg-safe"><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx + 5)}" ry="${n(ry + 5)}" fill="${T.jade}" opacity=".075"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.7"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(Math.max(4, rx - 3.6))}" ry="${n(Math.max(4, ry - 3.6))}" fill="none" stroke="${T.gold}" stroke-opacity=".55" stroke-width=".9" stroke-dasharray="2 3"/>${cloudCurl(x - rx * 0.42, y - ry * 0.34, Math.min(14, rx * 0.5), 1)}${cloudCurl(x + rx * 0.42, y - ry * 0.3, Math.min(14, rx * 0.5), -1)}${label ? text(x, labelY, label, { size: labelSize, fill: T.teal, weight: 700, extra: ' letter-spacing=".6"' }) : ""}</g>`;
}

function sword(cx, cy, length, color, options = {}) {
  const s = length / 100;
  const tr = `translate(${n(cx)} ${n(cy)}) scale(${n(s)}) rotate(${options.rotate ?? 0})`;
  const op = options.opacity ?? 1;
  const dash = options.dashed ? ' stroke-dasharray="5 4"' : "";
  return `<g class="dg-sword" transform="${tr}" opacity="${op}"><ellipse cx="2" cy="52" rx="24" ry="5" fill="${T.ink}" opacity=".12"/><path d="M0 -50 L10 -26 L10 -10 L6.5 31 L-6.5 31 L-10 -10 L-10 -26 Z" fill="${color}"${dash}/><path d="M0 -46 L3.2 -26 L3.2 26 L0 29 L-3.2 26 L-3.2 -26 Z" fill="${T.white}" opacity=".28"/><path d="M-10 -20 L-10 -12 M-7 -30 L-7 -20 M-4 -38 L-4 -26" stroke="${T.white}" stroke-width="1" opacity=".4" stroke-linecap="round"/><path d="M-26 31 C-16 27 -8 28 0 31 C8 28 16 27 26 31 L20 39 L10 36 L0 40 L-10 36 L-20 39 Z" fill="${ref("goldline")}" stroke="${T.goldDeep}" stroke-width="1"/><rect x="-4.6" y="38" width="9.2" height="23" rx="3.2" fill="${T.ink}"/><path d="M-4.4 44 H4.4 M-4.4 49 H4.4 M-4.4 54 H4.4" stroke="${T.goldSoft}" stroke-width="1.1" opacity=".7"/><circle cx="0" cy="62.5" r="4.6" fill="${ref("goldline")}" stroke="${T.goldDeep}" stroke-width="1"/><path d="M3 65 C8 70 10 79 7 88" fill="none" stroke="${T.red}" stroke-width="2.1" stroke-linecap="round"/><circle cx="0" cy="-50" r="3.6" fill="${T.white}" opacity=".4"/></g>`;
}

/* 精致首领徽记：墨底朱砂外环 + 鎏金双线 + 兽角 + 云纹，中心仍是原来的「首 / 首领 / 编号」文字。 */
function bossSeal(cx, cy, r, label, options = {}) {
  const targetClass = options.targetClass;
  const textSize = options.size ?? (Array.from(String(label)).length > 1 ? r * 0.68 : r * 0.96);
  const fillId = options.red ? "ink" : "ink";
  const baseAttrs = targetClass ? ` class="${targetClass}"` : "";
  const ticks = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    const [x0, y0] = polar(cx, cy, r + 1.2, (a * 180) / Math.PI);
    const [x1, y1] = polar(cx, cy, r + 3.4, (a * 180) / Math.PI);
    ticks.push(`<path d="M${n(x0)} ${n(y0)} L${n(x1)} ${n(y1)}" stroke="${T.gold}" stroke-width="1.1" opacity=".7" stroke-linecap="round"/>`);
  }
  const horizon = Math.round(r * 0.66);
  const horn = `M${n(cx - r * 0.52)} ${n(cy - r * 0.74)} C${n(cx - r * 1.16)} ${n(cy - r * 1.14)} ${n(cx - r * 1.34)} ${n(cy - r * 0.86)} ${n(cx - r * 1.12)} ${n(cy - r * 0.5)} C${n(cx - r * 1.02)} ${n(cy - r * 0.76)} ${n(cx - r * 0.82)} ${n(cy - r * 0.82)} ${n(cx - r * 0.58)} ${n(cy - r * 0.56)} Z`;
  const hornRight = `M${n(cx + r * 0.52)} ${n(cy - r * 0.74)} C${n(cx + r * 1.16)} ${n(cy - r * 1.14)} ${n(cx + r * 1.34)} ${n(cy - r * 0.86)} ${n(cx + r * 1.12)} ${n(cy - r * 0.5)} C${n(cx + r * 1.02)} ${n(cy - r * 0.76)} ${n(cx + r * 0.82)} ${n(cy - r * 0.82)} ${n(cx + r * 0.58)} ${n(cy - r * 0.56)} Z`;
  return `<g class="dg-boss"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r + 8)}" fill="${T.red}" opacity=".07"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r + 5.2)}" fill="none" stroke="${T.gold}" stroke-opacity=".55" stroke-width="1" stroke-dasharray="2 3"/>${ticks.join("")}<path d="${horn}" fill="${T.red}" stroke="${T.redDeep}" stroke-width=".6"/><path d="${hornRight}" fill="${T.red}" stroke="${T.redDeep}" stroke-width=".6"/><circle${baseAttrs} cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${ref(fillId)}" stroke="${ref("goldline")}" stroke-width="2.2"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(Math.max(2, r - 3.4))}" fill="none" stroke="${T.red}" stroke-width="${n(Math.max(1.2, r * 0.085))}" opacity=".92"/>${targetClass ? "" : `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(Math.max(2, r - 5.2))}" fill="none" stroke="${T.goldSoft}" stroke-opacity=".6" stroke-width=".8" stroke-dasharray="3 2.4"/>`}<path d="M${n(cx - r * 0.62)} ${n(cy + horizon + 2)} C${n(cx - r * 0.42)} ${n(cy + horizon - 3)} ${n(cx - r * 0.24)} ${n(cy + horizon + 1)} ${n(cx - r * 0.08)} ${n(cy + horizon - 2)} M${n(cx + r * 0.08)} ${n(cy + horizon - 2)} C${n(cx + r * 0.24)} ${n(cy + horizon + 1)} ${n(cx + r * 0.42)} ${n(cy + horizon - 3)} ${n(cx + r * 0.62)} ${n(cy + horizon + 2)}" fill="none" stroke="${T.goldSoft}" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>${text(cx, cy + textSize * 0.36, label, { size: textSize, fill: T.white, weight: 700, serif: true })}</g>`;
}

/* ------------------------------------------------------------------ *
 * 编号徽、图例卡片、标题行、图注、页脚
 * ------------------------------------------------------------------ */

function buildCallout(labels) {
  return (index, x, y) => {
    if (index >= labels.length) return "";
    const color = CALL_COLORS[index % CALL_COLORS.length];
    const ringStart = polar(x, y, 13.2, -138);
    const ringEnd = polar(x, y, 13.2, 128);
    return `<g class="dg-callout"><circle cx="${n(x)}" cy="${n(y)}" r="10.5" fill="${color}" stroke="${T.white}" stroke-width="1.9"/><path d="M${n(ringStart[0])} ${n(ringStart[1])} A13.2 13.2 0 1 1 ${n(ringEnd[0])} ${n(ringEnd[1])}" fill="none" stroke="${color}" stroke-opacity=".3" stroke-width="1.1" stroke-linecap="round"/><path d="M${n(x - 6.2)} ${n(y - 7.4)} A9.3 9.3 0 0 1 ${n(x + 5.4)} ${n(y - 7.8)}" fill="none" stroke="${T.white}" stroke-opacity=".34" stroke-width="1" stroke-linecap="round"/><text x="${n(x)}" y="${n(y) + 4}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${T.white}" font-family="PingFang SC, Microsoft YaHei, sans-serif">${index + 1}.</text></g>`;
  };
}

function legendSvg(labels) {
  const list = labels.slice(0, 6);
  if (!list.length) return "";
  const colW = 288;
  const gapX = 12;
  const rowGap = 6;
  const rowH = 28;
  const x0 = 36;
  const y0 = 496;
  const parts = list.map((label, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = x0 + col * (colW + gapX);
    const y = y0 + row * (rowH + rowGap);
    const color = CALL_COLORS[index % CALL_COLORS.length];
    const chars = Array.from(String(label)).length;
    const size = Math.max(12.5, Math.min(17.5, (colW - 58) / Math.max(1, chars)));
    return `<g class="dg-legend__row"><rect x="${x}" y="${y}" width="${colW}" height="${rowH}" rx="9" fill="${T.paper2}" stroke="${T.rule}" stroke-width="1"/><path d="M${x + 9} ${y} H${x + colW - 9} A9 9 0 0 1 ${x + colW} ${y + 9} V${y + 15} H${x} V${y + 9} A9 9 0 0 1 ${x + 9} ${y}" fill="${T.white}" opacity=".55"/><rect x="${x + 1.5}" y="${y + 5}" width="3.4" height="${rowH - 10}" rx="1.7" fill="${color}"/><circle cx="${x + 23}" cy="${y + rowH / 2}" r="10" fill="${color}" stroke="${T.white}" stroke-width="1.3"/><text x="${x + 23}" y="${y + rowH / 2 + 4.2}" text-anchor="middle" font-size="12" font-weight="700" fill="${T.white}" font-family="PingFang SC, Microsoft YaHei, sans-serif">${index + 1}.</text><text x="${x + 40}" y="${y + rowH / 2 + size * 0.35}" font-size="${n(size)}" font-weight="600" fill="${T.ink}" font-family="PingFang SC, Microsoft YaHei, sans-serif">${esc(label)}</text></g>`;
  });
  return `<g class="dg-legend" aria-hidden="true">${parts.join("")}</g>`;
}

/* 把 notes 切成最多两行连续子串（截断只取原文子串，不造新词）。 */
function splitCaption(notes, maxChars = 68) {
  const chars = Array.from(String(notes || ""));
  if (chars.length <= maxChars) return chars.length ? [String(notes)] : [];
  const lines = [];
  let rest = chars;
  const punct = "，。；、：,.;:!?！？ ";
  while (rest.length && lines.length < 2) {
    if (rest.length <= maxChars || lines.length === 1) {
      lines.push(rest.slice(0, maxChars).join("").trim());
      break;
    }
    let cut = maxChars;
    for (let i = maxChars; i >= Math.max(24, maxChars - 10); i -= 1) {
      if (punct.includes(rest[i - 1])) {
        cut = i;
        break;
      }
    }
    lines.push(rest.slice(0, cut).join("").trim());
    rest = rest.slice(cut);
    while (rest.length && rest[0] === " ") rest = rest.slice(1);
  }
  return lines.filter(Boolean);
}

function captionSvg(notes) {
  const lines = splitCaption(notes);
  if (!lines.length) return "";
  const yBase = lines.length === 1 ? 583 : 575;
  const tspans = lines
    .map((line, i) => `<text x="52" y="${yBase + i * 16.5}" font-size="12.5" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif" letter-spacing=".25">${esc(line)}</text>`)
    .join("");
  return `<g class="dg-caption" aria-hidden="true"><path d="M37 ${yBase - 10} V${yBase + (lines.length - 1) * 16.5 + 3.5}" stroke="${T.gold}" stroke-width="2.2" stroke-linecap="round"/><path d="M37 ${yBase - 10} l4.2 -4.2 l4.2 4.2 l-4.2 4.2 z" fill="${T.gold}"/>${tspans}</g>`;
}

function footerSvg() {
  return `<g class="dg-foot"><path d="M36 602 H446 M914 602 H504" stroke="${T.rule}" stroke-width="1"/><path d="M480 596 l6 6 l-6 6 l-6 -6 z M462 602 H468 M492 602 H498" fill="none" stroke="${T.gold}" stroke-width="1.2"/><g><rect x="38" y="609" width="15" height="15" rx="4" fill="${T.teal}" fill-opacity=".18" stroke="${T.teal}" stroke-width="1.3"/><path d="M41 619 c1 -5 4 -5 5 -2 c2 -4 5 -3 6 1" fill="none" stroke="${T.teal}" stroke-width="1.1" stroke-linecap="round"/><text x="61" y="621" font-size="12.5" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">安全区</text></g><g><rect x="126" y="609" width="15" height="15" rx="3.5" fill="${ref("hatch")}" stroke="${T.red}" stroke-width="1.3"/><text x="149" y="621" font-size="12.5" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">危险区</text></g><text x="222" y="621" font-size="12" fill="${T.mute}" font-family="PingFang SC, Microsoft YaHei, sans-serif">序号对应图例</text><g transform="translate(844 603)"><rect width="22" height="22" rx="5" fill="${T.red}" fill-opacity=".92"/><rect x="2.4" y="2.4" width="17.2" height="17.2" rx="2.6" fill="none" stroke="${T.white}" stroke-opacity=".6" stroke-width=".9"/><text x="11" y="16.6" text-anchor="middle" font-size="13.5" font-weight="700" fill="${T.white}" font-family="Songti SC, STSong, serif">鉴</text></g><text x="874" y="621" font-size="12" fill="${T.mute}" font-family="PingFang SC, Microsoft YaHei, sans-serif">原创示意</text></g>`;
}

/* 外层宽幅海报：宣纸底 + 淡墨山 + 渐变日晕 + 双线金框 + 四角朱砂印。 */
function paperBackdrop(uid) {
  return `<rect x="0" y="0" width="${VW}" height="${VH}" rx="26" fill="${T.paper}"/><rect x="0" y="0" width="${VW}" height="${VH}" rx="26" fill="url(#${uid}-paper)"/><rect x="0" y="0" width="${VW}" height="${VH}" rx="26" fill="url(#${uid}-fiber)" opacity=".42"/><rect x="0" y="0" width="${VW}" height="${VH}" rx="26" fill="url(#${uid}-sun)"/>
  <g class="dg-hills" aria-hidden="true" fill="${T.inkBlue}">
    <path d="M590 100 C634 66 664 82 700 54 C728 34 752 58 778 42 C806 28 828 54 856 46 C888 38 908 62 932 56 L960 72 L960 104 L590 104 Z" opacity=".085"/>
    <path d="M640 102 C680 82 704 90 732 70 C758 56 782 72 808 60 C836 52 862 74 892 68 C918 64 936 80 960 76 L960 104 L640 104 Z" opacity=".055"/>
    <path d="M0 566 C48 548 74 560 104 576 C132 590 160 580 192 600 C224 618 250 614 278 640 L0 640 Z" opacity=".06"/>
  </g>
  <g class="dg-clouds" aria-hidden="true" fill="none" stroke="${T.gold}" stroke-width="1" stroke-opacity=".3" stroke-linecap="round">
    <path d="M768 30 c8 -12 22 -12 26 0 c8 -10 22 -8 26 3 c10 -8 26 -4 28 8 M912 78 c6 -8 16 -8 20 0 c6 -8 16 -6 18 2"/>
    <path d="M40 26 c6 -9 16 -9 20 0 c6 -7 16 -6 18 2" opacity=".7"/>
  </g>
  <rect x="8" y="8" width="944" height="624" rx="25" fill="none" stroke="${T.rule}" stroke-width="1.4"/>
  <rect x="14" y="14" width="932" height="612" rx="20" fill="none" stroke="${T.gold}" stroke-opacity=".5" stroke-width="1"/>
  <rect x="19" y="19" width="922" height="602" rx="17" fill="none" stroke="${T.gold}" stroke-opacity=".2" stroke-width=".8"/>
  <g class="dg-corner-orn" aria-hidden="true" fill="none" stroke="${T.gold}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 44 V31 Q22 22 31 22 H44 M916 22 H929 Q938 22 938 31 V44 M938 596 V609 Q938 618 929 618 H916 M44 618 H31 Q22 618 22 609 V596"/>
  </g>
  <g class="dg-corner-seal" aria-hidden="true">
    <g transform="translate(26 570) rotate(2)"><rect width="22" height="22" rx="4" fill="${T.red}" opacity=".88"/><rect x="2.6" y="2.6" width="16.8" height="16.8" rx="2.4" fill="none" stroke="${T.white}" stroke-opacity=".55" stroke-width=".8"/><text x="11" y="16.2" text-anchor="middle" font-size="12.5" font-weight="700" fill="${T.white}" font-family="Songti SC, STSong, serif">鉴</text></g>
  </g>`;
}

function headerSvg(kindLabel, seal, title, count) {
  const titleLines = splitTitle(title);
  const one = titleLines.length === 1;
  const titleMarks = titleLines
    .map(
      (line, i) =>
        `<text class="dg-title" x="112" y="${one ? 73 : 57 + i * 26}" font-size="${one ? 31 : 23.5}" font-weight="700" fill="${T.ink}" font-family="Songti SC, STSong, Noto Serif SC, serif" letter-spacing=".4">${esc(line)}</text>`,
    )
    .join("");
  const countBadge = count != null
    ? `<g class="dg-count"><rect x="806" y="24" width="104" height="38" rx="19" fill="${T.paper2}" stroke="${T.gold}" stroke-width="1.5"/><rect x="812" y="29" width="92" height="28" rx="14" fill="none" stroke="${T.gold}" stroke-opacity=".35" stroke-width=".8"/><path d="M824 43 l5 -5 l5 5 l-5 5 z" fill="${T.red}"/><text x="869" y="49.5" text-anchor="middle" font-size="17" font-weight="700" fill="${T.gold}" font-family="PingFang SC, Microsoft YaHei, sans-serif">× ${count}</text></g>`
    : "";
  return `<g class="dg-header">
    <g transform="translate(36 24) rotate(-2)"><rect width="58" height="58" rx="10" fill="url(#${activeUid}-redseal)" stroke="${T.redDeep}" stroke-width="1.2"/><rect x="4.4" y="4.4" width="49.2" height="49.2" rx="6.4" fill="none" stroke="${T.white}" stroke-opacity=".6" stroke-width="1.1"/><path d="M10 19 V10 H19 M39 10 H48 V19 M10 39 V48 H19 M39 48 H48 V39" fill="none" stroke="${T.white}" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/><text x="29" y="40.4" text-anchor="middle" font-size="32" font-weight="700" fill="${T.white}" font-family="Songti SC, STSong, Noto Serif SC, serif">${esc(seal)}</text></g>
    <g class="dg-eyebrow"><path d="M108 31 l3.8 -3.8 l3.8 3.8 l-3.8 3.8 z" fill="${T.red}" opacity=".85"/><text x="122" y="36.4" font-size="13" letter-spacing="1.8" fill="${T.soft}" font-family="PingFang SC, Microsoft YaHei, sans-serif">机制示意图 · ${esc(kindLabel)}</text></g>
    ${titleMarks}
    ${countBadge}
    <path d="M36 92 H462 M924 92 H498" stroke="${T.rule}" stroke-width="1"/><path d="M480 87 l5 5 l-5 5 l-5 -5 z M470 92 H474 M486 92 H490" fill="none" stroke="${T.gold}" stroke-width="1.2"/>
  </g>`;
}

function stageSvg(art, uid) {
  const gridLines = Array.from({ length: 9 }, (_, i) => `<line x1="${AX + 1}" y1="${AY + 22 + i * 22}" x2="${AX + AW - 1}" y2="${AY + 22 + i * 22}"/>`).join("");
  const gridV = Array.from({ length: 18 }, (_, i) => `<line x1="${AX + 24 + i * 24}" y1="${AY + 1}" x2="${AX + 24 + i * 24}" y2="${AY + AH - 1}"/>`).join("");
  const ticks = [];
  for (let i = 0; i < 24; i += 1) {
    const deg = i * 15;
    const [x0, y0] = polar(CX, CY, 110, deg);
    const [x1, y1] = polar(CX, CY, i % 3 === 0 ? 120 : 115, deg);
    ticks.push(`<path d="M${n(x0)} ${n(y0)} L${n(x1)} ${n(y1)}"/>`);
  }
  return `<rect x="${n(STAGE_X - 2)}" y="${n(STAGE_Y + 5)}" width="${n(STAGE_W + 4)}" height="${n(STAGE_H)}" rx="23" fill="${T.ink}" opacity=".1"/>
  <rect x="${n(STAGE_X - 2)}" y="${n(STAGE_Y - 2)}" width="${n(STAGE_W + 4)}" height="${n(STAGE_H + 4)}" rx="23" fill="${T.paper2}" stroke="${T.rule}" stroke-width="1.5"/>
  <g class="dg-stage-clip" clip-path="url(#${uid}-stageclip)">
    <g transform="translate(${n(STAGE_TX)} ${n(STAGE_TY)}) scale(${STAGE_SCALE})">
      <rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" rx="14" fill="${ref("stage")}"/>
      <rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" fill="${ref("fiber")}" opacity=".5"/>
      <g class="dg-grid" stroke="${T.grid}" stroke-width=".7" opacity=".12">${gridLines}${gridV}</g>
      <g class="dg-formation" aria-hidden="true" fill="none" stroke="${T.gold}">
        <circle cx="${CX}" cy="${CY}" r="106" stroke-width=".9" stroke-opacity=".2" stroke-dasharray="2 5"/>
        <circle cx="${CX}" cy="${CY}" r="126" stroke-width=".8" stroke-opacity=".12" stroke-dasharray="8 5"/>
        <g stroke-opacity=".15" stroke-width=".9">${ticks.join("")}</g>
        <path d="M${CX - 132} ${CY} L${CX + 132} ${CY} M${CX} ${CY - 92} L${CX} ${CY + 92}" stroke-opacity=".08" stroke-dasharray="1 6" stroke-width="1.2"/>
        <path d="M${CX - 142} ${CY} L${CX} ${CY - 96} L${CX + 142} ${CY} L${CX} ${CY + 96} Z" stroke-opacity=".1" stroke-width=".9"/>
        <path d="M${AX + 12} ${AY + 34} V${AY + 12} H${AX + 34} M${AX + AW - 34} ${AY + 12} H${AX + AW - 12} V${AY + 34} M${AX + AW - 12} ${AY + AH - 34} V${AY + AH - 12} H${AX + AW - 34} M${AX + 34} ${AY + AH - 12} H${AX + 12} V${AY + AH - 34}" stroke="${T.gold}" stroke-width="1.7" stroke-opacity=".42" stroke-linecap="round"/>
      </g>
      <g class="dg-mountains" aria-hidden="true" fill="${T.inkBlue}">
        <path d="M14 290 V272 C38 262 52 268 70 258 C94 244 112 256 134 246 C158 236 176 250 198 262 C222 250 244 262 268 274 L296 290 Z" opacity=".075"/>
        <path d="M466 290 V268 C438 258 420 264 400 256 C378 246 358 258 336 266 C318 260 300 270 282 282 L262 290 Z" opacity=".06"/>
        <path d="M466 68 V92 C438 88 420 98 398 104 C372 92 350 104 326 112 L300 120 L466 120 Z" opacity=".045"/>
      </g>
      <g class="dg-cloud-wash" aria-hidden="true" fill="none" stroke="${T.gold}" stroke-width=".9" stroke-opacity=".26" stroke-linecap="round">
        <path d="M44 88 c6 -9 16 -9 19 0 c7 -8 17 -6 19 3 M372 82 c7 -9 18 -9 22 0 c7 -8 18 -6 20 3"/>
        <path d="M400 270 c6 -8 16 -8 19 0 c7 -7 17 -5 19 3"/>
      </g>
      <rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" rx="14" fill="${ref("vignette")}"/>
      <g opacity=".5"><rect x="${AX}" y="${AY}" width="${AW}" height="${AH}" rx="14" fill="none" stroke="${T.gold}" stroke-width="1.2"/></g>
      ${art}
    </g>
  </g>
  <g class="dg-stage-frame" aria-hidden="true" fill="none">
    <rect x="${n(STAGE_X - 2)}" y="${n(STAGE_Y - 2)}" width="${n(STAGE_W + 4)}" height="${n(STAGE_H + 4)}" rx="23" stroke="${T.gold}" stroke-width="2"/>
    <rect x="${n(STAGE_X + 3.5)}" y="${n(STAGE_Y + 3.5)}" width="${n(STAGE_W - 7)}" height="${n(STAGE_H - 7)}" rx="20" stroke="${T.gold}" stroke-opacity=".4" stroke-width=".9"/>
  </g>
  <g class="dg-stage-seals" aria-hidden="true">
    <g transform="translate(${n(STAGE_X - 7)} ${n(STAGE_Y - 7)})"><rect width="14" height="14" rx="3.5" fill="${T.red}" stroke="${T.paper2}" stroke-width="1.6"/><path d="M4 7 H10 M7 4 V10" stroke="${T.white}" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></g>
    <g transform="translate(${n(STAGE_X + STAGE_W - 7)} ${n(STAGE_Y - 7)})"><rect width="14" height="14" rx="3.5" fill="${T.red}" stroke="${T.paper2}" stroke-width="1.6"/><path d="M4 7 H10 M7 4 V10" stroke="${T.white}" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></g>
    <g transform="translate(${n(STAGE_X - 7)} ${n(STAGE_Y + STAGE_H - 7)})"><rect width="14" height="14" rx="3.5" fill="${T.red}" stroke="${T.paper2}" stroke-width="1.6"/><path d="M4 7 H10 M7 4 V10" stroke="${T.white}" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></g>
    <g transform="translate(${n(STAGE_X + STAGE_W - 7)} ${n(STAGE_Y + STAGE_H - 7)})"><rect width="14" height="14" rx="3.5" fill="${T.red}" stroke="${T.paper2}" stroke-width="1.6"/><path d="M4 7 H10 M7 4 V10" stroke="${T.white}" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></g>
  </g>`;
}

function tickRing(cx, cy, r, count, a0 = 0, len = 4, color = T.gold, opacity = 0.5, width = 0.9) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const deg = a0 + (360 / count) * i;
    const [x0, y0] = polar(cx, cy, r, deg);
    const [x1, y1] = polar(cx, cy, r + len, deg);
    parts.push(`<path d="M${n(x0)} ${n(y0)} L${n(x1)} ${n(y1)}"/>`);
  }
  return `<g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round">${parts.join("")}</g>`;
}

function sparkle(cx, cy, r, fill, opacity = 0.8) {
  const pts = [];
  for (let k = 0; k < 8; k += 1) {
    const ang = (Math.PI / 4) * k;
    const rr = k % 2 === 0 ? r : r * 0.3;
    pts.push(`${n(cx + rr * Math.cos(ang))} ${n(cy + rr * Math.sin(ang))}`);
  }
  return `<path d="M${pts.join(" L")} Z" fill="${fill}" opacity="${opacity}"/>`;
}

function drawSpread(labels, count, co) {
  const num = count ?? 4;
  const parts = [];
  parts.push(`<g class="dg-formation-ring" aria-hidden="true" fill="none" stroke="${T.gold}"><circle cx="${CX}" cy="${CY}" r="62" stroke-width=".9" stroke-opacity=".26" stroke-dasharray="2 5"/><circle cx="${CX}" cy="${CY}" r="96" stroke-width=".8" stroke-opacity=".16" stroke-dasharray="9 6"/></g>`);
  parts.push(safeZone(CX, CY, 38, 38, "集合"));
  parts.push(playerDots(CX, CY, 5, 28, T.teal, 3.6));
  const spots = [];
  if (num <= 8) {
    for (let i = 0; i < num; i += 1) spots.push({ ang: -90 + (360 / num) * i + 180 / num, rx: 96, ry: 84, r: 26 });
  } else {
    const outer = Math.ceil(num / 2);
    const inner = num - outer;
    for (let i = 0; i < outer; i += 1) spots.push({ ang: -90 + (360 / outer) * i + 180 / outer, rx: 150, ry: 98, r: 22 });
    for (let i = 0; i < inner; i += 1) spots.push({ ang: -90 + (360 / Math.max(1, inner)) * i + 180 / Math.max(1, inner), rx: 64, ry: 46, r: 13 });
  }
  spots.forEach((spot, i) => {
    const rad = (spot.ang * Math.PI) / 180;
    const x = CX + spot.rx * Math.cos(rad);
    const y = CY + spot.ry * Math.sin(rad);
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const sx = CX + ux * 44;
    const sy = CY + uy * 44;
    parts.push(curveArrow(sx, sy, (sx + x) / 2 - uy * 15, (sy + y) / 2 + ux * 15, x - ux * (spot.r + 5), y - uy * (spot.r + 5), T.red, { dash: "3 4", width: 1.8, head: 7 }));
    parts.push(`<circle class="dg-spread-target" cx="${n(x)}" cy="${n(y)}" r="${n(spot.r)}" fill="${T.red}" fill-opacity=".14" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(spot.r)}" fill="${ref("hatch")}" opacity=".8"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(spot.r)}" fill="url(#${activeUid}-danger)" opacity=".16"/>`);
    parts.push(`<circle class="dg-flow" cx="${n(x)}" cy="${n(y)}" r="${n(spot.r)}" fill="none" stroke="${T.red}" stroke-width="1.8"/>`);
    if (spot.r >= 20) parts.push(tickRing(x, y, spot.r + 5, 8, 22, 3, T.red, 0.45));
    parts.push(heroToken(x, y, i % 3 === 0 ? "melee" : i % 3 === 1 ? "ranged" : "healer", spot.r >= 20 ? 1.05 : 0.56));
    if (i === 0 && spot.r >= 20) parts.push(text(x + 32, y - 22, "远离", { size: 11, fill: T.red, anchor: "start", weight: 600 }));
  });
  if (num <= 8) {
    const first = spots[0] || { ang: 0, rx: 96, ry: 96 };
    const second = spots[1] || first;
    const fp = [CX + first.rx * Math.cos((first.ang * Math.PI) / 180), CY + first.ry * Math.sin((first.ang * Math.PI) / 180)];
    const sp = [CX + second.rx * Math.cos((second.ang * Math.PI) / 180), CY + second.ry * Math.sin((second.ang * Math.PI) / 180)];
    parts.push(co(0, fp[0] - 18, fp[1] - 20));
    parts.push(co(1, fp[0] + 24, fp[1] + 6));
    parts.push(co(2, sp[0] + 24, sp[1] - 14));
    parts.push(co(3, 42, 266));
  } else {
    parts.push(co(0, 30, 88));
    parts.push(co(1, 450, 88));
    parts.push(co(2, 30, 272));
    parts.push(co(3, 450, 272));
  }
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
  const radius = big ? 31 : 19;
  const inner = big ? 20 : 12;
  const parts = [
    `<rect x="146" y="72" width="188" height="16" rx="8" fill="${T.paper3}" stroke="${T.rule}" stroke-width="1"/>`,
    `<rect x="148" y="74" width="184" height="12" rx="6" fill="none" stroke="${T.gold}" stroke-opacity=".4" stroke-width=".8"/>`,
    `<rect x="150" y="76" width="120" height="8" rx="4" fill="${ref("goldline")}"/>`,
    `<path d="M186 79 V81 M226 79 V81 M266 79 V81" stroke="${T.paper2}" stroke-width="1" opacity=".8"/>`,
    `<g transform="translate(335 80)"><path d="M0 -5 l5 5 l-5 5 l-5 -5 z" fill="${T.red}" opacity=".8"/></g>`,
    text(240, 104, "关注目标", { size: 11, fill: T.soft }),
  ];
  for (let i = 0; i < num; i += 1) {
    const [x, y] = spots[i];
    parts.push(`<circle class="dg-target" cx="${n(x)}" cy="${n(y)}" r="${radius}" fill="${T.red}" fill-opacity=".12" stroke="${T.red}" stroke-width="1.8"/>`);
    parts.push(dangerDisc(x, y, radius));
    parts.push(`<circle class="dg-flow" cx="${n(x)}" cy="${n(y)}" r="${radius}" fill="none" stroke="${T.red}" stroke-width="1.6"/>`);
    if (big) parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${radius + 6}" fill="none" stroke="${T.red}" stroke-opacity=".25" stroke-width="1" stroke-dasharray="3 5"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${inner}" fill="none" stroke="${T.gold}" stroke-width="${big ? 2.4 : 1.7}" stroke-dasharray="${big ? "22 8" : "12 6"}" opacity=".9"/>`);
    parts.push(tickRing(x, y, radius + 1, 4, 0, big ? 6 : 3, T.red, 0.5, 1.1));
    parts.push(heroToken(x, y, i % 2 === 0 ? "melee" : "ranged", big ? 1.05 : 0.72));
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
      parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="${ref("hatch")}" opacity=".7"/>`);
      parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="url(#${activeUid}-${i < half ? "danger" : "ink"})" opacity=".14"/>`);
      parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(2, radius - 4))}" fill="none" stroke="${T.gold}" stroke-opacity=".45" stroke-width="1" stroke-dasharray="2 2"/>`);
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
  /* 1–4 块：规则 2 列网格 + 轻微倾斜的朱砂预警区，每块带渐变/斜线/菱形角标。 */
  parts.push(`<g class="dg-pool-aura" aria-hidden="true"><ellipse cx="190" cy="176" rx="180" ry="94" fill="url(#${activeUid}-sun)"/></g>`);
  const fills = [T.red, T.gold, T.soft, T.red];
  const cols = num === 1 ? 1 : 2;
  const rows = Math.ceil(num / cols);
  const areaX = 64;
  const areaY = 88;
  const areaW = 272;
  const areaH = 174;
  const gap = 12;
  const cellW = num === 1 ? 196 : (areaW - gap) / 2;
  const cellH = rows === 1 ? 140 : (areaH - gap) / 2;
  const startX = num === 1 ? areaX + (areaW - cellW) / 2 : areaX;
  const startY = num === 1 ? areaY + (areaH - cellH) / 2 : areaY;
  const rects = [];
  for (let i = 0; i < num; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cellW + gap);
    const y = startY + row * (cellH + gap);
    rects.push({ x, y });
    const color = fills[i % fills.length];
    const angle = i % 2 === 0 ? -2.2 : 2.2;
    parts.push(`<g class="dg-pool" transform="rotate(${angle} ${n(x + cellW / 2)} ${n(y + cellH / 2)})"><rect x="${n(x)}" y="${n(y)}" width="${n(cellW)}" height="${n(cellH)}" rx="8" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="2" stroke-dasharray="${i === 0 ? "none" : "7 4"}"/>${color === T.red ? `<rect x="${n(x)}" y="${n(y)}" width="${n(cellW)}" height="${n(cellH)}" rx="8" fill="${ref("hatch")}" opacity=".85"/>` : ""}<rect x="${n(x + 5)}" y="${n(y + 5)}" width="${n(cellW - 10)}" height="${n(cellH - 10)}" rx="5" fill="none" stroke="${color}" stroke-opacity=".35" stroke-width="1" stroke-dasharray="3 4"/><path d="M${n(x + cellW - 24)} ${n(y + cellH - 6)} l10 -10 l10 10 l-10 10 z" fill="${color}" opacity=".2" stroke="${color}" stroke-opacity=".45" stroke-width="1"/></g>`);
  }
  parts.push(tag(startX + cellW / 2 + 10, startY + 18, "危险区", T.red));
  if (num >= 2) parts.push(tag(startX + cellW + gap + cellW / 2, startY + 18, "危险区", T.gold));
  parts.push(`<rect x="348" y="222" width="104" height="52" rx="10" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(cloudCurl(366, 242, 10, 1));
  parts.push(text(400, 253, "安全区", { size: 15, fill: T.teal, weight: 700 }));
  const extraByNum = { 1: [[318, 158], [240, 262], [436, 196]], 2: [[240, 262], [436, 196]], 3: [[436, 196]] };
  const extra = extraByNum[Math.min(3, num)] || [];
  for (let i = 0; i < Math.min(4, Math.max(labels.length, 1)); i += 1) {
    if (i < rects.length) parts.push(co(i, rects[i].x + 13, rects[i].y + 15));
    else if (extra[i - rects.length]) parts.push(co(i, extra[i - rects.length][0], extra[i - rects.length][1]));
  }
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
  const centers = [];
  for (let i = 0; i < num; i += 1) centers.push(startY + i * (rowH + gap) + rowH / 2);
  if (num > 1) parts.push(`<path d="M58 ${n(centers[0])} V${n(centers[num - 1])}" stroke="${T.gold}" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="2 4"/>`);
  for (let i = 0; i < num; i += 1) {
    const y = startY + i * (rowH + gap);
    const middle = y + rowH / 2;
    const accent = i === 0 ? T.red : T.gold;
    parts.push(`<rect x="64" y="${n(y + 3)}" width="366" height="${n(rowH)}" rx="12" fill="${T.ink}" opacity=".07"/>`);
    parts.push(`<rect class="dg-step" x="62" y="${n(y)}" width="366" height="${n(rowH)}" rx="12" fill="${T.paper2}" stroke="${accent}" stroke-width="${i === 0 ? 2.2 : 1.5}"/>`);
    parts.push(`<path d="M74 ${n(y)} H416 A12 12 0 0 1 428 ${n(y + 12)} V${n(y + Math.min(18, rowH))} H62 V${n(y + Math.min(12, rowH))} A12 12 0 0 1 74 ${n(y)} Z" fill="${T.white}" opacity=".5"/>`);
    parts.push(`<path d="M78 ${n(y + 4)} V${n(y + rowH - 4)}" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`);
    if (num > 1) parts.push(`<g transform="translate(44 ${n(middle)})"><path d="M0 -4.5 l4.5 4.5 l-4.5 4.5 l-4.5 -4.5 z" fill="${i === 0 ? T.red : T.gold}" opacity=".85"/></g>`);
    parts.push(co(i, 86, middle));
    if (labels[i]) {
      const size = rowH < 38 ? 11.5 : 13.5;
      parts.push(text(108, middle + size * 0.36, labels[i], { size, fill: T.ink, anchor: "start", weight: 600 }));
    }
    if (i < num - 1) parts.push(`<path d="M240 ${n(y + rowH + 1)} l5 3 l-5 3" fill="none" stroke="${T.gold}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`);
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
  parts.push(`<path d="M${startX + 22} ${lineY + 9} C${startX + 120} ${lineY - 45} ${endX - 120} ${lineY - 45} ${endX - 28} ${lineY + 9}" fill="none" stroke="${T.teal}" stroke-opacity=".12" stroke-width="9" stroke-linecap="round"/>`);
  parts.push(`<path d="M${startX + 22} ${lineY} C${startX + 120} ${lineY - 54} ${endX - 120} ${lineY - 54} ${endX - 28} ${lineY}" fill="none" stroke="${ref("goldline")}" stroke-width="3" stroke-linecap="round"/>`);
  parts.push(`<path d="M${startX + 22} ${lineY} C${startX + 120} ${lineY - 54} ${endX - 120} ${lineY - 54} ${endX - 28} ${lineY}" fill="none" stroke="${T.gold}" stroke-width="2.2" stroke-dasharray="7 5" stroke-linecap="round"/>`);
  parts.push(tickRing(startX, lineY, 34, 16, 0, 5, T.goldSoft, .45, 1));
  parts.push(`<circle cx="${startX}" cy="${lineY}" r="27" fill="${T.paper2}" stroke="${T.rule}" stroke-width="1" stroke-dasharray="3 4"/>`);
  parts.push(arrow(endX - 54, lineY - 24, endX - 26, lineY - 2, T.gold, { width: 2.6, head: 9 }));
  parts.push(`<path d="M${CX - 52} 130 l8 8 l-8 8 M${CX - 28} 130 l8 8 l-8 8 M${CX - 4} 130 l8 8 l-8 8" fill="none" stroke="${T.gold}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`);
  parts.push(heroToken(startX, lineY, "ranged", 1.05));
  parts.push(text(startX, lineY + 38, "关注目标", { size: 11, fill: T.soft, weight: 600 }));
  parts.push(`<circle cx="${endX}" cy="${lineY}" r="34" fill="${T.teal}" opacity=".08"/>`);
  parts.push(`<circle cx="${endX}" cy="${lineY}" r="26" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.7" stroke-dasharray="4 4"/>`);
  parts.push(cloudCurl(endX - 16, lineY + 10, 9, 1));
  parts.push(`<circle cx="${endX}" cy="${lineY}" r="19" fill="none" stroke="${T.gold}" stroke-opacity=".55" stroke-width="1" stroke-dasharray="2 3"/>`);
  parts.push(heroToken(endX, lineY, "healer", 1.05));
  parts.push(text(endX, lineY + 44, "终点", { size: 11.5, fill: T.teal, weight: 600 }));
  const ringCount = Math.max(1, num);
  for (let i = 0; i < ringCount; i += 1) {
    const t = ringCount === 1 ? 0.5 : 0.12 + (0.78 * i) / (ringCount - 1);
    const x = startX + 44 + (endX - startX - 88) * t;
    const y = lineY - 28 - Math.sin(Math.PI * t) * 18;
    parts.push(`<circle class="dg-move-stop" cx="${n(x)}" cy="${n(y)}" r="${ringCount > 6 ? 8 : 12}" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${ringCount > 6 ? 2.4 : 3.6}" fill="${T.red}" opacity=".8"/>`);
  }
  parts.push(text(CX, 112, "路径", { size: 11.5, fill: T.gold, weight: 600 }));
  parts.push(text(CX, 146, "移动方向", { size: 10.5, fill: T.soft }));
  parts.push(co(0, startX - 6, lineY - 30));
  parts.push(co(1, CX + 60, 136));
  parts.push(co(2, endX + 24, lineY - 18));
  parts.push(co(3, endX + 28, lineY + 26));
  return parts.join("");
}

function drawDonut(labels, count, co) {
  const parts = [];
  parts.push(`<circle cx="${CX}" cy="${CY}" r="104" fill="url(#${activeUid}-sun)" opacity=".55"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="92" fill="${T.red}" fill-opacity=".06"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="78" fill="none" stroke="${ref("hatch")}" stroke-width="28" opacity=".9"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="64" fill="none" stroke="${T.redSoft}" stroke-width="2" stroke-dasharray="6 6"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="92" fill="none" stroke="${T.red}" stroke-width="2.2"/>`);
  parts.push(`<circle class="dg-flow" cx="${CX}" cy="${CY}" r="92" fill="none" stroke="${T.red}" stroke-width="2.2"/>`);
  parts.push(tickRing(CX, CY, 95, 36, 0, 3.5, T.red, .42, .9));
  parts.push(`<circle cx="${CX}" cy="${CY}" r="34" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.7" stroke-dasharray="5 4"/>`);
  parts.push(`<circle cx="${CX}" cy="${CY}" r="27" fill="none" stroke="${T.gold}" stroke-opacity=".55" stroke-width="1" stroke-dasharray="2 3"/>`);
  parts.push(cloudCurl(CX - 10, CY - 5, 10, 1));
  parts.push(cloudCurl(CX + 10, CY + 5, 10, -1));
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
  parts.push(`<g aria-hidden="true" fill="none"><path d="M${CX - 118} 236 C${CX - 122} 156 ${CX - 62} 112 ${CX} 112 C${CX + 62} 112 ${CX + 122} 156 ${CX + 118} 236" stroke="${T.gold}" stroke-opacity=".35" stroke-width="1.3" stroke-dasharray="3 5"/><path d="M${CX - 84} 224 C${CX - 82} 170 ${CX - 40} 140 ${CX} 140 C${CX + 40} 140 ${CX + 82} 170 ${CX + 84} 224" stroke="${T.teal}" stroke-opacity=".22" stroke-width="1.1"/></g>`);
  parts.push(`<circle cx="${CX}" cy="112" r="34" fill="${T.gold}" opacity=".08"/>`);
  parts.push(bossSeal(CX, 112, 22, "首"));
  parts.push(text(CX, 152, "首领", { size: 11, fill: T.soft }));
  for (let i = 0; i < num; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * cellW;
    const y = rowY[row] ?? 246;
    const w = Math.max(4, Math.min(48, cellW - 8));
    parts.push(curveArrow(CX + (x - CX) * 0.2, 138, CX + (x - CX) * 0.55, (138 + y - 28) / 2 + 8, x, y - 30, T.gold, { width: 1.5, head: 6, dash: "3 4" }));
    parts.push(`<rect class="dg-stack-cell" x="${n(x - w / 2)}" y="${n(y - 24)}" width="${n(w)}" height="48" rx="9" fill="${T.paper2}" stroke="${T.gold}" stroke-width="2"/>`);
    parts.push(`<rect x="${n(x - w / 2)}" y="${n(y - 24)}" width="${n(w)}" height="48" rx="9" fill="url(#${activeUid}-sun)" opacity=".55"/>`);
    if (w > 20) parts.push(`<rect x="${n(x - w / 2 + 3)}" y="${n(y - 21)}" width="${n(w - 6)}" height="42" rx="7" fill="none" stroke="${T.gold}" stroke-opacity=".35" stroke-width=".9" stroke-dasharray="2 3"/>`);
    const scale = Math.min(0.85, Math.max(0.3, (w - 2) / 22));
    parts.push(heroToken(x, y + 3, ["tank", "healer", "melee", "ranged"][i % 4], scale));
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
    parts.push(`<circle cx="${bossX}" cy="${CY}" r="${n(radius)}" fill="#b23b2a" fill-opacity=".15" stroke="#b23b2a" stroke-width="1.8" stroke-dasharray="7 5"/>`);
    parts.push(`<circle cx="${bossX}" cy="${CY}" r="${n(radius)}" fill="${ref("hatch")}" opacity=".85"/>`);
    parts.push(`<circle class="dg-flow" cx="${bossX}" cy="${CY}" r="${n(radius)}" fill="none" stroke="${T.red}" stroke-width="2.2"/>`);
    parts.push(tickRing(bossX, CY, radius - 4, 36, 0, -5, T.red, .35, .9));
  } else {
    const [x0, y0] = polar(bossX, CY, radius, -half);
    const [x1, y1] = polar(bossX, CY, radius, half);
    parts.push(`<path d="${wedge(bossX, CY, radius, -half, half)}" fill="#b23b2a" fill-opacity=".15" stroke="#b23b2a" stroke-width="1.8" stroke-dasharray="7 5"/>`);
    parts.push(dangerWedgeLayers(bossX, CY, radius, -half, half));
    parts.push(`<path d="${arcPath(bossX, CY, radius * 0.46, -half, half)}" fill="none" stroke="${T.red}" stroke-width="1.6"/>`);
    parts.push(`<path d="${arcPath(bossX, CY, radius * 0.72, -half, half)}" fill="none" stroke="${T.gold}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 4"/>`);
    for (let k = 1; k <= 4; k += 1) {
      const a = -half + (deg * k) / 5;
      const [rx0, ry0] = polar(bossX, CY, radius * 0.56, a);
      const [rx1, ry1] = polar(bossX, CY, radius * 0.96, a);
      parts.push(`<path d="M${n(rx0)} ${n(ry0)} L${n(rx1)} ${n(ry1)}" stroke="${T.red}" stroke-opacity=".18" stroke-width="1"/>`);
      const [fx, fy] = polar(bossX, CY, radius * 0.055, a - 90);
      const [fx2, fy2] = polar(bossX, CY, radius * 0.055, a + 90);
      parts.push(`<ellipse cx="${n(rx1)}" cy="${n(ry1)}" rx="${n(Math.abs(fx2 - fx) / 2 + 1.2)}" ry="1.4" fill="${T.red}" opacity=".45"/>`);
    }
    parts.push(tickRing(bossX, CY, radius - 3, Math.max(4, Math.round(deg / 15)), -half + 7.5, -6, T.red, .42, .9));
    parts.push(`<path d="M${n(x0)} ${n(y0)} L${n(bossX)} ${n(CY)} L${n(x1)} ${n(y1)}" fill="none" stroke="${T.red}" stroke-width="1" stroke-opacity=".35"/>`);
  }
  parts.push(`<circle cx="${bossX}" cy="${CY}" r="36" fill="${T.gold}" opacity=".07"/>`);
  parts.push(bossSeal(bossX, CY, 26, "首领", { size: 15.5 }));
  parts.push(arrow(bossX + 33, CY, bossX + Math.min(radius - 18, 96), CY, T.red, { width: 2.4, head: 8 }));
  parts.push(text(bossX + radius * 0.56, CY - 12, "正面", { size: 11.5, fill: T.red, weight: 600 }));
  if (deg < 359.5) {
    const zoneX = 60;
    const zoneY = 254;
    parts.push(safeZone(zoneX, zoneY, 38, 24, "安全区", { labelBottom: true }));
    [-1.5, -0.5, 0.5, 1.5].forEach((k) => parts.push(heroToken(zoneX + k * 13, zoneY - 11, k < 0 ? "tank" : "healer", 0.46)));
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
  parts.push(`<circle cx="${bx}" cy="${by}" r="31" fill="${T.gold}" opacity=".08"/>`);
  parts.push(bossSeal(bx, by, 20, originLabel, { size: originLabel.length > 2 ? 8.6 : originLabel.length > 1 ? 11 : 13 }));
  const spread = num <= 1 ? 0 : Math.min(48, 12 + num * 7);
  const endRadius = spread > 0 ? Math.min(250, 101 / Math.sin((spread * Math.PI) / 180)) : 250;
  const laneWidth = endRadius - 30;
  const thickness = Math.min(28, Math.max(12, 26 - Math.floor(num / 4) * 2));
  for (let i = 0; i < num; i += 1) {
    const ang = num === 1 ? 0 : -spread + (2 * spread * i) / (num - 1);
    const [tx, ty] = polar(bx, by, 30, ang);
    const w = laneWidth - 10;
    const chevrons = [];
    for (let d = 36; d < w - 30; d += 36) chevrons.push(`<path d="M${n(d)} ${n(-thickness / 2 + 4)} l7 ${n(thickness / 2 - 4)} l-7 ${n(thickness / 2 - 4)}" fill="none" stroke="${T.red}" stroke-opacity=".4" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`);
    parts.push(`<g class="dg-lane" transform="translate(${n(tx)} ${n(ty)}) rotate(${n(ang)})"><rect x="0" y="${-thickness / 2}" width="${n(laneWidth - 10)}" height="${thickness}" rx="5" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="1.8"/><rect x="0" y="${-thickness / 2}" width="${n(laneWidth - 10)}" height="${thickness}" rx="5" fill="${ref("hatch")}" opacity=".55"/><path d="M${n(w - 16)} ${-thickness / 2 + 4} L${n(w - 4)} 0 L${n(w - 16)} ${thickness / 2 - 4} Z" fill="${T.red}"/>${chevrons.join("")}<line class="dg-flow" x1="2" y1="${-thickness / 2}" x2="${n(w - 18)}" y2="${-thickness / 2}" stroke="${T.red}" stroke-width="1.5"/><line class="dg-flow" x1="2" y1="${thickness / 2}" x2="${n(w - 18)}" y2="${thickness / 2}" stroke="${T.red}" stroke-width="1.5"/></g>`);
    const [ex, ey] = polar(bx, by, endRadius, ang);
    const laneGap = num > 1 ? 2 * endRadius * Math.sin((Math.abs(spread) * Math.PI) / 180 / (num - 1)) : 40;
    const tokenScale = Math.max(0.3, Math.min(0.9, (laneGap * 0.86) / 21.2));
    parts.push(heroToken(ex, ey, ["melee", "ranged", "healer", "tank"][i % 4], tokenScale));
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
  parts.push(`<g aria-hidden="true" fill="none"><ellipse cx="${CX}" cy="252" rx="100" ry="41" stroke="${T.teal}" stroke-opacity=".2" stroke-width="1.1" stroke-dasharray="4 5"/><path d="M36 252 H444" stroke="${T.gold}" stroke-opacity=".18" stroke-width="1" stroke-dasharray="1 5"/></g>`);
  const spacing = num === 1 ? 0 : Math.min(118, 300 / (num - 1));
  const startX = CX - ((num - 1) * spacing) / 2;
  for (let i = 0; i < num; i += 1) {
    const x = startX + i * spacing;
    const facing = num === 1 ? -90 : i < num / 2 ? 180 : 0;
    const a0 = facing - 48;
    const a1 = facing + 48;
    parts.push(`<path d="${wedge(x, 156, 92, a0, a1)}" fill="#b23b2a" fill-opacity=".15" stroke="#b23b2a" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    parts.push(`<path d="${wedge(x, 156, 92, a0, a1)}" fill="${ref("hatch")}" opacity=".75"/>`);
    parts.push(`<path class="dg-flow" d="${arcPath(x, 156, 92, a0, a1)}" fill="none" stroke="${T.red}" stroke-width="2.2"/>`);
    parts.push(bossSeal(x, 156, 23, String(i + 1), { targetClass: "dg-tank-target", size: 19 }));
    parts.push(arrow(x, 156, ...polar(x, 156, 70, facing), T.red, { width: 2, head: 7 }));
  }
  parts.push(safeZone(CX, 252, 76, 26, "安全区", { labelBottom: true, labelSize: 11 }));
  for (let i = 0; i < 5; i += 1) parts.push(heroToken(CX + (i - 2) * 24, 241, i === 2 ? "tank" : i % 2 ? "healer" : "ranged", 0.5));
  const lastX = startX + (num - 1) * spacing;
  if (num === 1) {
    parts.push(co(0, startX - 52, 156));
    parts.push(co(1, startX + 56, 156));
    parts.push(co(2, startX + 78, 112));
    parts.push(co(3, 336, 238));
  } else if (num >= 6) {
    /* 多目标时换仇扇形铺满场地中段：编号统一放到扇形下方的底边，避开所有目标。 */
    parts.push(co(0, 38, 268));
    parts.push(co(1, 150, 270));
    parts.push(co(2, 330, 270));
    parts.push(co(3, 442, 268));
  } else {
    parts.push(co(0, startX - 16, 110));
    parts.push(co(1, CX, 116));
    parts.push(co(2, lastX + 16, 110));
    parts.push(co(3, 336, 238));
  }
  return parts.join("");
}

function drawInterrupt(labels, count, co) {
  const parts = [];
  parts.push(`<rect x="146" y="78" width="192" height="24" rx="12" fill="${T.paper3}" stroke="${T.rule}" stroke-width="1"/>`);
  parts.push(`<rect x="96" y="84" width="286" height="16" rx="8" fill="${T.paper3}" stroke="${T.rule}"/>`);
  parts.push(`<rect x="96" y="84" width="222" height="16" rx="8" fill="${T.red}" opacity=".78"/>`);
  parts.push(`<rect x="96" y="84" width="222" height="16" rx="8" fill="${ref("goldshine")}" opacity=".6"/>`);
  parts.push(`<path d="M132 86 V98 M170 86 V98 M208 86 V98 M246 86 V98 M284 86 V98" stroke="${T.paper2}" stroke-width="1" opacity=".45"/>`);
  parts.push(`<path d="M318 83 V101" stroke="${T.paper2}" stroke-width="1.8"/>`);
  parts.push(text(96, 116, "打断", { size: 12, fill: T.red, anchor: "start", weight: 700 }));
  parts.push(`<circle cx="112" cy="196" r="32" fill="${T.gold}" opacity=".07"/>`);
  parts.push(bossSeal(112, 196, 24, "首领", { size: 14 }));
  parts.push(playerDots(112, 252, 4, 18, T.teal, 3));
  parts.push(curveArrow(150, 240, 196, 236, 250, 216, T.gold, { width: 2, head: 8, dash: "5 4" }));
  parts.push(`<circle cx="282" cy="200" r="30" fill="${T.gold}" opacity=".09"/>`);
  parts.push(`<circle cx="282" cy="200" r="25" fill="none" stroke="${T.gold}" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"/>`);
  parts.push(`<g transform="rotate(45 282 196)"><rect x="268" y="182" width="28" height="28" rx="6" fill="${ref("goldline")}" stroke="${T.goldSoft}" stroke-width="2"/></g>`);
  parts.push(`<g transform="rotate(45 282 196)"><rect x="272" y="186" width="20" height="20" rx="3" fill="none" stroke="${T.white}" stroke-opacity=".45" stroke-width="1"/></g>`);
  parts.push(text(282, 200, "!", { size: 16, fill: T.white, weight: 800 }));
  parts.push(sparkle(314, 172, 6, T.gold, .7));
  parts.push(sparkle(252, 168, 4.5, T.gold, .6));
  parts.push(heroToken(282, 238, "tank", 1.05));
  parts.push(`<circle cx="282" cy="240" r="27" fill="none" stroke="${T.gold}" stroke-width="1.5" stroke-dasharray="3 4"/>`);
  parts.push(tickRing(282, 240, 30, 12, 0, 4, T.gold, .4, 1));
  parts.push(`<path d="M384 106 Q428 140 420 200" fill="none" stroke="${T.goldSoft}" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="3 4"/>`);
  parts.push(sword(408, 158, 108, T.red, { rotate: 24, opacity: 0.92 }));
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
  parts.push(`<circle cx="240" cy="176" r="96" fill="none" stroke="${T.gold}" stroke-opacity=".22" stroke-width="1" stroke-dasharray="2 6"/>`);
  parts.push(tickRing(240, 176, 99, 24, 0, 4, T.gold, .3, .8));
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
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(length * 0.44)}" fill="${i === 0 ? T.red : T.redSoft}" opacity=".05"/>`);
    if (i === 0) parts.push(tickRing(x, y, length * 0.52, 4, 45, 6, T.red, .5, 1.1));
    parts.push(sword(x, y, length, i === 0 ? T.red : T.redSoft, { opacity: i === 0 ? 1 : 0.88 }));
  });
  parts.push(`<circle cx="404" cy="118" r="40" fill="${T.red}" opacity=".06"/>`);
  parts.push(`<circle cx="404" cy="118" r="33" fill="${T.paper2}" stroke="${T.gold}" stroke-width="2.4" stroke-dasharray="30 9"/>`);
  parts.push(`<circle cx="404" cy="118" r="27" fill="none" stroke="${T.red}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 3"/>`);
  parts.push(tickRing(404, 118, 36, 12, 0, 4, T.gold, .4, 1));
  parts.push(text(404, 123, "转火", { size: 13, fill: T.red, weight: 700 }));
  parts.push(`<circle cx="360" cy="250" r="26" fill="${T.teal}" opacity=".08"/>`);
  parts.push(`<circle cx="360" cy="250" r="18" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.8"/>`);
  parts.push(cloudCurl(352, 245, 8, 1));
  parts.push(text(360, 256, "＋", { size: 16, fill: T.teal, weight: 800 }));
  parts.push(playerDots(144, 248, 5, 21, T.gold, 3.2));
  parts.push(curveArrow(178, 240, 190, 220, 212, 206, T.red, { width: 2, head: 8 }));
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
    parts.push(`<circle cx="${bx}" cy="${CY}" r="${n(radius)}" fill="#b23b2a" fill-opacity=".15" stroke="#b23b2a" stroke-width="1.8" stroke-dasharray="7 5"/>`);
    parts.push(`<circle cx="${bx}" cy="${CY}" r="${n(radius)}" fill="${ref("hatch")}" opacity=".85"/>`);
    parts.push(`<circle class="dg-flow" cx="${bx}" cy="${CY}" r="${n(radius)}" fill="none" stroke="${T.red}" stroke-width="2.2"/>`);
  } else {
    parts.push(`<path d="${wedge(bx, CY, radius, -half, half)}" fill="#b23b2a" fill-opacity=".15" stroke="#b23b2a" stroke-width="1.8" stroke-dasharray="7 5"/>`);
    parts.push(dangerWedgeLayers(bx, CY, radius, -half, half));
    parts.push(tickRing(bx, CY, radius - 3, Math.max(4, Math.round(deg / 15)), -half + 7.5, -6, T.red, .42, .9));
    parts.push(`<path d="${arcPath(bx, CY, radius * 0.66, -half, half)}" fill="none" stroke="${T.gold}" stroke-opacity=".45" stroke-width="1" stroke-dasharray="2 4"/>`);
  }
  parts.push(`<circle cx="${bx}" cy="${CY}" r="34" fill="${T.gold}" opacity=".07"/>`);
  parts.push(bossSeal(bx, CY, 25, "首领", { size: 15 }));
  parts.push(arrow(bx + 32, CY, bx + Math.min(radius - 16, 96), CY, T.red, { width: 2.2, head: 8 }));
  parts.push(`<circle class="dg-pulse" cx="206" cy="${CY}" r="27" fill="none" stroke="${T.gold}" stroke-width="1.4" stroke-dasharray="3 4" opacity=".7"/>`);
  parts.push(`<circle cx="206" cy="${CY}" r="21" fill="${T.gold}" fill-opacity=".2" stroke="${T.gold}" stroke-width="2.2"/>`);
  parts.push(tickRing(206, CY, 24, 8, 22, 4, T.gold, .5));
  parts.push(heroToken(206, CY, "tank", 1.05));
  parts.push(text(206, CY - 31, "被点者", { size: 10.5, fill: T.gold, weight: 700 }));
  parts.push(curveArrow(206, CY + 22, 212, CY + 48, 206, CY + 66, T.gold, { width: 2, head: 8, dash: "4 4" }));
  parts.push(`<path d="M${n(radius * 0.68 + bx)} ${CY - 30} C${n(radius * 0.88 + bx)} ${CY - 20} ${n(radius * 0.8 + bx)} ${CY + 42} 250 218" fill="none" stroke="${T.goldSoft}" stroke-opacity=".5" stroke-width="1.4" stroke-dasharray="2 4"/>`);
  parts.push(safeZone(64, 252, 36, 22, "安全区", { labelBottom: true }));
  [-1.5, -0.5, 0.5, 1.5].forEach((k) => parts.push(heroToken(64 + k * 12, 242, k < 0 ? "tank" : "healer", 0.44)));
  parts.push(text(316, 118, "远离", { size: 12, fill: T.red, weight: 700 }));
  if (deg >= 359.5) {
    parts.push(co(0, 238, 104));
    parts.push(co(1, 248, 154));
    parts.push(co(2, 248, 204));
    parts.push(co(3, 238, 254));
  } else if (deg > 180) {
    /* 大角度引导几乎盖住首领周围一圈：编号移到半径外的右侧空地，仍在场地框内。 */
    parts.push(co(0, 352, 148));
    parts.push(co(1, 432, 148));
    parts.push(co(2, 352, 236));
    parts.push(co(3, 432, 236));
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
  parts.push(`<g aria-hidden="true"><circle cx="176" cy="168" r="78" fill="${T.red}" opacity=".06"/><circle cx="240" cy="168" r="78" fill="${T.teal}" opacity=".06"/></g>`);
  parts.push(`<circle cx="176" cy="168" r="64" fill="url(#${activeUid}-danger)" fill-opacity=".26" stroke="${T.red}" stroke-width="2.2"/>`);
  parts.push(`<circle cx="176" cy="168" r="64" fill="${ref("hatch")}" opacity=".38"/>`);
  parts.push(`<circle class="dg-flow" cx="176" cy="168" r="64" fill="none" stroke="${T.red}" stroke-width="1.8"/>`);
  parts.push(`<circle cx="240" cy="168" r="64" fill="url(#${activeUid}-jade)" fill-opacity=".28" stroke="${T.teal}" stroke-width="2.2"/>`);
  parts.push(`<circle cx="240" cy="168" r="64" fill="none" stroke="${T.tealSoft}" stroke-width="1.4" stroke-dasharray="2 4" opacity=".85"/>`);
  parts.push(`<path d="M208 118 A64 64 0 0 1 208 218 A64 64 0 0 1 208 118 Z" fill="${ref("goldline")}" fill-opacity=".55" stroke="${T.gold}" stroke-width="1.2"/>`);
  for (const r of [30, 46]) {
    parts.push(`<circle cx="176" cy="168" r="${r}" fill="none" stroke="${T.red}" stroke-width="1.2" opacity=".4" stroke-dasharray="3 5"/>`);
    parts.push(`<circle cx="240" cy="168" r="${r}" fill="none" stroke="${T.teal}" stroke-width="1.2" opacity=".4" stroke-dasharray="3 5"/>`);
  }
  parts.push(sparkle(208, 116, 7, T.gold, .75));
  parts.push(sparkle(208, 220, 6, T.gold, .65));
  parts.push(`<circle cx="208" cy="168" r="16" fill="${T.paper2}" stroke="${T.gold}" stroke-width="1.4"/>`);
  parts.push(text(208, 177, "−", { size: 25, fill: T.red, weight: 800 }));
  const cards = [
    { y: 98, h: 42, color: T.teal, label: "驱散", tint: "jadesoft", icon: `<path d="M338 119 c3 -6 9 -7 12 -2 c4 -6 10 -4 12 3 M344 124 h14" fill="none" stroke="${T.teal}" stroke-width="1.3" stroke-linecap="round"/>` },
    { y: 152, h: 46, color: T.red, label: "远离", tint: "danger", icon: `<path d="M337 176 l8 -8 l8 8 M345 168 V184" fill="none" stroke="${T.red}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` },
    { y: 214, h: 42, color: T.ink, label: "关注目标", tint: "ink", icon: `<circle cx="344" cy="235" r="6" fill="none" stroke="${T.goldSoft}" stroke-width="1.2"/><circle cx="344" cy="235" r="2" fill="${T.goldSoft}"/>` },
  ];
  for (const [i, card] of cards.entries()) {
    const textFill = i === 2 ? T.goldSoft : card.color;
    parts.push(`<rect x="329" y="${card.y + 3}" width="124" height="${card.h}" rx="10" fill="${T.ink}" opacity=".08"/>`);
    parts.push(`<rect x="326" y="${card.y}" width="124" height="${card.h}" rx="10" fill="${i === 2 ? T.ink : T.paper2}" stroke="${card.color}" stroke-width="1.8"/>`);
    if (i !== 2) parts.push(`<rect x="326" y="${card.y}" width="124" height="${card.h}" rx="10" fill="url(#${activeUid}-${card.tint})" opacity=".35"/>`);
    parts.push(`<path d="M336 ${card.y + 8} V${card.y + card.h - 8}" stroke="${i === 2 ? T.goldSoft : card.color}" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`);
    if (i !== 2) parts.push(card.icon);
    parts.push(text(388, card.y + (i === 1 ? 28 : 26), card.label, { size: 13, fill: textFill, weight: 700 }));
  }
  parts.push(co(0, 210, 196));
  parts.push(co(1, 448, 118));
  parts.push(co(2, 448, 172));
  parts.push(co(3, 448, 236));
  return parts.join("");
}

function drawClockwise(labels, count, co) {
  const num = count ?? 4;
  const parts = [];
  const R = 82;
  parts.push(`<circle cx="232" cy="172" r="106" fill="url(#${activeUid}-sun)" opacity=".5"/>`);
  parts.push(`<circle cx="232" cy="172" r="72" fill="none" stroke="${T.teal}" stroke-opacity=".14" stroke-width="8"/>`);
  parts.push(`<circle cx="232" cy="172" r="${R}" fill="none" stroke="${T.gold}" stroke-width="2" stroke-dasharray="8 6"/>`);
  parts.push(`<circle cx="232" cy="172" r="${R + 8}" fill="none" stroke="${T.gold}" stroke-opacity=".25" stroke-width="1" stroke-dasharray="2 5"/>`);
  parts.push(`<circle cx="232" cy="172" r="${R - 14}" fill="none" stroke="${T.goldSoft}" stroke-width="1.2" opacity=".7"/>`);
  parts.push(tickRing(232, 172, R + 3, 24, 0, 4, T.gold, .4, .8));
  for (const ang of [-58, 22, 112, 202]) {
    const [x0, y0] = polar(232, 172, R, ang);
    const [x1, y1] = polar(232, 172, R, ang + 13);
    parts.push(curveArrow(x0, y0, ...polar(232, 172, R + 3.5, ang + 6.5), x1, y1, T.gold, { width: 2.2, head: 7 }));
  }
  const marks = [];
  const rStop = num > 6 ? Math.min(11, Math.max(5.2, ((2 * Math.PI * R) / num) * 0.36)) : 15;
  for (let i = 0; i < num; i += 1) {
    const ang = -90 - (360 / Math.max(1, num)) * i;
    const [x, y] = polar(232, 172, R, ang);
    marks.push([x, y]);
    if (i === 0) {
      parts.push(`<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="21" fill="${T.gold}" fill-opacity=".25" stroke="${T.gold}" stroke-width="2.2"/>`);
      parts.push(`<circle class="dg-pulse" cx="${n(x)}" cy="${n(y)}" r="27" fill="none" stroke="${T.gold}" stroke-width="1.2" stroke-dasharray="3 4" opacity=".65"/>`);
      parts.push(heroToken(x, y, "tank", 1.05));
      parts.push(text(x + 30, y + 4, "被点者", { size: 11, fill: T.gold, weight: 700, anchor: "start" }));
    } else {
      parts.push(`<circle class="dg-stop" cx="${n(x)}" cy="${n(y)}" r="${n(rStop)}" fill="${T.red}" fill-opacity=".22" stroke="${T.red}" stroke-width="1.4" stroke-dasharray="3 3"/>`);
      parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(1.4, rStop * 0.3))}" fill="${T.red}" opacity=".7"/>`);
    }
  }
  parts.push(`<circle cx="232" cy="172" r="34" fill="${T.teal}" opacity=".08"/>`);
  parts.push(`<circle cx="232" cy="172" r="25" fill="${ref("jade")}" stroke="${T.goldSoft}" stroke-width="1.4"/>`);
  parts.push(cloudCurl(222, 166, 8, 1));
  parts.push(text(232, 177, "中央", { size: 11.5, fill: T.white, weight: 700 }));
  parts.push(text(232, 286, "绕场", { size: 11, fill: T.soft }));
  /* 编号固定放四角：任意 count 都不压停点、不出场地。 */
  parts.push(co(0, 40, 86));
  parts.push(co(1, 440, 86));
  parts.push(co(2, 40, 272));
  parts.push(co(3, 440, 272));
  return parts.join("");
}

function drawPriority(labels, count, co) {
  const num = count ?? labels.length;
  const parts = [];
  parts.push(text(412, 270, "序", { size: 132, fill: T.gold, weight: 700, serif: true, extra: ' opacity=".065"' }));
  parts.push(`<circle cx="132" cy="150" r="65" fill="${T.red}" opacity=".05"/>`);
  parts.push(`<circle cx="132" cy="150" r="56" fill="${T.red}" fill-opacity=".16" stroke="${T.red}" stroke-width="2.2" stroke-dasharray="7 4"/>`);
  parts.push(`<circle cx="132" cy="150" r="56" fill="${ref("hatch")}" opacity=".5"/>`);
  parts.push(`<circle class="dg-flow" cx="132" cy="150" r="56" fill="none" stroke="${T.red}" stroke-width="2"/>`);
  parts.push(`<path d="${wedge(132, 150, 112, -32, 26)}" fill="${T.gold}" fill-opacity=".24" stroke="${T.gold}" stroke-width="2"/>`);
  parts.push(`<path d="${wedge(132, 150, 112, -32, 26)}" fill="${ref("hatch")}" opacity=".32"/>`);
  parts.push(`<path d="${arcPath(132, 150, 112, -32, 26)}" fill="none" stroke="${T.gold}" stroke-width="2.4" stroke-dasharray="4 4"/>`);
  parts.push(bossSeal(132, 150, 17, "首"));
  parts.push(text(132, 234, "预警", { size: 11.5, fill: T.red, weight: 600 }));
  const total = Math.max(1, num);
  const step = Math.min(44, 200 / total);
  const rowH = Math.min(32, step - 8);
  const startY = 82 + Math.max(0, (204 - step * total) / 2);
  for (let i = 0; i < total; i += 1) {
    const y = startY + i * step;
    const color = i === 1 ? T.red : i === 2 ? T.gold : T.teal;
    parts.push(`<rect x="265" y="${n(y + 2.5)}" width="204" height="${n(rowH)}" rx="${n(rowH / 2)}" fill="${T.ink}" opacity=".07"/>`);
    parts.push(`<rect x="262" y="${n(y)}" width="204" height="${n(rowH)}" rx="${n(rowH / 2)}" fill="${T.paper2}" stroke="${color}" stroke-width="1.8"/>`);
    if (rowH >= 16) {
      parts.push(`<path d="M${262 + rowH / 2} ${n(y + 1)} H${262 + 204 - rowH / 2}" stroke="${color}" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`);
      parts.push(`<path d="M${262 + 204 - 16} ${n(y + rowH / 2)} l4 -4 l4 4 l-4 4 z" fill="${color}" opacity=".55"/>`);
    }
    parts.push(co(i, 280, y + rowH / 2));
    const labelSize = rowH < 15 ? 9.4 : rowH < 26 ? 11 : 12.5;
    if (labels[i]) parts.push(text(300, y + rowH / 2 + labelSize * 0.34, labels[i], { size: labelSize, fill: T.ink, anchor: "start", weight: 600 }));
    if (i < total - 1) parts.push(arrow(364, y + rowH + 1, 364, y + step - 2, T.soft, { width: 1.6, head: 6 }));
  }
  return parts.join("");
}

function drawDelivery(labels, count, co) {
  const num = count ?? 1;
  const cx = 212;
  const cy = 176;
  const parts = [];
  parts.push(`<circle cx="${cx}" cy="${cy}" r="114" fill="url(#${activeUid}-sun)" opacity=".5"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="92" fill="${T.teal}" fill-opacity=".07" stroke="${T.teal}" stroke-width="9"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="92" fill="none" stroke="${T.goldSoft}" stroke-opacity=".55" stroke-width="1.2"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="97" fill="none" stroke="${T.teal}" stroke-opacity=".35" stroke-width="1" stroke-dasharray="2 4"/>`);
  parts.push(tickRing(cx, cy, 100, 36, 0, 4, T.teal, .35, .8));
  parts.push(`<circle cx="${cx}" cy="${cy}" r="64" fill="none" stroke="${T.tealSoft}" stroke-width="2" stroke-dasharray="6 6"/>`);
  parts.push(cloudCurl(cx - 22, cy - 6, 14, 1));
  parts.push(cloudCurl(cx + 16, cy + 14, 14, -1));
  const marks = [];
  if (num === 1) {
    marks.push(polar(cx, cy, 92, -38));
  } else {
    const ringR = num <= 4 ? 56 : 60;
    for (let i = 0; i < num; i += 1) marks.push(polar(cx, cy, ringR, -90 + (360 / num) * i));
  }
  marks.forEach(([ex, ey], i) => {
    const ringStep = num > 4 ? ((2 * Math.PI * (num <= 4 ? 56 : 60)) / num) : 40;
    const r = num === 1 ? 22 : num <= 4 ? 17 : Math.max(4, Math.min(10, ringStep * 0.36));
    const dropR = num === 1 ? 9 : Math.max(2.4, Math.min(5, r * 0.6));
    parts.push(`<circle cx="${n(ex)}" cy="${n(ey)}" r="${n(r + 5)}" fill="${T.red}" opacity=".07"/>`);
    parts.push(`<circle class="dg-landing" cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="${T.red}" fill-opacity=".14" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/>`);
    parts.push(`<circle cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="${ref("hatch")}" opacity=".85"/>`);
    parts.push(`<circle class="dg-flow" cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="none" stroke="${T.red}" stroke-width="1.6"/>`);
    if (num <= 3) parts.push(heroToken(ex, ey, i % 2 ? "healer" : "tank", 1.05));
    const dropY = ey - (num === 1 ? 58 : 28);
    parts.push(`<path d="M${n(ex - 2.2)} ${n(dropY - 4)} L${n(ex - 5)} ${n(dropY + 14)} H${n(ex + 5)} L${n(ex + 2.2)} ${n(dropY - 4)} Z" fill="${T.redSoft}" opacity=".28"/>`);
    parts.push(`<circle cx="${n(ex)}" cy="${n(dropY)}" r="${n(dropR)}" fill="${T.red}"/><circle cx="${n(ex - 2)}" cy="${n(dropY - 2.4)}" r="${num === 1 ? 2.6 : n(Math.max(1, dropR * 0.32))}" fill="${T.white}" opacity=".5"/>`);
    parts.push(arrow(ex, dropY + (num === 1 ? 10 : 5), ex, ey - r - 4, T.red, { width: num === 1 ? 2 : 1.5, head: 7, dash: "3 3" }));
    if (i === 0) {
      parts.push(`<circle class="dg-delivery-mark" data-delivery-mark="${i}" cx="${n(ex)}" cy="${n(ey)}" r="${r}" fill="none" stroke="${T.gold}" stroke-width="1.5"/>`);
    }
  });
  const first = marks[0];
  if (num === 1) parts.push(text(first[0] + 38, first[1] - 52, "被点者", { size: 11.5, fill: T.red, weight: 700 }));
  parts.push(curveArrow(cx + 98, cy + 36, 342, 250, 374, 240, T.teal, { width: 2, head: 8 }));
  parts.push(`<circle cx="406" cy="246" r="38" fill="${T.teal}" opacity=".08"/>`);
  parts.push(`<circle cx="406" cy="246" r="27" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="2"/>`);
  parts.push(cloudCurl(394, 236, 9, 1));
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
  parts.push(`<circle cx="132" cy="170" r="68" fill="url(#${activeUid}-sun)" opacity=".5"/>`);
  parts.push(`<circle cx="132" cy="170" r="46" fill="${T.red}" fill-opacity=".09" stroke="${T.red}" stroke-width="2" stroke-dasharray="5 4"/>`);
  parts.push(`<circle cx="132" cy="170" r="46" fill="${ref("hatch")}" opacity=".4"/>`);
  parts.push(tickRing(132, 170, 50, 12, 0, 4, T.red, .4));
  parts.push(`<circle cx="132" cy="170" r="34" fill="none" stroke="${T.paper3}" stroke-width="6"/>`);
  parts.push(`<circle cx="132" cy="170" r="34" fill="none" stroke="${T.gold}" stroke-width="4" stroke-dasharray="168 34" transform="rotate(-90 132 170)"/>`);
  parts.push(heroToken(132, 170, "ranged", 1.15));
  parts.push(text(132, 138, "减益", { size: 12.5, fill: T.gold, weight: 700 }));
  parts.push(text(132, 242, "关注目标", { size: 11.5, fill: T.soft, weight: 600 }));
  parts.push(curveArrow(184, 170, 218, 164, 250, 170, T.teal, { width: 2.2, head: 8 }));
  parts.push(`<circle cx="286" cy="170" r="32" fill="${T.teal}" opacity=".07"/>`);
  parts.push(`<circle cx="286" cy="170" r="26" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="2.2"/>`);
  parts.push(heroToken(286, 170, "healer", 1.05));
  parts.push(text(286, 214, "远离", { size: 11.5, fill: T.teal, weight: 700 }));
  parts.push(`<circle cx="388" cy="170" r="38" fill="none" stroke="${T.redSoft}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
  parts.push(`<circle cx="388" cy="170" r="38" fill="${ref("hatch")}" opacity=".4"/>`);
  parts.push(`<circle class="dg-flow" cx="388" cy="170" r="38" fill="none" stroke="${T.red}" stroke-width="1.4" opacity=".6"/>`);
  parts.push(text(388, 175, "危险区", { size: 11.5, fill: T.red, weight: 600 }));
  parts.push(`<path d="M222 188 L266 232 M266 188 L222 232" stroke="${T.red}" stroke-width="3.2" stroke-linecap="round"/>`);
  parts.push(`<path d="M220 186 L268 234 M268 186 L220 234" stroke="${T.redSoft}" stroke-width="1" stroke-linecap="round" opacity=".5"/>`);
  if (count != null) {
    const total = Math.max(0, Math.floor(count));
    const small = total <= 12;
    const perRow = small ? total : 14;
    if (small && total > 0) {
      const gap = 9;
      const w = (total - 1) * gap;
      parts.push(`<rect x="${n(132 - w / 2 - 8)}" y="194" width="${n(w + 16)}" height="14" rx="7" fill="${T.paper2}" fill-opacity=".85" stroke="${T.gold}" stroke-opacity=".4" stroke-width=".8"/>`);
    }
    for (let i = 0; i < total; i += 1) {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const inRow = Math.min(perRow, total - row * perRow);
      const gap = small ? 9 : 8.2;
      const x = 132 - ((inRow - 1) * gap) / 2 + col * gap;
      const y = small ? 201 : 201 + row * 8.5;
      parts.push(`<circle class="dg-stack-pip" cx="${n(x)}" cy="${n(y)}" r="${small ? 3.1 : 2.3}" fill="${T.gold}" stroke="${T.paper2}" stroke-width=".8"/>`);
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
  const halo = num <= 3 ? 52 : num <= 6 ? 34 : num <= 12 ? 24 : 20;
  const near = num <= 3 ? 38 : num <= 6 ? 24 : num <= 12 ? 15 : 12;
  spots.forEach(([x, y], i) => {
    parts.push(`<circle class="dg-soak" cx="${n(x)}" cy="${n(y)}" r="${halo}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="2" stroke-dasharray="6 4"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${halo}" fill="${ref("hatch")}" opacity=".7"/>`);
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${halo}" fill="url(#${activeUid}-danger)" opacity=".13"/>`);
    parts.push(`<circle class="dg-flow" cx="${n(x)}" cy="${n(y)}" r="${halo}" fill="none" stroke="${T.red}" stroke-width="2"/>`);
    if (num <= 6) parts.push(tickRing(x, y, halo + 4, 16, 0, 3, T.red, .32));
    parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${num <= 3 ? 18 : 12}" fill="${ref("jadesoft")}" stroke="${T.gold}" stroke-width="2.2"/>`);
    parts.push(heroToken(x, y, "melee", num <= 3 ? 1.05 : num <= 12 ? 0.78 : 0.62));
    for (let k = 0; k < 3; k += 1) {
      const ang = -90 + k * 120 + i * 25;
      const [hx, hy] = polar(x, y, near, ang);
      const [wx0, wy0] = polar(x, y, near + (num <= 3 ? 12 : 8), ang - 22);
      const [wx1, wy1] = polar(x, y, near + (num <= 3 ? 15 : 11), ang + 22);
      parts.push(`<path d="M${n(wx0)} ${n(wy0)} A${n(near + 13)} ${n(near + 13)} 0 0 1 ${n(wx1)} ${n(wy1)}" fill="none" stroke="${T.teal}" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="2 3"/>`);
      parts.push(heroToken(hx, hy, ["tank", "healer", "ranged"][k % 3], num <= 3 ? 0.86 : num <= 6 ? 0.6 : num <= 12 ? 0.46 : 0.38));
    }
    for (let k = 0; k < 3; k += 1) {
      const ang = -90 + k * 120 + i * 25;
      const [ax, ay] = polar(x, y, num <= 3 ? 92 : near + 26, ang);
      const [bx2, by2] = polar(x, y, num <= 3 ? 64 : near + 12, ang);
      parts.push(curveArrow(ax, ay, (ax + bx2) / 2 + Math.sin((ang * Math.PI) / 180) * 8, (ay + by2) / 2 - Math.cos((ang * Math.PI) / 180) * 8, bx2, by2, T.teal, { width: 1.8, head: 7, dash: "4 3" }));
    }
    if (i === 0) parts.push(text(x, y - halo - 10, "分担", { size: 11.5, fill: T.teal, weight: 700 }));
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
  parts.push(`<rect x="${left - 5}" y="${top - 5}" width="${right - left + 10}" height="${bottom - top + 10}" rx="48" fill="${T.gold}" fill-opacity=".045"/>`);
  parts.push(`<rect class="dg-chase-path" x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" rx="44" fill="none" stroke="${T.gold}" stroke-width="2.4" stroke-dasharray="9 6"/>`);
  parts.push(`<rect x="${left + 5}" y="${top + 5}" width="${right - left - 10}" height="${bottom - top - 10}" rx="40" fill="none" stroke="${T.gold}" stroke-opacity=".25" stroke-width=".9" stroke-dasharray="2 5"/>`);
  parts.push(curveArrow(102, top, 120, top, 136, top, T.gold, { width: 2.2, head: 7 }));
  parts.push(curveArrow(right, 146, right, 164, right, 182, T.gold, { width: 2.2, head: 7 }));
  parts.push(curveArrow(342, bottom, 324, bottom, 306, bottom, T.gold, { width: 2.2, head: 7 }));
  parts.push(curveArrow(left, 224, left, 206, left, 188, T.gold, { width: 2.2, head: 7 }));
  parts.push(`<circle cx="232" cy="190" r="42" fill="${T.teal}" opacity=".055"/>`);
  parts.push(`<circle cx="232" cy="190" r="34" fill="${ref("jadesoft")}" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="5 5"/>`);
  parts.push(cloudCurl(216, 184, 9, 1));
  parts.push(cloudCurl(248, 194, 9, -1));
  parts.push(playerDots(232, 190, 5, 20, T.teal, 3.2));
  parts.push(text(232, 242, "远离", { size: 11.5, fill: T.teal, weight: 600 }));
  parts.push(`<circle class="dg-chased-halo" cx="${runnerX}" cy="${top}" r="22" fill="${T.teal}" fill-opacity=".16" stroke="${T.teal}" stroke-width="2"/>`);
  parts.push(`<circle class="dg-pulse" cx="${runnerX}" cy="${top}" r="27" fill="none" stroke="${T.teal}" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="3 4"/>`);
  parts.push(heroToken(runnerX, top, "healer", 1.0));
  parts.push(text(runnerX, top + 34, "被追者", { size: 11.5, fill: T.teal, weight: 700 }));
  const leadX = 262;
  const span = leadX - (left + 34);
  const gap = num <= 1 ? 0 : Math.min(46, span / (num - 1));
  const s = num <= 1 ? 1 : Math.max(0.42, Math.min(1, gap / 36));
  for (let i = 0; i < num; i += 1) {
    const x = leadX - i * gap;
    parts.push(`<g class="dg-chase" transform="translate(${n(x)} ${n(top)})${s < 1 ? ` scale(${n(s)})` : ""}"><path d="M-17 -2 C-24 -8 -27 -16 -25 -23" fill="none" stroke="${T.redSoft}" stroke-opacity=".55" stroke-width="1.7" stroke-linecap="round"/><circle r="18" fill="${ref("danger")}" fill-opacity=".92" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="4 3"/><circle r="14" fill="none" stroke="${T.goldSoft}" stroke-opacity=".7" stroke-width="1"/><path d="M0 -13 C7 -8 10 0 7 8 C4 13 -4 13 -7 8 C-10 0 -7 -8 0 -13 Z" fill="${T.redDeep}" opacity=".55"/>${text(0, 5, "追", { size: 12.5, fill: T.white, weight: 700 })}</g>`);
  }
  parts.push(curveArrow(leadX + 18 * s + 4, top, (leadX + runnerX) / 2, top - 8, runnerX - 28, top, T.red, { width: 2.2, head: 8 }));
  parts.push(co(0, 262, 84));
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
      parts.push(`<g class="dg-swap-token"><circle cx="${n(ax)}" cy="${n(cy)}" r="${n(tr)}" fill="${ref("inkblue")}" stroke="${ref("goldline")}" stroke-width="2"/>${text(ax, cy + 3.2 * s, "A", { size: Math.max(7.5, 9.2 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(bx)}" cy="${n(cy)}" r="${n(tr)}" fill="${ref("aurum")}" stroke="${ref("goldline")}" stroke-width="2"/>${text(bx, cy + 3.2 * s, "B", { size: Math.max(7.5, 9.2 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(arrow(ax + tr + 3 * s, cy - ay, bx - tr - 3 * s, cy - ay, T.red, { width: Math.max(1.2, 1.7 * s), head: Math.max(4.5, 6 * s), cls: "dg-arrow dg-swap-arrow" }));
      parts.push(arrow(bx - tr - 3 * s, cy + ay, ax + tr + 3 * s, cy + ay, T.gold, { width: Math.max(1.2, 1.7 * s), head: Math.max(4.5, 6 * s), cls: "dg-arrow dg-swap-arrow" }));
      const dr = Math.min(9, tr * 0.8);
      const star = [];
      for (let k = 0; k < 16; k += 1) {
        const ang = (Math.PI * 2 * k) / 16 - Math.PI / 2;
        const rr = k % 2 === 0 ? dr : dr * 0.45;
        star.push(`${n(cx + rr * Math.cos(ang))} ${n(cy + rr * Math.sin(ang))}`);
      }
      parts.push(`<g class="dg-swap-danger"><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(dr)}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(dr)}" fill="${ref("hatch")}" opacity=".7"/><path d="M${star.join(" L")} Z" fill="${T.red}" fill-opacity=".25" stroke="${T.red}" stroke-width="1.1"/></g>`);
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
      parts.push(`<path d="M${n(CX - 150 * s)} ${n(cy)} H${n(CX + 150 * s)}" stroke="${T.gold}" stroke-opacity=".25" stroke-width="1" stroke-dasharray="2 5"/><ellipse cx="${CX}" cy="${n(cy)}" rx="${n(52 * s)}" ry="${n(52 * s)}" fill="none" stroke="${T.gold}" stroke-opacity=".22" stroke-width="1" stroke-dasharray="3 4"/>`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(ax)}" cy="${n(cy)}" r="${n(tr)}" fill="${ref("inkblue")}" stroke="${ref("goldline")}" stroke-width="2.2"/><circle cx="${n(ax)}" cy="${n(cy)}" r="${n(tr + 3)}" fill="none" stroke="${T.gold}" stroke-opacity=".45" stroke-width="1"/>${text(ax, cy + 5 * s, "A", { size: Math.max(11, 16 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(`<g class="dg-swap-token"><circle cx="${n(bx)}" cy="${n(cy)}" r="${n(tr)}" fill="${ref("aurum")}" stroke="${ref("goldline")}" stroke-width="2.2"/><circle cx="${n(bx)}" cy="${n(cy)}" r="${n(tr + 3)}" fill="none" stroke="${T.gold}" stroke-opacity=".45" stroke-width="1"/>${text(bx, cy + 5 * s, "B", { size: Math.max(11, 16 * s), fill: T.white, weight: 700 })}</g>`);
      parts.push(arrow(ax + tr + 8 * s, cy - 50 * s, bx - tr - 8 * s, cy - 50 * s, T.red, { width: Math.max(1.6, 2.2 * s), head: Math.max(6, 8 * s), cls: "dg-arrow dg-swap-arrow" }));
      parts.push(arrow(bx - tr - 8 * s, cy + 50 * s, ax + tr + 8 * s, cy + 50 * s, T.gold, { width: Math.max(1.6, 2.2 * s), head: Math.max(6, 8 * s), cls: "dg-arrow dg-swap-arrow" }));
      const star = [];
      for (let k = 0; k < 16; k += 1) {
        const ang = (Math.PI * 2 * k) / 16 - Math.PI / 2;
        const rr = (k % 2 === 0 ? 33 : 15) * s;
        star.push(`${n(CX + rr * Math.cos(ang))} ${n(cy + rr * Math.sin(ang))}`);
      }
      parts.push(`<g class="dg-swap-danger"><circle cx="${CX}" cy="${n(cy)}" r="${n(36 * s)}" fill="${T.red}" opacity=".08"/><circle cx="${CX}" cy="${n(cy)}" r="${n(34 * s)}" fill="${T.red}" fill-opacity=".1" stroke="${T.red}" stroke-width="1.8" stroke-dasharray="5 4"/><circle cx="${CX}" cy="${n(cy)}" r="${n(34 * s)}" fill="${ref("hatch")}" opacity=".6"/><path d="M${star.join(" L")} Z" fill="${T.red}" fill-opacity=".2" stroke="${T.red}" stroke-width="1.4"/>${text(CX, cy - 1, "爆炸", { size: Math.max(9, 12.5 * s), fill: T.red, weight: 700 })}${text(CX, cy + 14 * s + 3, "危险区", { size: Math.max(7.5, 9.5 * s), fill: T.red, weight: 600 })}</g>`);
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
  parts.push(`<rect x="${AX + 8}" y="${AY + 8}" width="${AW - 16}" height="${AH - 16}" rx="12" fill="url(#${activeUid}-danger)" opacity=".1"/>`);
  parts.push(`<rect x="${AX + 8}" y="${AY + 8}" width="${AW - 16}" height="${AH - 16}" rx="12" fill="${ref("hatch")}" opacity=".32"/>`);
  parts.push(`<rect x="${AX + 5}" y="${AY + 5}" width="${AW - 10}" height="${AH - 10}" rx="12" fill="none" stroke="${T.red}" stroke-width="5" opacity=".5"/>`);
  parts.push(`<rect x="${AX + 15}" y="${AY + 15}" width="${AW - 30}" height="${AH - 30}" rx="10" fill="none" stroke="${T.teal}" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>`);
  [36, 68, 100, 132].forEach((r, i) => {
    parts.push(`<circle class="dg-aoe-ripple" cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${T.red}" stroke-width="${i === 0 ? 2.4 : 2}" opacity="${n(0.46 - i * 0.08)}" stroke-dasharray="${i % 2 === 0 ? "10 5" : "4 5"}"/>`);
    parts.push(`<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${T.white}" stroke-opacity=".35" stroke-width=".8"/>`);
  });
  for (let i = 0; i < 24; i += 1) {
    const a = i * 15 + 7;
    const rr = 20 + ((i * 37) % 116);
    const [px, py] = polar(CX, CY, rr, a);
    parts.push(sparkle(px, py, 2.2 + (i % 3) * 0.7, T.red, 0.28 + (i % 4) * 0.06));
  }
  parts.push(text(CX, AY + 28, "全场", { size: 14, fill: T.red, weight: 700 }));
  parts.push(text(CX, AY + AH - 12, "场边", { size: 11, fill: T.teal, weight: 600 }));
  const ringX = 80;
  const ringY = 56;
  const memberR = Math.min(16, Math.max(6, ((2 * Math.PI * Math.sqrt((ringX * ringX + ringY * ringY) / 2)) / Math.max(1, num)) * 0.36));
  for (let i = 0; i < num; i += 1) {
    const ang = num === 1 ? -90 : -90 + (360 / num) * i;
    const rad = (ang * Math.PI) / 180;
    const x = num === 1 ? CX : CX + ringX * Math.cos(rad);
    const y = num === 1 ? 186 : 186 + ringY * Math.sin(rad);
    parts.push(`<g class="dg-aoe-member"><circle cx="${n(x)}" cy="${n(y)}" r="${n(memberR)}" fill="${T.teal}" fill-opacity=".12" stroke="${T.teal}" stroke-width="1.5" stroke-dasharray="4 3"/>${heroToken(x, y, ["healer", "tank", "melee", "ranged"][i % 4], Math.min(0.95, memberR / 17))}</g>`);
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
  parts.push(safeZone(68, 258, 38, 20, "安全区", { labelBottom: true }));
  [50, 68, 86].forEach((x, i) => parts.push(heroToken(x, 248, i === 1 ? "tank" : "healer", 0.44)));
  const rx = 100;
  const ry = 76;
  const scale = num > 8 ? 0.72 : 1;
  const pts = [];
  for (let i = 0; i < num; i += 1) {
    const ang = -90 + (360 / num) * i;
    const rad = (ang * Math.PI) / 180;
    pts.push([CX + rx * Math.cos(rad), CY + ry * Math.sin(rad)]);
  }
  parts.push(`<circle cx="${CX}" cy="${CY}" r="58" fill="none" stroke="${T.gold}" stroke-opacity=".22" stroke-width="1" stroke-dasharray="2 5"/>`);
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
    parts.push(`<g class="dg-pillar" transform="translate(${n(px)} ${n(py)}) scale(${scale})"><circle r="24" fill="${T.gold}" opacity=".07"/><circle r="20" fill="${T.red}" fill-opacity=".12"/><circle class="dg-flow" r="20" fill="none" stroke="${T.red}" stroke-width="1.2" opacity=".6"/><rect x="-10" y="14" width="20" height="7" rx="2.5" fill="${ref("goldline")}" stroke="${T.ink}" stroke-width=".9"/><rect x="-8" y="-20" width="16" height="38" rx="3" fill="${T.gold}" fill-opacity=".9" stroke="${T.ink}" stroke-width="1"/><path d="M-4 -18 V15 M0 -18 V15 M4 -18 V15" stroke="${T.ink}" stroke-width=".7" opacity=".35"/><rect x="-11" y="-25" width="22" height="8" rx="2" fill="${T.ink}"/><path d="M-9 -25 C-12 -31 -5 -33 0 -29 C5 -33 12 -31 9 -25 Z" fill="${ref("danger")}" stroke="${T.redDeep}" stroke-width=".6"/><circle cx="0" cy="-30" r="4.2" fill="${T.goldSoft}" opacity=".9"/></g>`);
  });
  parts.push(`<circle cx="${CX}" cy="${CY}" r="40" fill="${ref("jadesoft")}" opacity=".35"/>`);
  parts.push(`<g class="dg-pillar-target"><circle class="dg-flow" cx="${CX}" cy="${CY}" r="30" fill="none" stroke="${T.teal}" stroke-width="2"/><circle cx="${CX}" cy="${CY}" r="20" fill="${T.paper2}" stroke="${T.ink}" stroke-width="1.4"/>${heroToken(CX, CY, "ranged", 1.05)}</g>`);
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
  if (chars.length <= 21) return [title];
  if (chars.length > 42) return [chars.slice(0, 21).join(""), chars.slice(21, 42).join("")];
  const mid = Math.ceil(chars.length / 2);
  const punct = "，、；：,;: ";
  let cut = mid;
  let bestDelta = 99;
  for (let i = Math.max(4, mid - 6); i <= Math.min(chars.length - 4, mid + 6); i += 1) {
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
  const notes = (Array.isArray(raw.notes) ? raw.notes.join("") : String(raw.notes ?? "")).trim();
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

  uidSeq += 1;
  const uid = `dg-${uidSeq}`;
  activeUid = uid;

  const art = drawer(labels, count, co, angle, { startLabel });

  return `<svg class="diagram-svg diagram-svg--${kind}" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(aria)}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
  <title>${esc(aria)}</title>
  <desc>${esc(caption)}</desc>
  ${defsSvg(uid)}
  <clipPath id="${uid}-stageclip"><rect x="${n(STAGE_X)}" y="${n(STAGE_Y)}" width="${n(STAGE_W)}" height="${n(STAGE_H)}" rx="22"/></clipPath>
  ${paperBackdrop(uid)}
  ${headerSvg(kindLabel, seal, title, count)}
  ${stageSvg(art, uid)}
  ${legendSvg(labels)}
  ${captionSvg(notes)}
  ${footerSvg()}
</svg>`;
}

export default renderDiagram;
