/* 剑网3 · PVE 手册 — 副本图鉴 + 门派图鉴 + 开团手册
 * 原生 ES Module：零框架、零构建、零外部请求。
 * 数据只来自 ../content/dungeons/index.json、../content/curated/<atlasId>.json、
 * ../content/sects/index.json 与 ../content/pve/handbook.json。
 */

import { renderDiagram, diagramDescription, analyzeDiagram } from "./diagrams.js";
import { sectBadge, sectCover, safeSectColor } from "./pve-art.js";

/* ------------------------------------------------------------------ *
 * 常量与状态
 * ------------------------------------------------------------------ */

const CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

const DUNGEONS_URL = new URL("./content/dungeons/index.json", location.href);
const CURATED_BASE = new URL("./content/curated/", location.href);
const SECTS_URL = new URL("./content/sects/index.json", location.href);
const HANDBOOK_URL = new URL("./content/pve/handbook.json", location.href);
const DIFF_STORE_KEY = "luoyang-reader-difficulty-v2";
const CURATED_SCHEMA = "jx3.curated-dungeon/v1";
const SECTS_SCHEMA = "jx3.pve-sects/v1";
const HANDBOOK_SCHEMA = "jx3.pve-handbook/v1";

const ATLAS_FAV_KEY = "jx3-atlas-favorites-v1";
const ATLAS_RECENT_KEY = "jx3-atlas-recent-v1";
const ATLAS_PAGE_SIZE = 24;
const ATLAS_RECENT_MAX = 12;
const SECT_FAV_KEY = "jx3-sect-favorites-v1";
const SECT_RECENT_KEY = "jx3-sect-recent-v1";
const SECT_RECENT_MAX = 8;

/* 开团功能统一分类。数据里无该类功能就省略整个键，界面不会渲染空框。 */
const UTILITY_META = [
  { key: "dispel", label: "驱散", glyph: "散", desc: "移除我方减益或敌方增益" },
  { key: "interrupt", label: "打断", glyph: "断", desc: "打断敌方读条，阻止关键技能" },
  { key: "raidMitigation", label: "团队减伤", glyph: "减", desc: "让全团少掉血，撑过危险窗口" },
  { key: "singleMitigation", label: "单体减伤", glyph: "护", desc: "给点名或承伤的人一次保命" },
  { key: "raidBuff", label: "团队增益", glyph: "增", desc: "给团队加属性、加伤害或加回复" },
  { key: "revive", label: "复活 / 战复", glyph: "生", desc: "脱战复活或战斗中把人拉起来" },
  { key: "mobility", label: "位移 / 机动", glyph: "行", desc: "快速换位、拉脱或到达机制点" },
  { key: "special", label: "特殊工具", glyph: "器", desc: "传送、免疫、解控等专门工具" },
];
const UTILITY_BY_KEY = new Map(UTILITY_META.map((item) => [item.key, item]));
const UTILITY_ALIASES = {
  dispel: ["dispel", "cleanse", "驱散"],
  interrupt: ["interrupt", "kick", "打断"],
  raidMitigation: ["raidMitigation", "raid_mitigation", "teamMitigation", "groupMitigation", "团队减伤"],
  singleMitigation: ["singleMitigation", "single_mitigation", "personalMitigation", "selfMitigation", "单体减伤", "保命", "单体减伤/保命"],
  raidBuff: ["raidBuff", "raid_buff", "teamBuff", "groupBuff", "团队增益"],
  revive: ["revive", "resurrect", "resurrection", "battleRez", "combatRez", "复活", "战复", "复活/战复", "复活 / 战复"],
  mobility: ["mobility", "move", "位移", "机动", "位移/机动"],
  special: ["special", "utility", "特殊", "特殊工具", "其他"],
};

/* 首页「按功能找心法」快捷入口：驱散 / 打断 / 团队减伤 / 团队增益 / 复活 / 战复 */
const PORTAL_FUNCTION_KEYS = ["dispel", "interrupt", "raidMitigation", "raidBuff", "revive"];

const ATLAS_TYPE_LABEL = { team: "团队秘境", five: "五人秘境", special: "特殊活动" };
const ATLAS_DATASET_LABEL = { std: "旗舰服", origin: "缘起服" };
const ATLAS_SORT_OPTIONS = [
  { value: "recommend", label: "推荐排序" },
  { value: "name", label: "名称" },
  { value: "era", label: "版本（新→旧）" },
];
const SHELF_SORT_OPTIONS = [
  { value: "version", label: "版本（新→旧）" },
  { value: "name", label: "名称" },
  { value: "type", label: "类型（团队在前）" },
  { value: "order", label: "图鉴顺序" },
];

const state = {
  favorites: new Set(),
  recent: [],
  diff: readStoredDiff(),
  atlas: {
    loaded: false,
    loading: false,
    error: false,
    items: [],
    byId: new Map(),
    eras: [],
    stats: null,
    filter: { q: "", type: "all", era: "all", fav: false, sort: "recommend" },
    shelf: { type: "all", era: "all", sort: "version" },
    visible: ATLAS_PAGE_SIZE,
    collectionOnly: false,
  },
  guide: {
    id: null,
    loading: false,
    error: false,
    data: null,
    diff: null,
    focusDiff: null,
    drawer: false,
    drawerReturn: null,
    lightbox: null,
    lightboxReturn: null,
  },
  sectFavorites: new Set(),
  sectRecent: [],
  portal: { searchScope: "local", globalQ: "" },
  sects: {
    loaded: false,
    loading: false,
    error: false,
    items: [],
    byId: new Map(),
    stats: null,
    filter: { q: "", role: "all", range: "all", damage: "all", funcs: new Set(), view: "list", fav: false },
  },
  handbook: {
    loaded: false,
    loading: false,
    error: false,
    data: null,
    q: "",
    drawer: false,
    drawerReturn: null,
  },
};

/* ------------------------------------------------------------------ *
 * 小工具
 * ------------------------------------------------------------------ */

const ICON_PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.7-3.7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  check: '<path d="m5 12.2 4.4 4.4L19 6.8"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/><path d="M8.4 11h5.2M11 8.4v5.2"/>',
  chevronLeft: '<path d="m14.5 5-7 7 7 7"/>',
  chevronRight: '<path d="m9.5 5 7 7-7 7"/>',
  toc: '<path d="M4 6h16M4 12h16M4 18h11"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.9 6.7 19.7l1.1-5.8L3.5 9.8l5.9-.8z"/>',
  share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.7 7.4-4.4M8.3 13.3l7.4 4.4"/>',
  spark: '<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M18 6l-2.6 2.6M8.6 15.4 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4.8h6V7M6.5 7l.9 12.2h9.2L17.5 7"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  badge: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2.3 5.7"/><path d="M4 5v6h6"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
};

function icon(name, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ""}</svg>`;
}

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

function toList(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => item != null && String(item).trim() !== "").map((item) => String(item).trim());
  }
  if (value == null) return [];
  const text = String(value).trim();
  return text ? [text] : [];
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function readStoredDiff() {
  try {
    const stored = localStorage.getItem(DIFF_STORE_KEY);
    if (stored) return stored;
  } catch {
    /* 本地存储不可用时使用数据里的默认档位 */
  }
  return "25n";
}

function setDiffState(diff) {
  state.diff = diff;
  try {
    localStorage.setItem(DIFF_STORE_KEY, diff);
  } catch {
    /* 忽略存储失败 */
  }
}

function scrollWindowInstant(top) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  try {
    window.scrollTo({ top, left: 0, behavior: "instant" });
  } catch {
    window.scrollTo(0, top);
  }
  if (root.scrollTop !== top) root.scrollTop = top;
  root.style.scrollBehavior = previous;
}

function hashString(value) {
  let h = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ERA_ORDER = ["风起稻香", "巴蜀风云", "安史之乱", "剑胆琴心", "世外蓬莱", "奉天证道", "横刀断浪", "丝路风语", "苍生铸世", "特殊活动"];

const ERA_GLYPH = {
  风起稻香: "稻",
  巴蜀风云: "蜀",
  安史之乱: "乱",
  剑胆琴心: "琴",
  世外蓬莱: "蓬",
  奉天证道: "道",
  横刀断浪: "浪",
  丝路风语: "丝",
  苍生铸世: "铸",
  特殊活动: "活",
};

// 每个版本的纸本色：天青、山黛、朱砂、鎏金，浓淡各不相同，整体仍是宣纸底。
const ERA_THEMES = {
  风起稻香: { sky: ["#f2e8c9", "#d6c491"], ink: "#474226", deep: "#35331f", accent: "#9a7a2c", glow: "#fbf3d9", mountain: ["#9b9560", "#787646", "#555730"] },
  巴蜀风云: { sky: ["#e1ebd7", "#b1c8a5"], ink: "#244333", deep: "#1c3427", accent: "#3b7a59", glow: "#f1f6e7", mountain: ["#759a7d", "#507962", "#325a49"] },
  安史之乱: { sky: ["#f2dcc6", "#d9aa89"], ink: "#482217", deep: "#381a12", accent: "#ad3c28", glow: "#fae8d1", mountain: ["#bd8161", "#9c5944", "#6e352a"] },
  剑胆琴心: { sky: ["#dfeae5", "#acc7bf"], ink: "#1e3c3b", deep: "#173030", accent: "#2f7d77", glow: "#eef6f2", mountain: ["#7da59c", "#577f7b", "#385f5d"] },
  世外蓬莱: { sky: ["#ddebf2", "#a8c9dc"], ink: "#193a4d", deep: "#152e40", accent: "#2f7ea3", glow: "#f0f8fb", mountain: ["#81acc2", "#5a88a1", "#39647a"] },
  奉天证道: { sky: ["#e9e0e8", "#bba6ba"], ink: "#35293d", deep: "#2a2033", accent: "#7a5b8d", glow: "#f6edf2", mountain: ["#9c86a2", "#786281", "#56445f"] },
  横刀断浪: { sky: ["#e4e7e2", "#acb9b1"], ink: "#22322e", deep: "#192723", accent: "#586d66", glow: "#f1f4ec", mountain: ["#7f938d", "#5b6f6a", "#3d4e4a"] },
  丝路风语: { sky: ["#f3e6cc", "#dec292"], ink: "#4c341f", deep: "#3a2817", accent: "#ad7934", glow: "#fcf4e0", mountain: ["#c9a66e", "#a6824d", "#795b32"] },
  苍生铸世: { sky: ["#e7e2cd", "#bab085"], ink: "#2f3224", deep: "#23261b", accent: "#7b682b", glow: "#f7f3e0", mountain: ["#a09d6d", "#7d7c4f", "#5a5b38"] },
  特殊活动: { sky: ["#eee2d1", "#c9ae8f"], ink: "#3a2923", deep: "#2c1e1a", accent: "#96583a", glow: "#f8ecdc", mountain: ["#ac8d71", "#886a51", "#634a38"] },
};

function themeForEra(era) {
  return ERA_THEMES[era] || ERA_THEMES["特殊活动"];
}

function sealTextFor(name) {
  const compact = String(name || "").replace(/[·•\s　]/g, "");
  return compact.slice(0, 2) || "图鉴";
}


/* ------------------------------ 原创程序化封面 ------------------------------ */

let coverArtSeq = 0;

function mountainRidge(rng, baseY, amplitude, width = 400) {
  let x = 0;
  let d = `M0 ${baseY + 36}`;
  while (x < width) {
    x += 18 + Math.round(rng() * 34);
    const y = baseY - amplitude * (0.35 + rng() * 0.65);
    d += ` L${Math.min(x, width)} ${y.toFixed(1)}`;
  }
  d += ` L${width} 224 L0 224 Z`;
  return d;
}

function eraMotif(era, theme) {
  const s = theme.accent;
  const g = theme.glow;
  const deep = theme.deep;
  switch (era) {
    case "风起稻香": {
      const grains = [12, 26, 40, 54, 68, 82]
        .map(
          (y) =>
            `<ellipse cx="14" cy="${y}" rx="5.4" ry="2.3" transform="rotate(-30 14 ${y})" fill="${s}"/><ellipse cx="25" cy="${y + 4}" rx="5.4" ry="2.3" transform="rotate(26 25 ${y + 4})" fill="${g}"/>`,
        )
        .join("");
      return `<g transform="translate(282 44)" opacity=".9"><g fill="none" stroke="${s}" stroke-width="2" stroke-linecap="round"><path d="M22 104 C 16 68 30 34 24 4"/><path d="M44 104 C 48 70 50 40 48 12"/><path d="M64 104 C 74 78 70 52 76 28"/></g>${grains}</g>`;
    }
    case "巴蜀风云": {
      const nodes = [18, 44, 70, 94]
        .map((y) => `<path d="M0 ${y} h62" stroke="${theme.ink}" stroke-opacity=".35" stroke-width="1.2"/>`)
        .join("");
      return `<g transform="translate(288 36)" fill="none" stroke-linecap="round" opacity=".88"><g stroke="${deep}" stroke-width="2.4"><path d="M18 118 C 16 84 22 50 18 0"/><path d="M42 118 C 46 82 40 46 46 6"/><path d="M66 118 C 62 84 70 54 64 14"/></g>${nodes}<g fill="${s}" stroke="none"><ellipse cx="8" cy="30" rx="13" ry="3.4" transform="rotate(-34 8 30)"/><ellipse cx="56" cy="24" rx="13" ry="3.4" transform="rotate(28 56 24)"/><ellipse cx="34" cy="56" rx="12" ry="3.2" transform="rotate(-24 34 56)"/><ellipse cx="78" cy="64" rx="12" ry="3.2" transform="rotate(32 78 64)"/></g></g>`;
    }
    case "安史之乱": {
      const embers = [
        [18, 16],
        [64, 42],
        [36, 74],
        [76, 92],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${2 + (x % 3)}" fill="${g}" opacity=".8"/>`)
        .join("");
      return `<g transform="translate(280 40)" opacity=".9"><path d="M20 118 V0" stroke="${deep}" stroke-width="3" stroke-linecap="round"/><path d="M20 8 C 48 20 62 12 78 22 C 66 38 56 44 24 42 Z" fill="${s}"/><path d="M24 42 C 40 54 50 60 68 66 C 48 74 34 70 22 62 Z" fill="${s}" opacity=".66"/><path d="M8 118 L80 104" stroke="${deep}" stroke-width="2" opacity=".5"/>${embers}</g>`;
    }
    case "剑胆琴心": {
      const rings = [20, 34, 48]
        .map((r) => `<path d="M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0" fill="none" stroke="${s}" stroke-width="1.6" opacity=".55"/>`)
        .join("");
      return `<g transform="translate(320 72)" opacity=".9"><g transform="translate(-40 -6)">${rings}</g><path d="M0 -64 L0 52" stroke="${deep}" stroke-width="2.6" stroke-linecap="round"/><path d="M0 -70 L5 -58 L0 -46 L-5 -58 Z" fill="${s}"/><path d="M-14 36 H14M0 36 V66M-5 66 H5" stroke="${deep}" stroke-width="2.4" stroke-linecap="round"/></g>`;
    }
    case "世外蓬莱": {
      const waves = [14, 34, 54]
        .map(
          (y, i) =>
            `<path d="M0 ${y} q 14 -9 28 0 t 28 0 t 28 0 t 28 0" fill="none" stroke="${i === 1 ? g : s}" stroke-width="${2.4 - i * 0.4}" opacity="${0.85 - i * 0.16}"/>`,
        )
        .join("");
      return `<g transform="translate(286 46)" opacity=".9"><circle cx="58" cy="12" r="17" fill="${g}" opacity=".85"/><path d="M6 78 L40 36 L58 56 L72 42 L98 78 Z" fill="${deep}" opacity=".8"/><g transform="translate(0 84)">${waves}</g></g>`;
    }
    case "奉天证道": {
      const pts = [
        [12, 58],
        [42, 22],
        [74, 46],
        [96, 12],
        [64, 84],
      ];
      const lines = pts
        .map((p, i) => (i ? `<line x1="${pts[i - 1][0]}" y1="${pts[i - 1][1]}" x2="${p[0]}" y2="${p[1]}" stroke="${s}" stroke-width="1.2" opacity=".7"/>` : ""))
        .join("");
      const stars = pts
        .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 3.4 : 4.8}" fill="${i === 3 ? g : s}"/><circle cx="${x}" cy="${y}" r="${i % 2 ? 8 : 10}" fill="none" stroke="${s}" stroke-width=".8" opacity=".5"/>`)
        .join("");
      return `<g transform="translate(280 52)">${lines}${stars}<circle cx="54" cy="52" r="34" fill="none" stroke="${g}" stroke-opacity=".45" stroke-dasharray="2 7"/></g>`;
    }
    case "横刀断浪": {
      return `<g transform="translate(276 42)" fill="none" stroke-linecap="round" opacity=".9"><path d="M4 96 C 30 40 68 20 108 4" stroke="${g}" stroke-width="5" opacity=".75"/><path d="M12 106 C 42 60 74 38 108 22" stroke="${deep}" stroke-width="2.4"/><path d="M20 8 L96 86" stroke="${s}" stroke-width="3"/><path d="M0 86 q 14 -8 28 0 t 28 0 t 28 0" stroke="${s}" stroke-width="1.6" opacity=".55"/><path d="M8 100 q 14 -8 28 0 t 28 0 t 28 0" stroke="${s}" stroke-width="1.4" opacity=".4"/></g>`;
    }
    case "丝路风语": {
      return `<g transform="translate(282 46)" fill="none" opacity=".9"><circle cx="76" cy="16" r="20" fill="${g}" opacity=".85"/><path d="M0 102 C 24 72 44 88 62 66 C 78 50 94 66 110 54" stroke="${s}" stroke-width="2"/><path d="M0 114 C 30 88 52 100 72 82 C 88 68 100 80 112 72" stroke="${deep}" stroke-width="1.4" opacity=".5"/><g fill="${deep}"><circle cx="22" cy="74" r="3"/><circle cx="36" cy="66" r="3"/><circle cx="50" cy="62" r="2.4"/><path d="M14 74 h12 M84 42 l6 -10 l8 10 Z"/></g></g>`;
    }
    case "苍生铸世": {
      return `<g transform="translate(286 46)" opacity=".9"><circle cx="56" cy="54" r="46" fill="none" stroke="${s}" stroke-width="2"/><circle cx="56" cy="54" r="34" fill="none" stroke="${s}" stroke-width="1" stroke-dasharray="3 6"/><path d="M34 44 Q 56 30 78 44 L72 76 Q 56 88 40 76 Z" fill="${deep}" opacity=".85"/><path d="M40 44 Q 56 34 72 44" fill="none" stroke="${g}" stroke-width="2"/><path d="M34 44 L22 30 M78 44 L90 30" stroke="${s}" stroke-width="2.4" stroke-linecap="round"/><circle cx="56" cy="58" r="7" fill="${s}"/></g>`;
    }
    default: {
      return `<g transform="translate(292 42)" opacity=".9"><path d="M56 0 V16" stroke="${deep}" stroke-width="2"/><ellipse cx="56" cy="48" rx="30" ry="36" fill="${s}"/><ellipse cx="56" cy="48" rx="15" ry="34" fill="none" stroke="${g}" stroke-width="1.2" opacity=".65"/><path d="M56 84 V104 M44 104 H68" stroke="${deep}" stroke-width="2"/><circle cx="16" cy="26" r="3" fill="${g}"/><circle cx="98" cy="18" r="2.4" fill="${g}"/><circle cx="102" cy="78" r="3" fill="${s}"/></g>`;
    }
  }
}

function typeMotif(type, theme) {
  const c = theme.glow;
  if (type === "team") {
    return `<g fill="none" stroke="${c}" stroke-width="1.5" opacity=".9"><circle r="16"/><circle r="9"/><path d="M-5 4 V-8 M0 4 V-12 M5 4 V-8"/><path d="M-20 0 H-14 M14 0 H20"/></g>`;
  }
  if (type === "five") {
    const dots = [0, 1, 2, 3, 4].map((i) => {
      const angle = (-90 + i * 72) * (Math.PI / 180);
      return `<circle cx="${(Math.cos(angle) * 12).toFixed(1)}" cy="${(Math.sin(angle) * 12).toFixed(1)}" r="2.6" fill="${c}"/>`;
    });
    return `<g opacity=".9"><circle r="17" fill="none" stroke="${c}" stroke-width="1.1" opacity=".6"/>${dots.join("")}<circle r="2.2" fill="${c}"/></g>`;
  }
  return `<g fill="${c}" opacity=".9"><path d="M0 -17 L4 -4 L17 0 L4 4 L0 17 L-4 4 L-17 0 L-4 -4 Z"/><circle cx="17" cy="-13" r="2"/><circle cx="-18" cy="12" r="1.6"/></g>`;
}

function coverArt(dungeon, options = {}) {
  coverArtSeq += 1;
  const uid = `cover${coverArtSeq}`;
  const theme = themeForEra(dungeon.era);
  const rng = createRng(hashString(`${dungeon.id}|${dungeon.name}|${dungeon.era}|${dungeon.type}|${dungeon.dataset}`));
  const featured = isCuratedDungeon(dungeon);
  const sx = 62 + rng() * 250;
  const sy = 42 + rng() * 26;
  const sunR = 20 + rng() * 14 + (featured ? 8 : 0);
  const seal = sealTextFor(dungeon.name);
  const sealRot = (rng() * 5 - 2.5).toFixed(1);
  const sealColor = featured ? "#a5392a" : theme.accent;
  const label = `《${dungeon.name}》题图：${dungeon.era} · ${dungeon.typeLabel || ATLAS_TYPE_LABEL[dungeon.type] || ""}`;
  const a11y = options.labelled ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  const skyTop = theme.sky[0];
  const skyBottom = theme.sky[1];

  const far = mountainRidge(rng, 132, 52);
  const mid = mountainRidge(rng, 164, 40);
  const near = mountainRidge(rng, 196, 30);
  const cloudY = 40 + rng() * 22;
  const clouds = `<path d="M${24 + rng() * 40} ${cloudY} q 18 -9 38 0 t 38 0" fill="none" stroke="${theme.ink}" stroke-opacity=".24" stroke-width="1.4"/><path d="M${180 + rng() * 70} ${cloudY + 26} q 14 -7 30 0 t 30 0" fill="none" stroke="${theme.ink}" stroke-opacity=".18" stroke-width="1.2"/>`;
  const flecks = Array.from({ length: 7 }, () => {
    const x = 20 + rng() * 360;
    const y = 18 + rng() * 120;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + rng() * 0.9).toFixed(2)}" fill="${theme.ink}" opacity=".22"/>`;
  }).join("");

  // 顶部细纹：像纸本的界格，随种子偏移。
  const rules = Array.from({ length: 4 }, (_, i) => `<path d="M0 ${16 + i * 9 + Math.round(rng() * 5)} H400" stroke="${theme.ink}" stroke-opacity=".07" stroke-width="1"/>`).join("");

  return `<svg class="cover-art${options.large ? " cover-art--large" : ""}${featured ? " cover-art--featured" : ""}" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" ${a11y}>
    <defs>
      <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient>
      <radialGradient id="${uid}-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${theme.glow}"/><stop offset="0.72" stop-color="${theme.glow}"/><stop offset="1" stop-color="${theme.glow}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="220" fill="url(#${uid}-sky)"/>
    ${rules}
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${(sunR * 2.1).toFixed(1)}" fill="url(#${uid}-sun)" opacity=".55"/>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sunR.toFixed(1)}" fill="${theme.glow}" opacity=".92"/>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${(sunR + 6).toFixed(1)}" fill="none" stroke="${theme.glow}" stroke-opacity=".4" stroke-dasharray="2 5"/>
    ${clouds}
    <path d="${far}" fill="${theme.mountain[0]}" opacity=".5"/>
    <path d="${mid}" fill="${theme.mountain[1]}" opacity=".7"/>
    <path d="${near}" fill="${theme.mountain[2]}" opacity=".93"/>
    <path d="M0 214 H400" stroke="${theme.ink}" stroke-opacity=".3" stroke-width="1"/>
    ${eraMotif(dungeon.era, theme)}
    ${flecks}
    <g transform="translate(360 24)"><circle r="12.5" fill="${theme.deep}" fill-opacity=".84"/><circle r="12.5" fill="none" stroke="${theme.glow}" stroke-opacity=".55"/><text x="0" y="4.5" text-anchor="middle" font-size="12" fill="${theme.glow}" font-family="Songti SC, STSong, serif">${dungeon.dataset === "origin" ? "缘" : "旗"}</text></g>
    <g transform="translate(340 192)" opacity=".92">${typeMotif(dungeon.type, theme)}</g>
    <g transform="translate(20 ${options.large ? 146 : 142}) rotate(${sealRot})">
      <rect x="1.5" y="2.5" width="54" height="54" rx="6" fill="${theme.deep}" opacity=".22"/>
      <rect width="54" height="54" rx="6" fill="${sealColor}"/>
      <rect x="3" y="3" width="48" height="48" rx="4" fill="none" stroke="#f8ecd6" stroke-opacity=".55"/>
      <text x="27" y="${seal.length > 1 ? 35 : 38}" text-anchor="middle" font-size="${seal.length > 1 ? 21 : 27}" font-weight="700" fill="#f8ecd6" font-family="Songti SC, STSong, Noto Serif SC, serif">${esc(seal)}</text>
    </g>
    ${featured ? `<g fill="none" stroke="#e2b96c" stroke-width="2"><path d="M7 26 V7 H26"/><path d="M374 7 H393 V26"/><path d="M393 194 V213 H374"/><path d="M26 213 H7 V194"/></g><rect x="4.5" y="4.5" width="391" height="211" fill="none" stroke="#e2b96c" stroke-opacity=".55"/>` : ""}
  </svg>`;
}

function atlasHeroArt() {
  const birds = `<g fill="none" stroke="#3e372c" stroke-linecap="round" stroke-width="1.6" opacity=".7"><path d="M92 96 q 8 -8 16 0 q 8 -8 16 0"/><path d="M132 76 q 6 -6 12 0 q 6 -6 12 0"/><path d="M170 104 q 5 -5 10 0 q 5 -5 10 0"/></g>`;
  return `<svg class="atlas-hero-art" viewBox="0 0 560 500" role="img" aria-label="山海长卷题图：一轮金月映着层叠群山与城楼，右下钤着朱砂印章">
    <defs>
      <radialGradient id="hero-moon" cx="0.5" cy="0.45" r="0.55"><stop offset="0" stop-color="#fbf2da"/><stop offset="0.72" stop-color="#f3dfb6"/><stop offset="1" stop-color="#e4c58e"/></radialGradient>
      <linearGradient id="hero-m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f968a"/><stop offset="1" stop-color="#6e7a70"/></linearGradient>
      <linearGradient id="hero-m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55685f"/><stop offset="1" stop-color="#3c4f48"/></linearGradient>
      <linearGradient id="hero-m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3d37"/><stop offset="1" stop-color="#202b27"/></linearGradient>
    </defs>
    <circle cx="312" cy="186" r="168" fill="none" stroke="#b39a67" stroke-opacity=".45" stroke-dasharray="1.5 8"/>
    <circle cx="312" cy="186" r="146" fill="url(#hero-moon)"/>
    <circle cx="312" cy="186" r="128" fill="none" stroke="#b69a63" stroke-opacity=".55"/>
    <path d="M166 186 h292" stroke="#a68a58" stroke-opacity=".35"/>
    ${birds}
    <g opacity=".9"><path d="M0 320 L74 252 L126 292 L196 224 L268 300 L330 262 L396 318 L462 270 L560 330 L560 500 L0 500 Z" fill="url(#hero-m1)"/></g>
    <g opacity=".95"><path d="M0 372 L88 310 L150 344 L228 282 L322 358 L402 314 L474 360 L560 326 L560 500 L0 500 Z" fill="url(#hero-m2)"/></g>
    <g><path d="M0 438 L78 394 L144 420 L222 372 L300 424 L380 384 L462 426 L560 388 L560 500 L0 500 Z" fill="url(#hero-m3)"/></g>
    <g fill="#16201c" opacity=".96">
      <rect x="276" y="338" width="90" height="98"/>
      <path d="M256 342 L321 304 L386 342 Z"/>
      <rect x="292" y="292" width="58" height="34"/>
      <path d="M274 294 L321 258 L368 294 Z"/>
      <rect x="302" y="252" width="38" height="22"/>
      <path d="M290 253 L321 226 L352 253 Z"/>
      <rect x="317" y="212" width="8" height="26"/>
      <rect x="305" y="366" width="30" height="42" fill="#0e1512"/>
    </g>
    <g stroke="#d9bd84" stroke-opacity=".5" stroke-width="1.2" fill="none"><path d="M264 440 H378"/><path d="M270 452 H372"/><path d="M0 470 H560"/><path d="M0 480 H560" stroke-opacity=".25"/></g>
    <g transform="translate(430 376) rotate(4)">
      <rect width="76" height="76" rx="7" fill="#a63a28"/>
      <rect x="4" y="4" width="68" height="68" rx="4" fill="none" stroke="#f7e8cf" stroke-opacity=".6"/>
      <text x="38" y="52" text-anchor="middle" font-size="40" font-weight="700" fill="#f7e8cf" font-family="Songti SC, STSong, Noto Serif SC, serif">鉴</text>
    </g>
    <g transform="translate(48 128)" font-family="Songti SC, STSong, Noto Serif SC, serif" fill="#2a2520">
      <text x="0" y="0" font-size="17" letter-spacing="5" opacity=".75">山 河 入 卷</text>
      <text x="0" y="32" font-size="17" letter-spacing="5" opacity=".55">秘 境 成 图</text>
      <path d="M0 48 H146" stroke="#a63a28" stroke-opacity=".7"/>
    </g>
  </svg>`;
}

