/* 剑网3 · PVE 手册 — 原创程序化门派徽章与封面
 * 原生 ES Module，零外部资源、零外部请求。
 * 所有图形由门派名 / 识别色 / 元素意象经确定性哈希生成，同一门派每次渲染一致。
 */

function hashString(value) {
  let h = 2166136261;
  const text = String(value ?? "");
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

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

/** 只接受十六进制识别色，避免把数据里的任意字符串写进样式或 SVG。 */
export function safeSectColor(value, fallback = "#7a5b34") {
  const text = String(value ?? "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return text.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(text)) return `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toUpperCase();
  return fallback;
}

const MOTIF_RULES = [
  ["flame", /火|焰|炎|烈|赤|焚|日炎/],
  ["wave", /水|浪|海|冰|霜|寒|潮|江|河|湖|雨|雪/],
  ["leaf", /花|木|林|叶|草|藤|药|谷|春/],
  ["blade", /剑|刀|铁|金|锋|刃|器|铸/],
  ["bolt", /雷|电|闪/],
  ["wind", /风|气|云|羽/],
  ["moon", /月|夜|星|幽|阴|影|冥|罗/],
  ["sun", /日|阳|光|明|曦|曜/],
  ["lotus", /禅|佛|莲|寺|僧|菩/],
  ["ridge", /山|石|岩|城|关|峰|崖|楼|陵/],
];

/** 从 element 字段与门派名里推断意象；识别不到时按名称哈希稳定落在一个意象上。 */
export function inferMotif(sect) {
  const source = [sect && sect.element, sect && sect.motif, sect && sect.name, ...((sect && sect.aliases) || [])].join(" ");
  for (const [motif, pattern] of MOTIF_RULES) {
    if (pattern.test(source)) return motif;
  }
  const fallback = ["ridge", "wave", "moon", "leaf", "flame", "blade", "sun", "wind"];
  return fallback[hashString((sect && (sect.id || sect.name)) || "sect") % fallback.length];
}

function motifMarkup(motif, color, opacity = 0.8) {
  const stroke = `stroke="${color}" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"`;
  switch (motif) {
    case "flame":
      return `<path d="M60 16c9 14 22 20 22 36a22 22 0 0 1-44 0c0-11 8-16 14-25 2 8 5 11 8 13 0-8 0-16 0-24z" ${stroke}/>`;
    case "wave":
      return `<path d="M14 46c12-12 22-12 34 0s22 12 34 0 22-12 34 0" ${stroke}/><path d="M14 68c12-12 22-12 34 0s22 12 34 0 22-12 34 0" ${stroke}/><path d="M14 90c12-12 22-12 34 0s22 12 34 0 22-12 34 0" ${stroke}/>`;
    case "leaf":
      return `<path d="M60 22c22 4 34 22 34 46-24 0-42-12-46-34 10 2 20 8 26 16-8-12-16-20-14-28z" ${stroke}/><path d="M34 98c12-14 26-26 46-34" ${stroke}/>`;
    case "blade":
      return `<path d="M28 94 92 24" ${stroke}/><path d="m84 16 22 0 0 22" ${stroke}/><path d="M30 30 90 96" ${stroke} opacity="${opacity * 0.55}"/>`;
    case "bolt":
      return `<path d="M68 14 34 62h22l-8 44 38-56H62z" ${stroke}/>`;
    case "wind":
      return `<path d="M16 42h52a12 12 0 1 0-12-12" ${stroke}/><path d="M16 64h72a12 12 0 1 1-12 12" ${stroke}/><path d="M16 86h38a10 10 0 1 1-10 10" ${stroke}/>`;
    case "moon":
      return `<path d="M74 22a36 36 0 1 0 18 62 30 30 0 1 1-18-62z" ${stroke}/><circle cx="32" cy="34" r="3" fill="${color}" opacity="${opacity}"/><circle cx="96" cy="40" r="2.4" fill="${color}" opacity="${opacity}"/>`;
    case "sun":
      return `<circle cx="60" cy="60" r="22" ${stroke}/><path d="M60 12v16M60 92v16M12 60h16M92 60h16M26 26l11 11M83 83l11 11M94 26 83 37M37 83 26 94" ${stroke}/>`;
    case "lotus":
      return `<path d="M60 26c10 14 10 28 0 40-10-12-10-26 0-40z" ${stroke}/><path d="M60 66c-18-8-30-2-38 12 16 8 30 4 38-12z" ${stroke}/><path d="M60 66c18-8 30-2 38 12-16 8-30 4-38-12z" ${stroke}/><path d="M60 70v22" ${stroke}/>`;
    case "ridge":
    default:
      return `<path d="M6 96 34 44l16 26 18-42 28 52 10-18 20 34z" ${stroke}/><path d="M14 110h92" ${stroke} opacity="${opacity * 0.5}"/>`;
  }
}

function sealChars(sect) {
  const compact = String((sect && sect.name) || "门派").replace(/[·•\s　]/g, "");
  return [...compact].slice(0, 2);
}

/** 方形朱印式徽章：门派色纸底 + 意象水印 + 门派名首字。 */
export function sectBadge(sect, options = {}) {
  const size = Number(options.size) > 0 ? Number(options.size) : 88;
  const color = safeSectColor(sect && sect.color);
  const seed = hashString((sect && (sect.id || sect.name)) || "sect");
  const rng = createRng(seed);
  const motif = inferMotif(sect);
  const chars = sealChars(sect);
  const fontSize = chars.length > 1 ? 44 : 58;
  const glyphs = chars
    .map(
      (ch, index) =>
        `<text x="${chars.length > 1 ? (index === 0 ? 43 : 77) : 60}" y="74" text-anchor="middle" font-family='"Songti SC","STSong","Noto Serif SC","SimSun",serif' font-size="${fontSize}" font-weight="700" fill="${color}" stroke="#fbf6ea" stroke-width="3" paint-order="stroke">${esc(ch)}</text>`,
    )
    .join("");
  const dots = Array.from({ length: 3 }, () => {
    const x = 18 + Math.round(rng() * 84);
    const y = 18 + Math.round(rng() * 84);
    return `<circle cx="${x}" cy="${y}" r="${1.2 + rng() * 1.6}" fill="${color}" opacity=".32"/>`;
  }).join("");
  return `<svg class="sect-badge${options.className ? ` ${options.className}` : ""}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <rect x="3" y="3" width="114" height="114" rx="26" fill="#fbf6ea"/>
    <rect x="7" y="7" width="106" height="106" rx="23" fill="${color}" opacity=".10"/>
    <rect x="7" y="7" width="106" height="106" rx="23" fill="none" stroke="${color}" stroke-width="1.4" opacity=".55"/>
    <rect x="13" y="13" width="94" height="94" rx="18" fill="none" stroke="${color}" stroke-width="3" opacity=".82"/>
    <g opacity=".24">${motifMarkup(motif, color, 1)}</g>
    <rect x="20" y="20" width="80" height="80" rx="14" fill="#fbf6ea" opacity=".58"/>
    ${dots}
    ${glyphs}
    <circle cx="99" cy="99" r="10" fill="${color}" opacity=".9"/>
    <circle cx="99" cy="99" r="6.5" fill="none" stroke="#fbf6ea" stroke-width="1.2" opacity=".8"/>
    <circle cx="99" cy="99" r="2.2" fill="#fbf6ea" opacity=".9"/>
  </svg>`;
}

/** 横幅式程序化封面：门派色天空、远近山峦/水纹与姓名水印。 */
export function sectCover(sect, options = {}) {
  const color = safeSectColor(sect && sect.color);
  const seed = hashString(`${(sect && (sect.id || sect.name)) || "sect"}::cover`);
  const rng = createRng(seed);
  const motif = inferMotif(sect);
  const chars = sealChars(sect);
  const sunX = 290 + Math.round(rng() * 70);
  const sunY = 30 + Math.round(rng() * 18);
  const far = [];
  const near = [];
  let x = 0;
  while (x < 400) {
    x += 24 + Math.round(rng() * 36);
    far.push(`${Math.min(x, 400)},${82 - Math.round(rng() * 42)}`);
  }
  x = 0;
  while (x < 400) {
    x += 28 + Math.round(rng() * 42);
    near.push(`${Math.min(x, 400)},${132 - Math.round(rng() * 34)}`);
  }
  const farPath = `M0 150 L0 ${far.length ? far[0].split(",")[1] : 80} ${far.map((p) => `L${p}`).join(" ")} L400 150 Z`;
  const nearPath = `M0 150 L0 ${near.length ? near[0].split(",")[1] : 120} ${near.map((p) => `L${p}`).join(" ")} L400 150 Z`;
  const classAttr = options.className ? ` ${options.className}` : "";
  return `<svg class="sect-cover${classAttr}" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="400" height="150" fill="#f3ecdc"/>
    <rect width="400" height="150" fill="${color}" opacity=".10"/>
    <circle cx="${sunX}" cy="${sunY}" r="${34 + Math.round(rng() * 12)}" fill="${color}" opacity=".16"/>
    <g opacity=".22">${motifMarkup(motif, color, 1)}</g>
    <path d="${farPath}" fill="${color}" opacity=".18"/>
    <path d="${nearPath}" fill="${color}" opacity=".30"/>
    <path d="${nearPath}" fill="none" stroke="${color}" stroke-width="1" opacity=".45"/>
    <g opacity=".16">
      <text x="24" y="74" font-family='"Songti SC","STSong","Noto Serif SC","SimSun",serif' font-size="46" font-weight="700" fill="${color}">${esc(chars.join(""))}</text>
      <rect x="22" y="92" width="${Math.max(46, chars.join("").length * 24)}" height="2" fill="${color}"/>
    </g>
    <rect x="7.5" y="7.5" width="385" height="135" fill="none" stroke="${color}" stroke-width="1" opacity=".28"/>
  </svg>`;
}