/* ------------------------------------------------------------------ *
 * 图鉴数据：只取旗舰服 std 120 条；只使用副本目录元数据
 * ------------------------------------------------------------------ */

function normalizeAtlasEntry(raw, index) {
  const entry = raw && typeof raw === "object" ? raw : {};
  const dataset = entry.dataset === "origin" ? "origin" : "std";
  const rawType = String(entry.type || "").toLowerCase();
  let type = ["team", "five", "special"].includes(rawType) ? rawType : "";
  if (!type) {
    const label = String(entry.typeLabel || "");
    type = label.includes("团队") ? "team" : label.includes("五人") ? "five" : "special";
  }
  const name = String(entry.name || "未命名副本").trim();
  const aliases = [...new Set(toList(entry.aliases).filter((alias) => alias !== name))];
  const bosses = [...new Set((Array.isArray(entry.bosses) ? entry.bosses : []).map((boss) => (typeof boss === "string" ? boss.trim() : String(boss?.name || "").trim())).filter(Boolean))];
  const modes = Array.isArray(entry.modes) ? entry.modes : [];
  let modeLabels = toList(entry.modeLabels);
  if (!modeLabels.length) {
    modeLabels = modes.map((mode) => (typeof mode === "string" ? mode : mode?.mode)).filter(Boolean).map(String);
  }
  modeLabels = [...new Set(modeLabels)];
  const modeDetails = modes
    .map((mode) =>
      typeof mode === "string"
        ? { mode, players: Number((/(\d+)\s*人/.exec(mode) || [])[1]) || null, difficulty: (/\d+\s*人(.+)/.exec(mode) || [])[1] || "" }
        : { mode: String(mode.mode || ""), players: Number(mode.players) || null, difficulty: String(mode.difficulty || "") },
    )
    .filter((mode) => mode.mode)
    .map((mode) => ({ ...mode, id: diffIdFromLabel(mode.mode) || "" }));
  const modeRefs = modeLabels.map((label) => ({ id: diffIdFromLabel(label) || label, label }));
  let players = [...new Set(modeDetails.map((mode) => mode.players).filter((value) => Number.isFinite(value) && value > 0))];
  if (!players.length) {
    players = [...new Set(modeLabels.map((label) => Number((/(\d+)\s*人/.exec(label) || [])[1]) || 0).filter((value) => value > 0))];
  }
  let difficulties = [...new Set(modeDetails.map((mode) => mode.difficulty).filter(Boolean))];
  if (!difficulties.length) {
    difficulties = [...new Set(modeLabels.map((label) => (/^\d+\s*人(.+)$/.exec(label) || [])[1] || "").filter(Boolean))];
  }
  const levelValue = entry.level == null || entry.level === "" ? null : Number(entry.level);
  const level = Number.isFinite(levelValue) ? levelValue : null;
  const entryId = String(entry.id || `${dataset}-${index + 1}`);
  const curated = entry.curated === true || entry.tier === "curated";
  const hasCuratedModes = curated && Array.isArray(entry.curatedModes);
  const pendingSource = Array.isArray(entry.curatedPendingModes) ? entry.curatedPendingModes : Array.isArray(entry.pendingModes) ? entry.pendingModes : null;
  const curatedModes = hasCuratedModes ? normalizeCuratedModeRefs(entry.curatedModes, modeRefs) : [];
  const curatedPendingModes = pendingSource ? normalizeCuratedModeRefs(pendingSource, modeRefs) : [];
  const searchText = [name, ...aliases, ...bosses, String(entry.era || ""), ATLAS_TYPE_LABEL[type], ...modeLabels, level != null ? `${level}级` : ""]
    .join(" ")
    .toLowerCase();
  return {
    id: entryId,
    dataset,
    datasetLabel: ATLAS_DATASET_LABEL[dataset],
    name,
    aliases,
    era: String(entry.era || "特殊活动"),
    level,
    type,
    typeLabel: ATLAS_TYPE_LABEL[type],
    bosses,
    bossCount: bosses.length,
    modes: modeDetails,
    modeLabels,
    players,
    difficulties,
    curated,
    curatedModes,
    curatedPendingModes,
    scopeResolved: curated ? hasCuratedModes : true,
    tier: curated ? "curated" : "catalog",
    tierLabel: curated ? "原创精编攻略" : "精编进行中",
    searchText,
    index,
  };
}

function normalizeAtlas(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const list = Array.isArray(raw) ? raw : Array.isArray(source.entries) ? source.entries : [];
  const seen = new Set();
  const items = [];
  list.forEach((entry, index) => {
    const item = normalizeAtlasEntry(entry, index);
    if (item.dataset !== "std") return;
    if (seen.has(item.id)) return;
    seen.add(item.id);
    items.push(item);
  });

  const byType = { team: 0, five: 0, special: 0 };
  const byEra = {};
  let curated = 0;
  let totalBosses = 0;
  for (const item of items) {
    byType[item.type] += 1;
    byEra[item.era] = (byEra[item.era] || 0) + 1;
    if (item.curated) curated += 1;
    totalBosses += item.bossCount;
  }

  const sourceEras = Array.isArray(source.eras) ? source.eras : [];
  const metaByEra = new Map();
  sourceEras.forEach((era, index) => {
    if (!era) return;
    const name = String(era.name || era.id || era.era || "").trim();
    if (!name) return;
    metaByEra.set(name, { level: era.level == null ? null : Number(era.level), order: Number(era.order) || index + 1 });
  });
  const eraNames = [...new Set([...Object.keys(byEra), ...metaByEra.keys()])];
  const eraRank = (name) => {
    const metaOrder = metaByEra.get(name)?.order;
    const order = metaOrder || ERA_ORDER.indexOf(name) + 1;
    const known = ERA_ORDER.indexOf(name);
    return (order > 0 ? order : 99) * 100 + (known >= 0 ? known : 99);
  };
  eraNames.sort((a, b) => eraRank(a) - eraRank(b));
  const eras = eraNames.map((name, index) => {
    const members = items.filter((item) => item.era === name);
    const withLevel = members.find((item) => item.level != null);
    const meta = metaByEra.get(name) || {};
    return {
      name,
      order: index + 1,
      level: meta.level != null ? meta.level : withLevel ? withLevel.level : null,
      count: members.length,
      team: members.filter((item) => item.type === "team").length,
      five: members.filter((item) => item.type === "five").length,
      special: members.filter((item) => item.type === "special").length,
      curated: members.filter((item) => item.curated).length,
    };
  });

  const stats = {
    total: items.length,
    teams: byType.team,
    fives: byType.five,
    specials: byType.special,
    curated,
    byType,
    byEra,
    eraCount: eras.filter((era) => era.count > 0).length,
    totalBosses,
  };
  return { items, byId: new Map(items.map((item) => [item.id, item])), eras, stats };
}

function normalizeCuratedModeRefs(rawList, modeRefs) {
  const byId = new Map((modeRefs || []).map((ref) => [ref.id, ref.label]));
  const byLabel = new Map((modeRefs || []).map((ref) => [ref.label, ref.id]));
  const out = [];
  (Array.isArray(rawList) ? rawList : []).forEach((item) => {
    let id = "";
    let label = "";
    let note = "";
    if (typeof item === "string") {
      const raw = item.trim();
      if (!raw) return;
      if (byId.has(raw)) {
        id = raw;
        label = byId.get(raw);
      } else if (byLabel.has(raw)) {
        /* 目录用的是「原文难度 id」（如 std-710 的 25人挑战·空城殿·上），不能折回模糊的 25c。 */
        id = raw;
        label = raw;
      } else {
        id = raw;
        label = byId.get(raw) || raw;
      }
    } else if (item && typeof item === "object") {
      id = String(item.id || "").trim();
      label = String(item.label || item.name || item.mode || "").trim() || byId.get(id) || id;
      note = String(item.note || item.hint || item.text || "").trim();
      if (!id) id = byLabel.get(label) || label;
    }
    if (!id && !label) return;
    if (out.some((ref) => ref.id === id || ref.label === label)) return;
    out.push({ id: id || label, label: label || id, note });
  });
  return out;
}

/* 原创精编的「已上线 / 制作中」范围：目录卡、详情、攻略头都只读这一份。 */
function curatedScope(dungeon) {
  const online = Array.isArray(dungeon?.curatedModes) ? dungeon.curatedModes : [];
  const pending = Array.isArray(dungeon?.curatedPendingModes) ? dungeon.curatedPendingModes : [];
  const onlineLabels = online.map((mode) => mode.label).filter(Boolean);
  const pendingLabels = pending.map((mode) => mode.label).filter(Boolean);
  const parts = [];
  if (onlineLabels.length) parts.push(`${onlineLabels.join(" / ")}已上线`);
  if (pendingLabels.length) parts.push(`${pendingLabels.join(" / ")}制作中`);
  return { online, pending, onlineLabels, pendingLabels, text: parts.join(" · ") };
}

function isCuratedDungeon(dungeon) {
  return Boolean(dungeon && (dungeon.curated === true || dungeon.tier === "curated"));
}

function derivedAtlasSummary(dungeon) {
  const levelPart = dungeon.level != null ? `${dungeon.level} 级` : "";
  const modeLabels = Array.isArray(dungeon.modeLabels) ? dungeon.modeLabels : [];
  return `《${dungeon.name}》是「${dungeon.era}」的${levelPart}${dungeon.typeLabel}${dungeon.bosses.length ? `，共 ${dungeon.bosses.length} 位首领` : ""}${modeLabels.length ? `，可选 ${modeLabels.join("、")}` : ""}。`;
}

function normalizeDiagram(raw) {
  if (!raw || typeof raw !== "object") return null;
  let visual;
  if (raw.visual && typeof raw.visual === "object") {
    // v5 结构化视觉随机制持久化：原样保留 schema/model/facts，不在前端做字段裁剪或补默认。
    try { visual = JSON.parse(JSON.stringify(raw.visual)); } catch { visual = undefined; }
  }
  return {
    kind: String(raw.kind || "other"),
    title: toList(raw.title).join(" "),
    labels: toList(raw.labels),
    count: raw.count == null || raw.count === "" ? null : Number(raw.count),
    angle: raw.angle == null || raw.angle === "" ? null : Number(raw.angle),
    notes: toList(raw.notes).join(""),
    ...(visual ? { visual } : {}),
  };
}

function normalizePendingModes(src, difficulties) {
  const list = Array.isArray(src.pendingModes) ? src.pendingModes : [];
  const existing = new Set(difficulties.flatMap((d) => [d.id, d.label]));
  const out = [];
  for (const item of list) {
    let label = "";
    let note = "";
    let id = "";
    if (typeof item === "string") {
      label = item.trim();
    } else if (item && typeof item === "object") {
      id = String(item.id || "").trim();
      label = String(item.label || item.name || item.mode || id || "").trim();
      note = String(item.note || item.hint || item.text || "").trim();
    }
    if (!label || existing.has(label) || (id && existing.has(id))) continue;
    const hint = note || `${label}原创精编制作中`;
    if (!out.includes(hint)) out.push(hint);
  }
  return out;
}

function normalizePendingRefs(src, difficulties) {
  const list = Array.isArray(src.pendingModes) ? src.pendingModes : [];
  const existing = new Set(difficulties.flatMap((d) => [d.id, d.label]));
  const out = [];
  for (const item of list) {
    let id = "";
    let label = "";
    let note = "";
    if (typeof item === "string") {
      label = item.trim();
    } else if (item && typeof item === "object") {
      id = String(item.id || "").trim();
      label = String(item.label || item.name || item.mode || id || "").trim();
      note = String(item.note || item.hint || item.text || "").trim();
    }
    if (!label && !id) continue;
    if (existing.has(label) || (id && existing.has(id))) continue;
    out.push({ id: id || label, label: label || id, note: note || `${label || id}原创精编制作中` });
  }
  return out;
}

function normalizeCurated(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const difficulties = (Array.isArray(src.difficulties) ? src.difficulties : [])
    .map((d, i) => ({ id: String(d?.id || `d${i + 1}`), label: String(d?.label || d?.id || `难度${i + 1}`) }))
    .filter((d) => d.id);
  const bosses = (Array.isArray(src.bosses) ? src.bosses : []).map((b, bossIndex) => {
    const rawDiffs = b && b.difficulties && typeof b.difficulties === "object" ? b.difficulties : {};
    const diffs = {};
    for (const [diffId, diffRaw] of Object.entries(rawDiffs)) {
      const dd = diffRaw && typeof diffRaw === "object" ? diffRaw : {};
      diffs[diffId] = {
        overview: String(dd.overview || ""),
        announcement: toList(dd.announcement),
        checklist: toList(dd.checklist),
        phases: (Array.isArray(dd.phases) ? dd.phases : []).map((phase, pi) => {
          const p = phase && typeof phase === "object" ? phase : {};
          return {
            title: String(p.title || `阶段${CN_NUM[pi + 1] || pi + 1}`),
            intro: String(p.intro || ""),
            mechanics: (Array.isArray(p.mechanics) ? p.mechanics : []).map((mechanic) => {
              const m = mechanic && typeof mechanic === "object" ? mechanic : {};
              return {
                name: String(m.name || ""),
                oneLiner: String(m.oneLiner || ""),
                howto: toList(m.howto),
                watch: toList(m.watch).join(" "),
                thresholds: toList(m.thresholds),
                diagram: normalizeDiagram(m.diagram),
              };
            }),
          };
        }),
      };
    }
    return {
      id: String(b?.id || `boss-${bossIndex + 1}`),
      name: String(b?.name || `首领${bossIndex + 1}`),
      aliases: toList(b?.aliases),
      oneLiner: String(b?.oneLiner || ""),
      intro: String(b?.intro || ""),
      difficultyNotes: toList(b?.difficultyNotes),
      difficulties: diffs,
    };
  });
  const pendingModeRefs = normalizePendingRefs(src, difficulties);
  return {
    schema: String(src.schema || ""),
    atlasId: String(src.atlasId || ""),
    name: String(src.name || ""),
    typeLabel: String(src.typeLabel || ""),
    era: String(src.era || ""),
    dataset: String(src.dataset || "std"),
    difficulties,
    pendingModes: normalizePendingModes(src, difficulties),
    pendingModeRefs,
    bosses,
  };
}

/* ------------------------------ 本机收藏与足迹 ------------------------------ */

function readStoredList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredList(key, list) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* 存储被禁用或配额已满：当前会话内仍照常收藏与记录。 */
  }
}

function loadStoredAtlasPrefs() {
  const favorites = readStoredList(ATLAS_FAV_KEY).filter((id) => typeof id === "string");
  state.favorites = new Set(favorites);
  const recent = readStoredList(ATLAS_RECENT_KEY)
    .map((item) => (typeof item === "string" ? { id: item, ts: 0 } : item))
    .filter((item) => item && typeof item.id === "string")
    .slice(0, ATLAS_RECENT_MAX);
  state.recent = recent;
}

function saveFavorites() {
  writeStoredList(ATLAS_FAV_KEY, [...state.favorites]);
}

function saveRecent() {
  writeStoredList(ATLAS_RECENT_KEY, state.recent);
}

function recordRecent(id) {
  if (!state.atlas.byId.has(id)) return;
  state.recent = [{ id, ts: Date.now() }, ...state.recent.filter((item) => item.id !== id)].slice(0, ATLAS_RECENT_MAX);
  saveRecent();
}

function clearRecent() {
  state.recent = [];
  saveRecent();
  const rail = document.querySelector(".atlas-recent");
  if (rail) rail.remove();
  showToast("已清除最近浏览");
}

function toggleFavorite(id) {
  if (!state.atlas.byId.has(id) || !state.atlas.loaded) return;
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  saveFavorites();
  updateFavUiFor(id);
  updateFavCount();
  const f = state.atlas.filter;
  if (state.atlas.collectionOnly || f.fav) {
    const filters = document.getElementById("atlas-filters");
    if (filters) filters.innerHTML = atlasFiltersHtml();
    const results = document.getElementById("atlas-results");
    if (results) {
      results.innerHTML = atlasResultsHtml();
      document.getElementById("atlas-list-title")?.focus?.({ preventScroll: true });
    }
  }
}

function updateFavUiFor(id) {
  const on = state.favorites.has(id);
  const dungeon = state.atlas.byId.get(id);
  document.querySelectorAll(`[data-fav-id="${cssEscape(id)}"]`).forEach((button) => {
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", String(on));
    const label = on ? `取消收藏 ${dungeon ? dungeon.name : ""}`.trim() : `收藏 ${dungeon ? dungeon.name : ""}`.trim();
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    const text = button.querySelector(".fav-btn__label");
    if (text) text.textContent = on ? "已收藏" : "收藏";
  });
}

function cssEscape(value) {
  if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(String(value));
  return String(value).replace(/["\\]/g, "\\$&");
}

function updateFavCount() {
  const count = state.favorites.size;
  document.querySelectorAll("[data-fav-count]").forEach((el) => {
    el.textContent = String(count);
    el.hidden = count === 0;
  });
  const link = document.querySelector('.main-nav a[data-nav="favorites"]');
  if (link) link.setAttribute("aria-label", count > 0 ? `收藏，已收藏 ${count} 个副本` : "收藏");
}

function favButtonHtml(dungeon, withText = false) {
  const on = state.favorites.has(dungeon.id);
  const label = on ? `取消收藏 ${dungeon.name}` : `收藏 ${dungeon.name}`;
  return `<button class="fav-btn${on ? " is-on" : ""}${withText ? " fav-btn--text" : ""}" type="button" data-fav-id="${esc(dungeon.id)}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}">${icon("star", withText ? 17 : 18)}${withText ? `<span class="fav-btn__label">${on ? "已收藏" : "收藏"}</span>` : ""}</button>`;
}

function markText(text, terms) {
  const value = String(text ?? "");
  if (!terms || !terms.length) return esc(value);
  const pattern = new RegExp(`(${terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return value
    .split(pattern)
    .map((part, index) => (index % 2 ? `<mark>${esc(part)}</mark>` : esc(part)))
    .join("");
}

/* ------------------------------------------------------------------ *
 * 图鉴检索、筛选、排序
 * ------------------------------------------------------------------ */

function compareRecommend(a, b) {
  const la = isCuratedDungeon(a) ? 1 : 0;
  const lb = isCuratedDungeon(b) ? 1 : 0;
  return lb - la || a.index - b.index;
}

function atlasEraRank(dungeon) {
  const found = state.atlas.eras.find((era) => era.name === dungeon.era);
  return found ? found.order : 99;
}

function filterAtlasItems(filter) {
  const terms = String(filter.q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  return state.atlas.items.filter((item) => {
    if (state.atlas.collectionOnly && !state.favorites.has(item.id)) return false;
    if (filter.fav && !state.favorites.has(item.id)) return false;
    if (filter.type !== "all" && item.type !== filter.type) return false;
    if (filter.era !== "all" && item.era !== filter.era) return false;
    if (terms.length && !terms.every((term) => item.searchText.includes(term))) return false;
    return true;
  });
}

function sortAtlasItems(items, sort) {
  const list = items.slice();
  if (sort === "name") {
    list.sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN") || compareRecommend(a, b));
  } else if (sort === "era") {
    const rank = (dungeon) => (dungeon.era === "特殊活动" ? -1 : atlasEraRank(dungeon));
    list.sort((a, b) => rank(b) - rank(a) || compareRecommend(a, b));
  } else {
    list.sort(compareRecommend);
  }
  return list;
}

function atlasFiltered() {
  return sortAtlasItems(filterAtlasItems(state.atlas.filter), state.atlas.filter.sort);
}

function atlasCountFor(dimension, value) {
  return filterAtlasItems({ ...state.atlas.filter, [dimension]: value }).length;
}

function atlasSortLabel(value) {
  return (ATLAS_SORT_OPTIONS.find((option) => option.value === value) || ATLAS_SORT_OPTIONS[0]).label;
}

function currentAtlasQueryTerms() {
  return String(state.atlas.filter.q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function hasAtlasActiveFilters() {
  const f = state.atlas.filter;
  return Boolean(f.q.trim()) || f.type !== "all" || f.era !== "all" || (f.fav && !state.atlas.collectionOnly);
}

function atlasViewFromRoute() {
  return currentRoute().view === "collection" ? "collection" : "atlas";
}

function syncAtlasUrl() {
  const route = currentRoute();
  if (route.view !== "atlas" && route.view !== "collection") return;
  const view = route.view;
  const f = state.atlas.filter;
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  if (f.type !== "all") params.set("type", f.type);
  if (f.era !== "all") params.set("era", f.era);
  if (view === "atlas" && f.fav) params.set("fav", "1");
  if (f.sort !== "recommend") params.set("sort", f.sort);
  const query = params.toString();
  const hash = view === "collection" ? `#/collection${query ? `?${query}` : ""}` : `#/${query ? `?${query}` : ""}`;
  if (location.hash !== hash) history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
}

function syncAtlasFilterFromRoute(route) {
  const params = route.query || new URLSearchParams();
  const type = ["team", "five", "special"].includes(params.get("type")) ? params.get("type") : "all";
  const rawEra = params.get("era") || "all";
  const era = rawEra === "all" || state.atlas.eras.some((item) => item.name === rawEra) ? rawEra : "all";
  const sort = ATLAS_SORT_OPTIONS.some((option) => option.value === params.get("sort")) ? params.get("sort") : "recommend";
  const isCollection = route.view === "collection";
  state.atlas.filter = {
    q: (params.get("q") || "").slice(0, 60),
    type,
    era,
    fav: isCollection ? true : params.get("fav") === "1",
    sort,
  };
  state.atlas.visible = ATLAS_PAGE_SIZE;
}

function updateAtlasSearchInputs(sourceId) {
  const f = state.atlas.filter;
  document.querySelectorAll("input[data-atlas-q]").forEach((input) => {
    if (sourceId && input.id === sourceId) return;
    if (input.value !== f.q) input.value = f.q;
  });
  document.querySelectorAll('[data-action="atlas-search-clear"]').forEach((button) => {
    if (button.closest(".atlas-search")) button.hidden = !f.q;
  });
}

function applyAtlasFilterChange(options = {}) {
  if (options.resetVisible !== false) state.atlas.visible = ATLAS_PAGE_SIZE;
  syncAtlasUrl();
  const filters = document.getElementById("atlas-filters");
  if (filters) filters.innerHTML = atlasFiltersHtml();
  const results = document.getElementById("atlas-results");
  if (results) results.innerHTML = atlasResultsHtml();
  updateAtlasSearchInputs(options.sourceId);
}

function clearAtlasFilters(keepSort = true) {
  const sort = state.atlas.filter.sort;
  state.atlas.filter = { q: "", type: "all", era: "all", fav: false, sort: keepSort ? sort : "recommend" };
  state.atlas.visible = ATLAS_PAGE_SIZE;
  applyAtlasFilterChange();
  document.getElementById("atlas-search")?.focus();
}

function applyQuickEntry(key) {
  if (key === "curated") {
    const shelf = document.getElementById("atlas-curated");
    shelf?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const f = state.atlas.filter;
  const fresh = { q: "", type: "all", era: "all", fav: false, sort: f.sort };
  if (["team", "five", "special"].includes(key)) fresh.type = key;
  state.atlas.filter = fresh;
  state.atlas.visible = ATLAS_PAGE_SIZE;
  syncAtlasUrl();
  renderAtlas(atlasViewFromRoute());
  requestAnimationFrame(() => {
    const list = document.getElementById("atlas-list");
    list?.scrollIntoView({ behavior: "smooth", block: "start" });
    list?.focus({ preventScroll: true });
  });
}

function chooseEraChapter(era) {
  state.atlas.filter = { q: "", type: "all", era, fav: false, sort: state.atlas.filter.sort };
  state.atlas.visible = ATLAS_PAGE_SIZE;
  syncAtlasUrl();
  renderAtlas(atlasViewFromRoute());
  requestAnimationFrame(() => {
    const list = document.getElementById("atlas-list");
    list?.scrollIntoView({ behavior: "smooth", block: "start" });
    list?.focus({ preventScroll: true });
  });
}

function loadMoreAtlas() {
  const total = atlasFiltered().length;
  const before = state.atlas.visible;
  state.atlas.visible = Math.min(total, state.atlas.visible + ATLAS_PAGE_SIZE);
  const results = document.getElementById("atlas-results");
  if (results) results.innerHTML = atlasResultsHtml();
  const button = document.querySelector('[data-action="atlas-more"]');
  if (button && state.atlas.visible > before) button.focus({ preventScroll: true });
  else document.getElementById("atlas-list")?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ *
 * 图鉴首页模板
 * ------------------------------------------------------------------ */

function atlasStatCard(label, value, unit, note) {
  return `<div class="atlas-stat" role="listitem"><dt class="atlas-stat__label">${esc(label)}</dt><dd class="atlas-stat__value"><span class="atlas-stat__num">${Number(value).toLocaleString("en-US")}</span><span class="atlas-stat__unit">${esc(unit)}</span></dd><dd class="atlas-stat__note">${esc(note)}</dd></div>`;
}

function atlasHeroHtml(stats) {
  const totals = stats.curatedTotals;
  const curatedLine = totals
    ? `其中 ${stats.curated} 本已有原创精编上线，共 ${totals.bosses} 位首领、${totals.modeBlocks} 个首领×难度块、${totals.mechanics} 个机制、${totals.diagrams} 张原创示意图`
    : `其中 ${stats.curated} 本已有原创精编上线，按已上线难度逐首领、逐技能配机制示意图`;
  const sectMeta = state.sects.loaded && state.sects.stats ? `${state.sects.stats.sects} 条门派 / 流派 · ${state.sects.stats.kungfus} 个心法` : "门派、流派与心法";
  return `<section class="atlas-hero portal-hero" aria-labelledby="atlas-title">
    <div class="wrap portal-hero__top">
      <div class="portal-hero__copy">
        <p class="atlas-eyebrow"><span class="atlas-eyebrow__line" aria-hidden="true"></span>剑网3 · 旗舰服 PVE 手册</p>
        <h1 class="atlas-title portal-title" id="atlas-title">PVE 手册<span class="atlas-title__seal" aria-hidden="true">册</span></h1>
        <p class="portal-lead">下本之前，先翻开这一本。</p>
        <p class="atlas-sub">副本目录、门派功能与开团方法收在一处。旗舰服 ${stats.total} 本副本按版本与类型翻阅；${curatedLine}，制作中的模式会单独标出。</p>
        <form class="atlas-hero__search portal-search" role="search" data-atlas-search-form>
          <label class="sr-only" for="atlas-hero-search">搜索副本名、别名、首领或版本；切到全站可搜门派与手册</label>
          <span class="atlas-search__icon" aria-hidden="true">${icon("search", 21)}</span>
          <input id="atlas-hero-search" class="atlas-search__input" type="search" data-atlas-q="hero" placeholder="搜副本、首领或版本…" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="atlas-results" value="" />
          <div class="portal-scope" role="group" aria-label="搜索范围">
            <button class="portal-scope__btn is-active" type="button" data-search-scope="local" aria-pressed="true">本板块</button>
            <button class="portal-scope__btn" type="button" data-search-scope="global" aria-pressed="false">全站</button>
          </div>
          <button class="atlas-search__submit" type="submit">检索图鉴</button>
        </form>
        <p class="portal-search__hint" id="portal-search-hint">本板块查副本名、别名、首领与版本；切到「全站」同时翻门派与开团手册。</p>
        <div class="portal-search-results" id="portal-search-results" hidden></div>
      </div>
      <div class="atlas-hero__art portal-hero__art">${atlasHeroArt()}</div>
    </div>
    <div class="wrap portal-entries-wrap">
      <div class="portal-entries" aria-label="三大入口">
        <a class="portal-entry portal-entry--atlas" href="#/atlas">
          <span class="portal-entry__no" aria-hidden="true">01</span>
          <span class="portal-entry__icon" aria-hidden="true">${icon("map", 22)}</span>
          <span class="portal-entry__body">
            <span class="portal-entry__meta">${stats.total} 条目录 · 10 卷山河</span>
            <strong class="portal-entry__title">副本图鉴</strong>
            <span class="portal-entry__desc">从十卷山河里找到要打的本，逐首领、逐机制读懂每一招。</span>
          </span>
          <span class="portal-entry__go" aria-hidden="true">${icon("arrow", 18)}</span>
        </a>
        <a class="portal-entry portal-entry--curated" href="#/?scroll=curated">
          <span class="portal-entry__no" aria-hidden="true">02</span>
          <span class="portal-entry__icon" aria-hidden="true">${icon("spark", 22)}</span>
          <span class="portal-entry__body">
            <span class="portal-entry__meta">${stats.curated} 本原创精编${totals ? ` · ${totals.mechanics} 个机制` : ""}</span>
            <strong class="portal-entry__title">原创精编</strong>
            <span class="portal-entry__desc">按已上线难度逐档精编，配原创示意图与团长速查公告。</span>
          </span>
          <span class="portal-entry__go" aria-hidden="true">${icon("arrow", 18)}</span>
        </a>
        <a class="portal-entry portal-entry--sects" href="#/sects">
          <span class="portal-entry__no" aria-hidden="true">03</span>
          <span class="portal-entry__icon" aria-hidden="true">${icon("badge", 22)}</span>
          <span class="portal-entry__body">
            <span class="portal-entry__meta">${esc(sectMeta)}</span>
            <strong class="portal-entry__title">门派图鉴</strong>
            <span class="portal-entry__desc">按职责、远近战与开团功能筛心法，一眼找到谁能驱散、打断、群减。</span>
          </span>
          <span class="portal-entry__go" aria-hidden="true">${icon("arrow", 18)}</span>
        </a>
      </div>
    </div>
    <div class="wrap">
      <dl class="atlas-stats atlas-stats--compact" aria-label="图鉴数据统计">
        ${atlasStatCard("旗舰副本", stats.total, "条", "旗舰服全副本目录")}
        ${atlasStatCard("团队秘境", stats.teams, "个", "10 / 25 人团队副本")}
        ${atlasStatCard("五人秘境", stats.fives, "个", "五人小队副本")}
        ${atlasStatCard("特殊活动", stats.specials, "个", "活动玩法与限时副本")}
        ${atlasStatCard("已上线原创精编", stats.curated, "本", totals ? `${totals.bosses} 位首领 · ${totals.mechanics} 个机制` : "按已上线难度配示意图")}
      </dl>
    </div>
  </section>`;
}

function atlasQuickHtml(stats) {
  const quick = [
    { key: "all", label: "全部副本", count: stats.total, unit: "条" },
    { key: "team", label: "团队秘境", count: stats.teams, unit: "个" },
    { key: "five", label: "五人秘境", count: stats.fives, unit: "个" },
    { key: "special", label: "特殊活动", count: stats.specials, unit: "个" },
    { key: "curated", label: "已上线原创精编", count: stats.curated, unit: "本" },
  ];
  return `<div class="atlas-quick atlas-quick--inline" aria-label="副本快捷入口">
    ${quick
      .map(
        (item) =>
          `<button class="atlas-quick__item${item.key === "curated" ? " atlas-quick__item--featured" : ""}" type="button" data-quick="${item.key}"><span class="atlas-quick__text"><strong>${esc(item.label)}</strong><small>${item.count} ${item.unit}</small></span>${item.key === "curated" ? icon("arrow", 16) : ""}</button>`,
      )
      .join("")}
  </div>`;
}

/* ------------------------------ 首页：按功能找心法 ------------------------------ */

function portalFunctionsHtml() {
  const ready = state.sects.loaded;
  return `<section class="portal-band portal-functions" aria-labelledby="portal-functions-title">
    <div class="wrap">
      <header class="atlas-sec-head">
        <div>
          <p class="kicker">团长速查</p>
          <h2 id="portal-functions-title">按功能找心法</h2>
        </div>
        <p class="atlas-sec-head__side">团里缺谁？点一个功能，直接筛出有这个心法的人。完整的职责与功能对照在「功能速查表」。</p>
      </header>
      <div class="portal-functions__grid">
        ${PORTAL_FUNCTION_KEYS.map((key) => {
          const meta = UTILITY_BY_KEY.get(key);
          const count = ready ? utilityKungfuCount(key) : null;
          return `<a class="function-card" href="#/sects?func=${key}">
            <span class="function-card__glyph" aria-hidden="true">${esc(meta.glyph)}</span>
            <span class="function-card__body">
              <strong>${esc(meta.label)}</strong>
              <small>${count == null ? "查看哪些心法" : `${count} 个心法`}</small>
            </span>
            ${icon("arrow", 16)}
          </a>`;
        }).join("")}
      </div>
      <p class="portal-band__more"><a class="portal-more-link" href="#/sects?view=matrix">打开门派功能速查表${icon("arrow", 15)}</a><span>行是门派与心法，列是驱散、打断、团队减伤、复活与战复。</span></p>
    </div>
  </section>`;
}

/* ------------------------------ 首页：开团手册精选 ------------------------------ */

function portalHandbookPicksHtml() {
  if (!state.handbook.loaded || !state.handbook.data.sections.length) return "";
  const sections = state.handbook.data.sections;
  const preferred = ["before-raid", "roster", "dispel", "mitigation"];
  const picks = [];
  for (const id of preferred) {
    const hit = sections.find((section) => section.id === id);
    if (hit) picks.push(hit);
  }
  for (const section of sections) {
    if (picks.length >= 4) break;
    if (!picks.includes(section)) picks.push(section);
  }
  return `<section class="portal-band portal-handbook" aria-labelledby="portal-handbook-title">
    <div class="wrap">
      <header class="atlas-sec-head">
        <div>
          <p class="kicker">开团手册 · 先翻这几页</p>
          <h2 id="portal-handbook-title">开团前，先把这几件事说清楚</h2>
        </div>
        <p class="atlas-sec-head__side">给团长和回归玩家的动作手册。每一条都写「现在该做什么」，看一章就能用。</p>
      </header>
      <p class="portal-handbook__cta"><a class="btn btn-ink" href="#/handbook">打开完整开团手册${icon("arrow", 16)}</a><span>从开团前准备到指挥口令，共 ${state.handbook.data.sections.length} 章 · ${state.handbook.data.quickStart.length} 件开团前的事 · 可按目录检索。</span></p>
      <div class="portal-picks">
        ${picks
          .map((section, index) => {
            const sectionIndex = sections.indexOf(section) + 1;
            return `<a class="portal-pick" href="#/handbook/${encodeURIComponent(section.id)}">
              <span class="portal-pick__no" aria-hidden="true">${pad2(sectionIndex)}</span>
              <span class="portal-pick__body">
                <strong>${esc(section.title)}</strong>
                <small>${esc(section.subtitle || "")}</small>
                <span class="portal-pick__intro">${esc(clampText(section.intro, 64))}</span>
              </span>
              <span class="portal-pick__go" aria-hidden="true">${icon("arrow", 16)}</span>
            </a>`;
          })
          .join("")}
      </div>
      <p class="portal-band__more"><a class="portal-more-link" href="#/handbook">读完整开团手册${icon("arrow", 15)}</a><span>${state.handbook.data.sections.length} 章 · ${state.handbook.data.quickStart.length} 件开团前的事 · 可按目录检索。</span></p>
    </div>
  </section>`;
}

/** 首页中段的编辑精选区：左「按功能找心法」，下「开团手册精选」。 */
function portalGuidesHtml() {
  return `${portalFunctionsHtml()}${portalHandbookPicksHtml()}`;
}

/* ------------------------------ 首页：全站搜索 ------------------------------ */

function portalDungeonHits(term, limit = 5) {
  const terms = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length || !state.atlas.loaded) return [];
  return state.atlas.items.filter((item) => terms.every((t) => item.searchText.includes(t))).slice(0, limit);
}

function portalSectHits(term, limit = 5) {
  const terms = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length || !state.sects.loaded) return [];
  const hits = [];
  for (const sect of state.sects.items) {
    const sectHit = terms.every((t) => sect.searchText.includes(t));
    const kungfus = sect.kungfus.filter((kf) => sectHit || terms.every((t) => kf.searchText.includes(t)));
    if (sectHit || kungfus.length) hits.push({ sect, kungfus: kungfus.length ? kungfus : sect.kungfus });
    if (hits.length >= limit) break;
  }
  return hits;
}

function portalHandbookHits(term, limit = 4) {
  if (!term.trim() || !state.handbook.loaded) return [];
  const terms = term.toLowerCase().split(/\s+/).filter(Boolean);
  return state.handbook.data.sections
    .filter((section) => terms.every((t) => handbookSectionText(section).includes(t)))
    .slice(0, limit)
    .map((section) => ({ section, snippet: handbookSectionSnippet(section, terms[0]) }));
}

function portalSearchResultsHtml(q) {
  const term = q.trim();
  if (!term) return "";
  const dungeons = portalDungeonHits(term);
  const sects = portalSectHits(term);
  const handbook = portalHandbookHits(term);
  if (!dungeons.length && !sects.length && !handbook.length) {
    return `<div class="portal-search-empty"><span aria-hidden="true">空</span><p>全站没有翻到与「${esc(term)}」相符的内容。换个短一点的词，或到对应板块里筛一筛。</p></div>`;
  }
  const group = (title, count, href, items) => `<div class="portal-result-group">
    <header><strong>${esc(title)}</strong><span>${count} 条</span>${href ? `<a href="${href}">查看全部${icon("arrow", 13)}</a>` : ""}</header>
    <ul>${items}</ul>
  </div>`;
  return [
    dungeons.length
      ? group(
          "副本图鉴",
          dungeons.length,
          `#/?q=${encodeURIComponent(term)}`,
          dungeons
            .map((item) => `<li><a href="#/dungeon/${encodeURIComponent(item.id)}"><span class="portal-result__kind">${esc(item.typeLabel)}</span><span><strong>${esc(item.name)}</strong><small>${esc(item.era)} · ${item.bosses.length} 位首领${item.curated ? " · 原创精编" : ""}</small></span></a></li>`)
            .join(""),
        )
      : "",
    sects.length
      ? group(
          "门派图鉴",
          sects.length,
          `#/sects?q=${encodeURIComponent(term)}`,
          sects
            .map(({ sect, kungfus }) => `<li><a href="#/sect/${encodeURIComponent(sect.id)}"><span class="portal-result__kind">${esc(sect.type)}</span><span><strong>${esc(sect.name)}</strong><small>${esc(kungfus.map((kf) => kf.name).slice(0, 3).join(" / "))}</small></span></a></li>`)
            .join(""),
        )
      : "",
    handbook.length
      ? group(
          "开团手册",
          handbook.length,
          "",
          handbook
            .map(({ section, snippet }) => `<li><a href="#/handbook/${encodeURIComponent(section.id)}"><span class="portal-result__kind">章节</span><span><strong>${esc(section.title)}</strong><small>${esc(snippet)}</small></span></a></li>`)
            .join(""),
        )
      : "",
  ].join("");
}

function updatePortalSearchUi() {
  const globalOn = state.portal.searchScope === "global";
  document.querySelectorAll("[data-search-scope]").forEach((button) => {
    const on = button.getAttribute("data-search-scope") === state.portal.searchScope;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", String(on));
  });
  const hero = document.getElementById("atlas-hero-search");
  if (hero) {
    hero.placeholder = globalOn ? "搜副本、门派、心法或手册…" : "搜副本、首领或版本…";
    if (globalOn) hero.value = state.portal.globalQ;
  }
  const hint = document.getElementById("portal-search-hint");
  if (hint) hint.textContent = globalOn ? "全站搜索：同时翻副本图鉴、门派图鉴与开团手册。" : "本板块查副本名、别名、首领与版本；切到「全站」同时翻门派与开团手册。";
  const results = document.getElementById("portal-search-results");
  if (results) {
    if (globalOn && state.portal.globalQ.trim()) {
      results.innerHTML = portalSearchResultsHtml(state.portal.globalQ);
      results.hidden = false;
    } else {
      results.innerHTML = "";
      results.hidden = true;
    }
  }
}

function setPortalSearchScope(scope) {
  state.portal.searchScope = scope === "global" ? "global" : "local";
  const hero = document.getElementById("atlas-hero-search");
  if (hero) hero.value = state.portal.searchScope === "global" ? state.portal.globalQ : state.atlas.filter.q;
  updatePortalSearchUi();
  hero?.focus({ preventScroll: true });
}

function handlePortalGlobalInput(input) {
  state.portal.globalQ = input.value;
  updatePortalSearchUi();
}

function curatedShelfItems() {
  return state.atlas.items.filter((item) => item.curated);
}

function curatedShelfMatches(item, shelf) {
  if (shelf.type !== "all" && item.type !== shelf.type) return false;
  if (shelf.era !== "all" && item.era !== shelf.era) return false;
  return true;
}

function curatedShelfCountFor(dimension, value) {
  const probe = { ...state.atlas.shelf, [dimension]: value };
  return curatedShelfItems().filter((item) => curatedShelfMatches(item, probe)).length;
}

function curatedShelfList() {
  const shelf = state.atlas.shelf;
  const typeRank = { team: 0, five: 1, special: 2 };
  const list = curatedShelfItems().filter((item) => curatedShelfMatches(item, shelf));
  const byIndex = (a, b) => a.index - b.index;
  if (shelf.sort === "name") {
    list.sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN") || byIndex(a, b));
  } else if (shelf.sort === "type") {
    list.sort((a, b) => (typeRank[a.type] ?? 9) - (typeRank[b.type] ?? 9) || byIndex(a, b));
  } else if (shelf.sort === "order") {
    list.sort(byIndex);
  } else {
    list.sort((a, b) => atlasEraRank(b) - atlasEraRank(a) || byIndex(a, b));
  }
  return list;
}

function curatedShelfListHtml() {
  const list = curatedShelfList();
  if (!list.length) {
    return `<li class="curated-shelf__empty">这个版本与类型的组合还没有已上线的原创精编，换个条件再翻翻。</li>`;
  }
  return list
    .map(
      (dungeon, index) => `<li class="curated-book${index === 0 ? " curated-book--lead" : ""}">
          <a class="curated-book__link" href="#/guide/${encodeURIComponent(dungeon.id)}">
            <span class="curated-book__cover">${coverArt(dungeon)}<span class="curated-book__ribbon">${icon("spark", 13)}原创精编</span></span>
            <span class="curated-book__body">
              <span class="curated-book__kicker">${esc(dungeon.era)} · ${esc(dungeon.typeLabel)}</span>
              <strong class="curated-book__name">${esc(dungeon.name)}</strong>
              <span class="curated-book__meta">${dungeon.bosses.length} 位首领 · ${dungeon.curatedModes.length} 档 · ${esc(curatedScope(dungeon).text || dungeon.modeLabels.join(" / "))}</span>
              <span class="curated-book__cta">阅读原创精编${icon("arrow", 15)}</span>
            </span>
          </a>
        </li>`,
    )
    .join("");
}

function curatedShelfControlsHtml() {
  const shelf = state.atlas.shelf;
  const allCurated = curatedShelfItems();
  const typeOptions = [
    ["all", "全部"],
    ["team", "团队秘境"],
    ["five", "五人秘境"],
    ["special", "特殊活动"],
  ].filter(([value]) => value === "all" || allCurated.some((item) => item.type === value));
  const eraOptions = state.atlas.eras.filter((era) => allCurated.some((item) => item.era === era.name));
  const chip = (attr, value, label, active, count) =>
    `<button class="curated-chip" type="button" data-${attr}="${esc(value)}" aria-pressed="${active}">${esc(label)}<i>${count}</i></button>`;
  return `<div class="curated-shelfbar__row" role="group" aria-label="精编类型"><span class="curated-shelfbar__label">类型</span><div class="curated-chips">${typeOptions
    .map(([value, label]) => chip("shelf-type", value, label, shelf.type === value, curatedShelfCountFor("type", value)))
    .join("")}</div></div>
    <div class="curated-shelfbar__row" role="group" aria-label="精编版本"><span class="curated-shelfbar__label">版本</span><div class="curated-chips">${chip("shelf-era", "all", "全部", shelf.era === "all", curatedShelfCountFor("era", "all"))}${eraOptions
      .map((era) => chip("shelf-era", era.name, era.name, shelf.era === era.name, curatedShelfCountFor("era", era.name)))
      .join("")}</div></div>
    <label class="curated-shelfbar__sort" for="atlas-shelf-sort"><span>排序</span><select id="atlas-shelf-sort">${SHELF_SORT_OPTIONS.map((option) => `<option value="${option.value}"${option.value === shelf.sort ? " selected" : ""}>${esc(option.label)}</option>`).join("")}</select></label>
    <p class="curated-shelfbar__count" id="atlas-curated-count" role="status">显示 <strong>${curatedShelfList().length}</strong> / ${allCurated.length} 本</p>`;
}

function curatedTotalsHtml(stats) {
  const totals = stats.curatedTotals;
  if (!totals) return "";
  const rows = [
    ["已上线精编", totals.books, "本"],
    ["首领", totals.bosses, "位"],
    ["首领×难度块", totals.modeBlocks, "块"],
    ["已上线难度", totals.difficulties, "档"],
    ["机制实例", totals.mechanics, "个"],
    ["原创示意图", totals.diagrams, "张"],
    ["团长速查公告", totals.announcements, "条"],
  ];
  if (totals.pending > 0) rows.push(["制作中模式", totals.pending, "档"]);
  return `<dl class="curated-totals" aria-label="原创精编数据统计">${rows
    .map(
      ([label, value, unit]) =>
        `<div><dt>${esc(label)}</dt><dd><span>${Number(value).toLocaleString("en-US")}</span><small>${esc(unit)}</small></dd></div>`,
    )
    .join("")}</dl>`;
}

function refreshCuratedShelf(focusSelector = "") {
  const bar = document.getElementById("atlas-shelfbar");
  if (bar) bar.innerHTML = curatedShelfControlsHtml();
  const grid = document.getElementById("atlas-curated-grid");
  if (grid) grid.innerHTML = curatedShelfListHtml();
  if (focusSelector) requestAnimationFrame(() => document.querySelector(focusSelector)?.focus({ preventScroll: true }));
}

function curatedShelfHtml(stats) {
  const curated = curatedShelfItems();
  if (!curated.length) return "";
  return `<section class="atlas-feature atlas-feature--curated" id="atlas-curated" aria-labelledby="atlas-feature-title">
    <div class="wrap">
      <header class="atlas-sec-head">
        <div>
          <p class="kicker">原创精编 · 按已上线难度</p>
          <h2 id="atlas-feature-title">${stats.curated} 本原创精编，翻开就能开团</h2>
        </div>
        <p class="atlas-sec-head__side">已上线难度逐首领、逐阶段、逐技能写到「怎么做、注意什么」，每个机制配一张原创示意图；还没上线的模式单独标「制作中」，不拿别的难度顶替。</p>
      </header>
      ${curatedTotalsHtml(stats)}
      <div class="curated-shelfbar" id="atlas-shelfbar" aria-label="原创精编书架筛选与排序">${curatedShelfControlsHtml()}</div>
      <ol class="curated-shelf" id="atlas-curated-grid">${curatedShelfListHtml()}</ol>
    </div>
  </section>`;
}

function atlasShelfHtml() {
  const eras = state.atlas.eras.filter((era) => era.count > 0);
  if (!eras.length) return "";
  const maxCount = Math.max(...eras.map((era) => era.count), 1);
  const volumeCount = eras.length;
  return `<section class="atlas-shelf" aria-labelledby="atlas-shelf-title">
    <div class="wrap">
      <header class="atlas-sec-head">
        <div>
          <p class="kicker">按章节翻</p>
          <h2 id="atlas-shelf-title">${CN_NUM[volumeCount] || volumeCount}卷山河，各成章节</h2>
        </div>
        <p class="atlas-sec-head__side">从风起稻香一路翻到苍生铸世，点一章就下翻到那一卷的副本。</p>
      </header>
      <div class="atlas-chapters">
        ${eras
          .map((era, i) => {
            const theme = themeForEra(era.name);
            const active = state.atlas.filter.era === era.name;
            return `<button class="chapter-card${active ? " is-active" : ""}" type="button" data-filter-era="${esc(era.name)}" aria-pressed="${active}" style="--chapter-accent:${theme.accent};--chapter-ink:${theme.deep};--chapter-glow:${theme.glow}">
              <span class="chapter-card__top"><span class="chapter-card__no">卷${CN_NUM[i + 1] || i + 1}</span><span class="chapter-card__glyph" aria-hidden="true">${esc(ERA_GLYPH[era.name] || "卷")}</span></span>
              <strong class="chapter-card__name">${esc(era.name)}</strong>
              <span class="chapter-card__meta">${era.level != null ? `${era.level} 级 · ` : ""}${era.count} 条</span>
              <span class="chapter-card__bar" aria-hidden="true"><i style="width:${Math.round((era.count / maxCount) * 100)}%"></i></span>
              <span class="chapter-card__sub">${[era.team ? `团队 ${era.team}` : "", era.five ? `五人 ${era.five}` : "", era.special ? `特殊 ${era.special}` : ""].filter(Boolean).join(" · ")}</span>
            </button>`;
          })
          .join("")}
      </div>
    </div>
  </section>`;
}

function recentRailHtml() {
  const items = state.recent.map((record) => state.atlas.byId.get(record.id)).filter(Boolean);
  if (!items.length) return "";
  return `<section class="atlas-recent" aria-labelledby="recent-title">
    <div class="wrap">
      <header class="atlas-sec-head atlas-sec-head--row">
        <div>
          <p class="kicker">书签</p>
          <h2 id="recent-title">最近翻阅</h2>
        </div>
        <button class="atlas-text-btn" type="button" data-action="clear-recent">${icon("trash", 15)}清除最近浏览</button>
      </header>
      <ol class="recent-list">
        ${items
          .map((item) => {
            const theme = themeForEra(item.era);
            return `<li><a class="recent-chip" href="#/dungeon/${encodeURIComponent(item.id)}"><span class="recent-chip__seal" style="--chip-accent:${theme.accent}" aria-hidden="true">${esc(sealTextFor(item.name))}</span><span class="recent-chip__body"><strong>${esc(item.name)}</strong><small>${esc(item.datasetLabel)} · ${esc(item.era)}</small></span></a></li>`;
          })
          .join("")}
      </ol>
    </div>
  </section>`;
}

function filterChipHtml(kind, value, label, active, count) {
  return `<button class="filter-chip${active ? " is-active" : ""}${count === 0 && !active ? " is-empty" : ""}" type="button" data-filter-${kind}="${esc(value)}" aria-pressed="${active}">${esc(label)}<span class="filter-chip__n">${count}</span></button>`;
}

function atlasFiltersHtml() {
  const f = state.atlas.filter;
  const collectionOnly = state.atlas.collectionOnly;
  const typeRow = [["all", "全部"], ["team", "团队秘境"], ["five", "五人秘境"], ["special", "特殊活动"]]
    .map(([value, label]) => filterChipHtml("type", value, label, f.type === value, atlasCountFor("type", value)))
    .join("");
  const eraChips = [`<button class="filter-chip${f.era === "all" ? " is-active" : ""}" type="button" data-filter-era="all" aria-pressed="${f.era === "all"}">全部<span class="filter-chip__n">${atlasCountFor("era", "all")}</span></button>`]
    .concat(
      state.atlas.eras.map(
        (era) =>
          `<button class="filter-chip${f.era === era.name ? " is-active" : ""}" type="button" data-filter-era="${esc(era.name)}" aria-pressed="${f.era === era.name}">${esc(era.name)}<span class="filter-chip__n">${atlasCountFor("era", era.name)}</span></button>`,
      ),
    )
    .join("");
  const favChip = collectionOnly
    ? ""
    : `<div class="filter-row filter-row--fav"><span class="filter-row__label">书签</span><div class="filter-chips"><button class="filter-chip filter-chip--fav${f.fav ? " is-active" : ""}" type="button" data-filter-fav aria-pressed="${f.fav}">${icon("star", 14)}仅看我的收藏<span class="filter-chip__n">${state.favorites.size}</span></button></div></div>`;

  const active = [];
  if (f.q.trim()) active.push({ key: "q", label: `关键词：${f.q.trim()}` });
  if (f.type !== "all") active.push({ key: "type", label: `类型：${ATLAS_TYPE_LABEL[f.type]}` });
  if (f.era !== "all") active.push({ key: "era", label: `版本：${f.era}` });
  if (f.fav && !collectionOnly) active.push({ key: "fav", label: "仅看我的收藏" });

  const activeHtml = active.length
    ? `<div class="atlas-active" aria-label="已选条件"><span class="atlas-active__label">已选条件</span>${active
        .map((item) => `<button class="atlas-active__chip" type="button" data-remove-filter="${item.key}" aria-label="移除条件：${esc(item.label)}">${esc(item.label)}${icon("close", 12)}</button>`)
        .join("")}<button class="atlas-active__clear" type="button" data-action="atlas-clear">清除全部</button></div>`
    : `<div class="atlas-active atlas-active--none"><span class="atlas-active__hint">${collectionOnly ? "以下筛选只在收藏夹内生效" : "还可以按类型或版本章节继续缩小范围"}</span></div>`;

  return `<div class="filter-rows">
      <div class="filter-row" role="group" aria-label="副本类型"><span class="filter-row__label">类型</span><div class="filter-chips">${typeRow}</div></div>
      <div class="filter-row filter-row--era" role="group" aria-label="版本章节"><span class="filter-row__label">版本</span><div class="filter-chips">${eraChips}</div></div>
      ${favChip}
    </div>
    ${activeHtml}`;
}

function atlasCardHtml(dungeon, index) {
  const curated = dungeon.curated;
  const scope = curatedScope(dungeon);
  const terms = currentAtlasQueryTerms();
  const kickerParts = [dungeon.era, dungeon.level != null ? `${dungeon.level} 级` : null, dungeon.typeLabel].filter(Boolean);
  return `<article class="atlas-card${curated ? " atlas-card--featured" : ""}" data-card-id="${esc(dungeon.id)}" style="--i:${Math.min(index, 11)}">
    <div class="atlas-card__cover">
      ${coverArt(dungeon)}
      <span class="atlas-card__dataset">${esc(dungeon.datasetLabel)}</span>
      ${curated ? `<span class="atlas-card__curated">${icon("spark", 13)}原创精编</span>` : `<span class="atlas-card__progress">精编进行中</span>`}
    </div>
    <div class="atlas-card__body">
      <p class="atlas-card__kicker">${kickerParts.map((part) => `<span>${esc(part)}</span>`).join('<i aria-hidden="true">·</i>')}</p>
      <h3 class="atlas-card__title"><a class="atlas-card__link" href="#/dungeon/${encodeURIComponent(dungeon.id)}">${markText(dungeon.name, terms)}</a></h3>
      ${dungeon.aliases.length ? `<p class="atlas-card__alias">别名：${esc(dungeon.aliases.slice(0, 2).join(" / "))}${dungeon.aliases.length > 2 ? " 等" : ""}</p>` : ""}
      <p class="atlas-card__line">${dungeon.bosses.length ? `${dungeon.bosses.length} 位首领` : "目录条目"}${dungeon.modeLabels.length ? ` · ${esc(dungeon.modeLabels.slice(0, 3).join(" / "))}` : ""}</p>
      <p class="atlas-card__summary">${esc(derivedAtlasSummary(dungeon))}</p>
      <div class="atlas-card__foot">
        <span class="atlas-card__guides${curated && scope.pendingLabels.length ? " has-pending" : ""}">${curated ? esc(scope.text || "原创精编") : "目录已收录 · 精编进行中"}</span>
        ${favButtonHtml(dungeon)}
      </div>
      ${curated ? `<a class="atlas-card__cta" href="#/guide/${encodeURIComponent(dungeon.id)}">阅读原创精编${icon("arrow", 15)}</a>` : ""}
    </div>
  </article>`;
}

function atlasEmptyHtml() {
  const f = state.atlas.filter;
  if (state.atlas.collectionOnly) {
    return `<div class="atlas-empty"><span class="atlas-empty__seal" aria-hidden="true">藏</span><h3>收藏夹还是空的</h3><p>在副本卡片或详情页点一下星标，想读的副本就会收在这里。</p><div class="atlas-empty__actions"><a class="btn btn-ink" href="#/">去图鉴翻翻${icon("arrow", 16)}</a></div></div>`;
  }
  if (f.fav) {
    return `<div class="atlas-empty"><span class="atlas-empty__seal" aria-hidden="true">藏</span><h3>收藏里还没有符合条件的副本</h3><p>先取消「仅看我的收藏」，或者到图鉴里收几本想去的副本。</p><div class="atlas-empty__actions"><button class="btn btn-ghost" type="button" data-remove-filter="fav">取消仅看收藏</button><button class="btn btn-ink" type="button" data-action="atlas-clear">清除全部条件</button></div></div>`;
  }
  if (f.q.trim()) {
    return `<div class="atlas-empty"><span class="atlas-empty__seal" aria-hidden="true">空</span><h3>没有翻到与「${esc(f.q.trim())}」相符的副本</h3><p>换个短一点的词试试，或者去掉某一个筛选条件再翻翻。</p><div class="atlas-empty__actions"><button class="btn btn-ink" type="button" data-action="atlas-clear">清除全部条件</button>${f.type !== "all" || f.era !== "all" ? `<button class="btn btn-ghost" type="button" data-action="atlas-clear-q">只保留关键词</button>` : ""}</div></div>`;
  }
  return `<div class="atlas-empty"><span class="atlas-empty__seal" aria-hidden="true">空</span><h3>这一卷还没有符合条件的副本</h3><p>放宽一项筛选条件，或者回到全部 ${state.atlas.stats.total} 本旗舰副本重新翻起。</p><div class="atlas-empty__actions"><button class="btn btn-ink" type="button" data-action="atlas-clear">清除全部条件</button></div></div>`;
}

function atlasResultsHtml() {
  const filtered = atlasFiltered();
  const total = filtered.length;
  const f = state.atlas.filter;
  if (!total) return atlasEmptyHtml();
  const shown = filtered.slice(0, state.atlas.visible);
  const remaining = total - shown.length;
  return `<div class="atlas-results-head">
      <p class="atlas-result-count" role="status">共 <strong>${total}</strong> 条${state.atlas.collectionOnly ? "收藏" : "副本"}<span>已展示 ${shown.length} 条</span></p>
      <p class="atlas-result-sort">当前排序：${esc(atlasSortLabel(f.sort))}</p>
    </div>
    <div class="atlas-grid">${shown.map((dungeon, index) => atlasCardHtml(dungeon, index)).join("")}</div>
    ${
      remaining > 0
        ? `<div class="atlas-more"><button class="btn btn-ghost atlas-more__btn" type="button" data-action="atlas-more">再翻 ${Math.min(ATLAS_PAGE_SIZE, remaining)} 条${icon("chevronRight", 16)}</button><p>已展示 ${shown.length} / ${total} 条，还剩 ${remaining} 条</p></div>`
        : `<p class="atlas-endnote" role="status">已翻到这一卷的末尾 · 共 ${total} 条</p>`
    }`;
}

function atlasListHtml(view) {
  const f = state.atlas.filter;
  const isCollection = view === "collection";
  return `<section class="atlas-list" id="atlas-list" aria-labelledby="atlas-list-title" tabindex="-1">
    <div class="wrap">
      <header class="atlas-list__head">
        <div>
          <p class="kicker">${isCollection ? "我的收藏" : "翻阅全部"}</p>
          <h2 id="atlas-list-title" tabindex="-1">${isCollection ? "收藏夹里的副本" : "副本一览"}</h2>
        </div>
        <p class="atlas-list__hint">按版本与类型筛选；点卡片看副本档案，点星标收进收藏。原创精编从「阅读原创精编」直接进。</p>
      </header>
      ${state.atlas.stats ? atlasQuickHtml(state.atlas.stats) : ""}
      <div class="atlas-tools">
        <div class="atlas-tools__top">
          <div class="atlas-search atlas-search--list">
            <label class="sr-only" for="atlas-search">搜索副本名、别名、首领或版本</label>
            <span class="atlas-search__icon" aria-hidden="true">${icon("search", 19)}</span>
            <input id="atlas-search" class="atlas-search__input" type="search" data-atlas-q="list" placeholder="搜副本名、别名、首领或版本…" value="${esc(f.q)}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="atlas-results" />
            <button class="atlas-search__clear" type="button" data-action="atlas-search-clear" aria-label="清空搜索" ${f.q ? "" : "hidden"}>${icon("close", 16)}</button>
          </div>
          <label class="atlas-sort" for="atlas-sort"><span>排序</span><select id="atlas-sort">${ATLAS_SORT_OPTIONS.map((option) => `<option value="${option.value}"${option.value === f.sort ? " selected" : ""}>${esc(option.label)}</option>`).join("")}</select></label>
        </div>
        <div id="atlas-filters">${atlasFiltersHtml()}</div>
      </div>
      <div id="atlas-results">${atlasResultsHtml()}</div>
    </div>
  </section>`;
}

function collectionHeadHtml() {
  return `<section class="atlas-collection-head">
    <div class="wrap">
      <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">副本图鉴</a><span aria-hidden="true">/</span><span aria-current="page">我的收藏</span></nav>
      <p class="kicker">藏于本机 · 随读随收</p>
      <h1 class="atlas-collection-title">我的收藏</h1>
      <p class="atlas-collection-sub">当前收藏 <strong>${state.favorites.size}</strong> 个副本。把想去的副本先收进书签，下次开团不迷路；收藏只保存在这台设备的浏览器里。</p>
    </div>
  </section>`;
}

function collectionSectFavoritesHtml() {
  const items = [...state.sectFavorites].map((id) => state.sects.byId.get(id)).filter(Boolean);
  return `<section class="collection-sects" id="collection-sects" aria-labelledby="collection-sects-title">
    <div class="wrap">
      <header class="atlas-sec-head">
        <div>
          <p class="kicker">本机书签</p>
          <h2 id="collection-sects-title">收藏的门派</h2>
        </div>
        <p class="atlas-sec-head__side">门派收藏记在这台设备的浏览器里，下次打开还在。</p>
      </header>
      ${
        items.length
          ? `<ol class="collection-sects__list">${items
              .map(
                (sect) => `<li><a class="recent-sect" href="#/sect/${encodeURIComponent(sect.id)}"><span class="recent-sect__badge">${sectBadge(sect, { size: 44 })}</span><span class="recent-sect__text"><strong>${esc(sect.name)}</strong><small>${esc(sect.type)} · ${esc(sect.kungfus.map((kf) => kf.name).join(" / "))}</small></span></a>${sectFavButtonHtml(sect)}</li>`,
              )
              .join("")}</ol>`
          : `<p class="collection-sects__empty">还没有收藏门派。到 <a href="#/sects">门派图鉴</a> 点一下星标，常翻的心法就会留在这里。</p>`
      }
    </div>
  </section>`;
}

function renderAtlas(view) {
  const main = document.getElementById("main");
  state.atlas.collectionOnly = view === "collection";
  const stats = state.atlas.stats;
  if (!stats) return;
  if (view === "collection") {
    main.innerHTML = `<div class="atlas atlas--collection">${collectionHeadHtml()}${collectionSectFavoritesHtml()}${atlasListHtml("collection")}${recentRailHtml()}${sectsRecentHtml()}</div>`;
  } else {
    main.innerHTML = `<div class="atlas atlas--home">${atlasHeroHtml(stats)}${portalGuidesHtml()}${curatedShelfHtml(stats)}${atlasShelfHtml()}${recentRailHtml()}${atlasListHtml("atlas")}</div>`;
  }
  updateFavCount();
  updateAtlasSearchInputs();
  if (view !== "collection") updatePortalSearchUi();
}

function atlasSkeletonHtml(label = "正在翻开图鉴…") {
  const cards = Array.from({ length: 6 }, () => `<div class="atlas-skel-card" aria-hidden="true"><span class="atlas-skel-card__cover"></span><span class="atlas-skel-card__line"></span><span class="atlas-skel-card__line atlas-skel-card__line--short"></span></div>`).join("");
  return `<div class="atlas atlas--loading"><div class="wrap atlas-loading"><p class="atlas-loading__text" role="status">${esc(label)}</p><div class="atlas-skel-grid">${cards}</div></div></div>`;
}

function renderAtlasError() {
  document.title = "图鉴未能翻开 · 剑网三副本图鉴";
  document.getElementById("main").innerHTML = `<section class="error-state wrap">
    <span class="error-seal" aria-hidden="true">鉴</span>
    <h1>图鉴目录没能翻开</h1>
    <p>本地副本目录没有读出来。刷新页面再试一次；如果还不行，请确认本地服务正在运行，并检查 content/dungeons/index.json 是否存在。</p>
    <div class="error-actions"><button class="btn btn-ink" type="button" data-action="atlas-retry">重新加载图鉴</button></div>
  </section>`;
}

function renderDungeonMissing() {
  document.title = "没有找到这部副本 · 剑网三副本图鉴";
  document.getElementById("main").innerHTML = `<section class="error-state wrap">
    <span class="error-seal" aria-hidden="true">鉴</span>
    <h1>没有找到这部副本</h1>
    <p>链接可能写错了，或者这部副本不在旗舰服目录里。回图鉴重新翻一页吧。</p>
    <div class="error-actions"><a class="btn btn-ink" href="#/">回到副本图鉴</a></div>
  </section>`;
}

async function loadAtlasData() {
  state.atlas.loading = true;
  state.atlas.error = false;
  try {
    const response = await fetch(DUNGEONS_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`atlas ${response.status}`);
    const normalized = normalizeAtlas(await response.json());
    if (!normalized.items.length) throw new Error("atlas empty");
    await Promise.all([hydrateAtlasScope(normalized), hydrateCuratedTotals(normalized)]);
    state.atlas.items = normalized.items;
    state.atlas.byId = normalized.byId;
    state.atlas.eras = normalized.eras;
    state.atlas.stats = normalized.stats;
    state.atlas.loaded = true;
    state.atlas.error = false;
  } catch {
    state.atlas.loaded = false;
    state.atlas.error = true;
  } finally {
    state.atlas.loading = false;
  }
}

async function loadSectsData() {
  state.sects.loading = true;
  state.sects.error = false;
  try {
    const response = await fetch(SECTS_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`sects ${response.status}`);
    const normalized = normalizeSectsData(await response.json());
    if (!normalized.items.length) throw new Error("sects empty");
    state.sects.items = normalized.items;
    state.sects.byId = normalized.byId;
    state.sects.stats = normalized.stats;
    state.sects.loaded = true;
    state.sects.error = false;
  } catch {
    state.sects.loaded = false;
    state.sects.error = true;
  } finally {
    state.sects.loading = false;
  }
}

async function loadHandbookData() {
  state.handbook.loading = true;
  state.handbook.error = false;
  try {
    const response = await fetch(HANDBOOK_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`handbook ${response.status}`);
    const data = normalizeHandbook(await response.json());
    if (!data.sections.length) throw new Error("handbook empty");
    state.handbook.data = data;
    state.handbook.loaded = true;
    state.handbook.error = false;
  } catch {
    state.handbook.loaded = false;
    state.handbook.error = true;
  } finally {
    state.handbook.loading = false;
  }
}

/* 首页的机制 / 示意图 / 公告总量只从已上线的精编稿汇总，不在前端写死。 */
function summarizeCuratedDocs(docs) {
  const totals = {
    books: 0,
    bosses: 0,
    difficulties: 0,
    modeBlocks: 0,
    phases: 0,
    mechanics: 0,
    diagrams: 0,
    announcements: 0,
    checklists: 0,
    pending: 0,
  };
  for (const doc of docs) {
    if (!doc || doc.schema !== CURATED_SCHEMA) return null;
    totals.books += 1;
    totals.difficulties += Array.isArray(doc.difficulties) ? doc.difficulties.length : 0;
    totals.pending += Array.isArray(doc.pendingModes) ? doc.pendingModes.length : 0;
    for (const boss of Array.isArray(doc.bosses) ? doc.bosses : []) {
      totals.bosses += 1;
      const diffs = boss && boss.difficulties && typeof boss.difficulties === "object" ? boss.difficulties : {};
      for (const dd of Object.values(diffs)) {
        if (!dd || typeof dd !== "object") continue;
        totals.modeBlocks += 1;
        totals.announcements += Array.isArray(dd.announcement) ? dd.announcement.length : 0;
        totals.checklists += Array.isArray(dd.checklist) ? dd.checklist.length : 0;
        for (const phase of Array.isArray(dd.phases) ? dd.phases : []) {
          totals.phases += 1;
          for (const mechanic of Array.isArray(phase && phase.mechanics) ? phase.mechanics : []) {
            totals.mechanics += 1;
            if (mechanic && mechanic.diagram) totals.diagrams += 1;
          }
        }
      }
    }
  }
  return totals;
}

async function hydrateCuratedTotals(normalized) {
  const curatedItems = normalized.items.filter((item) => item.curated);
  if (!curatedItems.length) return;
  try {
    const docs = await Promise.all(
      curatedItems.map(async (item) => {
        const response = await fetch(new URL(`${encodeURIComponent(item.id)}.json`, CURATED_BASE), { cache: "no-cache" });
        if (!response.ok) throw new Error(`curated ${response.status}`);
        return response.json();
      }),
    );
    normalized.stats.curatedTotals = summarizeCuratedDocs(docs);
    /* 精编稿里的正式首领名/别名也能搜到对应副本：目录名与精编稿写法不一致时（如目录「血骨巢心」、精编「血蛊巢心」）两边都命中。 */
    docs.forEach((doc, index) => {
      const item = curatedItems[index];
      if (!doc || !item) return;
      const extra = [];
      for (const boss of Array.isArray(doc.bosses) ? doc.bosses : []) {
        if (!boss) continue;
        extra.push(boss.name, ...toList(boss.aliases), ...(typeof boss.atlasBoss === "string" ? [boss.atlasBoss] : []), ...toList(boss.atlasBosses));
      }
      const aliasesText = extra.map((value) => String(value || "").trim()).filter(Boolean).join(" ");
      if (aliasesText) item.searchText = `${item.searchText} ${aliasesText}`.toLowerCase();
    });
  } catch {
    /* 汇总读取失败时只省略总额，不影响图鉴与精编阅读页；搜索仍保留目录自带的名称/别名/首领。 */
    normalized.stats.curatedTotals = null;
  }
}

/* 目录条目若没带 curatedModes，就从同一份精编稿补出范围；条目自带字段优先。 */
async function hydrateAtlasScope(normalized) {
  const unresolved = normalized.items.filter((item) => item.curated && !item.scopeResolved);
  await Promise.all(
    unresolved.map(async (item) => {
      try {
        const response = await fetch(new URL(`${encodeURIComponent(item.id)}.json`, CURATED_BASE), { cache: "no-cache" });
        if (!response.ok) return;
        const doc = await response.json();
        if (!doc || doc.schema !== CURATED_SCHEMA) return;
        const diffs = (Array.isArray(doc.difficulties) ? doc.difficulties : [])
          .map((d) => ({ id: String(d?.id || ""), label: String(d?.label || d?.id || "") }))
          .filter((d) => d.id);
        if (!diffs.length) return;
        item.curatedModes = diffs.map((d) => ({ id: d.id, label: d.label || d.id, note: "" }));
        item.curatedPendingModes = normalizePendingRefs(doc, diffs);
        item.scopeResolved = true;
      } catch {
        /* 读不到就保持未解析，页面会按保守文案显示，不冒充范围完整。 */
      }
    }),
  );
}

/* ------------------------------------------------------------------ *
 * 副本档案页
 * ------------------------------------------------------------------ */

function dungeonIntroText(dungeon) {
  const base = derivedAtlasSummary(dungeon);
  if (!dungeon.curated) return `${base}原创精编稿还在整理，当前先开放副本目录、首领阵容与模式信息。`;
  const scope = curatedScope(dungeon);
  const onlineText = scope.onlineLabels.length ? scope.onlineLabels.join("、") : "已上线难度";
  const pendingText = scope.pendingLabels.length ? ` ${scope.pendingLabels.join("、")}还在制作中，不会拿别的难度顶替。` : "";
  return `${base}本站已上线原创精编图文攻略：${onlineText}已上线，按已上线难度逐首领、逐技能讲解，每个机制配一张原创示意图。${pendingText}`;
}

function dungeonTagsHtml(dungeon) {
  const tags = [
    `<span class="atlas-tag atlas-tag--dataset atlas-tag--${dungeon.dataset}">${esc(dungeon.datasetLabel)}</span>`,
    `<span class="atlas-tag atlas-tag--era">${esc(dungeon.era)}</span>`,
    `<span class="atlas-tag atlas-tag--type atlas-tag--${dungeon.type}">${esc(dungeon.typeLabel)}</span>`,
  ];
  if (dungeon.level != null) tags.push(`<span class="atlas-tag atlas-tag--level">${dungeon.level} 级</span>`);
  dungeon.players.forEach((players) => tags.push(`<span class="atlas-tag atlas-tag--players">${players} 人</span>`));
  dungeon.difficulties.forEach((difficulty) => tags.push(`<span class="atlas-tag atlas-tag--diff">${esc(difficulty)}</span>`));
  return tags.join("");
}

function dungeonActionsHtml(dungeon, curated) {
  return `<div class="dungeon-actions">
    ${curated ? `<a class="btn btn-ink" href="#/guide/${encodeURIComponent(dungeon.id)}">阅读原创精编${icon("arrow", 17)}</a>` : ""}
    ${favButtonHtml(dungeon, true)}
    <button class="btn btn-ghost" type="button" data-copy-share="${esc(dungeon.id)}">${icon("share", 16)}复制分享链接</button>
    <button class="btn btn-ghost" type="button" data-copy-name="${esc(dungeon.id)}">${icon("copy", 16)}复制副本名</button>
  </div>`;
}

function diffIdFromLabel(label) {
  const match = /^(\d+)\s*人(.+)$/.exec(String(label || ""));
  if (!match) return "";
  const first = match[2].trim().charAt(0);
  const suffix = { 普: "n", 英: "h", 挑: "c", 困: "c" }[first] || "";
  return `${match[1]}${suffix}`;
}

function curatedFeatureCardHtml(dungeon) {
  const scope = curatedScope(dungeon);
  const quickList = scope.online.map((mode) => [mode.label, mode.id]).filter(([label, key]) => label && key);
  const pendingList = scope.pending.filter((mode) => mode.label);
  const onlineText = scope.onlineLabels.length ? scope.onlineLabels.join("、") : "已上线难度";
  return `<section class="dungeon-feature-card" aria-labelledby="curated-feature-title">
    <span class="dungeon-feature-card__seal" aria-hidden="true">编</span>
    <div class="dungeon-feature-card__copy">
      <p class="kicker">原创精编攻略</p>
      <h2 id="curated-feature-title">《${esc(dungeon.name)}》原创精编图文攻略</h2>
      <p>${dungeon.bossCount} 位首领，已上线 ${esc(onlineText)}。已上线难度逐条写到每个技能：每个机制都说清叫什么、要做什么、别踩哪个坑，并配一张原创示意图；团长速查可整卡复制。${
        pendingList.length ? `${esc(scope.pendingLabels.join("、"))}还在制作中，暂时读不到这一档。` : ""
      }</p>
      <div class="dungeon-feature-card__actions"><a class="btn btn-ink" href="#/guide/${encodeURIComponent(dungeon.id)}">阅读原创精编${icon("arrow", 17)}</a></div>
      ${
        quickList.length || pendingList.length
          ? `<div class="dungeon-quickdiffs" role="group" aria-label="快速选择难度">
        <span class="dungeon-quickdiffs__label">直接选难度</span>
        ${quickList
          .map(
            ([label, key]) =>
              `<a class="dungeon-quickdiff" href="#/guide/${encodeURIComponent(dungeon.id)}?d=${encodeURIComponent(key)}"><span class="dungeon-quickdiff__badge">${esc(guideBadge(key))}</span>${esc(label)}${icon("arrow", 14)}</a>`,
          )
          .join("")}
        ${pendingList
          .map(
            (mode) =>
              `<span class="dungeon-quickdiff dungeon-quickdiff--pending" aria-disabled="true" title="${esc(mode.note || `${mode.label}原创精编制作中`)}"><span class="dungeon-quickdiff__badge">${esc(guideBadge(mode.id))}</span>${esc(mode.label)}<span class="dungeon-quickdiff__state">制作中</span></span>`,
          )
          .join("")}
      </div>`
          : ""
      }
    </div>
  </section>`;
}

function editorialNoteHtml() {
  return `<section class="editorial-note" aria-labelledby="editorial-title">
    <span class="editorial-note__seal" aria-hidden="true">编</span>
    <div>
      <h2 id="editorial-title">精编进行中</h2>
      <p>这部副本的原创精编稿还在整理，当前先收录副本目录、首领阵容与模式信息。等原创稿完成后，会在这里开放逐技能的图文攻略与机制示意图。</p>
    </div>
  </section>`;
}

function bossesSectionHtml(dungeon) {
  if (!dungeon.bosses.length) return "";
  return `<section class="dungeon-section" id="bosses" aria-labelledby="bosses-title">
    <header class="dungeon-section__head">
      <p class="kicker">首领阵容</p>
      <h2 id="bosses-title">${dungeon.bosses.length} 位首领</h2>
      <p>按目录顺序列出。开团前念一遍名字，分工的时候不容易叫错。</p>
    </header>
    <ol class="boss-lineup">
      ${dungeon.bosses
        .map((boss, index) => `<li class="boss-tile"><span class="boss-tile__no" aria-hidden="true">${pad2(index + 1)}</span><strong class="boss-tile__name">${esc(boss)}</strong></li>`)
        .join("")}
    </ol>
  </section>`;
}

function modesSectionHtml(dungeon) {
  if (!dungeon.modeLabels.length) return "";
  const scope = curatedScope(dungeon);
  const cards = dungeon.modeLabels
    .map((label) => {
      const matched = /^(\d+)\s*人(.+)$/.exec(label);
      const players = matched ? `${matched[1]} 人` : "目录模式";
      const difficulty = matched ? matched[2].trim() : label;
      return `<li class="mode-card"><span class="mode-card__players">${esc(players)}</span><strong class="mode-card__diff">${esc(difficulty)}</strong></li>`;
    })
    .join("");
  const typeNote =
    dungeon.type === "team"
      ? "团队秘境按人数与难度分档，进本前先确认团队规模和要打的档位。"
      : dungeon.type === "five"
        ? "五人秘境通常分普通与英雄两档，适合五人小队日常练习。"
        : "特殊活动的玩法与开放时间以游戏内为准，这里只做目录索引。";
  return `<section class="dungeon-section" id="modes" aria-labelledby="modes-title">
    <header class="dungeon-section__head">
      <p class="kicker">模式与难度</p>
      <h2 id="modes-title">怎么进，打哪一档</h2>
    </header>
    <ul class="mode-grid">${cards}</ul>
    <p class="mode-note">${esc(typeNote)} 本条目共列出 ${dungeon.modeLabels.length} 种模式：${esc(dungeon.modeLabels.join("、"))}。</p>
    ${dungeon.curated ? `<p class="mode-note mode-note--scope">原创精编收录范围：${esc(scope.text || "以攻略页为准")}。</p>` : ""}
  </section>`;
}

function dossierHtml(dungeon) {
  const curated = isCuratedDungeon(dungeon);
  const scope = curatedScope(dungeon);
  const scopeText = scope.text || "已上线难度";
  return `<section class="dossier" aria-labelledby="dossier-title">
    <h2 id="dossier-title">精编进度</h2>
    <dl class="dossier-list">
      <div><dt>资料状态</dt><dd><span class="depth depth--${curated ? 3 : 1}">${curated ? "原创精编攻略" : "精编进行中"}</span></dd></div>
      <div><dt>收录内容</dt><dd>${curated ? esc(scopeText) : "目录 · 首领 · 模式"}</dd></div>
      <div><dt>机制示意图</dt><dd>${curated ? "已上线难度每个机制一张" : "原创稿完成后补齐"}</dd></div>
    </dl>
    <p class="dossier-note">${curated ? `原创精编含团长速查、开打前确认、分阶段机制说明与逐技能示意图。当前收录范围：${esc(scopeText)}。` : "目录信息来自副本资料整理；原创精编稿完成后，会在这里开放逐技能的图文攻略与机制示意图。"}</p>
  </section>`;
}

function relatedHtml(dungeon) {
  const sameEra = state.atlas.items.filter((item) => item.id !== dungeon.id && item.era === dungeon.era).slice(0, 4);
  if (!sameEra.length) return "";
  return `<section class="dungeon-related" aria-labelledby="related-title">
    <h2 id="related-title">同卷副本</h2>
    <ul>${sameEra
      .map(
        (item) =>
          `<li><a href="#/dungeon/${encodeURIComponent(item.id)}"><span class="dungeon-related__name">${esc(item.name)}</span><span class="dungeon-related__meta">${esc(item.datasetLabel)} · ${esc(item.typeLabel)}${item.curated ? " · 原创精编" : ""}</span>${icon("chevronRight", 14)}</a></li>`,
      )
      .join("")}</ul>
  </section>`;
}

function dungeonFootHtml(dungeon) {
  return `<div class="dungeon-foot">
    <a class="btn btn-ghost" href="#/">${icon("chevronLeft", 16)}返回图鉴</a>
    ${favButtonHtml(dungeon, true)}
    <button class="btn btn-ghost" type="button" data-copy-share="${esc(dungeon.id)}">${icon("share", 16)}复制分享链接</button>
  </div>`;
}

function renderDungeon(dungeon) {
  const curated = isCuratedDungeon(dungeon);
  document.getElementById("main").innerHTML = `<article class="dungeon-page" data-dungeon-id="${esc(dungeon.id)}">
    <div class="wrap dungeon-crumbs">
      <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">副本图鉴</a><span aria-hidden="true">/</span><span>${esc(dungeon.era)}</span><span aria-hidden="true">/</span><span aria-current="page">${esc(dungeon.name)}</span></nav>
    </div>
    <header class="wrap dungeon-hero">
      <figure class="dungeon-hero__art">
        ${coverArt(dungeon, { large: true, labelled: true })}
        ${curated ? `<figcaption class="dungeon-hero__ribbon">${icon("spark", 14)}原创精编攻略</figcaption>` : `<figcaption class="dungeon-hero__ribbon dungeon-hero__ribbon--muted">精编进行中</figcaption>`}
      </figure>
      <div class="dungeon-hero__copy">
        <p class="atlas-eyebrow">副本档案 · ${esc(dungeon.datasetLabel)} · ${esc(dungeon.era)}</p>
        <h1 class="dungeon-title">${esc(dungeon.name)}</h1>
        ${dungeon.aliases.length ? `<p class="dungeon-aliases">又称：${esc(dungeon.aliases.join(" / "))}</p>` : ""}
        <div class="dungeon-tags">${dungeonTagsHtml(dungeon)}</div>
        <p class="dungeon-intro">${esc(dungeonIntroText(dungeon))}</p>
        ${dungeonActionsHtml(dungeon, curated)}
      </div>
    </header>
    <div class="wrap dungeon-layout">
      <div class="dungeon-main">
        ${curated ? curatedFeatureCardHtml(dungeon) : editorialNoteHtml()}
        ${bossesSectionHtml(dungeon)}
        ${modesSectionHtml(dungeon)}
      </div>
      <aside class="dungeon-aside">
        ${dossierHtml(dungeon)}
        ${relatedHtml(dungeon)}
        <a class="dungeon-back" href="#/">${icon("chevronLeft", 16)}返回图鉴</a>
      </aside>
    </div>
    <div class="wrap">${dungeonFootHtml(dungeon)}</div>
  </article>`;
}

/* ------------------------------------------------------------------ *
 * 原创精编阅读页（#/guide/<atlasId>）
 * ------------------------------------------------------------------ */

let guideLoadToken = 0;
let lastGuideTocSpyKey = "";

function guideTypeKey(typeLabel) {
  const label = String(typeLabel || "");
  if (label.includes("团队")) return "team";
  if (label.includes("五人")) return "five";
  return "special";
}

function guideDungeonLike(g) {
  return { id: g.atlasId, name: g.name, era: g.era, type: guideTypeKey(g.typeLabel), typeLabel: g.typeLabel, dataset: "std", datasetLabel: "旗舰服" };
}

function guideIntroText(g) {
  const scope = guideScopeText(g);
  const online = scope.online.join("、") || "已上线难度";
  const pendingText = scope.pending.length ? ` ${scope.pending.join("、")}还在制作中，不会拿已上线难度顶替。` : "";
  return `《${g.name}》是「${g.era}」的${g.typeLabel}，共 ${g.bosses.length} 位首领。本站已上线原创精编 ${online} 共 ${g.difficulties.length} 档难度；已上线难度按档位逐首领、逐阶段、逐技能改写，每个机制配一张原创示意图，团长速查可以整卡复制。${pendingText}`;
}

function guideScopeText(g) {
  const online = g.difficulties.map((d) => d.label).filter(Boolean);
  const pending = (Array.isArray(g.pendingModeRefs) ? g.pendingModeRefs : []).map((p) => p.label).filter(Boolean);
  const parts = [];
  if (online.length) parts.push(`${online.join(" / ")}已上线`);
  if (pending.length) parts.push(`${pending.join(" / ")}制作中`);
  return { online, pending, text: parts.join(" · ") };
}

function guideDiffFor(g, requested) {
  const ids = g.difficulties.map((d) => d.id);
  if (requested && ids.includes(requested)) return requested;
  if (requested) return "";
  let stored = "";
  try {
    stored = localStorage.getItem(DIFF_STORE_KEY) || "";
  } catch {
    /* 忽略存储不可用 */
  }
  if (stored && ids.includes(stored)) return stored;
  if (ids.includes("25n")) return "25n";
  return ids[0] || "";
}

function guideBadge(diffId) {
  const id = String(diffId || "");
  if (/^\d+人/.test(id)) {
    const players = (/^(\d+)人/.exec(id) || [])[1] || "";
    const side = id.endsWith("上") ? "上" : id.endsWith("下") ? "下" : "";
    return side ? `${players}C·${side}` : id;
  }
  return id.toUpperCase();
}

function guidePhaseCount(g, diff) {
  let count = 0;
  for (const boss of g.bosses) {
    const dd = boss.difficulties[diff];
    if (!dd) continue;
    count += dd.phases.reduce((sum, phase) => sum + phase.mechanics.length, 0);
  }
  return count;
}

function guideTocHtml(g, diff) {
  return `<nav class="toc guide-toc" aria-label="本页目录">
    <p class="toc-label">首领目录</p>
    <ul class="toc-bosses">
      ${g.bosses
        .map(
          (boss, index) =>
            `<li><a href="#boss-${esc(boss.id)}" data-guide-toc="boss-${esc(boss.id)}" data-toc-boss="${esc(boss.id)}"><span class="toc-no">${pad2(index + 1)}</span><span>${esc(boss.name)}</span>${boss.difficulties[diff] ? "" : '<span class="toc-na">本档不适用</span>'}</a></li>`,
        )
        .join("")}
    </ul>
    <div class="toc-rule"></div>
    <p class="toc-label">本档目录</p>
    <ul class="toc-list">
      ${g.bosses
        .map((boss, index) => {
          const dd = boss.difficulties[diff];
          if (!dd) return "";
          return `<li class="toc-bossgroup">
            <p class="toc-groupname"><span class="toc-no">${pad2(index + 1)}</span>${esc(boss.name)}</p>
            <ul>
              <li><a class="toc-link toc-phase-link" href="#boss-${esc(boss.id)}-quick" data-guide-toc="boss-${esc(boss.id)}-quick">团长速查</a></li>
              ${dd.phases
                .map(
                  (phase, phaseIndex) => `<li>
                <a class="toc-link toc-phase-link" href="#phase-${esc(boss.id)}-${phaseIndex}" data-guide-toc="phase-${esc(boss.id)}-${phaseIndex}">${esc(phase.title)}</a>
                <ul class="toc-mechs">
                  ${phase.mechanics.map((mechanic, mechIndex) => `<li><a class="toc-link" href="#mech-${esc(boss.id)}-${phaseIndex}-${mechIndex}" data-guide-toc="mech-${esc(boss.id)}-${phaseIndex}-${mechIndex}">${esc(mechanic.name)}</a></li>`).join("")}
                </ul>
              </li>`,
                )
                .join("")}
            </ul>
          </li>`;
        })
        .join("")}
    </ul>
    <button class="toc-top" type="button" data-scroll="top">回到顶部 ↑</button>
  </nav>`;
}

function guideAnnLineHtml(line) {
  const match = /^([^：:]{1,14})([：:])([\s\S]*)$/.exec(String(line));
  if (match) {
    return `<span class="ann-name">${esc(match[1])}</span><span class="ann-rest">${esc(match[2] + match[3])}</span>`;
  }
  return `<span class="ann-rest">${esc(line)}</span>`;
}

function guideAnnLineButton(bossId, diff, index, line) {
  return `<button class="ann-line" type="button" data-copy-gline="${esc(bossId)}|${esc(diff)}|${index}" aria-label="复制这一句：${esc(line)}">
    <span class="ann-text">${guideAnnLineHtml(line)}</span>
    <span class="ann-copy" aria-hidden="true"><span class="ic-copy">${icon("copy", 15)}</span><span class="ic-check">${icon("check", 15)}</span></span>
  </button>`;
}

function guideMechanics(g, diff) {
  const list = [];
  if (!g) return list;
  for (const boss of g.bosses) {
    const dd = boss.difficulties[diff];
    if (!dd) continue;
    dd.phases.forEach((phase, phaseIndex) => {
      phase.mechanics.forEach((mechanic, mechIndex) => {
        list.push({ key: `${boss.id}~${phaseIndex}~${mechIndex}`, boss, phase, mechanic, phaseIndex, mechIndex });
      });
    });
  }
  return list;
}

function guideDiagramDescription(dg) {
  // 与 SVG <desc> 共用同一段文字，避免读屏描述与图内说明漂移。
  return diagramDescription(dg);
}

function diagramNotesInline(dg) {
  // v5 所有模型都在 SVG 内渲染图注；v4 提示卡/状态层数卡同样内联，外置 figcaption 不再重复。
  if (!dg) return false;
  if (dg.visual && dg.visual.schema === "tactical.visual/v5") return true;
  const mode = analyzeDiagram(dg).mode;
  return mode === "advisory" || mode === "state";
}

function guideMechHtml(g, boss, diff, mechanic, phaseIndex, mechIndex) {
  const key = `${boss.id}~${phaseIndex}~${mechIndex}`;
  const anchor = `mech-${boss.id}-${phaseIndex}-${mechIndex}`;
  const dg = mechanic.diagram;
  const dgDescId = `dg-desc-${anchor}`;
  const notesInline = diagramNotesInline(dg);
  const dgModel = dg && dg.visual && dg.visual.schema === "tactical.visual/v5" ? ` data-diagram-model="${esc(dg.visual.model || "")}"` : "";
  return `<article class="mech guide-mech" id="${esc(anchor)}" data-spy>
    <h3 class="mech-name">${esc(mechanic.name)}</h3>
    ${mechanic.oneLiner ? `<p class="mech-lead">${esc(mechanic.oneLiner)}</p>` : ""}
    ${
      mechanic.howto.length
        ? `<div class="mech-do"><h4>怎么做</h4><ol class="howto">${mechanic.howto.map((step) => `<li>${esc(step)}</li>`).join("")}</ol></div>`
        : ""
    }
    ${mechanic.watch ? `<p class="mech-watch"><strong>注意</strong><span>${esc(mechanic.watch)}</span></p>` : ""}
    ${
      mechanic.thresholds.length
        ? `<p class="mech-keys"><strong>关键数字</strong>${mechanic.thresholds.map((threshold) => `<span class="key-chip">${esc(threshold)}</span>`).join("")}</p>`
        : ""
    }
    ${
      dg
        ? `<figure class="mech-figure" data-diagram-kind="${esc(dg.kind || "other")}"${dgModel}${notesInline ? ' data-notes-inline="true"' : ""}>
      <button class="mech-figure__open" type="button" data-guide-diagram="${esc(key)}" aria-label="放大查看示意图：${esc(dg.title || mechanic.name)}" aria-describedby="${esc(dgDescId)}">
        ${renderDiagram(dg)}
        <span class="sr-only" id="${esc(dgDescId)}">${esc(guideDiagramDescription(dg))}</span>
        <span class="mech-figure__zoom-hint" aria-hidden="true">${icon("zoom", 14)}点击放大</span>
      </button>
      <figcaption class="mech-figure__cap">
        <strong class="mech-figure__title">${esc(dg.title || mechanic.name)}</strong>
        ${dg.notes && !notesInline ? `<span class="mech-figure__notes">${esc(dg.notes)}</span>` : ""}
      </figcaption>
    </figure>`
        : ""
    }
  </article>`;
}

function guidePhaseHtml(g, boss, diff, phase, phaseIndex) {
  const anchor = `phase-${boss.id}-${phaseIndex}`;
  return `<section class="phase guide-phase" aria-labelledby="${esc(anchor)}-title">
    <header class="phase-head" id="${esc(anchor)}" data-spy>
      <span class="phase-no">阶段${CN_NUM[phaseIndex + 1] || phaseIndex + 1}</span>
      <h2 id="${esc(anchor)}-title">${esc(phase.title)}</h2>
      ${phase.intro ? `<p class="phase-intro">${esc(phase.intro)}</p>` : ""}
    </header>
    ${phase.mechanics.map((mechanic, mechIndex) => guideMechHtml(g, boss, diff, mechanic, phaseIndex, mechIndex)).join("")}
  </section>`;
}

function guideBossNaHtml(boss, diffInfo, ordinal) {
  return `<section class="guide-boss guide-boss--na" id="boss-${esc(boss.id)}" data-spy data-boss-id="${esc(boss.id)}">
    <header class="guide-boss__head">
      <p class="kicker">首领 ${pad2(ordinal)}</p>
      <h2 class="guide-boss__name">${esc(boss.name)}</h2>
      ${boss.oneLiner ? `<p class="guide-boss__oneline">${esc(boss.oneLiner)}</p>` : ""}
    </header>
    <details class="boss-na">
      <summary>这一档不适用 · ${esc(diffInfo.label)}</summary>
      <p>${esc(boss.name)}在「${esc(diffInfo.label)}」没有单独的打法说明，可以切换到其他难度查看。</p>
      ${boss.difficultyNotes.length ? `<ul class="boss-na__notes">${boss.difficultyNotes.map((note) => `<li>${esc(note)}</li>`).join("")}</ul>` : ""}
    </details>
  </section>`;
}

function guideBossHtml(g, boss, diff, diffInfo, ordinal) {
  const dd = boss.difficulties[diff];
  if (!dd) return guideBossNaHtml(boss, diffInfo, ordinal);
  const mechCount = dd.phases.reduce((sum, phase) => sum + phase.mechanics.length, 0);
  return `<section class="guide-boss" id="boss-${esc(boss.id)}" data-spy data-boss-id="${esc(boss.id)}">
    <header class="guide-boss__head">
      <p class="kicker">首领 ${pad2(ordinal)} · ${esc(g.name)}</p>
      <h2 class="guide-boss__name">${esc(boss.name)}</h2>
      ${boss.oneLiner ? `<p class="guide-boss__oneline">${esc(boss.oneLiner)}</p>` : ""}
      ${boss.intro ? `<p class="guide-boss__intro">${esc(boss.intro)}</p>` : ""}
      <p class="guide-boss__meta">${esc(diffInfo.label)} · ${mechCount} 个机制 · 每个机制一张示意图</p>
    </header>
    <section class="quickcard" id="boss-${esc(boss.id)}-quick" data-spy aria-labelledby="quick-${esc(boss.id)}-title">
      <div class="quickcard-head">
        <div class="quickcard-heading">
          <p class="kicker kicker-light">进本前念一遍</p>
          <h2 id="quick-${esc(boss.id)}-title">团长速查 · 极简公告</h2>
        </div>
        <button class="btn btn-paper copy-btn" type="button" data-copy-gcard="${esc(boss.id)}|${esc(diff)}">
          <span class="ic-copy">${icon("copy", 17)}</span><span class="ic-check">${icon("check", 17)}</span>
          <span class="copy-label">复制整卡</span>
          <span class="btn-count">${dd.announcement.length} 句</span>
        </button>
      </div>
      <p class="quickcard-note">点一句复制一句；整卡复制首行为【${esc(g.name)}·${esc(boss.name)}·${esc(diffInfo.label)}】，下面每条公告单独一行。</p>
      <ol class="quickcard-lines">${dd.announcement.map((line, index) => `<li>${guideAnnLineButton(boss.id, diff, index, line)}</li>`).join("")}</ol>
    </section>
    ${
      dd.checklist.length
        ? `<section class="checklist guide-checklist" aria-label="开打前一起确认">
      <h3 class="checklist-title">开打前一起确认</h3>
      <ul>${dd.checklist.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    </section>`
        : ""
    }
    ${dd.overview ? `<section class="overview" aria-label="本档导读"><p class="overview-label">${esc(diffInfo.label)} · 这一档怎么打</p><p class="overview-text">${esc(dd.overview)}</p></section>` : ""}
    ${dd.phases.map((phase, phaseIndex) => guidePhaseHtml(g, boss, diff, phase, phaseIndex)).join("")}
  </section>`;
}

function guidePageHtml(g, diffInfo) {
  const diff = diffInfo.id;
  const mechCount = guidePhaseCount(g, diff);
  const scope = guideScopeText(g);
  return `<article class="guide-page" data-guide-id="${esc(g.atlasId)}">
    <header class="guide-hero">
      <div class="wrap">
        <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">副本图鉴</a><span aria-hidden="true">/</span><a href="#/dungeon/${encodeURIComponent(g.atlasId)}">副本档案</a><span aria-hidden="true">/</span><span aria-current="page">原创精编</span></nav>
        <div class="guide-hero__grid">
          <figure class="guide-hero__art">
            ${coverArt(guideDungeonLike(g), { large: true, labelled: true })}
            <figcaption class="guide-hero__ribbon">${icon("spark", 14)}原创精编攻略</figcaption>
          </figure>
          <div class="guide-hero__copy">
            <p class="atlas-eyebrow"><span class="atlas-eyebrow__line" aria-hidden="true"></span>原创精编 · ${esc(g.era)} · ${esc(g.typeLabel)}</p>
            <h1 class="guide-title">${esc(g.name)}<span class="guide-title__seal" aria-hidden="true">编</span></h1>
            <ul class="guide-hero__facts">
              <li><strong>${g.bosses.length}</strong><span>位首领</span></li>
              <li><strong>${g.difficulties.length}</strong><span>档已上线</span></li>
              ${scope.pending.length ? `<li><strong>${scope.pending.length}</strong><span>档制作中</span></li>` : ""}
              <li><strong>${mechCount}</strong><span>个机制（${esc(diffInfo.label)}）</span></li>
            </ul>
            <p class="guide-intro">${esc(guideIntroText(g))}</p>
            <p class="guide-scope">原创精编收录范围：${esc(scope.text)}</p>
            <div class="guide-hero__actions">
              <a class="btn btn-ghost" href="#/dungeon/${encodeURIComponent(g.atlasId)}">${icon("chevronLeft", 16)}看副本档案</a>
            </div>
          </div>
        </div>
      </div>
    </header>
    <div class="guide-diffbar" id="guide-diffbar">
      <div class="wrap guide-diffbar__inner">
        <span class="guide-diffbar__label">难度</span>
        <div class="guide-diffpills" role="group" aria-label="选择难度">
          ${g.difficulties
            .map(
              (d) =>
                `<button class="guide-diffpill" type="button" data-guide-diff="${esc(d.id)}" aria-pressed="${d.id === diff}"><span class="guide-diffpill__badge">${esc(guideBadge(d.id))}</span><span>${esc(d.label)}</span></button>`,
            )
            .join("")}
        </div>
        ${g.pendingModes && g.pendingModes.length ? `<span class="guide-diffbar__pending" role="note">${esc(g.pendingModes.join("；"))}</span>` : ""}
        <span class="guide-diffbar__meta">${g.bosses.length} 位首领 · ${mechCount} 个机制 · 每机制一张示意图</span>
        <button class="guide-toc-trigger" type="button" data-action="guide-toc-open" aria-controls="drawer-root" aria-expanded="false">${icon("toc", 16)}目录</button>
      </div>
    </div>
    <div class="wrap guide-layout">
      <aside class="guide-aside toc-col">${guideTocHtml(g, diff)}</aside>
      <div class="guide-main">${g.bosses.map((boss, index) => guideBossHtml(g, boss, diff, diffInfo, index + 1)).join("")}</div>
    </div>
  </article>`;
}

function guideUnavailableHtml(g, requested) {
  const scope = guideScopeText(g);
  const pending = (Array.isArray(g.pendingModeRefs) ? g.pendingModeRefs : []).find((item) => item.id === requested || item.label === requested);
  const onlineText = scope.online.join("、") || "已上线难度";
  const title = pending ? `${pending.label}原创精编制作中` : "没有找到这一档原创精编";
  const detail = pending
    ? `《${g.name}》目前原创精编已上线：${onlineText}。${pending.label}还在制作中，这一档还没有可读内容，不会拿${onlineText}来顶替。`
    : `《${g.name}》没有编号为「${requested}」的难度。目前上线的原创精编：${onlineText}。`;
  return `<article class="guide-page guide-page--offline" data-guide-id="${esc(g.atlasId)}" data-guide-unavailable="${esc(requested)}">
    <header class="guide-hero guide-hero--compact">
      <div class="wrap">
        <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">副本图鉴</a><span aria-hidden="true">/</span><a href="#/dungeon/${encodeURIComponent(g.atlasId)}">副本档案</a><span aria-hidden="true">/</span><span aria-current="page">原创精编</span></nav>
        <div class="guide-hero__copy">
          <p class="atlas-eyebrow"><span class="atlas-eyebrow__line" aria-hidden="true"></span>原创精编 · ${esc(g.era)} · ${esc(g.typeLabel)}</p>
          <h1 class="guide-title">${esc(g.name)}<span class="guide-title__seal" aria-hidden="true">编</span></h1>
          <p class="guide-scope">原创精编收录范围：${esc(scope.text)}</p>
        </div>
      </div>
    </header>
    <section class="guide-offline wrap" role="status" aria-live="polite">
      <span class="guide-offline__seal" aria-hidden="true">编</span>
      <p class="kicker">这一档还打不开</p>
      <h2>${esc(title)}</h2>
      <p class="guide-offline__lede">${esc(detail)}</p>
      <p class="guide-offline__scope">原创精编收录范围：${esc(scope.text)}</p>
      <div class="guide-offline__actions">
        ${g.difficulties
          .map(
            (d) =>
              `<a class="btn btn-ink" href="#/guide/${encodeURIComponent(g.atlasId)}?d=${encodeURIComponent(d.id)}">看 ${esc(d.label)} 原创精编${icon("arrow", 16)}</a>`,
          )
          .join("")}
        <a class="btn btn-ghost" href="#/dungeon/${encodeURIComponent(g.atlasId)}">回副本档案</a>
      </div>
    </section>
  </article>`;
}

function guideSkeletonHtml() {
  return `<div class="guide-loading wrap"><p class="atlas-loading__text" role="status">正在翻开原创精编…</p><div class="guide-skel" aria-hidden="true"><span></span><span></span><span></span></div></div>`;
}

function guideErrorHtml() {
  return `<section class="error-state wrap">
    <span class="error-seal" aria-hidden="true">编</span>
    <h1>这本原创精编没能翻开</h1>
    <p>本地精编数据没有读出来，或者这个编号还没有对应的原创精编。回图鉴翻翻其他副本吧。</p>
    <div class="error-actions"><a class="btn btn-ink" href="#/">回到副本图鉴</a><button class="btn btn-ghost" type="button" data-action="guide-retry">重新加载</button></div>
  </section>`;
}

function renderGuide() {
  const g = state.guide.data;
  if (!g) return;
  const diff = state.guide.diff || guideDiffFor(g, null);
  const diffInfo = g.difficulties.find((d) => d.id === diff) || { id: diff, label: diff };
  state.guide.diff = diff;
  lastGuideTocSpyKey = "";
  document.getElementById("main").innerHTML = guidePageHtml(g, diffInfo);
  document.title = `${g.name} · ${diffInfo.label} · 原创精编攻略`;
  updateNav("guide");
  updateGuideSpy();
}

async function ensureGuideLoad(id) {
  const token = ++guideLoadToken;
  state.guide.loading = true;
  state.guide.error = false;
  state.guide.id = id;
  state.guide.data = null;
  try {
    const response = await fetch(new URL(`${encodeURIComponent(id)}.json`, CURATED_BASE), { cache: "no-cache" });
    if (!response.ok) throw new Error(`guide ${response.status}`);
    const raw = await response.json();
    if (token !== guideLoadToken) return;
    const data = normalizeCurated(raw);
    if (raw.schema !== CURATED_SCHEMA || !data.bosses.length || !data.difficulties.length) throw new Error("guide schema");
    state.guide.data = data;
    state.guide.diff = guideDiffFor(data, currentRoute().query ? currentRoute().query.get("d") : null);
  } catch {
    if (token === guideLoadToken) {
      state.guide.error = true;
      state.guide.data = null;
    }
  } finally {
    if (token === guideLoadToken) {
      state.guide.loading = false;
      const route = currentRoute();
      if (route.view === "guide" && route.id === id) render();
    }
  }
}

function onGuideDifficultyClick(diff) {
  const g = state.guide.data;
  if (!g || !g.difficulties.some((d) => d.id === diff)) return;
  if (diff === state.guide.diff) return;
  const y = window.scrollY;
  state.guide.diff = diff;
  state.guide.focusDiff = diff;
  setDiffState(diff);
  const params = new URLSearchParams();
  params.set("d", diff);
  const hash = `#/guide/${encodeURIComponent(state.guide.id)}?${params.toString()}`;
  if (location.hash !== hash) history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  renderGuide();
  scrollWindowInstant(y);
  requestAnimationFrame(() => {
    const button = document.querySelector(`.guide-diffpill[data-guide-diff="${diff}"]`);
    if (button) button.focus({ preventScroll: true });
  });
}

function scrollToGuideBoss(bossId) {
  requestAnimationFrame(() => {
    const el = bossId ? document.getElementById(`boss-${bossId}`) : null;
    if (!el) {
      scrollWindowInstant(0);
      return;
    }
    el.scrollIntoView({ block: "start" });
    el.classList.add("is-flash");
    window.setTimeout(() => el.classList.remove("is-flash"), 1900);
  });
}

/* ------------------------------------------------------------------ *
 * 滚动联动目录
 * ------------------------------------------------------------------ */

let spyQueued = false;

function updateGuideSpy() {
  const links = document.querySelectorAll("[data-guide-toc]");
  if (!links.length) return;
  const blocks = [...document.querySelectorAll(".guide-main [data-spy]")];
  if (!blocks.length) return;
  const line = window.scrollY + 190;
  let current = blocks[0];
  for (const block of blocks) {
    if (block.getBoundingClientRect().top + window.scrollY <= line) current = block;
    else break;
  }
  const id = current ? current.id : "";
  const bossId = current && current.closest("[data-boss-id]") ? current.closest("[data-boss-id]").getAttribute("data-boss-id") : "";
  links.forEach((link) => {
    const on = link.getAttribute("data-guide-toc") === id;
    link.classList.toggle("is-current", on);
    if (on) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-toc-boss]").forEach((link) => {
    if (link.getAttribute("data-toc-boss") === bossId) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  const currentLink = document.querySelector(".guide-aside .toc-link.is-current");
  const aside = currentLink ? currentLink.closest(".guide-aside") : null;
  if (currentLink && aside) {
    const key = currentLink.getAttribute("data-guide-toc") || "";
    if (key && key !== lastGuideTocSpyKey) {
      lastGuideTocSpyKey = key;
      const asideRect = aside.getBoundingClientRect();
      const linkRect = currentLink.getBoundingClientRect();
      const pad = 14;
      if (linkRect.top < asideRect.top + pad || linkRect.bottom > asideRect.bottom - pad) {
        const offset = Math.max(pad, (aside.clientHeight - linkRect.height) / 2);
        aside.scrollTop = Math.max(0, aside.scrollTop + (linkRect.top - asideRect.top) - offset);
      }
    }
  }
}

function queueSpy() {
  if (spyQueued) return;
  spyQueued = true;
  requestAnimationFrame(() => {
    spyQueued = false;
    const view = currentRoute().view;
    if (view === "guide") updateGuideSpy();
    else if (view === "handbook") updateHandbookSpy();
  });
}

/* ------------------------------------------------------------------ *
 * 移动端目录抽屉
 * ------------------------------------------------------------------ */

function renderDrawer() {
  const root = document.getElementById("drawer-root");
  if (!root) return;
  if (state.handbook.drawer && state.handbook.data) {
    const data = state.handbook.data;
    root.innerHTML = `<div class="drawer-layer">
      <div class="drawer-scrim" data-action="drawer-close"></div>
      <aside class="drawer drawer--toc hb-drawer" role="dialog" aria-modal="true" aria-labelledby="hb-drawer-title">
        <div class="drawer-head">
          <div>
            <p class="kicker">开团手册目录</p>
            <h2 id="hb-drawer-title">${esc(data.title)}</h2>
          </div>
          <button class="icon-btn drawer-close" type="button" data-action="drawer-close" aria-label="关闭目录">${icon("close", 20)}</button>
        </div>
        <label class="hb-aside__search">
          <span class="sr-only">搜索手册目录</span>
          ${icon("search", 16)}
          <input type="search" data-handbook-q placeholder="搜章节、口令或术语…" value="${esc(state.handbook.q)}" autocomplete="off" spellcheck="false" />
        </label>
        <p class="hb-aside__count" data-handbook-toc-count role="status">共 ${data.sections.length} 章</p>
        ${handbookTocInnerHtml()}
      </aside>
    </div>`;
    applyHandbookTocFilter(state.handbook.q);
    return;
  }
  if (!state.guide.drawer || !state.guide.data) {
    root.innerHTML = "";
    return;
  }
  const g = state.guide.data;
  root.innerHTML = `<div class="drawer-layer">
    <div class="drawer-scrim" data-action="drawer-close"></div>
    <aside class="drawer drawer--toc guide-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head">
        <div>
          <p class="kicker">原创精编目录</p>
          <h2 id="drawer-title">${esc(g.name)}</h2>
        </div>
        <button class="icon-btn drawer-close" type="button" data-action="drawer-close" aria-label="关闭目录">${icon("close", 20)}</button>
      </div>
      ${guideTocHtml(g, state.guide.diff)}
    </aside>
  </div>`;
}

function openGuideDrawer() {
  if (!state.guide.data) return;
  state.handbook.drawer = false;
  state.guide.drawerReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.guide.drawer = true;
  renderDrawer();
  document.documentElement.classList.add("is-locked");
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", "true"));
  requestAnimationFrame(() => {
    document.querySelector("#drawer-root .drawer-close")?.focus();
  });
}

function openHandbookDrawer() {
  if (!state.handbook.data) return;
  state.handbook.drawerReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.guide.drawer = false;
  state.handbook.drawer = true;
  renderDrawer();
  document.documentElement.classList.add("is-locked");
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", "true"));
  requestAnimationFrame(() => {
    document.querySelector("#drawer-root .drawer-close")?.focus();
  });
}

function closeDrawer(restore = true) {
  if (!state.guide.drawer && !state.handbook.drawer) return;
  const wasHandbook = state.handbook.drawer;
  state.guide.drawer = false;
  state.handbook.drawer = false;
  const root = document.getElementById("drawer-root");
  if (root) root.innerHTML = "";
  if (!state.guide.lightbox) document.documentElement.classList.remove("is-locked");
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", "false"));
  if (restore) (wasHandbook ? state.handbook.drawerReturn : state.guide.drawerReturn)?.focus?.();
  state.guide.drawerReturn = null;
  state.handbook.drawerReturn = null;
}

/* ------------------------------------------------------------------ *
 * 示意图灯箱
 * ------------------------------------------------------------------ */

function guideDiagramList() {
  const g = state.guide.data;
  if (!g) return [];
  return guideMechanics(g, state.guide.diff).filter((entry) => entry.mechanic.diagram);
}

function renderGuideLightbox() {
  const root = document.getElementById("lightbox-root");
  if (!root) return;
  if (!state.guide.lightbox) {
    root.innerHTML = "";
    return;
  }
  const list = guideDiagramList();
  if (!list.length) {
    state.guide.lightbox = null;
    root.innerHTML = "";
    return;
  }
  const total = list.length;
  state.guide.lightbox.index = Math.min(Math.max(0, state.guide.lightbox.index), total - 1);
  const index = state.guide.lightbox.index;
  const item = list[index];
  const dg = item.mechanic.diagram;
  const notesInline = diagramNotesInline(dg);
  root.innerHTML = `<div class="lightbox guide-lightbox" role="dialog" aria-modal="true" aria-label="机制示意图大图">
    <button class="lb-close" type="button" data-action="guide-lb-close" aria-label="关闭大图">${icon("close", 22)}</button>
    ${total > 1 ? `<button class="lb-nav lb-prev" type="button" data-action="guide-lb-prev" aria-label="上一张">${icon("chevronLeft", 22)}</button>` : ""}
    <figure class="lb-figure guide-lb-figure">
      <div class="lb-media guide-lb-media">${renderDiagram(dg)}</div>
      <figcaption class="lb-cap guide-lb-cap">
        <span class="lb-count">${index + 1} / ${total}</span>
        <span class="guide-lb-title"><strong>${esc(item.mechanic.name)}</strong> · ${esc(dg.title || "")}</span>
        ${dg.notes && !notesInline ? `<span class="guide-lb-notes">${esc(dg.notes)}</span>` : ""}
      </figcaption>
    </figure>
    ${total > 1 ? `<button class="lb-nav lb-next" type="button" data-action="guide-lb-next" aria-label="下一张">${icon("chevronRight", 22)}</button>` : ""}
    <span class="lb-credit">原创机制示意图 · ${esc(item.boss.name)} · ${esc(state.guide.data.name)}</span>
  </div>`;
}

function openGuideLightbox(key) {
  const list = guideDiagramList();
  const index = list.findIndex((entry) => entry.key === key);
  if (index < 0) return;
  state.guide.lightboxReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.guide.lightbox = { index };
  renderGuideLightbox();
  document.documentElement.classList.add("is-locked");
  requestAnimationFrame(() => {
    document.querySelector("#lightbox-root .lb-close")?.focus();
  });
}

function stepGuideLightbox(delta) {
  if (!state.guide.lightbox) return;
  const list = guideDiagramList();
  if (!list.length) return;
  state.guide.lightbox.index = (state.guide.lightbox.index + delta + list.length) % list.length;
  renderGuideLightbox();
  requestAnimationFrame(() => {
    document.querySelector(`#lightbox-root ${delta > 0 ? ".lb-next" : ".lb-prev"}`)?.focus();
  });
}

function closeGuideLightbox(restore = true) {
  if (!state.guide.lightbox) return;
  state.guide.lightbox = null;
  const root = document.getElementById("lightbox-root");
  if (root) root.innerHTML = "";
  if (!state.guide.drawer) document.documentElement.classList.remove("is-locked");
  if (restore) state.guide.lightboxReturn?.focus?.();
  state.guide.lightboxReturn = null;
}

/* ------------------------------------------------------------------ *
 * 复制
 * ------------------------------------------------------------------ */

let toastTimer = 0;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 粘贴板接口不可用或被拒时，退回浏览器自带的复制命令 */
  }
  try {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "-9999px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    helper.setSelectionRange(0, helper.value.length);
    const ok = document.execCommand("copy");
    helper.remove();
    return ok;
  } catch {
    return false;
  }
}

function flashCopied(button, changeLabel) {
  if (!button) return;
  button.classList.add("is-copied");
  const label = button.querySelector(".copy-label");
  if (changeLabel && label) {
    if (!button.dataset.originalLabel) button.dataset.originalLabel = label.textContent;
    label.textContent = "已复制";
  }
  window.clearTimeout(button._copiedTimer);
  button._copiedTimer = window.setTimeout(() => {
    button.classList.remove("is-copied");
    if (changeLabel && label) label.textContent = button.dataset.originalLabel || label.textContent;
  }, 1900);
}

function guideBossById(id) {
  return state.guide.data ? state.guide.data.bosses.find((boss) => boss.id === id) || null : null;
}

function guideCardCopyText(bossId, diff) {
  const g = state.guide.data;
  const boss = guideBossById(bossId);
  if (!g || !boss) return "";
  const dd = boss.difficulties[diff];
  const info = g.difficulties.find((d) => d.id === diff);
  if (!dd || !info) return "";
  return `【${g.name}·${boss.name}·${info.label}】\n${dd.announcement.join("\n")}`;
}

async function handleGuideCopy(kind, button) {
  let text = "";
  let message = "";
  if (kind === "card") {
    const [bossId, diff] = String(button?.dataset.copyGcard || "").split("|");
    const boss = guideBossById(bossId);
    const dd = boss?.difficulties?.[diff];
    if (boss && dd) {
      text = guideCardCopyText(bossId, diff);
      message = `已复制速查卡 · ${dd.announcement.length} 句`;
    }
  } else if (kind === "line") {
    const [bossId, diff, index] = String(button?.dataset.copyGline || "").split("|");
    const boss = guideBossById(bossId);
    const dd = boss?.difficulties?.[diff];
    const line = dd ? dd.announcement[Number(index)] : "";
    if (line) {
      text = line;
      message = "已复制这一句";
    }
  }
  if (!text) return;
  const ok = await copyText(text);
  if (ok) {
    showToast(message);
    flashCopied(button, kind !== "line");
  } else {
    showToast("没复制上，请长按文字手动复制");
  }
}

/* ------------------------------------------------------------------ *
 * 路由
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * PVE 手册：门派图鉴 / 开团手册 数据规整
 * ------------------------------------------------------------------ */

function clampText(value, max = 96) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

function normalizeUtilityKey(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  const lowered = text.toLowerCase();
  for (const meta of UTILITY_META) {
    const aliases = UTILITY_ALIASES[meta.key] || [meta.key];
    if (aliases.some((alias) => alias.toLowerCase() === lowered)) return meta.key;
  }
  return "";
}

function normalizeSectSkill(raw) {
  if (typeof raw === "string") {
    const name = raw.trim();
    return name ? { name, effect: "", note: "" } : null;
  }
  if (!raw || typeof raw !== "object") return null;
  const name = String(raw.name ?? raw.skill ?? raw.title ?? raw.技能 ?? "").trim();
  if (!name) return null;
  const effectRaw = raw.what ?? raw.effect ?? raw.purpose ?? raw.use ?? raw.desc ?? raw.description ?? raw.text ?? raw.作用 ?? raw.作用说明 ?? "";
  const noteRaw = raw.note ?? raw.notes ?? raw.limit ?? raw.limitation ?? raw.cooldown ?? raw.cd ?? raw.限制 ?? raw.备注 ?? "";
  const effect = (Array.isArray(effectRaw) ? effectRaw.join(" ") : String(effectRaw ?? "")).replace(/\s+/g, " ").trim();
  const note = (Array.isArray(noteRaw) ? noteRaw.join(" ") : String(noteRaw ?? "")).replace(/\s+/g, " ").trim();
  return { name, effect, note };
}

function normalizeUtilities(raw) {
  const out = {};
  if (!raw) return out;
  const groups = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item) continue;
      if (typeof item === "string") continue;
      const key = normalizeUtilityKey(item.key ?? item.id ?? item.type ?? item.label ?? item.name);
      if (!key) continue;
      groups.push([key, item.skills ?? item.items ?? item.list ?? item]);
    }
  } else if (typeof raw === "object") {
    for (const [rawKey, value] of Object.entries(raw)) {
      const key = normalizeUtilityKey(rawKey);
      if (!key) continue;
      groups.push([key, value]);
    }
  }
  for (const [key, value] of groups) {
    let list = [];
    if (Array.isArray(value)) list = value;
    else if (value && typeof value === "object") {
      if (Array.isArray(value.skills)) list = value.skills;
      else if (Array.isArray(value.items)) list = value.items;
      else list = [value];
    } else if (typeof value === "string") list = [value];
    const skills = list.map(normalizeSectSkill).filter(Boolean);
    if (!skills.length) continue;
    out[key] = (out[key] || []).concat(skills);
  }
  return out;
}

function normalizeSkillRole(raw) {
  const text = String(raw ?? "").trim();
  const lowered = text.toLowerCase();
  if (["tank", "t", "防御", "坦克", "承伤", "mt", "st"].includes(lowered)) return "tank";
  if (["healer", "heal", "治疗", "奶", "治疗者"].includes(lowered)) return "healer";
  if (["dps", "输出", "伤害", "输出者"].includes(lowered)) return "dps";
  if (/防御|坦克/.test(text)) return "tank";
  if (/治疗|奶/.test(text)) return "healer";
  return "dps";
}

function roleLabelOf(role) {
  return role === "tank" ? "防御" : role === "healer" ? "治疗" : "输出";
}

function normalizeSkillRange(raw, rawLabel) {
  const text = `${raw ?? ""} ${rawLabel ?? ""}`.toLowerCase();
  if (/ranged|远程|遠程/.test(text)) return "ranged";
  if (/melee|近战|近戰/.test(text)) return "melee";
  return "";
}

function rangeLabelOf(range) {
  return range === "ranged" ? "远程" : range === "melee" ? "近战" : "";
}

function normalizeSkillDamage(raw, role) {
  const text = String(raw ?? "").trim();
  if (/治疗/.test(text) || role === "healer") return "治疗";
  if (/内/.test(text)) return "内功";
  if (/外/.test(text)) return "外功";
  return text;
}

function normalizeKungfu(raw, sect, index) {
  if (!raw || typeof raw !== "object") return null;
  const name = String(raw.name ?? raw.specName ?? "").trim();
  if (!name) return null;
  const id = String(raw.id ?? raw.slug ?? `${sect.id}-${index + 1}`).trim() || `${sect.id}-${index + 1}`;
  const role = normalizeSkillRole(raw.role ?? raw.dutyType ?? raw.duty ?? "dps");
  const range = normalizeSkillRange(raw.range ?? raw.rangeLabel ?? raw.attackRange, raw.rangeLabel);
  const damageType = normalizeSkillDamage(raw.damageType ?? raw.duty ?? raw.type ?? "", role);
  const aliases = toList(raw.aliases ?? raw.alias);
  const kf = {
    id,
    name,
    role,
    roleLabel: roleLabelOf(role),
    range,
    rangeLabel: rangeLabelOf(range),
    damageType,
    primaryAttribute: String(raw.primaryAttribute ?? raw.primaryAttr ?? raw.attribute ?? "").trim(),
    resource: String(raw.resource ?? raw.energy ?? "").trim(),
    aliases,
    oneLiner: String(raw.oneLiner ?? raw.tagline ?? "").trim(),
    overview: String(raw.overview ?? raw.intro ?? raw.description ?? "").trim(),
    strengths: toList(raw.strengths ?? raw.pros),
    watch: toList(raw.watch ?? raw.notes ?? raw.cautions),
    raidLeaderNote: String(raw.raidLeaderNote ?? raw.leaderNote ?? "").trim(),
    utilities: normalizeUtilities(raw.utilities ?? raw.functions ?? raw.tools),
  };
  const utilityText = [];
  for (const meta of UTILITY_META) {
    for (const skill of kf.utilities[meta.key] || []) {
      utilityText.push(skill.name, skill.effect, skill.note, meta.label);
    }
  }
  kf.searchText = [kf.name, ...aliases, kf.oneLiner, kf.overview, ...kf.strengths, ...kf.watch, kf.primaryAttribute, kf.resource, ...utilityText]
    .join(" ")
    .toLowerCase();
  return kf;
}

function normalizeSectsData(raw) {
  const doc = Array.isArray(raw) ? { sects: raw } : raw && typeof raw === "object" ? raw : {};
  const list = Array.isArray(doc.sects) ? doc.sects : Array.isArray(doc.items) ? doc.items : Array.isArray(doc.entries) ? doc.entries : [];
  const seen = new Set();
  const items = [];
  for (const rawSect of list) {
    if (!rawSect || typeof rawSect !== "object") continue;
    const name = String(rawSect.name ?? "").trim();
    if (!name) continue;
    let id = String(rawSect.id ?? rawSect.slug ?? "").trim();
    if (!id) id = name;
    if (seen.has(id)) id = `${id}-${items.length + 1}`;
    seen.add(id);
    const aliases = toList(rawSect.aliases ?? rawSect.alias);
    const rawType = String(rawSect.type ?? rawSect.kind ?? "门派").trim();
    const type = /流派|liupai|branch/i.test(rawType) ? "流派" : /门派|sect|school|门主/i.test(rawType) || !rawType ? "门派" : rawType;
    const element = String(rawSect.element ?? rawSect.motif ?? "").trim();
    const color = safeSectColor(rawSect.color ?? rawSect.colorHex ?? rawSect.accent, "#7a5b34");
    const rawKungfus = Array.isArray(rawSect.specs) ? rawSect.specs : Array.isArray(rawSect.kungfus) ? rawSect.kungfus : Array.isArray(rawSect.kungfu) ? rawSect.kungfu : [];
    const sect = {
      id,
      name,
      type,
      aliases,
      color,
      element,
      tagline: String(rawSect.tagline ?? rawSect.motto ?? "").trim(),
      intro: String(rawSect.intro ?? rawSect.introduction ?? rawSect.description ?? "").trim(),
      kungfus: [],
      searchText: "",
    };
    sect.kungfus = rawKungfus.map((kf, index) => normalizeKungfu(kf, sect, index)).filter(Boolean);
    sect.searchText = [sect.name, ...aliases, type, sect.tagline, sect.intro, ...sect.kungfus.map((kf) => kf.name)].join(" ").toLowerCase();
    items.push(sect);
  }
  const stats = { sects: items.length, kungfus: 0, utilities: {} };
  for (const sect of items) {
    stats.kungfus += sect.kungfus.length;
    for (const kf of sect.kungfus) {
      for (const meta of UTILITY_META) {
        if ((kf.utilities[meta.key] || []).length) stats.utilities[meta.key] = (stats.utilities[meta.key] || 0) + 1;
      }
    }
  }
  return { items, byId: new Map(items.map((sect) => [sect.id, sect])), stats, meta: { title: String(doc.title ?? "门派图鉴"), subtitle: String(doc.subtitle ?? "") } };
}

function kungfuHasFunction(kf, key) {
  return Boolean(kf.utilities[key] && kf.utilities[key].length);
}

function utilityKungfuCount(key) {
  return state.sects.stats && state.sects.stats.utilities ? state.sects.stats.utilities[key] || 0 : 0;
}

function kungfuMatchesFilter(kf, filter, ignore = "") {
  if (ignore !== "role" && filter.role !== "all" && kf.role !== filter.role) return false;
  if (ignore !== "range" && filter.range !== "all" && kf.range !== filter.range) return false;
  if (ignore !== "damage" && filter.damage !== "all" && kf.damageType !== filter.damage) return false;
  if (ignore !== "func") {
    for (const key of filter.funcs) {
      if (!kungfuHasFunction(kf, key)) return false;
    }
  }
  return true;
}

function filterSects(filter) {
  const terms = String(filter.q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  for (const sect of state.sects.items) {
    if (filter.fav && !state.sectFavorites.has(sect.id)) continue;
    const sectHit = terms.length > 0 && terms.every((term) => sect.searchText.includes(term));
    const kungfus = [];
    for (const kf of sect.kungfus) {
      const qOk = !terms.length || sectHit || terms.every((term) => kf.searchText.includes(term));
      if (qOk && kungfuMatchesFilter(kf, filter)) kungfus.push(kf);
    }
    if (kungfus.length) out.push({ sect, kungfus });
  }
  return out;
}

function filteredSectsSummary(entries) {
  return { sects: entries.length, kungfus: entries.reduce((sum, entry) => sum + entry.kungfus.length, 0) };
}

function sectsFacetCount(dimension, value) {
  const base = state.sects.filter;
  const filter = { ...base, funcs: new Set(base.funcs) };
  if (dimension === "func") filter.funcs = value === "all" ? new Set() : new Set([value]);
  else if (dimension === "fav") filter.fav = false;
  else filter[dimension] = value;
  return filteredSectsSummary(filterSects(filter)).kungfus;
}

/* ------------------------------ 门派收藏与最近浏览 ------------------------------ */

function loadStoredSectPrefs() {
  const favorites = readStoredList(SECT_FAV_KEY).filter((id) => typeof id === "string");
  state.sectFavorites = new Set(favorites);
  const recent = readStoredList(SECT_RECENT_KEY)
    .map((item) => (typeof item === "string" ? { id: item, ts: 0 } : item))
    .filter((item) => item && typeof item.id === "string")
    .slice(0, SECT_RECENT_MAX);
  state.sectRecent = recent;
}

function saveSectFavorites() {
  writeStoredList(SECT_FAV_KEY, [...state.sectFavorites]);
}

function saveSectRecent() {
  writeStoredList(SECT_RECENT_KEY, state.sectRecent);
}

function recordSectRecent(id) {
  if (!state.sects.byId.has(id)) return;
  state.sectRecent = [{ id, ts: Date.now() }, ...state.sectRecent.filter((item) => item.id !== id)].slice(0, SECT_RECENT_MAX);
  saveSectRecent();
}

function clearSectRecent() {
  state.sectRecent = [];
  saveSectRecent();
  document.querySelectorAll(".sects-recent").forEach((node) => node.remove());
  showToast("已清除最近浏览的门派");
}

function updateSectFavUi(id) {
  const on = state.sectFavorites.has(id);
  const sect = state.sects.byId.get(id);
  document.querySelectorAll(`[data-sect-fav="${cssEscape(id)}"]`).forEach((button) => {
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", String(on));
    const label = on ? `取消收藏 ${sect ? sect.name : ""}`.trim() : `收藏 ${sect ? sect.name : ""}`.trim();
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    const text = button.querySelector(".fav-btn__label");
    if (text) text.textContent = on ? "已收藏" : "收藏";
  });
  document.querySelectorAll("[data-sect-fav-count]").forEach((el) => {
    el.textContent = String(state.sectFavorites.size);
    el.hidden = state.sectFavorites.size === 0;
  });
}

function toggleSectFavorite(id) {
  if (!state.sects.byId.has(id)) return;
  if (state.sectFavorites.has(id)) state.sectFavorites.delete(id);
  else state.sectFavorites.add(id);
  saveSectFavorites();
  updateSectFavUi(id);
  if (state.sects.filter.fav && currentRoute().view === "sects") refreshSectsPage();
  const collectionSects = document.getElementById("collection-sects");
  if (collectionSects) collectionSects.outerHTML = collectionSectFavoritesHtml();
  const active = document.querySelector(".sect-card .fav-btn, .sect-hero .fav-btn");
  if (active) active.focus({ preventScroll: true });
}

function sectFavButtonHtml(sect, withText = false) {
  const on = state.sectFavorites.has(sect.id);
  const label = on ? `取消收藏 ${sect.name}` : `收藏 ${sect.name}`;
  return `<button class="fav-btn${on ? " is-on" : ""}${withText ? " fav-btn--text" : ""}" type="button" data-sect-fav="${esc(sect.id)}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}">${icon("star", withText ? 17 : 18)}${withText ? `<span class="fav-btn__label">${on ? "已收藏" : "收藏"}</span>` : ""}</button>`;
}

/* ------------------------------ 门派页 URL 状态 ------------------------------ */

function buildSectsQuery(filter) {
  const params = new URLSearchParams();
  const q = String(filter.q || "").trim();
  if (q) params.set("q", q);
  if (filter.role !== "all") params.set("role", filter.role);
  if (filter.range !== "all") params.set("range", filter.range);
  if (filter.damage !== "all") params.set("damage", filter.damage);
  if (filter.funcs && filter.funcs.size) params.set("func", [...filter.funcs].join(","));
  if (filter.fav) params.set("fav", "1");
  if (filter.view === "matrix") params.set("view", "matrix");
  return params.toString();
}

function sectsHref(overrides = {}) {
  const filter = { ...state.sects.filter, funcs: new Set(state.sects.filter.funcs), ...overrides };
  if (overrides.funcs && !(overrides.funcs instanceof Set)) filter.funcs = new Set(overrides.funcs);
  const qs = buildSectsQuery(filter);
  return `#/sects${qs ? `?${qs}` : ""}`;
}

function syncSectsUrl() {
  const qs = buildSectsQuery(state.sects.filter);
  history.replaceState(null, "", `${location.pathname}${location.search}#/sects${qs ? `?${qs}` : ""}`);
}

function syncSectsFilterFromRoute(route) {
  const params = route.query || new URLSearchParams();
  const funcs = new Set();
  const funcParams = [...params.getAll("func"), ...params.getAll("functions")];
  for (const raw of funcParams) {
    for (const piece of String(raw || "").split(/[,\s]+/)) {
      const key = normalizeUtilityKey(piece);
      if (key) funcs.add(key);
    }
  }
  const pick = (value, allowed) => (allowed.includes(value) ? value : "all");
  state.sects.filter = {
    q: params.get("q") || "",
    role: pick(params.get("role"), ["all", "tank", "healer", "dps"]),
    range: pick(params.get("range"), ["all", "melee", "ranged"]),
    damage: pick(params.get("damage"), ["all", "内功", "外功", "治疗"]),
    funcs,
    fav: params.get("fav") === "1",
    view: params.get("view") === "matrix" ? "matrix" : "list",
  };
  // 兼容中文角色/范围参数
  if (params.get("role") === "防御" || params.get("role") === "坦克") state.sects.filter.role = "tank";
  if (params.get("role") === "治疗" || params.get("role") === "奶") state.sects.filter.role = "healer";
  if (params.get("role") === "输出") state.sects.filter.role = "dps";
  if (params.get("range") === "近战") state.sects.filter.range = "melee";
  if (params.get("range") === "远程") state.sects.filter.range = "ranged";
}

function hasSectsFilters() {
  const f = state.sects.filter;
  return Boolean(f.q.trim()) || f.role !== "all" || f.range !== "all" || f.damage !== "all" || f.funcs.size > 0 || f.fav;
}

/* ------------------------------------------------------------------ *
 * PVE 手册：开团手册数据规整
 * ------------------------------------------------------------------ */

function normalizeHandbookBlock(block) {
  if (!block || typeof block !== "object" || Array.isArray(block)) return null;
  const out = { heading: String(block.heading ?? block.title ?? "").trim() };
  out.paragraphs = toList(block.paragraphs ?? block.paragraph);
  out.bullets = toList(block.bullets ?? block.list);
  out.steps = toList(block.steps);
  if (Array.isArray(block.cards)) {
    out.cards = block.cards
      .filter((card) => card && typeof card === "object")
      .map((card) => ({
        title: String(card.title ?? card.name ?? "").trim(),
        text: String(card.text ?? card.body ?? card.description ?? "").trim(),
        tag: String(card.tag ?? card.label ?? "").trim(),
      }))
      .filter((card) => card.title || card.text);
  } else out.cards = [];
  if (block.table && typeof block.table === "object" && Array.isArray(block.table.rows)) {
    out.table = {
      headers: toList(block.table.headers),
      rows: block.table.rows.filter(Array.isArray).map((row) => row.map((cell) => String(cell ?? ""))),
    };
  } else out.table = null;
  out.empty = !out.paragraphs.length && !out.bullets.length && !out.steps.length && !out.cards.length && !out.table;
  return out;
}

function normalizeHandbook(raw) {
  const doc = raw && typeof raw === "object" ? raw : {};
  const sections = (Array.isArray(doc.sections) ? doc.sections : [])
    .filter((section) => section && typeof section === "object")
    .map((section, index) => {
      const id = String(section.id ?? section.slug ?? `section-${index + 1}`).trim() || `section-${index + 1}`;
      return {
        id,
        title: String(section.title ?? "").trim(),
        subtitle: String(section.subtitle ?? "").trim(),
        intro: String(section.intro ?? "").trim(),
        blocks: (Array.isArray(section.blocks) ? section.blocks : []).map(normalizeHandbookBlock).filter(Boolean),
      };
    })
    .filter((section) => section.title);
  return {
    schema: String(doc.schema ?? ""),
    title: String(doc.title ?? "开团手册").trim(),
    subtitle: String(doc.subtitle ?? "").trim(),
    intro: String(doc.intro ?? "").trim(),
    quickStart: toList(doc.quickStart),
    sections,
  };
}

function handbookSectionText(section) {
  if (!section) return "";
  const parts = [section.title, section.subtitle, section.intro];
  for (const block of section.blocks) {
    parts.push(block.heading, ...block.paragraphs, ...block.bullets, ...block.steps);
    for (const card of block.cards) parts.push(card.title, card.text, card.tag);
    if (block.table) parts.push(...block.table.headers, ...block.table.rows.flat());
  }
  return parts.join(" ").toLowerCase();
}

function handbookSectionSnippet(section, term) {
  if (!section) return "";
  const haystacks = [];
  for (const block of section.blocks) {
    haystacks.push(...block.paragraphs, ...block.bullets, ...block.steps);
    for (const card of block.cards) haystacks.push(card.text);
    if (block.table) haystacks.push(...block.table.rows.map((row) => row.join(" · ")));
  }
  const needle = String(term || "").toLowerCase();
  const hit = haystacks.find((text) => String(text).toLowerCase().includes(needle));
  return clampText(hit || section.intro || section.subtitle || "", 84);
}

function currentRoute() {
  const raw = location.hash.replace(/^#/, "");
  const queryAt = raw.indexOf("?");
  const pathPart = queryAt >= 0 ? raw.slice(0, queryAt) : raw;
  const queryPart = queryAt >= 0 ? raw.slice(queryAt + 1) : "";
  const params = new URLSearchParams(queryPart);
  const segments = pathPart.split("/").filter(Boolean);
  const decodeSegment = (value) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  if (!segments.length) return { view: "atlas", query: params };
  if (segments[0] === "luoyang") return { view: "luoyang", query: params };
  if (segments[0] === "collection") return { view: "collection", query: params };
  if (segments[0] === "atlas") return { view: "atlas", query: params };
  if (segments[0] === "dungeon" && segments[1]) return { view: "dungeon", id: decodeSegment(segments[1]), query: params };
  if (segments[0] === "guide" && segments[1]) return { view: "guide", id: decodeSegment(segments[1]), query: params };
  if (segments[0] === "sects") return { view: "sects", query: params };
  if (segments[0] === "sect" && segments[1]) return { view: "sect", id: decodeSegment(segments[1]), query: params };
  if (segments[0] === "handbook") return { view: "handbook", section: segments[1] ? decodeSegment(segments[1]) : "", query: params };
  if (segments[0] === "boss" && segments[1]) return { view: "boss", id: decodeSegment(segments[1]), diff: params.get("d"), query: params };
  return { view: "atlas", query: params };
}

function redirectHash(hash) {
  history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  render();
}

/* ------------------------------------------------------------------ *
 * 门派图鉴：列表 / 筛选 / 功能矩阵
 * ------------------------------------------------------------------ */

function currentSectsTerms() {
  return String(state.sects.filter.q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function domToken(value) {
  return String(value ?? "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}

function kungfuDomId(sect, kf) {
  return `kf-${domToken(sect.id)}-${domToken(kf.id)}`;
}

function hbDomId(id) {
  return `hb-${domToken(id)}`;
}

function sectsStatsHtml() {
  const stats = state.sects.stats || { sects: 0, kungfus: 0, utilities: {} };
  const categories = UTILITY_META.filter((meta) => (stats.utilities[meta.key] || 0) > 0).length;
  return `<dl class="sects-hero__stats" aria-label="门派图鉴数据">
    <div><dt>门派 / 流派</dt><dd><strong>${stats.sects}</strong><span>条</span></dd></div>
    <div><dt>可切心法</dt><dd><strong>${stats.kungfus}</strong><span>个</span></dd></div>
    <div><dt>开团功能</dt><dd><strong>${categories}</strong><span>类</span></dd></div>
  </dl>`;
}

function sectsSwitchHtml() {
  const view = state.sects.filter.view;
  return `<nav class="sects-switch" aria-label="门派图鉴视图切换">
    <a class="sects-switch__tab${view === "list" ? " is-active" : ""}" href="${sectsHref({ view: "list" })}" aria-current="${view === "list" ? "page" : "false"}">${icon("badge", 17)}门派卡片</a>
    <a class="sects-switch__tab${view === "matrix" ? " is-active" : ""}" href="${sectsHref({ view: "matrix" })}" aria-current="${view === "matrix" ? "page" : "false"}">${icon("grid", 17)}功能速查表</a>
  </nav>`;
}

function sectsHeroHtml() {
  return `<section class="sects-hero">
    <div class="wrap">
      <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">PVE 手册</a><span aria-hidden="true">/</span><span aria-current="page">门派图鉴</span></nav>
      <div class="sects-hero__grid">
        <div class="sects-hero__copy">
          <p class="kicker">剑网3 · 旗舰服</p>
          <h1 class="sects-hero__title">门派图鉴</h1>
          <p class="sects-hero__lead">二十一个门派与流派，三十三个心法。<br />按职责、远近战与开团功能，找到这一车缺的那个人。</p>
          <p class="sects-hero__sub">每个心法都写明定位、资源、开团注意与团长视角；开团功能按「驱散、打断、团队减伤、单体减伤、团队增益、复活与战复、位移、特殊工具」分类，没有的类别不写。</p>
        </div>
        ${sectsStatsHtml()}
      </div>
      ${sectsSwitchHtml()}
    </div>
  </section>`;
}

function sectsChipHtml(attr, value, label, active, count) {
  const countHtml = count == null ? "" : `<span class="filter-chip__n">${count}</span>`;
  return `<button class="filter-chip${active ? " is-active" : ""}${count === 0 && !active ? " is-empty" : ""}" type="button" ${attr}="${esc(value)}" aria-pressed="${active}">${esc(label)}${countHtml}</button>`;
}

function sectsFilterRowsHtml() {
  const f = state.sects.filter;
  const roleRow = [["all", "全部"], ["tank", "防御"], ["healer", "治疗"], ["dps", "输出"]]
    .map(([value, label]) => sectsChipHtml("data-sf-role", value, label, f.role === value, sectsFacetCount("role", value)))
    .join("");
  const rangeRow = [["all", "全部"], ["melee", "近战"], ["ranged", "远程"]]
    .map(([value, label]) => sectsChipHtml("data-sf-range", value, label, f.range === value, sectsFacetCount("range", value)))
    .join("");
  const damageRow = [["all", "全部"], ["外功", "外功"], ["内功", "内功"], ["治疗", "治疗"]]
    .map(([value, label]) => sectsChipHtml("data-sf-damage", value, label, f.damage === value, sectsFacetCount("damage", value)))
    .join("");
  const funcRow = [
    sectsChipHtml("data-sf-func", "all", "全部", f.funcs.size === 0, sectsFacetCount("func", "all")),
    ...UTILITY_META.map((meta) => sectsChipHtml("data-sf-func", meta.key, meta.label, f.funcs.has(meta.key), sectsFacetCount("func", meta.key))),
  ].join("");
  const favChip = `<button class="filter-chip filter-chip--fav${f.fav ? " is-active" : ""}" type="button" data-sf-fav aria-pressed="${f.fav}">${icon("star", 14)}只看收藏的门派<span class="filter-chip__n">${state.sectFavorites.size}</span></button>`;
  return `<div class="filter-rows sects-filterrows">
    <div class="filter-row" role="group" aria-label="职责"><span class="filter-row__label">职责</span><div class="filter-chips">${roleRow}</div></div>
    <div class="filter-row" role="group" aria-label="攻击距离"><span class="filter-row__label">范围</span><div class="filter-chips">${rangeRow}</div></div>
    <div class="filter-row" role="group" aria-label="伤害类型"><span class="filter-row__label">伤害</span><div class="filter-chips">${damageRow}</div></div>
    <div class="filter-row filter-row--func" role="group" aria-label="开团功能"><span class="filter-row__label">功能</span><div class="filter-chips">${funcRow}${favChip}</div></div>
  </div>`;
}

function sectsToolbarHtml() {
  const f = state.sects.filter;
  return `<section class="sects-tools" aria-label="门派搜索与筛选">
    <div class="atlas-tools__top sects-tools__top">
      <div class="atlas-search atlas-search--list sects-search">
        <label class="sr-only" for="sects-search">搜索门派、心法、别称或技能名</label>
        <span class="atlas-search__icon" aria-hidden="true">${icon("search", 19)}</span>
        <input id="sects-search" class="atlas-search__input" type="search" placeholder="搜门派、心法、别称或技能名…" value="${esc(f.q)}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="sects-results" />
        <button class="atlas-search__clear" type="button" data-action="sects-search-clear" aria-label="清空搜索" ${f.q ? "" : "hidden"}>${icon("close", 16)}</button>
      </div>
      <p class="sects-tools__hint">支持搜门派别称、心法名与开团技能名</p>
    </div>
    <div id="sects-filter-rows">${sectsFilterRowsHtml()}</div>
  </section>`;
}

function sectsActiveHtml() {
  const f = state.sects.filter;
  const active = [];
  if (f.q.trim()) active.push(["q", `关键词：${f.q.trim()}`]);
  if (f.role !== "all") active.push(["role", `职责：${roleLabelOf(f.role)}`]);
  if (f.range !== "all") active.push(["range", `范围：${rangeLabelOf(f.range)}`]);
  if (f.damage !== "all") active.push(["damage", `伤害：${f.damage}`]);
  for (const key of f.funcs) {
    const meta = UTILITY_BY_KEY.get(key);
    if (meta) active.push([`func:${key}`, `功能：${meta.label}`]);
  }
  if (f.fav) active.push(["fav", "只看收藏的门派"]);
  if (!active.length) return `<div class="atlas-active atlas-active--none"><span class="atlas-active__hint">可以按职责、范围、伤害类型、功能标签继续缩小范围。</span></div>`;
  return `<div class="atlas-active" aria-label="已选条件"><span class="atlas-active__label">已选条件</span>${active
    .map(([key, label]) => `<button class="atlas-active__chip" type="button" data-sects-remove="${esc(key)}" aria-label="移除条件：${esc(label)}">${esc(label)}${icon("close", 12)}</button>`)
    .join("")}<button class="atlas-active__clear" type="button" data-action="sects-reset">清除全部</button></div>`;
}

function sectsUtilityBrief(kf) {
  const cats = UTILITY_META.filter((meta) => kungfuHasFunction(kf, meta.key));
  if (!cats.length) return "";
  return `<span class="sect-kf__utils" aria-label="开团功能">${cats
    .map((meta) => `<i class="util-dot util-dot--${meta.key}" title="${esc(meta.label)}：${esc((kf.utilities[meta.key] || []).map((skill) => skill.name).join("、"))}">${esc(meta.glyph)}</i>`)
    .join("")}</span>`;
}

function sectCardHtml(entry, index) {
  const { sect, kungfus } = entry;
  const terms = currentSectsTerms();
  const filtered = kungfus.length !== sect.kungfus.length;
  return `<article class="sect-card" style="--sect-color:${esc(sect.color)};--i:${Math.min(index, 9)}">
    <a class="sect-card__cover" href="#/sect/${encodeURIComponent(sect.id)}" tabindex="-1" aria-hidden="true">${sectCover(sect)}<span class="sect-card__cover-label">${esc(sect.type)} · ${sect.kungfus.length} 个心法</span></a>
    <div class="sect-card__body">
      <div class="sect-card__head">
        <span class="sect-card__badge">${sectBadge(sect, { size: 58 })}</span>
        <div class="sect-card__names">
          <p class="sect-card__meta"><span class="sect-card__type">${esc(sect.type)}</span>${sect.aliases.length ? `<span>别名 ${esc(sect.aliases.slice(0, 3).join(" / "))}</span>` : ""}</p>
          <h3 class="sect-card__name"><a href="#/sect/${encodeURIComponent(sect.id)}">${markText(sect.name, terms)}</a></h3>
        </div>
        ${sectFavButtonHtml(sect)}
      </div>
      <ul class="sect-card__kungfus">
        ${kungfus
          .map((kf) => {
            const hitSkills = terms.length
              ? Object.values(kf.utilities)
                  .flat()
                  .filter((skill) => terms.some((term) => `${skill.name} ${skill.effect} ${skill.note}`.toLowerCase().includes(term)))
                  .map((skill) => skill.name)
              : [];
            return `<li class="sect-kf"><a class="sect-kf__link" href="#/sect/${encodeURIComponent(sect.id)}?kf=${encodeURIComponent(kf.id)}">
              <strong class="sect-kf__name">${markText(kf.name, terms)}</strong>
              <span class="role-tag role-tag--${kf.role}">${esc(kf.roleLabel)}</span>
              <span class="sect-kf__meta">${esc([kf.rangeLabel, kf.damageType].filter(Boolean).join(" · "))}</span>
              ${sectsUtilityBrief(kf)}
              ${hitSkills.length ? `<span class="sect-kf__hit">命中技能：${markText([...new Set(hitSkills)].slice(0, 3).join(" / "), terms)}</span>` : ""}
            </a></li>`;
          })
          .join("")}
      </ul>
      <p class="sect-card__line">${esc(clampText(sect.tagline || sect.intro, 70))}</p>
      <div class="sect-card__foot">
        <span class="sect-card__count">${filtered ? `当前条件命中 ${kungfus.length} / ${sect.kungfus.length} 个心法` : `${sect.kungfus.length} 个心法`}</span>
        <a class="sect-card__cta" href="#/sect/${encodeURIComponent(sect.id)}">查看门派详情${icon("arrow", 15)}</a>
      </div>
    </div>
  </article>`;
}

function sectsMatrixHtml(entries) {
  const activeFunc = state.sects.filter.funcs.size === 1 ? [...state.sects.filter.funcs][0] : "";
  const cols = UTILITY_META;
  const body = entries
    .flatMap(({ sect, kungfus }) =>
      kungfus.map(
        (kf, i) => `<tr class="matrix-row" data-matrix-kf="${esc(kf.id)}">
          ${
            i === 0
              ? `<th scope="rowgroup" rowspan="${kungfus.length}" class="matrix-sect"><span class="matrix-sect__badge">${sectBadge(sect, { size: 34 })}</span><span class="matrix-sect__text"><a href="#/sect/${encodeURIComponent(sect.id)}">${esc(sect.name)}</a><small>${esc(sect.type)}</small></span></th>`
              : ""
          }
          <th scope="row" class="matrix-kf"><a href="#/sect/${encodeURIComponent(sect.id)}?kf=${encodeURIComponent(kf.id)}">${esc(kf.name)}</a><small>${esc(kf.rangeLabel)}${kf.rangeLabel && kf.damageType ? " · " : ""}${esc(kf.damageType)}</small></th>
          <td class="matrix-role"><span class="role-tag role-tag--${kf.role}">${esc(kf.roleLabel)}</span></td>
          ${cols
            .map((meta) => {
              const skills = kf.utilities[meta.key] || [];
              if (!skills.length) return `<td class="matrix-cell"><span class="matrix-no" aria-label="没有${esc(meta.label)}技能">—</span></td>`;
              const names = skills.map((skill) => skill.name).join("、");
              return `<td class="matrix-cell${activeFunc === meta.key ? " is-active" : ""}"><span class="matrix-yes has" title="${esc(meta.label)}：${esc(names)}" aria-label="${esc(meta.label)}：${esc(names)}"><b aria-hidden="true">✓</b><i>${skills.length}</i></span></td>`;
            })
            .join("")}
        </tr>`,
      ),
    )
    .join("");
  return `<div class="matrix-scroll" tabindex="0" role="region" aria-label="门派开团功能速查表，可横向滚动">
    <table class="func-matrix">
      <caption class="sr-only">行是门派与心法，列是职责与开团功能。对勾后的数字是可用的技能数，悬停或读屏可听技能名。</caption>
      <thead><tr>
        <th scope="col" class="matrix-sect">门派</th>
        <th scope="col" class="matrix-kf">心法</th>
        <th scope="col" class="matrix-role">职责</th>
        ${cols.map((meta) => `<th scope="col" class="matrix-fn${activeFunc === meta.key ? " is-active" : ""}">${esc(meta.label)}</th>`).join("")}
      </tr></thead>
      <tbody>${body}</tbody>
    </table>
  </div>
  <p class="matrix-legend"><span class="matrix-yes has"><b aria-hidden="true">✓</b><i>2</i></span> 有该功能，数字是可用技能数 · <span class="matrix-no">—</span> 没有收录该功能。点门派或心法名字进入详情；点上方功能标签可按功能筛。</p>`;
}

function sectsEmptyHtml() {
  return `<div class="atlas-empty sects-empty"><span class="atlas-empty__seal" aria-hidden="true">空</span><h3>没有符合当前条件的门派</h3><p>放宽一项筛选，或者换个短一点的关键词；也可以从功能标签里取消一个条件再翻。</p><div class="atlas-empty__actions"><button class="btn btn-ink" type="button" data-action="sects-reset">清除全部条件</button></div></div>`;
}

function sectsResultsInnerHtml() {
  const entries = filterSects(state.sects.filter);
  const summary = filteredSectsSummary(entries);
  const view = state.sects.filter.view;
  const head = `<div class="sects-results__head">
    <p class="sects-result-count" role="status">共 <strong>${summary.sects}</strong> 个门派 / 流派 · <strong>${summary.kungfus}</strong> 个心法</p>
    <p class="sects-result-view">${view === "matrix" ? "功能速查表：勾选数 = 可用技能数" : "门派卡片：点名字进详情，点功能标签筛人"}</p>
  </div>`;
  if (!entries.length) return head + sectsEmptyHtml();
  if (view === "matrix") return head + sectsMatrixHtml(entries);
  return head + `<div class="sects-grid">${entries.map(sectCardHtml).join("")}</div>`;
}

function refreshSectsPage(focusSelector = "") {
  const rows = document.getElementById("sects-filter-rows");
  if (rows) rows.innerHTML = sectsFilterRowsHtml();
  const active = document.getElementById("sects-active");
  if (active) active.innerHTML = sectsActiveHtml();
  const results = document.getElementById("sects-results");
  if (results) results.innerHTML = sectsResultsInnerHtml();
  syncSectsUrl();
  if (focusSelector) requestAnimationFrame(() => document.querySelector(focusSelector)?.focus({ preventScroll: true }));
}

function sectsRecentHtml() {
  const items = state.sectRecent.map((record) => state.sects.byId.get(record.id)).filter(Boolean);
  if (!items.length) return "";
  return `<section class="sects-recent" aria-labelledby="sects-recent-title">
    <div class="wrap">
      <div class="sects-recent__head">
        <h2 id="sects-recent-title">最近翻阅的门派</h2>
        <button class="atlas-text-btn" type="button" data-action="sect-clear-recent">${icon("trash", 15)}清除最近浏览</button>
      </div>
      <ol class="sects-recent__list">
        ${items
          .map(
            (sect) => `<li><a class="recent-sect" href="#/sect/${encodeURIComponent(sect.id)}"><span class="recent-sect__badge">${sectBadge(sect, { size: 42 })}</span><span class="recent-sect__text"><strong>${esc(sect.name)}</strong><small>${esc(sect.type)} · ${esc(sect.kungfus.slice(0, 2).map((kf) => kf.name).join(" / "))}</small></span></a></li>`,
          )
          .join("")}
      </ol>
    </div>
  </section>`;
}

function renderSects() {
  const mainEl = document.getElementById("main");
  if (!mainEl) return;
  mainEl.innerHTML = `<div class="sects-page">
    ${sectsHeroHtml()}
    ${sectsRecentHtml()}
    <section class="sects-browse" aria-label="门派列表与筛选">
      <div class="wrap">
        ${sectsToolbarHtml()}
        <div id="sects-active">${sectsActiveHtml()}</div>
        <div id="sects-results">${sectsResultsInnerHtml()}</div>
      </div>
    </section>
  </div>`;
  document.title = state.sects.filter.view === "matrix" ? "功能速查表 · 门派图鉴 · 剑网3 PVE 手册" : "门派图鉴 · 剑网3 PVE 手册";
  updateSectFavUi("");
  scrollWindowInstant(0);
}

function sectsLoadingHtml() {
  return `<div class="atlas atlas--loading"><div class="wrap atlas-loading"><p class="atlas-loading__text" role="status">正在翻开门派图鉴…</p><div class="atlas-skel-grid">${Array.from({ length: 6 }, () => `<div class="atlas-skel-card" aria-hidden="true"><span class="atlas-skel-card__cover"></span><span class="atlas-skel-card__line"></span><span class="atlas-skel-card__line atlas-skel-card__line--short"></span></div>`).join("")}</div></div></div>`;
}

function sectsErrorHtml() {
  return `<section class="error-state wrap"><span class="error-seal" aria-hidden="true">门</span><h1>门派图鉴没能翻开</h1><p>可能是本地资料读取失败或文件暂时不可用。可以重试一次，或先回到副本图鉴。</p><div class="error-state__actions"><button class="btn btn-ink" type="button" data-action="sects-retry">重新读取</button><a class="btn btn-ghost" href="#/">回到首页</a></div></section>`;
}

function sectsMissingHtml() {
  return `<section class="error-state wrap"><span class="error-seal" aria-hidden="true">门</span><h1>没有找到这个门派</h1><p>链接里的门派编号不在当前图鉴里，可能是地址抄错了。回到门派图鉴重新找一位。</p><div class="error-state__actions"><a class="btn btn-ink" href="#/sects">回到门派图鉴</a></div></section>`;
}

/* ------------------------------------------------------------------ *
 * 门派详情
 * ------------------------------------------------------------------ */

function utilitySkillHtml(skill) {
  return `<li class="utility-skill">
    <strong class="utility-skill__name">${esc(skill.name)}</strong>
    ${skill.effect ? `<p class="utility-skill__effect">${esc(skill.effect)}</p>` : ""}
    ${skill.note ? `<p class="utility-skill__note"><span>限制</span>${esc(skill.note)}</p>` : ""}
  </li>`;
}

function utilityGroupsHtml(kf) {
  const groups = UTILITY_META.filter((meta) => kungfuHasFunction(kf, meta.key));
  if (!groups.length) {
    return `<p class="utility-none">门派图鉴还没有列出这个心法的开团功能。实际技能以游戏内说明为准。</p>`;
  }
  return groups
    .map(
      (meta) => `<section class="utility-group" aria-labelledby="util-${esc(meta.key)}">
        <header class="utility-group__head">
          <span class="utility-group__glyph" aria-hidden="true">${esc(meta.glyph)}</span>
          <div class="utility-group__title"><h4 id="util-${esc(meta.key)}">${esc(meta.label)}</h4><p>${esc(meta.desc)}</p></div>
          <span class="utility-group__n">${(kf.utilities[meta.key] || []).length} 个技能</span>
        </header>
        <ul class="utility-skills">${(kf.utilities[meta.key] || []).map(utilitySkillHtml).join("")}</ul>
      </section>`,
    )
    .join("");
}

function kungfuBlockHtml(sect, kf, index, total) {
  const tags = [
    `<span class="role-tag role-tag--${kf.role}">${esc(kf.roleLabel)}</span>`,
    kf.rangeLabel ? `<span class="kf-meta">${esc(kf.rangeLabel)}</span>` : "",
    kf.damageType ? `<span class="kf-meta">${esc(kf.damageType)}</span>` : "",
    kf.primaryAttribute ? `<span class="kf-meta">主属性 · ${esc(kf.primaryAttribute)}</span>` : "",
    kf.resource ? `<span class="kf-meta">资源 · ${esc(kf.resource)}</span>` : "",
  ]
    .filter(Boolean)
    .join("");
  return `<section class="kungfu-block" id="${kungfuDomId(sect, kf)}" data-kungfu="${esc(kf.id)}" aria-labelledby="kf-title-${domToken(kf.id)}">
    <header class="kungfu-head">
      <div class="kungfu-head__top">
        <div class="kungfu-head__copy">
          <p class="kungfu-head__no">心法 ${pad2(index + 1)} / ${pad2(total)}</p>
          <h2 class="kungfu-head__name" id="kf-title-${domToken(kf.id)}">${esc(kf.name)}</h2>
          ${kf.aliases.length ? `<p class="kungfu-head__aliases">别称：${esc(kf.aliases.join(" / "))}</p>` : ""}
          <div class="kungfu-tags">${tags}</div>
        </div>
        ${kf.oneLiner ? `<p class="kungfu-oneliner">${esc(kf.oneLiner)}</p>` : ""}
      </div>
    </header>
    <div class="kungfu-grid">
      <div class="kungfu-main">
        ${kf.overview ? `<p class="kungfu-overview">${esc(kf.overview)}</p>` : ""}
        ${kf.strengths.length || kf.watch.length
          ? `<div class="kungfu-points">
              ${kf.strengths.length ? `<section class="kungfu-points__col kungfu-points__col--good" aria-label="心法优势"><h3>心法优势</h3><ul>${kf.strengths.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></section>` : ""}
              ${kf.watch.length ? `<section class="kungfu-points__col kungfu-points__col--watch" aria-label="开团注意"><h3>开团注意</h3><ul>${kf.watch.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></section>` : ""}
            </div>`
          : ""}
        ${kf.raidLeaderNote ? `<aside class="leader-note" aria-label="团长视角"><span class="leader-note__label">团长视角</span><p>${esc(kf.raidLeaderNote)}</p></aside>` : ""}
      </div>
      <aside class="kungfu-utils" aria-label="${esc(kf.name)} 开团功能速查">
        <header class="kungfu-utils__head"><p class="kicker">开团功能速查</p><h3>${esc(kf.name)} 能做什么</h3></header>
        ${utilityGroupsHtml(kf)}
      </aside>
    </div>
  </section>`;
}

function sectRelatedHtml(sect) {
  const index = state.sects.items.findIndex((item) => item.id === sect.id);
  if (index < 0) return "";
  const prev = state.sects.items[(index - 1 + state.sects.items.length) % state.sects.items.length];
  const next = state.sects.items[(index + 1) % state.sects.items.length];
  if (!prev || !next || prev.id === next.id) return "";
  return `<nav class="sect-related" aria-label="相邻门派">
    <a class="sect-related__link" href="#/sect/${encodeURIComponent(prev.id)}"><small>上一个</small><strong>${esc(prev.name)}</strong><span>${esc(prev.kungfus.map((kf) => kf.name).join(" / "))}</span></a>
    <a class="sect-related__link sect-related__link--next" href="#/sect/${encodeURIComponent(next.id)}"><small>下一个</small><strong>${esc(next.name)}</strong><span>${esc(next.kungfus.map((kf) => kf.name).join(" / "))}</span></a>
  </nav>`;
}

function sectDetailHtml(sect) {
  const kungfus = sect.kungfus;
  return `<div class="sect-page" style="--sect-color:${esc(sect.color)}">
    <header class="sect-hero">
      <div class="sect-hero__cover" aria-hidden="true">${sectCover(sect, { className: "sect-cover--hero" })}</div>
      <div class="wrap sect-hero__inner">
        <nav class="atlas-crumbs sect-crumbs" aria-label="面包屑"><a href="#/">PVE 手册</a><span aria-hidden="true">/</span><a href="#/sects">门派图鉴</a><span aria-hidden="true">/</span><span aria-current="page">${esc(sect.name)}</span></nav>
        <div class="sect-hero__grid">
          <div class="sect-hero__badge">${sectBadge(sect, { size: 216 })}</div>
          <div class="sect-hero__copy">
            <p class="sect-hero__meta"><span class="sect-type">${esc(sect.type)}</span>${sect.aliases.length ? `<span>别名 · ${esc(sect.aliases.join(" / "))}</span>` : ""}</p>
            <h1 class="sect-hero__title">${esc(sect.name)}</h1>
            ${sect.tagline ? `<p class="sect-hero__tagline">${esc(sect.tagline)}</p>` : ""}
            ${sect.intro ? `<p class="sect-hero__intro">${esc(sect.intro)}</p>` : ""}
            <div class="sect-hero__actions">
              ${sectFavButtonHtml(sect, true)}
              <button class="btn btn-ghost sect-share" type="button" data-share-sect="${esc(sect.id)}">${icon("share", 16)}复制分享链接</button>
              <a class="btn btn-ghost" href="#/sects">${icon("chevronLeft", 16)}返回门派图鉴</a>
            </div>
          </div>
        </div>
        <nav class="sect-kfjump" aria-label="心法锚点">
          <span class="sect-kfjump__label">心法</span>
          ${kungfus
            .map(
              (kf) => `<a class="sect-kfjump__item" href="#/sect/${encodeURIComponent(sect.id)}?kf=${encodeURIComponent(kf.id)}" data-kfjump="${esc(kf.id)}"><strong>${esc(kf.name)}</strong><span>${esc(kf.roleLabel)} · ${esc(kf.rangeLabel || kf.damageType)}</span></a>`,
            )
            .join("")}
          <button class="sect-kfjump__item sect-kfjump__matrix" type="button" data-action="sect-open-matrix" data-funcs="${esc([...new Set(kungfus.flatMap((kf) => UTILITY_META.filter((meta) => kungfuHasFunction(kf, meta.key)).map((meta) => meta.key)))].join(","))}">在功能速查表里看${icon("arrow", 14)}</button>
        </nav>
      </div>
    </header>
    <div class="wrap sect-body">
      ${kungfus.map((kf, index) => kungfuBlockHtml(sect, kf, index, kungfus.length)).join("")}
      ${sectRelatedHtml(sect)}
      <p class="sect-footnote">门派定位与开团功能整理自公开资料，仅供团队参考；具体技能效果、范围与冷却以游戏内说明为准。</p>
    </div>
  </div>`;
}

function scrollToKungfu(sect, kfId, smooth = true) {
  const el = document.getElementById(`kf-${domToken(sect.id)}-${domToken(kfId)}`);
  if (!el) return;
  el.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
  el.classList.add("is-target");
  document.querySelectorAll("[data-kfjump]").forEach((link) => {
    const on = link.getAttribute("data-kfjump") === kfId;
    link.classList.toggle("is-active", on);
    if (on) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  window.setTimeout(() => el.classList.remove("is-target"), 2200);
}

function renderSect(sect, route) {
  const mainEl = document.getElementById("main");
  if (!mainEl) return;
  mainEl.innerHTML = sectDetailHtml(sect);
  document.title = `${sect.name} · 门派图鉴 · 剑网3 PVE 手册`;
  scrollWindowInstant(0);
  const kfId = route && route.query ? route.query.get("kf") : "";
  if (kfId && sect.kungfus.some((kf) => kf.id === kfId)) {
    requestAnimationFrame(() => scrollToKungfu(sect, kfId, false));
  }
}

/* ------------------------------------------------------------------ *
 * 开团手册
 * ------------------------------------------------------------------ */

const HANDBOOK_FUNCTION_LINKS = {
  "before-raid": ["raidBuff", "raidMitigation"],
  roster: ["raidBuff", "singleMitigation"],
  dispel: ["dispel"],
  interrupt: ["interrupt"],
  mitigation: ["raidMitigation", "singleMitigation"],
  "battle-rez": ["revive"],
  command: ["interrupt", "raidMitigation"],
  terms: ["dispel"],
  progression: ["raidBuff"],
};

function handbookFunctionLinksHtml(section) {
  const keys = HANDBOOK_FUNCTION_LINKS[section.id] || [];
  if (!keys.length) return "";
  return `<nav class="hb-section__func" aria-label="按功能找门派"><span>按功能找门派</span>${keys
    .map((key) => {
      const meta = UTILITY_BY_KEY.get(key);
      return `<a href="#/sects?func=${encodeURIComponent(key)}">${esc(meta.label)}${icon("arrow", 13)}</a>`;
    })
    .join("")}</nav>`;
}

function handbookTableHtml(table, label) {
  if (!table || !table.rows.length) return "";
  const headers = table.headers.length ? table.headers : [];
  return `<div class="hb-table-wrap" tabindex="0" role="region" aria-label="${esc(label)}，可横向滚动">
    <table class="hb-table">
      ${headers.length ? `<thead><tr>${headers.map((cell) => `<th scope="col">${esc(cell)}</th>`).join("")}</tr></thead>` : ""}
      <tbody>${table.rows
        .map(
          (row) => `<tr>${row.map((cell, cellIndex) => (cellIndex === 0 ? `<th scope="row">${esc(cell)}</th>` : `<td>${esc(cell)}</td>`)).join("")}</tr>`,
        )
        .join("")}</tbody>
    </table>
  </div>`;
}

function handbookCardsHtml(cards) {
  return `<div class="hb-cards">${cards
    .map(
      (card) => `<article class="hb-card">
        ${card.tag ? `<span class="hb-card__tag">${esc(card.tag)}</span>` : ""}
        <h4 class="hb-card__title">${esc(card.title)}</h4>
        ${card.text ? `<p class="hb-card__text">${esc(card.text)}</p>` : ""}
      </article>`,
    )
    .join("")}</div>`;
}

function handbookBlockHtml(block, section, blockIndex) {
  const parts = [];
  if (block.paragraphs.length) parts.push(`<div class="hb-paras">${block.paragraphs.map((text) => `<p>${esc(text)}</p>`).join("")}</div>`);
  if (block.bullets.length) parts.push(`<ul class="hb-bullets">${block.bullets.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`);
  if (block.steps.length) parts.push(`<ol class="hb-steps">${block.steps.map((item, index) => `<li><span class="hb-steps__no" aria-hidden="true">${index + 1}</span><p>${esc(item)}</p></li>`).join("")}</ol>`);
  if (block.cards.length) parts.push(handbookCardsHtml(block.cards));
  if (block.table) parts.push(handbookTableHtml(block.table, `${section.title} · ${block.heading || "表格"}`));
  if (!parts.length) return "";
  return `<div class="hb-block" data-hb-block="${blockIndex}">
    ${block.heading ? `<h3 class="hb-heading">${esc(block.heading)}</h3>` : ""}
    ${parts.join("")}
  </div>`;
}

function handbookSectionHtml(section, index) {
  return `<section class="hb-section" id="${hbDomId(section.id)}" data-hb-section="${esc(section.id)}" aria-labelledby="hb-title-${domToken(section.id)}">
    <header class="hb-section__head">
      <div class="hb-section__top">
        <p class="hb-section__no">第 ${CN_NUM[index + 1] || index + 1} 章</p>
        <button class="hb-share" type="button" data-copy-hb="${esc(section.id)}" aria-label="复制「${esc(section.title)}」的章节链接">${icon("share", 15)}复制锚点</button>
      </div>
      <h2 class="hb-section__title" id="hb-title-${domToken(section.id)}">${esc(section.title)}</h2>
      ${section.subtitle ? `<p class="hb-section__sub">${esc(section.subtitle)}</p>` : ""}
      ${section.intro ? `<p class="hb-section__intro">${esc(section.intro)}</p>` : ""}
      ${handbookFunctionLinksHtml(section)}
    </header>
    <div class="hb-section__body">${section.blocks.map((block, blockIndex) => handbookBlockHtml(block, section, blockIndex)).join("")}</div>
  </section>`;
}

function handbookTocInnerHtml() {
  const data = state.handbook.data;
  if (!data) return "";
  return `<ol class="hb-toc">${data.sections
    .map(
      (section, index) => `<li><a href="#/handbook/${encodeURIComponent(section.id)}" data-hb-toc="${esc(section.id)}"><span class="hb-toc__no">${pad2(index + 1)}</span><span class="hb-toc__text"><strong>${esc(section.title)}</strong><small>${esc(section.subtitle)}</small></span></a></li>`,
    )
    .join("")}</ol>`;
}

function handbookHtml(data, route) {
  const sectionId = route && route.section ? route.section : "";
  return `<div class="hb-page">
    <header class="hb-hero">
      <div class="wrap">
        <nav class="atlas-crumbs" aria-label="面包屑"><a href="#/">PVE 手册</a><span aria-hidden="true">/</span><span aria-current="page">开团手册</span></nav>
        <p class="kicker">给团长和回归玩家</p>
        <h1 class="hb-hero__title">${esc(data.title)}</h1>
        ${data.subtitle ? `<p class="hb-hero__subtitle">${esc(data.subtitle)}</p>` : ""}
        ${data.intro ? `<p class="hb-hero__intro">${esc(data.intro)}</p>` : ""}
        <ul class="hb-hero__meta" aria-label="手册概况"><li><strong>${data.sections.length}</strong> 章</li><li><strong>${data.quickStart.length}</strong> 件开团前的事</li><li>目录可检索 · 每章可复制锚点</li></ul>
      </div>
    </header>
    <div class="wrap hb-quickwrap">
      <section class="hb-quick" aria-labelledby="hb-quick-title">
        <header class="hb-quick__head">
          <p class="kicker">先看这里</p>
          <h2 id="hb-quick-title">开团前，先做完这几件事</h2>
          <p>六件事逐条确认，进本之后只做已经说好的事。</p>
        </header>
        <ol class="hb-quick__list">${data.quickStart.map((text, index) => `<li class="hb-quick__item"><span class="hb-quick__no" aria-hidden="true">${pad2(index + 1)}</span><p>${esc(text)}</p></li>`).join("")}</ol>
      </section>
      <section class="hb-findby" aria-labelledby="hb-findby-title">
        <div>
          <p class="kicker">团长速查</p>
          <h2 id="hb-findby-title">按功能找门派</h2>
          <p>看哪一章要派人做功能，直接跳到门派图鉴，按功能筛出有心法的人。</p>
        </div>
        <div class="hb-findby__chips">${UTILITY_META.map((meta) => `<a href="#/sects?func=${encodeURIComponent(meta.key)}"><span aria-hidden="true">${esc(meta.glyph)}</span>${esc(meta.label)}${icon("arrow", 13)}</a>`).join("")}</div>
      </section>
    </div>
    <div class="wrap hb-layout">
      <aside class="hb-aside" aria-label="手册目录">
        <div class="hb-aside__inner">
          <p class="hb-aside__label">目录</p>
          <label class="hb-aside__search">
            <span class="sr-only">搜索手册目录</span>
            ${icon("search", 16)}
            <input type="search" data-handbook-q placeholder="搜章节、口令或术语…" value="${esc(state.handbook.q)}" autocomplete="off" spellcheck="false" />
          </label>
          <p class="hb-aside__count" data-handbook-toc-count role="status">共 ${data.sections.length} 章</p>
          ${handbookTocInnerHtml()}
        </div>
      </aside>
      <div class="hb-main">
        <div class="hb-mobilebar">
          <button class="hb-mobilebar__toc" type="button" data-action="hb-drawer-open" aria-controls="drawer-root" aria-expanded="false">${icon("toc", 17)}目录</button>
          <span class="hb-mobilebar__now" data-hb-now>${esc(data.sections[0] ? data.sections[0].title : "")}</span>
          <label class="hb-mobilebar__search"><span class="sr-only">搜索手册目录</span>${icon("search", 16)}<input type="search" data-handbook-q placeholder="搜目录…" value="${esc(state.handbook.q)}" autocomplete="off" spellcheck="false" /></label>
        </div>
        ${data.sections.map((section, index) => handbookSectionHtml(section, index)).join("")}
        <footer class="hb-foot">
          <p>读完这一章，回到目录挑下一章；或者把这一页发给今晚的团长。</p>
          <button class="btn btn-ghost" type="button" data-scroll="top">${icon("up", 16)}回到顶部</button>
        </footer>
      </div>
    </div>
    <button class="hb-top" type="button" data-scroll="top" aria-label="回到顶部">${icon("up", 20)}</button>
  </div>`;
}

function applyHandbookTocFilter(value) {
  state.handbook.q = String(value ?? "");
  const term = state.handbook.q.trim().toLowerCase();
  document.querySelectorAll("input[data-handbook-q]").forEach((input) => {
    if (input.value !== state.handbook.q) input.value = state.handbook.q;
  });
  const data = state.handbook.data;
  if (!data) return { matches: 0, firstId: "" };
  let matches = 0;
  let firstId = "";
  document.querySelectorAll("[data-hb-toc]").forEach((link) => {
    const section = data.sections.find((item) => item.id === link.getAttribute("data-hb-toc"));
    const hit = !term || handbookSectionText(section).includes(term);
    link.classList.toggle("is-match", Boolean(term) && hit);
    link.classList.toggle("is-dim", Boolean(term) && !hit);
    if (term && hit) {
      matches += 1;
      if (!firstId) firstId = section.id;
    }
  });
  const label = term ? `命中 ${matches} / ${data.sections.length} 章` : `共 ${data.sections.length} 章`;
  document.querySelectorAll("[data-handbook-toc-count]").forEach((el) => {
    el.textContent = label;
  });
  return { matches, firstId };
}

function updateHandbookSpy() {
  const sections = [...document.querySelectorAll("[data-hb-section]")];
  if (!sections.length) return;
  const line = window.scrollY + 170;
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top + window.scrollY <= line) current = section;
    else break;
  }
  const id = current.getAttribute("data-hb-section");
  document.querySelectorAll("[data-hb-toc]").forEach((link) => {
    const on = link.getAttribute("data-hb-toc") === id;
    link.classList.toggle("is-current", on);
    if (on) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  const now = document.querySelector("[data-hb-now]");
  if (now) now.textContent = current.querySelector(".hb-section__title")?.textContent || "";
  const activeLink = document.querySelector(".hb-aside [data-hb-toc].is-current");
  const aside = activeLink ? activeLink.closest(".hb-aside__inner") : null;
  if (activeLink && aside && aside.scrollHeight > aside.clientHeight + 4) {
    const top = activeLink.offsetTop;
    if (top < aside.scrollTop + 30 || top + activeLink.offsetHeight > aside.scrollTop + aside.clientHeight - 30) {
      aside.scrollTop = Math.max(0, top - aside.clientHeight / 2);
    }
  }
}

function jumpToHandbookSection(id, smooth = true) {
  const el = document.getElementById(hbDomId(id));
  if (!el) return;
  if (state.handbook.drawer) closeDrawer(false);
  history.replaceState(null, "", `${location.pathname}${location.search}#/handbook/${encodeURIComponent(id)}`);
  el.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
  el.classList.add("is-flash");
  window.setTimeout(() => el.classList.remove("is-flash"), 1900);
}

function renderHandbook(route) {
  const mainEl = document.getElementById("main");
  const data = state.handbook.data;
  if (!mainEl || !data) return;
  mainEl.innerHTML = handbookHtml(data, route);
  document.title = `${data.title} · 剑网3 PVE 手册`;
  scrollWindowInstant(0);
  applyHandbookTocFilter(state.handbook.q || (route && route.query ? route.query.get("q") || "" : ""));
  updateHandbookSpy();
  if (route && route.section) {
    const exists = data.sections.some((section) => section.id === route.section);
    if (exists) requestAnimationFrame(() => jumpToHandbookSection(route.section, false));
  }
}

function handbookErrorHtml() {
  return `<section class="error-state wrap"><span class="error-seal" aria-hidden="true">册</span><h1>开团手册没能翻开</h1><p>可能是本地资料读取失败或文件暂时不可用。可以重试一次，或先在门派图鉴里按功能找人。</p><div class="error-state__actions"><button class="btn btn-ink" type="button" data-action="hb-retry">重新读取</button><a class="btn btn-ghost" href="#/sects">去门派图鉴</a></div></section>`;
}

/* ------------------------------------------------------------------ *
 * 全局渲染
 * ------------------------------------------------------------------ */

function updateNav(view) {
  const activeKey =
    view === "collection"
      ? "favorites"
      : view === "atlas" || view === "dungeon"
        ? "atlas"
        : view === "guide"
          ? "guide"
          : view === "sects" || view === "sect"
            ? "sects"
            : view === "handbook"
              ? "handbook"
              : "";
  document.querySelectorAll(".main-nav a[data-nav]").forEach((link) => {
    if (link.dataset.nav === activeKey) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.body.dataset.view = view;
  updateFavCount();
}

function render() {
  const route = currentRoute();
  const view = route.view;

  if (view === "luoyang") {
    const d = route.query.get("d");
    redirectHash(`#/guide/std-828${d ? `?d=${encodeURIComponent(d)}` : ""}`);
    return;
  }

  if (view === "boss") {
    const params = new URLSearchParams();
    if (route.diff) params.set("d", route.diff);
    if (route.id) params.set("boss", route.id);
    const query = params.toString();
    redirectHash(`#/guide/std-828${query ? `?${query}` : ""}`);
    return;
  }

  if (view === "sects") {
    updateNav("sects");
    if (!state.sects.loaded) {
      document.getElementById("main").innerHTML = state.sects.error ? sectsErrorHtml() : sectsLoadingHtml();
      document.title = state.sects.error ? "门派图鉴没能翻开 · 剑网3 PVE 手册" : "正在翻开门派图鉴 · 剑网3 PVE 手册";
      if (state.sects.error) return;
      if (!state.sects.loading) loadSectsData().then(() => render());
      return;
    }
    syncSectsFilterFromRoute(route);
    renderSects();
    return;
  }

  if (view === "sect") {
    updateNav("sects");
    if (!state.sects.loaded) {
      document.getElementById("main").innerHTML = state.sects.error ? sectsErrorHtml() : sectsLoadingHtml();
      if (state.sects.error) {
        document.title = "门派图鉴没能翻开 · 剑网3 PVE 手册";
        return;
      }
      if (!state.sects.loading) loadSectsData().then(() => render());
      return;
    }
    const sect = state.sects.byId.get(route.id);
    if (!sect) {
      document.getElementById("main").innerHTML = sectsMissingHtml();
      document.title = "没有找到这个门派 · 剑网3 PVE 手册";
      return;
    }
    recordSectRecent(sect.id);
    renderSect(sect, route);
    return;
  }

  if (view === "handbook") {
    updateNav("handbook");
    if (!state.handbook.loaded) {
      document.getElementById("main").innerHTML = state.handbook.error ? handbookErrorHtml() : atlasSkeletonHtml("正在翻开开团手册…");
      document.title = state.handbook.error ? "开团手册没能翻开 · 剑网3 PVE 手册" : "正在翻开开团手册 · 剑网3 PVE 手册";
      if (!state.handbook.error && !state.handbook.loading) loadHandbookData().then(() => render());
      return;
    }
    state.handbook.q = route.query.get("q") || state.handbook.q || "";
    renderHandbook(route);
    return;
  }

  if (view === "atlas" || view === "collection") {
    if (!state.atlas.loaded) {
      updateNav(view);
      if (state.atlas.error) renderAtlasError();
      else document.getElementById("main").innerHTML = atlasSkeletonHtml();
      return;
    }
    syncAtlasFilterFromRoute(route);
    renderAtlas(view);
    updateNav(view);
    document.title = view === "collection" ? "我的收藏 · 剑网3 PVE 手册" : "副本图鉴 · 剑网3 PVE 手册 — 旗舰服全副本目录与原创精编攻略";
    scrollWindowInstant(0);
    if (view === "atlas" && route.query.get("scroll") === "curated") {
      const shelf = document.getElementById("atlas-curated");
      if (shelf) requestAnimationFrame(() => shelf.scrollIntoView({ behavior: "instant", block: "start" }));
    }
    return;
  }

  if (view === "dungeon") {
    if (!state.atlas.loaded) {
      updateNav("atlas");
      if (state.atlas.error) renderAtlasError();
      else document.getElementById("main").innerHTML = atlasSkeletonHtml("正在翻开副本档案…");
      return;
    }
    const dungeon = state.atlas.byId.get(route.id);
    if (!dungeon) {
      renderDungeonMissing();
      updateNav("atlas");
      return;
    }
    recordRecent(dungeon.id);
    renderDungeon(dungeon);
    updateNav("atlas");
    document.title = `${dungeon.name} · 副本图鉴`;
    scrollWindowInstant(0);
    return;
  }

  if (view === "guide") {
    updateNav("guide");
    const loadedHere = state.guide.data && state.guide.id === route.id;
    if (!loadedHere) {
      if (state.guide.error && state.guide.id === route.id && !state.guide.loading) {
        document.title = "原创精编没能翻开 · 剑网三副本图鉴";
        document.getElementById("main").innerHTML = guideErrorHtml();
        return;
      }
      document.getElementById("main").innerHTML = guideSkeletonHtml();
      document.title = "正在翻开原创精编 · 剑网三副本图鉴";
      if (!state.guide.loading || state.guide.id !== route.id) ensureGuideLoad(route.id);
      return;
    }
    const requestedDiff = route.query.get("d");
    const hasRequestedDiff = Boolean(requestedDiff) && state.guide.data.difficulties.some((d) => d.id === requestedDiff);
    if (requestedDiff && !hasRequestedDiff) {
      state.guide.diff = "";
      document.getElementById("main").innerHTML = guideUnavailableHtml(state.guide.data, requestedDiff);
      document.title = `${state.guide.data.name} · 原创精编制作中 · 剑网三副本图鉴`;
      scrollWindowInstant(0);
      return;
    }
    state.guide.diff = guideDiffFor(state.guide.data, requestedDiff);
    renderGuide();
    const bossQuery = route.query.get("boss");
    if (bossQuery) scrollToGuideBoss(bossQuery);
    else scrollWindowInstant(0);
    return;
  }
}

/* ------------------------------------------------------------------ *
 * 事件
 * ------------------------------------------------------------------ */

function isEditable(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest("input, textarea, select")) return true;
  return target instanceof HTMLElement && target.isContentEditable;
}

function trapFocus(root, event) {
  if (!root) return;
  const items = [...root.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter(
    (el) => el.getClientRects().length > 0,
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (!root.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function handleAtlasSearchInput(input) {
  if (!input) return;
  state.atlas.filter.q = input.value;
  state.atlas.visible = ATLAS_PAGE_SIZE;
  syncAtlasUrl();
  document.querySelectorAll("input[data-atlas-q]").forEach((other) => {
    if (other !== input && other.value !== input.value) other.value = input.value;
  });
  const filters = document.getElementById("atlas-filters");
  if (filters) filters.innerHTML = atlasFiltersHtml();
  const results = document.getElementById("atlas-results");
  if (results) results.innerHTML = atlasResultsHtml();
  document.querySelectorAll('.atlas-search [data-action="atlas-search-clear"]').forEach((button) => {
    button.hidden = !input.value;
  });
}

async function handleAtlasCopy(kind, id) {
  const dungeon = state.atlas.byId.get(id);
  if (!dungeon) return;
  if (kind === "name") {
    const ok = await copyText(dungeon.name);
    showToast(ok ? `已复制副本名 · ${dungeon.name}` : "没复制上，请长按文字手动复制");
    return;
  }
  const url = `${location.origin}${location.pathname}${location.search}#/dungeon/${encodeURIComponent(id)}`;
  const ok = await copyText(url);
  showToast(ok ? "已复制分享链接" : "没复制上，请长按地址栏手动复制");
}

async function retryAtlas() {
  state.atlas.error = false;
  document.getElementById("main").innerHTML = atlasSkeletonHtml();
  await loadAtlasData();
  render();
}

function jumpToGuideAnchor(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (state.guide.drawer) closeDrawer(false);
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.add("is-flash");
  window.setTimeout(() => el.classList.remove("is-flash"), 1900);
}

function bindGlobalEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const scopeButton = target.closest("[data-search-scope]");
    if (scopeButton) {
      event.preventDefault();
      setPortalSearchScope(scopeButton.getAttribute("data-search-scope") || "local");
      return;
    }

    const sectFavButton = target.closest("[data-sect-fav]");
    if (sectFavButton) {
      event.preventDefault();
      toggleSectFavorite(sectFavButton.getAttribute("data-sect-fav") || "");
      return;
    }

    const sectFilterButton = target.closest("[data-sf-role], [data-sf-range], [data-sf-damage]");
    if (sectFilterButton) {
      event.preventDefault();
      let key = "role";
      if (sectFilterButton.hasAttribute("data-sf-range")) key = "range";
      else if (sectFilterButton.hasAttribute("data-sf-damage")) key = "damage";
      const value = sectFilterButton.getAttribute(`data-sf-${key}`) || "all";
      state.sects.filter[key] = value;
      refreshSectsPage(`[data-sf-${key}="${cssEscape(value)}"]`);
      return;
    }

    const sectFuncButton = target.closest("[data-sf-func]");
    if (sectFuncButton) {
      event.preventDefault();
      const value = sectFuncButton.getAttribute("data-sf-func") || "all";
      if (value === "all") state.sects.filter.funcs.clear();
      else if (state.sects.filter.funcs.has(value)) state.sects.filter.funcs.delete(value);
      else state.sects.filter.funcs.add(value);
      refreshSectsPage(`[data-sf-func="${cssEscape(value)}"]`);
      return;
    }

    const sectFavFilter = target.closest("[data-sf-fav]");
    if (sectFavFilter) {
      event.preventDefault();
      state.sects.filter.fav = !state.sects.filter.fav;
      refreshSectsPage("[data-sf-fav]");
      return;
    }

    const sectRemove = target.closest("[data-sects-remove]");
    if (sectRemove) {
      event.preventDefault();
      const key = sectRemove.getAttribute("data-sects-remove") || "";
      const filter = state.sects.filter;
      if (key === "q") {
        filter.q = "";
        const input = document.getElementById("sects-search");
        if (input) input.value = "";
        document.querySelector('[data-action="sects-search-clear"]')?.setAttribute("hidden", "");
      } else if (key === "fav") filter.fav = false;
      else if (key.startsWith("func:")) filter.funcs.delete(key.slice(5));
      else if (["role", "range", "damage"].includes(key)) filter[key] = "all";
      refreshSectsPage();
      return;
    }

    const kfJump = target.closest("[data-kfjump]");
    if (kfJump) {
      event.preventDefault();
      const route = currentRoute();
      const sect = route.view === "sect" && route.id ? state.sects.byId.get(route.id) : null;
      const kfId = kfJump.getAttribute("data-kfjump") || "";
      if (sect && sect.kungfus.some((kf) => kf.id === kfId)) {
        history.replaceState(null, "", `${location.pathname}${location.search}#/sect/${encodeURIComponent(sect.id)}?kf=${encodeURIComponent(kfId)}`);
        scrollToKungfu(sect, kfId, true);
      }
      return;
    }

    const shareSect = target.closest("[data-share-sect]");
    if (shareSect) {
      event.preventDefault();
      const sect = state.sects.byId.get(shareSect.getAttribute("data-share-sect") || "");
      if (!sect) return;
      const url = `${location.origin}${location.pathname}${location.search}#/sect/${encodeURIComponent(sect.id)}`;
      copyText(url).then((ok) => showToast(ok ? `已复制 ${sect.name} 的门派链接` : "没复制上，请长按地址栏手动复制"));
      return;
    }

    const handbookTocLink = target.closest("[data-hb-toc]");
    if (handbookTocLink) {
      event.preventDefault();
      jumpToHandbookSection(handbookTocLink.getAttribute("data-hb-toc") || "", true);
      return;
    }

    const copyHandbook = target.closest("[data-copy-hb]");
    if (copyHandbook) {
      event.preventDefault();
      const id = copyHandbook.getAttribute("data-copy-hb") || "";
      const url = `${location.origin}${location.pathname}${location.search}#/handbook/${encodeURIComponent(id)}`;
      copyText(url).then((ok) => showToast(ok ? "已复制本章锚点链接" : "没复制上，请长按地址栏手动复制"));
      return;
    }

    if (target.classList.contains("lightbox")) {
      closeGuideLightbox(true);
      return;
    }

    const guideTocLink = target.closest("[data-guide-toc]");
    if (guideTocLink) {
      event.preventDefault();
      jumpToGuideAnchor(guideTocLink.getAttribute("data-guide-toc") || "");
      return;
    }

    const guideDiffButton = target.closest("[data-guide-diff]");
    if (guideDiffButton) {
      event.preventDefault();
      onGuideDifficultyClick(guideDiffButton.getAttribute("data-guide-diff") || "");
      return;
    }

    const diagramButton = target.closest("[data-guide-diagram]");
    if (diagramButton) {
      event.preventDefault();
      openGuideLightbox(diagramButton.getAttribute("data-guide-diagram") || "");
      return;
    }

    const scrollButton = target.closest("[data-scroll]");
    if (scrollButton) {
      event.preventDefault();
      const which = scrollButton.dataset.scroll;
      if (state.guide.drawer) closeDrawer(false);
      if (which === "top") window.scrollTo({ top: 0, behavior: "smooth" });
      else document.getElementById(which)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const atlasNavLink = target.closest('a[data-nav="atlas"], a.brand');
    if (atlasNavLink) {
      if (currentRoute().view === "atlas") {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    const favButton = target.closest("[data-fav-id]");
    if (favButton) {
      event.preventDefault();
      toggleFavorite(favButton.getAttribute("data-fav-id") || "");
      return;
    }

    const quickButton = target.closest("[data-quick]");
    if (quickButton) {
      event.preventDefault();
      applyQuickEntry(quickButton.getAttribute("data-quick") || "all");
      return;
    }

    const shelfTypeButton = target.closest("[data-shelf-type]");
    if (shelfTypeButton) {
      event.preventDefault();
      const typeValue = shelfTypeButton.getAttribute("data-shelf-type") || "all";
      state.atlas.shelf.type = typeValue;
      refreshCuratedShelf(`[data-shelf-type="${cssEscape(typeValue)}"]`);
      return;
    }

    const shelfEraButton = target.closest("[data-shelf-era]");
    if (shelfEraButton) {
      event.preventDefault();
      const eraValue = shelfEraButton.getAttribute("data-shelf-era") || "all";
      state.atlas.shelf.era = eraValue;
      refreshCuratedShelf(`[data-shelf-era="${cssEscape(eraValue)}"]`);
      return;
    }

    const eraFilterButton = target.closest("[data-filter-era]");
    if (eraFilterButton) {
      event.preventDefault();
      const eraValue = eraFilterButton.getAttribute("data-filter-era") || "all";
      if (eraFilterButton.classList.contains("chapter-card")) {
        chooseEraChapter(eraValue);
      } else {
        state.atlas.filter.era = eraValue;
        applyAtlasFilterChange();
      }
      return;
    }

    const filterEl = target.closest("[data-filter-type]");
    if (filterEl) {
      event.preventDefault();
      state.atlas.filter.type = filterEl.getAttribute("data-filter-type") || "all";
      applyAtlasFilterChange();
      return;
    }

    const favFilterButton = target.closest("[data-filter-fav]");
    if (favFilterButton) {
      event.preventDefault();
      state.atlas.filter.fav = !state.atlas.filter.fav;
      applyAtlasFilterChange();
      return;
    }

    const removeFilterButton = target.closest("[data-remove-filter]");
    if (removeFilterButton) {
      event.preventDefault();
      const filterKey = removeFilterButton.getAttribute("data-remove-filter");
      if (filterKey === "q") state.atlas.filter.q = "";
      else if (filterKey === "fav") state.atlas.filter.fav = false;
      else if (["type", "era"].includes(filterKey)) state.atlas.filter[filterKey] = "all";
      applyAtlasFilterChange();
      return;
    }

    const copyShare = target.closest("[data-copy-share]");
    if (copyShare) {
      event.preventDefault();
      handleAtlasCopy("share", copyShare.getAttribute("data-copy-share") || "");
      return;
    }

    const copyName = target.closest("[data-copy-name]");
    if (copyName) {
      event.preventDefault();
      handleAtlasCopy("name", copyName.getAttribute("data-copy-name") || "");
      return;
    }

    const copyCard = target.closest("[data-copy-gcard]");
    if (copyCard) {
      event.preventDefault();
      handleGuideCopy("card", copyCard);
      return;
    }

    const copyLine = target.closest("[data-copy-gline]");
    if (copyLine) {
      event.preventDefault();
      handleGuideCopy("line", copyLine);
      return;
    }

    const actionButton = target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.getAttribute("data-action");
      if (action === "guide-toc-open") {
        event.preventDefault();
        openGuideDrawer();
      } else if (action === "drawer-close") {
        event.preventDefault();
        closeDrawer(true);
      } else if (action === "guide-lb-close") {
        event.preventDefault();
        closeGuideLightbox(true);
      } else if (action === "guide-lb-prev") {
        event.preventDefault();
        stepGuideLightbox(-1);
      } else if (action === "guide-lb-next") {
        event.preventDefault();
        stepGuideLightbox(1);
      } else if (action === "reload") {
        event.preventDefault();
        location.reload();
      } else if (action === "guide-retry") {
        event.preventDefault();
        const route = currentRoute();
        if (route.view === "guide") {
          state.guide.error = false;
          state.guide.id = null;
          render();
        }
      } else if (action === "atlas-more") {
        event.preventDefault();
        loadMoreAtlas();
      } else if (action === "atlas-clear") {
        event.preventDefault();
        clearAtlasFilters();
      } else if (action === "atlas-clear-q") {
        event.preventDefault();
        state.atlas.filter = { q: state.atlas.filter.q, type: "all", era: "all", fav: false, sort: state.atlas.filter.sort };
        state.atlas.visible = ATLAS_PAGE_SIZE;
        applyAtlasFilterChange();
      } else if (action === "atlas-search-clear") {
        event.preventDefault();
        state.atlas.filter.q = "";
        state.atlas.visible = ATLAS_PAGE_SIZE;
        document.querySelectorAll("input[data-atlas-q]").forEach((input) => {
          input.value = "";
        });
        applyAtlasFilterChange();
        document.getElementById("atlas-search")?.focus();
      } else if (action === "clear-recent") {
        event.preventDefault();
        clearRecent();
      } else if (action === "atlas-retry") {
        event.preventDefault();
        retryAtlas();
      } else if (action === "sects-reset") {
        event.preventDefault();
        state.sects.filter = { q: "", role: "all", range: "all", damage: "all", funcs: new Set(), fav: false, view: state.sects.filter.view };
        const search = document.getElementById("sects-search");
        if (search) search.value = "";
        document.querySelector('[data-action="sects-search-clear"]')?.setAttribute("hidden", "");
        refreshSectsPage();
      } else if (action === "sects-search-clear") {
        event.preventDefault();
        state.sects.filter.q = "";
        const search = document.getElementById("sects-search");
        if (search) search.value = "";
        actionButton.setAttribute("hidden", "");
        refreshSectsPage();
        search?.focus({ preventScroll: true });
      } else if (action === "sects-retry") {
        event.preventDefault();
        state.sects.error = false;
        state.sects.loaded = false;
        document.getElementById("main").innerHTML = sectsLoadingHtml();
        loadSectsData().then(() => render());
      } else if (action === "sect-clear-recent") {
        event.preventDefault();
        clearSectRecent();
      } else if (action === "sect-open-matrix") {
        event.preventDefault();
        location.hash = "#/sects?view=matrix";
      } else if (action === "hb-drawer-open") {
        event.preventDefault();
        openHandbookDrawer();
      } else if (action === "hb-retry") {
        event.preventDefault();
        state.handbook.error = false;
        state.handbook.loaded = false;
        document.getElementById("main").innerHTML = atlasSkeletonHtml("正在翻开开团手册…");
        loadHandbookData().then(() => render());
      }
    }
  });

  document.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id === "sects-search") {
      state.sects.filter.q = target.value;
      document.querySelector('[data-action="sects-search-clear"]')?.toggleAttribute("hidden", !target.value);
      refreshSectsPage();
      return;
    }
    if (target.hasAttribute("data-handbook-q")) {
      applyHandbookTocFilter(target.value);
      return;
    }
    if (target.id === "atlas-hero-search" && state.portal.searchScope === "global") {
      handlePortalGlobalInput(target);
      return;
    }
    if (target.id === "atlas-search" || target.id === "atlas-hero-search") handleAtlasSearchInput(target);
  });

  document.addEventListener("search", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id === "sects-search") {
      state.sects.filter.q = target.value;
      refreshSectsPage();
      return;
    }
    if (target.hasAttribute("data-handbook-q")) {
      applyHandbookTocFilter(target.value);
      return;
    }
    if (target.id === "atlas-hero-search" && state.portal.searchScope === "global") {
      handlePortalGlobalInput(target);
      return;
    }
    if (target.id === "atlas-search" || target.id === "atlas-hero-search") handleAtlasSearchInput(target);
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.id === "atlas-sort") {
      state.atlas.filter.sort = target.value;
      state.atlas.visible = ATLAS_PAGE_SIZE;
      applyAtlasFilterChange();
    } else if (target instanceof HTMLSelectElement && target.id === "atlas-shelf-sort") {
      state.atlas.shelf.sort = target.value;
      refreshCuratedShelf("#atlas-shelf-sort");
    }
  });

  document.addEventListener("submit", (event) => {
    const atlasForm = event.target instanceof Element ? event.target.closest("[data-atlas-search-form]") : null;
    if (!atlasForm) return;
    event.preventDefault();
    const atlasInput = atlasForm.querySelector("input[data-atlas-q]");
    if (!atlasInput) return;
    if (state.portal.searchScope === "global") {
      handlePortalGlobalInput(atlasInput);
      document.getElementById("portal-search-results")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      handleAtlasSearchInput(atlasInput);
      document.getElementById("atlas-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.guide.lightbox) {
        event.preventDefault();
        closeGuideLightbox(true);
        return;
      }
      if (state.guide.drawer) {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
      if (state.handbook.drawer) {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
    }
    if (state.guide.lightbox) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepGuideLightbox(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepGuideLightbox(1);
      } else if (event.key === "Tab") {
        trapFocus(document.getElementById("lightbox-root"), event);
      }
      return;
    }
    if (state.guide.drawer) {
      if (event.key === "Tab") trapFocus(document.getElementById("drawer-root"), event);
      return;
    }
    if (state.handbook.drawer) {
      if (event.key === "Tab") trapFocus(document.getElementById("drawer-root"), event);
      return;
    }
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.hasAttribute("data-handbook-q")) {
      event.preventDefault();
      const result = applyHandbookTocFilter(event.target.value);
      if (result.firstId) jumpToHandbookSection(result.firstId, true);
      return;
    }
    if (event.key === "Escape" && event.target instanceof HTMLInputElement && event.target.id === "sects-search") {
      if (event.target.value) {
        event.target.value = "";
        state.sects.filter.q = "";
        document.querySelector('[data-action="sects-search-clear"]')?.setAttribute("hidden", "");
        refreshSectsPage();
      }
      event.target.blur();
      return;
    }
    if (event.key === "Escape" && event.target instanceof HTMLInputElement && event.target.hasAttribute("data-handbook-q")) {
      if (event.target.value) applyHandbookTocFilter("");
      event.target.blur();
      return;
    }
    if (event.key === "Escape" && event.target instanceof HTMLInputElement && event.target.dataset.atlasQ) {
      if (event.target.value) {
        event.target.value = "";
        handleAtlasSearchInput(event.target);
      }
      event.target.blur();
      return;
    }
    if (event.key === "/" && !isEditable(event.target)) {
      const view = currentRoute().view;
      const input =
        view === "sects"
          ? document.getElementById("sects-search")
          : view === "handbook"
            ? [...document.querySelectorAll("input[data-handbook-q]")].find((node) => node.offsetParent !== null)
            : document.getElementById("atlas-search") || document.querySelector("input[data-atlas-q]");
      if (input) {
        event.preventDefault();
        input.focus();
        input.select?.();
      }
    }
  });

  window.addEventListener("hashchange", () => {
    const hadOverlay = Boolean(state.guide.drawer || state.guide.lightbox || state.handbook.drawer);
    if (state.guide.drawer) closeDrawer(false);
    if (state.handbook.drawer) closeDrawer(false);
    if (state.guide.lightbox) closeGuideLightbox(false);
    const active = document.activeElement;
    const hadFocus = active instanceof HTMLElement && active !== document.body;
    render();
    const nextRoute = currentRoute();
    const wantsAnchor =
      (nextRoute.view === "guide" && nextRoute.query && nextRoute.query.get("boss")) ||
      (nextRoute.view === "sect" && nextRoute.query && nextRoute.query.get("kf")) ||
      (nextRoute.view === "handbook" && nextRoute.section) ||
      (nextRoute.view === "atlas" && nextRoute.query && nextRoute.query.get("scroll") === "curated");
    if (!wantsAnchor) requestAnimationFrame(() => scrollWindowInstant(0));
    if (hadOverlay && hadFocus && document.activeElement === document.body) {
      requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
    }
  });

  window.addEventListener("scroll", queueSpy, { passive: true });
  window.addEventListener("resize", queueSpy, { passive: true });
}

/* ------------------------------------------------------------------ *
 * 启动
 * ------------------------------------------------------------------ */

async function boot() {
  bindGlobalEvents();
  loadStoredAtlasPrefs();
  loadStoredSectPrefs();
  await Promise.all([loadAtlasData(), loadSectsData(), loadHandbookData()]);
  render();
}

boot();
