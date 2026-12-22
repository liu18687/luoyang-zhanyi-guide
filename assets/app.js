/* 洛阳之战 · 玩家向图文攻略
 * 原生 ES Module：无框架、无外部请求。
 * 数据只来自 content/clean/luoyang.json（编辑稿合并）与 content/media/figures.json（配图映射）。
 */

/* ------------------------------------------------------------------ *
 * 常量与状态
 * ------------------------------------------------------------------ */

const DIFFS = ["10n", "25n", "25h"];

const DIFF = {
  "10n": { label: "10人普通", badge: "10N" },
  "25n": { label: "25人普通", badge: "25N" },
  "25h": { label: "25人英雄", badge: "25H" },
};

const CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

const FIGURE_KIND = {
  timeline: "时间轴",
  positions: "站位示意",
  path: "路线示意",
  other: "流程示意",
};

// 配图在站点里显示的玩家向短图注。编辑稿只存配图 id；figures.json 的 alt/note/caption
// 带有资料说明，不能直接当图注。编辑稿新引用一张图时，在这里补一条简洁说明；
// static-check 会拦住漏配或带技术词的图注。
const DISPLAY_CAPTION = {
  "org-01": "突利和顺 25人普通技能时间轴示意",
  "org-02": "田承嗣 25人普通技能时间轴示意",
  "org-03": "伊曼·逐焰链舞火环：前 13 秒移动路径示意",
  "org-04": "伊曼·逐焰链舞火环：完整路径示意",
  "org-05": "阿史那承庆 25人普通技能时间轴示意",
  "org-06": "阿史那承庆 25人英雄技能时间轴示意",
  "org-07": "史朝义玄天剑符出现位置：七个剑符圈与左侧李复圈",
  "org-08": "史朝义戾芒天坠：两种煞气的落点示意",
  "org-09": "史朝义戾芒天坠：煞气出现位置随时间变化（动图）",
  "org-10": "史朝义 25人普通技能时间轴示意",
  "ext-111268-01": "突利和顺 25人英雄场地标点：八具石棺与 1–10 号点",
  "ext-111268-02": "田承嗣 25人英雄场地标点：1–5、10 号点",
  "ext-111268-04": "阿史那承庆 25人英雄场地标点：八角台与光柱点位",
  "ext-111268-05": "史朝义 25人英雄 P1 场地标点：1–10 号点",
  "ext-111268-06": "史朝义 25人英雄 P3 场地标点",
  "ext-111110-01": "突利和顺场地站位示意：五具编号石棺与刀、墨、团点位",
  "ext-111110-03": "田承嗣场地站位示意：方格点位与左右分组",
  "ext-111110-04": "伊曼双首领引导站位示意：逐焰、寂夜与远程站位",
  "ext-111110-05": "伊曼双首领拉开站位局部示意",
  "ext-111110-06": "阿史那承庆场地站位示意：T 圈与三个分担圈",
  "ext-111110-07": "阿史那承庆玄隼阶段场地示意：环形踏板与蒸汽位置",
  "ext-111110-08": "史朝义 P1 场地示意：七个剑符圈与外圈引导点",
};

const CLEAN_URL = new URL("./content/clean/luoyang.json", location.href);
const FIGURES_URL = new URL("./content/media/figures.json", location.href);
const MEDIA_BASE = new URL("./content/media/", location.href);
const DIFF_STORE_KEY = "luoyang-reader-difficulty-v2";

const state = {
  data: null,
  figures: new Map(),
  diff: readStoredDiff(),
  search: "",
  drawer: null,
  drawerReturn: null,
  lightbox: null,
  lightboxReturn: null,
  pendingScroll: null,
  focusDiffAfterRender: false,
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
    return value
      .filter((item) => item != null && String(item).trim() !== "")
      .map((item) => String(item).trim());
  }
  if (value == null) return [];
  const text = String(value).trim();
  return text ? [text] : [];
}

function readStoredDiff() {
  try {
    const stored = localStorage.getItem(DIFF_STORE_KEY);
    if (DIFFS.includes(stored)) return stored;
  } catch {
    /* 本地存储不可用时使用默认难度 */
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

function setDiffFromRoute(diff) {
  if (!DIFFS.includes(diff) || diff === state.diff) return;
  setDiffState(diff);
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function scrollWindowInstant(top) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, top);
  root.style.scrollBehavior = previous;
}

/* ------------------------------------------------------------------ *
 * 数据规整
 * ------------------------------------------------------------------ */

function normalizeDifficulty(src) {
  const raw = src && typeof src === "object" ? src : {};
  return {
    overview: String(raw.overview || ""),
    announcement: toList(raw.announcement),
    checklist: toList(raw.checklist),
    phases: (Array.isArray(raw.phases) ? raw.phases : []).map((phase, phaseIndex) => {
      const p = phase && typeof phase === "object" ? phase : {};
      return {
        title: String(p.title || `阶段${CN_NUM[phaseIndex + 1] || phaseIndex + 1}`),
        intro: String(p.intro || ""),
        mechanics: (Array.isArray(p.mechanics) ? p.mechanics : []).map((mechanic) => {
          const m = mechanic && typeof mechanic === "object" ? mechanic : {};
          return {
            name: String(m.name || ""),
            oneLiner: String(m.oneLiner || m.summary || ""),
            howto: toList(m.howto ?? m.howTo),
            watch: toList(m.watch).join(" "),
            thresholds: toList(m.thresholds),
            figures: toList(m.figures),
          };
        }),
      };
    }),
  };
}

function normalizeData(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const dungeon = source.dungeon && typeof source.dungeon === "object" ? source.dungeon : {};
  const rawBosses = Array.isArray(source.bosses) ? source.bosses : Array.isArray(source.guides) ? source.guides : [];
  const bosses = rawBosses
    .map((entry, index) => {
      const wrapped = entry && entry.boss && typeof entry.boss === "object";
      const b = wrapped ? entry.boss : entry || {};
      const sourceDiffs = b.difficulties || (wrapped ? entry.difficulties : null) || {};
      const difficulties = {};
      for (const diff of DIFFS) difficulties[diff] = normalizeDifficulty(sourceDiffs[diff]);
      return {
        id: String(b.id || entry.id || `boss-${index + 1}`),
        order: Number.isFinite(Number(b.order ?? entry.order)) ? Number(b.order ?? entry.order) : index + 1,
        name: String(b.name || entry.name || `首领${index + 1}`),
        oneLiner: String(b.oneLiner || b.tagline || ""),
        intro: String(b.intro || ""),
        aliases: toList(b.aliases),
        difficultyNotes: toList(b.difficultyNotes),
        coverFigure: String(b.coverFigureId || b.coverFigure || b.heroFigure || ""),
        difficulties,
      };
    })
    .sort((a, b) => a.order - b.order);
  return {
    name: String(dungeon.name || source.name || "洛阳之战"),
    bosses,
  };
}

function normalizeFigures(raw) {
  const map = new Map();
  const list = Array.isArray(raw?.figures) ? raw.figures : Array.isArray(raw) ? raw : [];
  for (const item of list) {
    if (!item || !item.id) continue;
    const sources = Array.isArray(item.sourceRefs) ? item.sourceRefs : [];
    map.set(String(item.id), {
      id: String(item.id),
      path: String(item.path || ""),
      alt: String(item.alt || ""),
      kind: String(item.kind || "other"),
      width: Number(item.width) || 0,
      height: Number(item.height) || 0,
      animated: Boolean(item.isAnimated),
      credit: String(sources[0]?.author || item.credit || "").trim(),
    });
  }
  return map;
}

function getBoss(id) {
  return state.data ? state.data.bosses.find((boss) => boss.id === id) || null : null;
}

function getFigure(id) {
  return state.figures.get(id) || null;
}

function figureSrc(figure) {
  if (!figure || !figure.path) return "";
  return new URL(figure.path, MEDIA_BASE).href;
}

// 图注只用站点里的玩家向短文本，绝不直接吐 figures.json 的 alt/note/caption。
const CAPTION_TECH_WORDS = /帧|坐标|像素|\u5f85\u6838\u5b9e|\u672a\u6838\u5b9e|\u672a\u9a8c\u8bc1|仅供参考|某次记录|文件属性|\u8bc1\u636e|\u6765\u6e90|[0-9０-９]+\s*[×xX]\s*[0-9０-９]+/;
const CAPTION_FALLBACK = {
  timeline: "时间轴示意",
  positions: "站位示意",
  path: "路线示意",
  other: "流程示意",
};

function cleanCaptionText(value) {
  const raw = String(value || "").replace(/\s+/g, " ").trim();
  if (!raw) return "";
  const kept = raw
    .split(/[。；;！!]/)
    .map((part) => part.trim())
    .filter((part) => part && !CAPTION_TECH_WORDS.test(part));
  let text = (kept.length ? kept.join("。") : raw)
    .replace(/[0-9０-９]+\s*[×xX]\s*[0-9０-９]+/g, "")
    .replace(/[0-9０-９]+\s*帧/g, "")
    .replace(/(?:为)?某次(?:记录|样本)[，,。；;]?/g, "")
    .replace(/无坐标数值/g, "")
    .replace(/(?:\u5f85\u6838\u5b9e|\u672a\u6838\u5b9e|\u672a\u9a8c\u8bc1|仅供参考)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length > 42) text = text.slice(0, 42).replace(/[，,、：:；;（(]+$/, "") + "…";
  return text;
}

function figureCaption(figure) {
  if (!figure) return "攻略配图";
  const curated = DISPLAY_CAPTION[figure.id];
  if (curated) return curated;
  return cleanCaptionText(figure.alt) || CAPTION_FALLBACK[figure.kind] || "攻略配图";
}

// 封面只取当前难度编辑稿实际引用的第一张配图；本档没有配图就返回 null（显示中性题头）。
// 不跨难度回退，也不使用写死的推荐图，避免把 25N/25H 机制图混进 10N。
function coverFigure(boss, diff) {
  const dd = boss.difficulties[diff];
  if (!dd) return null;
  for (const phase of dd.phases) {
    for (const mechanic of phase.mechanics) {
      for (const id of mechanic.figures) {
        const figure = getFigure(id);
        if (figure) return figure;
      }
    }
  }
  return null;
}

function announcementLines(boss, diff) {
  return boss.difficulties[diff]?.announcement || [];
}

function runAnnouncementLines(diff) {
  return state.data ? state.data.bosses.flatMap((boss) => announcementLines(boss, diff)) : [];
}

// 整卡复制：首行【首领名·难度】，下面一条公告一行。
function bossAnnouncementText(boss, diff) {
  const lines = announcementLines(boss, diff);
  if (!lines.length) return "";
  return `【${boss.name}·${DIFF[diff].label}】\n${lines.join("\n")}`;
}

// 整场复制：每个首领一块，块首【首领名】，块与块之间空一行；最后一块不留空行。
function runAnnouncementText(diff) {
  if (!state.data) return "";
  return state.data.bosses
    .map((boss) => {
      const lines = announcementLines(boss, diff);
      return lines.length ? `【${boss.name}】\n${lines.join("\n")}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

function bossOrdinal(boss) {
  const index = state.data.bosses.findIndex((item) => item.id === boss.id);
  return CN_NUM[index + 1] || String(index + 1);
}

function bossHref(bossId, diff, focus) {
  let href = `#/boss/${encodeURIComponent(bossId)}?d=${encodeURIComponent(diff)}`;
  if (focus) href += `&f=${encodeURIComponent(focus)}`;
  return href;
}

function mechAnchor(boss, diff, phaseIndex, mechIndex) {
  return `m-${boss.id}-${diff}-${phaseIndex}-${mechIndex}`;
}

function phaseAnchor(boss, diff, phaseIndex) {
  return `p-${boss.id}-${diff}-${phaseIndex}`;
}

function difficultyNote(boss, diff) {
  const label = DIFF[diff].label;
  const found = boss.difficultyNotes.find((note) => note.startsWith(label));
  if (!found) return "";
  return found.slice(label.length).replace(/^[：:\s]+/, "").trim();
}

/* ------------------------------------------------------------------ *
 * 路由
 * ------------------------------------------------------------------ */

function currentRoute() {
  const raw = location.hash.replace(/^#/, "");
  if (!raw || raw === "/") return { view: "home" };
  const queryAt = raw.indexOf("?");
  const pathPart = queryAt >= 0 ? raw.slice(0, queryAt) : raw;
  const queryPart = queryAt >= 0 ? raw.slice(queryAt + 1) : "";
  const params = new URLSearchParams(queryPart);
  const segments = pathPart.split("/").filter(Boolean);
  if (segments[0] === "boss" && segments[1]) {
    let id = segments[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      /* 保留原始片段 */
    }
    return { view: "boss", id, diff: params.get("d"), focus: params.get("f") };
  }
  return { view: "home" };
}

/* ------------------------------------------------------------------ *
 * 首页片段
 * ------------------------------------------------------------------ */

function difficultySwitchHtml(current) {
  return `<div class="diff-switch" role="group" aria-label="选择难度">${DIFFS.map(
    (diff) =>
      `<button class="diff-btn" type="button" data-diff="${diff}" aria-pressed="${diff === current}"><span class="diff-badge">${DIFF[diff].badge}</span><span class="diff-name">${DIFF[diff].label}</span></button>`,
  ).join("")}</div>`;
}

function difficultyRibbonHtml(diff) {
  return `<section class="diff-ribbon" aria-label="选择难度">
    <div class="wrap diff-ribbon-inner">
      <p class="diff-label"><strong>选择难度</strong><span>三档分开写，选哪档看哪档</span></p>
      ${difficultySwitchHtml(diff)}
      <p class="diff-now" aria-live="polite">当前：<strong>${DIFF[diff].label}</strong></p>
    </div>
  </section>`;
}

function searchHints(diff) {
  const hints = [];
  for (const boss of state.data.bosses) {
    const names = boss.difficulties[diff].phases.flatMap((phase) => phase.mechanics.map((m) => m.name));
    const pick = names.find((name) => name.length >= 3 && name.length <= 7 && !hints.includes(name));
    if (pick) hints.push(pick);
    if (hints.length >= 4) break;
  }
  return hints;
}

function searchHtml(diff) {
  const hints = searchHints(diff);
  return `<section class="search-band" id="search" aria-labelledby="search-title">
    <div class="wrap">
      <div class="search-inner">
        <div class="search-copy">
          <p class="kicker">查一招</p>
          <h2 id="search-title">想找哪一招？</h2>
        </div>
        <div class="search-box">
          <form class="search-form" role="search" data-search-form>
            <label class="sr-only" for="search-input">搜索当前难度的技能、首领或关键词</label>
            <span class="search-icon" aria-hidden="true">${icon("search", 22)}</span>
            <input id="search-input" class="search-input" type="search" name="q" placeholder="搜技能、首领或关键词…" value="${esc(state.search)}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="search-results" aria-describedby="search-hint" />
            <button class="search-clear" type="button" data-action="search-clear" aria-label="清空搜索" ${state.search ? "" : "hidden"}>${icon("close", 18)}</button>
          </form>
          <p class="search-hint" id="search-hint">当前难度：${DIFF[diff].label}。输入技能名、首领名或站位关键词，结果会跟着出现。</p>
          ${
            hints.length
              ? `<div class="search-hints"><span>试试</span>${hints
                  .map((hint) => `<button class="search-chip" type="button" data-search="${esc(hint)}">${esc(hint)}</button>`)
                  .join("")}</div>`
              : ""
          }
        </div>
      </div>
      <div id="search-results" class="search-results" aria-live="polite">${searchResultsHtml()}</div>
    </div>
  </section>`;
}

function searchIndex(diff) {
  const entries = [];
  for (const boss of state.data.bosses) {
    const dd = boss.difficulties[diff];
    entries.push({
      kind: "boss",
      title: boss.name,
      meta: "首领",
      sub: boss.oneLiner,
      hay: [boss.name, ...boss.aliases, boss.oneLiner, boss.intro, dd.overview].join(" ").toLowerCase(),
      href: bossHref(boss.id, diff),
    });
    dd.phases.forEach((phase, phaseIndex) => {
      phase.mechanics.forEach((mechanic, mechIndex) => {
        if (!mechanic.name) return;
        entries.push({
          kind: "mech",
          title: mechanic.name,
          meta: `${boss.name} · ${phase.title}`,
          sub: mechanic.oneLiner,
          hay: [
            mechanic.name,
            mechanic.oneLiner,
            phase.title,
            ...mechanic.howto,
            mechanic.watch,
            ...mechanic.thresholds,
            ...boss.aliases,
          ]
            .join(" ")
            .toLowerCase(),
          href: bossHref(boss.id, diff, mechAnchor(boss, diff, phaseIndex, mechIndex)),
        });
      });
    });
  }
  return entries;
}

function markText(text, terms) {
  const clean = String(text ?? "");
  const usable = terms.filter(Boolean).flatMap((term) => [term, term.toUpperCase()]);
  const unique = [...new Set(usable)].sort((a, b) => b.length - a.length);
  if (!unique.length) return esc(clean);
  try {
    const pattern = new RegExp(`(${unique.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return clean
      .split(pattern)
      .map((part, index) => (index % 2 === 1 ? `<mark>${esc(part)}</mark>` : esc(part)))
      .join("");
  } catch {
    return esc(clean);
  }
}

function searchResultsHtml() {
  const query = state.search.trim();
  if (!query || !state.data) return "";
  const diff = state.diff;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = searchIndex(diff)
    .map((entry, index) => ({ entry, index, titleHit: entry.title.toLowerCase().includes(terms[0]) }))
    .filter(({ entry }) => terms.every((term) => entry.hay.includes(term)))
    .sort((a, b) => Number(b.titleHit) - Number(a.titleHit) || a.index - b.index)
    .slice(0, 24)
    .map(({ entry }) => entry);

  if (!matches.length) {
    return `<div class="search-empty"><p>没有找到「${esc(query)}」。</p><p>换个短一点的词试试，比如技能名里的两个字。</p></div>`;
  }

  return `<p class="search-summary">找到 <strong>${matches.length}</strong> 处 <span>·</span> ${DIFF[diff].label}</p>
    <div class="search-list">${matches
      .map(
        (entry) => `<a class="result" href="${entry.href}">
          <span class="result-body">
            <span class="result-meta">${esc(entry.meta)}</span>
            <span class="result-title">${markText(entry.title, terms)}</span>
            ${entry.sub ? `<span class="result-sub">${esc(entry.sub)}</span>` : ""}
          </span>
          <span class="result-arrow" aria-hidden="true">${icon("arrow", 18)}</span>
        </a>`,
      )
      .join("")}</div>`;
}

function refreshSearchResults() {
  const box = document.getElementById("search-results");
  if (box) box.innerHTML = searchResultsHtml();
  const clear = document.querySelector(".search-clear");
  if (clear) clear.hidden = !state.search;
  const input = document.getElementById("search-input");
  if (input && input.value !== state.search) input.value = state.search;
}

function bossCardMediaHtml(boss, diff, index) {
  const figure = coverFigure(boss, diff);
  if (figure) {
    const caption = figureCaption(figure);
    return `<span class="boss-media" data-img-holder><img src="${esc(figureSrc(figure))}" alt="${esc(caption)}" ${figure.width ? `width="${figure.width}"` : ""} ${figure.height ? `height="${figure.height}"` : ""} loading="${index < 2 ? "eager" : "lazy"}" decoding="async" /><span class="boss-no">首领 ${bossOrdinal(boss)}</span><span class="boss-media-cap">${esc(caption)}</span></span>`;
  }
  return `<span class="boss-media boss-media--plain" role="img" aria-label="${esc(boss.name)} · ${esc(DIFF[diff].label)} 题头">
    <span class="plain-art" aria-hidden="true"><span class="plain-art-seal">洛</span><span class="plain-art-rule"></span><span class="plain-art-words">洛阳之战</span></span>
    <span class="boss-no">首领 ${bossOrdinal(boss)}</span>
    <span class="boss-media-cap">${esc(boss.name)} · ${esc(DIFF[diff].label)}</span>
  </span>`;
}

function bossIndexHtml(diff) {
  const cards = state.data.bosses
    .map((boss, index) => {
      return `<li class="boss-card">
        <a class="boss-link" href="${bossHref(boss.id, diff)}">
          ${bossCardMediaHtml(boss, diff, index)}
          <span class="boss-body">
            <h3>${esc(boss.name)}</h3>
            <p>${esc(boss.oneLiner)}</p>
            <span class="boss-go">看攻略 ${icon("arrow", 16)}</span>
          </span>
        </a>
      </li>`;
    })
    .join("");

  return `<section class="boss-index" id="bosses" aria-labelledby="bosses-title">
    <div class="wrap">
      <header class="section-head">
        <div class="section-head-copy">
          <p class="kicker">五位首领</p>
          <h2 id="bosses-title">从老一到老五</h2>
        </div>
        <p class="section-head-side">按战斗顺序排好。点开任意一位，就是这一档的全部打法、走位和配图。</p>
      </header>
      <ol class="boss-grid">${cards}</ol>
    </div>
  </section>`;
}

function annLineButton(bossId, diff, index, line) {
  return `<button class="ann-line" type="button" data-copy-line="${esc(bossId)}|${diff}|${index}" aria-label="复制这一句：${esc(line)}">
    <span class="ann-text">${annLineHtml(line)}</span>
    <span class="ann-copy" aria-hidden="true"><span class="ic-copy">${icon("copy", 15)}</span><span class="ic-check">${icon("check", 15)}</span></span>
  </button>`;
}

function annLineHtml(line) {
  const match = /^([^：:]{1,14})([：:])([\s\S]*)$/.exec(String(line));
  if (match) {
    return `<span class="ann-name">${esc(match[1])}</span><span class="ann-rest">${esc(match[2] + match[3])}</span>`;
  }
  return `<span class="ann-rest">${esc(line)}</span>`;
}

function quickSectionHtml(diff) {
  const groups = state.data.bosses
    .map((boss) => {
      const lines = announcementLines(boss, diff);
      if (!lines.length) return "";
      return `<div class="quick-group">
        <h3 class="quick-boss"><span class="quick-boss-no">${bossOrdinal(boss)}</span>${esc(boss.name)}<span class="quick-boss-count">${lines.length} 句</span></h3>
        <ol class="quick-lines">${lines
          .map((line, index) => `<li>${annLineButton(boss.id, diff, index, line)}</li>`)
          .join("")}</ol>
      </div>`;
    })
    .join("");

  const total = runAnnouncementLines(diff).length;

  return `<section class="quick-section" id="quick" aria-labelledby="quick-title">
    <div class="wrap quick-layout">
      <header class="quick-head">
        <p class="kicker kicker-light">进本前念一遍</p>
        <h2 id="quick-title">整场速查</h2>
        <p class="quick-desc">当前难度 <strong>${DIFF[diff].label}</strong> 的全部极简公告，按战斗顺序排好。点任意一句单独复制，或一次带走整场。</p>
        <button class="btn btn-paper copy-btn" type="button" data-copy-run>
          <span class="ic-copy">${icon("copy", 17)}</span><span class="ic-check">${icon("check", 17)}</span>
          <span class="copy-label">复制整场速查</span>
          <span class="btn-count">${total} 句</span>
        </button>
        <p class="quick-tip">复制结果按首领分好标题，直接发到团队频道，开打前念一遍。</p>
      </header>
      <div class="quick-sheet">${groups}</div>
    </div>
  </section>`;
}

function renderHome() {
  const diff = state.diff;
  const firstBoss = state.data.bosses[0];
  const bossCountLabel = CN_NUM[state.data.bosses.length] || String(state.data.bosses.length);
  document.getElementById("main").innerHTML = `<div class="home">
    <section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-inner">
        <div class="hero-copy">
          <p class="eyebrow">剑网3 · 团队副本攻略</p>
          <h1 class="hero-title" id="hero-title">${esc(state.data.name)}</h1>
          <p class="hero-lead">五位首领，三档难度。<br />把机制读薄，把每一场打明白。</p>
          <p class="hero-sub">从城门口的第一轮点名，到史朝义的最后一轮啸天。每个机制只说三件事：它叫什么，要做什么，别踩哪个坑。</p>
          <div class="hero-actions">
            ${firstBoss ? `<a class="btn btn-ink" href="${bossHref(firstBoss.id, diff)}">从第一位首领读起${icon("arrow", 18)}</a>` : ""}
            <button class="btn btn-ghost" type="button" data-scroll="quick">先看整场速查</button>
          </div>
          <p class="hero-meta">${esc(bossCountLabel)}位首领 <span>·</span> 三档难度 <span>·</span> 图文详解</p>
        </div>
        <figure class="hero-plate">
          <img src="./assets/cover.svg" width="760" height="880" alt="暮色中的洛阳城门插画：红日、远山、城楼与战旗" decoding="async" fetchpriority="high" />
        </figure>
      </div>
    </section>
    ${difficultyRibbonHtml(diff)}
    ${searchHtml(diff)}
    ${bossIndexHtml(diff)}
    ${quickSectionHtml(diff)}
  </div>`;
}

/* ------------------------------------------------------------------ *
 * 首领页片段
 * ------------------------------------------------------------------ */

function figureHtml(figure) {
  if (!figure) return "";
  const alt = figureCaption(figure);
  const kind = FIGURE_KIND[figure.kind] || "配图";
  return `<figure class="fig">
    <button class="fig-open" type="button" data-figure="${esc(figure.id)}" aria-label="放大查看：${esc(alt)}">
      <span class="fig-media" data-img-holder>
        <img src="${esc(figureSrc(figure))}" alt="${esc(alt)}" ${figure.width ? `width="${figure.width}"` : ""} ${figure.height ? `height="${figure.height}"` : ""} loading="lazy" decoding="async" />
        <span class="fig-zoom" aria-hidden="true">${icon("zoom", 14)}点击放大</span>
      </span>
    </button>
    <figcaption><span class="fig-kind">${esc(kind)}</span><span>${esc(alt)}</span></figcaption>
  </figure>`;
}

function coverFigureHtml(boss, figure) {
  const alt = figureCaption(figure);
  return `<figure class="boss-cover fig">
    <button class="fig-open" type="button" data-figure="${esc(figure.id)}" aria-label="放大查看：${esc(alt)}">
      <span class="fig-media" data-img-holder>
        <img src="${esc(figureSrc(figure))}" alt="${esc(alt)}" ${figure.width ? `width="${figure.width}"` : ""} ${figure.height ? `height="${figure.height}"` : ""} loading="eager" decoding="async" />
        <span class="fig-zoom" aria-hidden="true">${icon("zoom", 14)}点击放大</span>
      </span>
    </button>
    <figcaption><span class="fig-kind">${esc(FIGURE_KIND[figure.kind] || "配图")}</span><span>${esc(alt)}</span></figcaption>
  </figure>`;
}

// 本档没有配图时的中性题头：只用排版与花纹，不暗示任何难度的机制。
function neutralCoverHtml(boss, diff) {
  const label = DIFF[diff].label;
  return `<figure class="boss-cover boss-cover--neutral">
    <div class="neutral-plate" role="img" aria-label="${esc(boss.name)} · ${esc(label)} 题头">
      <span class="neutral-kicker">洛阳之战 · 首领 ${bossOrdinal(boss)}</span>
      <strong class="neutral-name${boss.name.length > 7 ? " is-long" : ""}">${esc(boss.name)}</strong>
      <span class="neutral-rule" aria-hidden="true"></span>
      <span class="neutral-diff">${esc(label)}</span>
    </div>
    <figcaption><span class="fig-kind">题头</span><span>${esc(boss.name)} · ${esc(label)}</span></figcaption>
  </figure>`;
}

function quickCardHtml(boss, diff) {
  const lines = announcementLines(boss, diff);
  if (!lines.length) return "";
  return `<section class="quickcard" id="quick-card" data-spy aria-labelledby="quick-card-title">
    <div class="quickcard-head">
      <div class="quickcard-heading">
        <p class="kicker kicker-light">进本前念一遍</p>
        <h2 id="quick-card-title">团长速查 · 极简公告</h2>
      </div>
      <button class="btn btn-paper copy-btn" type="button" data-copy-boss="${esc(boss.id)}|${diff}">
        <span class="ic-copy">${icon("copy", 17)}</span><span class="ic-check">${icon("check", 17)}</span>
        <span class="copy-label">复制整卡</span>
        <span class="btn-count">${lines.length} 句</span>
      </button>
    </div>
    <p class="quickcard-note">点一句复制一句；点“复制整卡”，把这一档的全部公告连同首领与难度标题一次发给团队。</p>
    <ol class="quickcard-lines">
      ${lines.map((line, index) => `<li>${annLineButton(boss.id, diff, index, line)}</li>`).join("")}
    </ol>
  </section>`;
}

function checklistHtml(items) {
  if (!items.length) return "";
  return `<section class="checklist" aria-labelledby="checklist-title">
    <h2 class="checklist-title" id="checklist-title">开打前一起确认</h2>
    <ul>${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
  </section>`;
}

function mechHtml(boss, diff, phaseIndex, mechanic, mechIndex) {
  const anchors = mechAnchor(boss, diff, phaseIndex, mechIndex);
  const figures = mechanic.figures.map((id) => getFigure(id)).filter(Boolean);
  return `<article class="mech" id="${anchors}" data-spy>
    <h3 class="mech-name">${esc(mechanic.name)}</h3>
    ${mechanic.oneLiner ? `<p class="mech-lead">${esc(mechanic.oneLiner)}</p>` : ""}
    ${
      mechanic.howto.length
        ? `<div class="mech-do"><h4>怎么做</h4><ol class="howto">${mechanic.howto
            .map((step) => `<li>${esc(step)}</li>`)
            .join("")}</ol></div>`
        : ""
    }
    ${mechanic.watch ? `<p class="mech-watch"><strong>注意</strong><span>${esc(mechanic.watch)}</span></p>` : ""}
    ${
      mechanic.thresholds.length
        ? `<p class="mech-keys"><strong>关键数字</strong>${mechanic.thresholds
            .map((threshold) => `<span class="key-chip">${esc(threshold)}</span>`)
            .join("")}</p>`
        : ""
    }
    ${figures.length ? `<div class="mech-figs">${figures.map((figure) => figureHtml(figure)).join("")}</div>` : ""}
  </article>`;
}

function phasesHtml(boss, diff) {
  return boss.difficulties[diff].phases
    .map((phase, phaseIndex) => {
      const anchor = phaseAnchor(boss, diff, phaseIndex);
      return `<section class="phase" aria-labelledby="${anchor}-title">
        <header class="phase-head" id="${anchor}" data-spy>
          <span class="phase-no">阶段${CN_NUM[phaseIndex + 1] || phaseIndex + 1}</span>
          <h2 id="${anchor}-title">${esc(phase.title)}</h2>
          ${phase.intro ? `<p class="phase-intro">${esc(phase.intro)}</p>` : ""}
        </header>
        ${phase.mechanics
          .map((mechanic, mechIndex) => mechHtml(boss, diff, phaseIndex, mechanic, mechIndex))
          .join("")}
      </section>`;
    })
    .join("");
}

function tocMarkup(boss, diff) {
  const bossLinks = state.data.bosses
    .map(
      (item) => `<li><a href="${bossHref(item.id, diff)}" ${item.id === boss.id ? 'aria-current="page"' : ""}><span class="toc-no">${CN_NUM[state.data.bosses.indexOf(item) + 1] || ""}</span><span>${esc(item.name)}</span></a></li>`,
    )
    .join("");

  const dd = boss.difficulties[diff];
  const phaseLinks = dd.phases
    .map((phase, phaseIndex) => {
      const pAnchor = phaseAnchor(boss, diff, phaseIndex);
      const mechLinks = phase.mechanics
        .map(
          (mechanic, mechIndex) =>
            `<li><a class="toc-link" href="${bossHref(boss.id, diff, mechAnchor(boss, diff, phaseIndex, mechIndex))}" data-toc="${mechAnchor(boss, diff, phaseIndex, mechIndex)}">${esc(mechanic.name)}</a></li>`,
        )
        .join("");
      return `<li>
        <a class="toc-link toc-phase-link" href="${bossHref(boss.id, diff, pAnchor)}" data-toc="${pAnchor}">${esc(phase.title)}</a>
        <ul class="toc-mechs">${mechLinks}</ul>
      </li>`;
    })
    .join("");

  return `<nav class="toc" aria-label="本页目录">
    <p class="toc-label">首领攻略</p>
    <ul class="toc-bosses">${bossLinks}</ul>
    <div class="toc-rule"></div>
    <p class="toc-label">本页目录</p>
    <ul class="toc-list">
      <li><a class="toc-link" href="${bossHref(boss.id, diff, "quick-card")}" data-toc="quick-card">团长速查</a></li>
      ${phaseLinks}
    </ul>
    <button class="toc-top" type="button" data-scroll="top">回到顶部 ↑</button>
  </nav>`;
}

function renderBoss(boss, diff) {
  const dd = boss.difficulties[diff];
  const figure = coverFigure(boss, diff);
  const note = difficultyNote(boss, diff);
  document.getElementById("main").innerHTML = `<article class="boss-page">
    <header class="boss-hero wrap">
      <nav class="crumbs" aria-label="面包屑">
        <a href="#/">总览</a><span aria-hidden="true">/</span><span>洛阳之战</span><span aria-hidden="true">/</span><span aria-current="page">${esc(boss.name)}</span>
      </nav>
      <div class="boss-hero-grid">
        <div class="boss-hero-copy">
          <p class="eyebrow">首领 ${bossOrdinal(boss)} · 洛阳之战</p>
          <h1 class="${boss.name.length > 7 ? "is-long" : ""}">${esc(boss.name)}</h1>
          ${boss.oneLiner ? `<p class="boss-lead">${esc(boss.oneLiner)}</p>` : ""}
          ${boss.intro ? `<p class="boss-intro">${esc(boss.intro)}</p>` : ""}
          <div class="boss-difficulty">
            <span class="mini-label">难度</span>
            ${difficultySwitchHtml(diff)}
          </div>
          ${note ? `<p class="boss-diffnote"><strong>${DIFF[diff].label}</strong>${esc(note)}</p>` : ""}
        </div>
        ${figure ? coverFigureHtml(boss, figure) : neutralCoverHtml(boss, diff)}
      </div>
    </header>

    <div class="wrap boss-layout">
      <aside class="toc-col">${tocMarkup(boss, diff)}</aside>
      <div class="boss-main">
        ${quickCardHtml(boss, diff)}
        ${
          dd.overview
            ? `<section class="overview" aria-label="本档导读"><p class="overview-label">${DIFF[diff].label} · 这一档怎么打</p><p class="overview-text">${esc(dd.overview)}</p></section>`
            : ""
        }
        ${checklistHtml(dd.checklist)}
        ${phasesHtml(boss, diff)}
      </div>
    </div>

    <button class="toc-fab" type="button" data-action="open-toc" aria-haspopup="dialog" aria-expanded="false" aria-controls="drawer-root">${icon("toc", 18)}<span>目录</span></button>
  </article>`;
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", String(state.drawer === "toc")));
}

/* ------------------------------------------------------------------ *
 * 渲染入口
 * ------------------------------------------------------------------ */

function renderMissing() {
  document.title = "没有这一位首领 · 洛阳之战";
  document.getElementById("main").innerHTML = `<section class="error-state wrap">
    <span class="error-seal" aria-hidden="true">洛</span>
    <h1>没有这一位首领</h1>
    <p>这一页不存在，回总览重新选一位吧。</p>
    <a class="btn btn-ink" href="#/">回到总览</a>
  </section>`;
}

function renderLoadError() {
  document.title = "攻略没能翻开 · 洛阳之战";
  document.getElementById("main").innerHTML = `<section class="error-state wrap">
    <span class="error-seal" aria-hidden="true">洛</span>
    <h1>攻略没能翻开</h1>
    <p>本地攻略数据没有读出来。刷新页面再试一次；如果还不行，请确认本地服务正在运行。</p>
    <button class="btn btn-ink" type="button" data-action="reload">重新加载</button>
  </section>`;
}

function updateNav(view) {
  document.querySelectorAll(".main-nav a[data-nav]").forEach((link) => {
    const active = (view === "home" && link.dataset.nav === "home") || (view === "boss" && link.dataset.nav === "dungeon");
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function scrollToFocus(id) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("is-flash");
    window.setTimeout(() => el.classList.remove("is-flash"), 1900);
  });
}

function render() {
  if (!state.data) return;
  const route = currentRoute();
  const diff = DIFFS.includes(route.diff) ? route.diff : state.diff;
  if (diff !== state.diff) setDiffState(diff);

  if (route.view === "boss") {
    const boss = getBoss(route.id);
    if (!boss) {
      renderMissing();
      updateNav("missing");
      return;
    }
    renderBoss(boss, diff);
    updateNav("boss");
    document.title = `${boss.name} · 洛阳之战攻略`;
    if (route.focus) scrollToFocus(route.focus);
    else scrollWindowInstant(0);
  } else {
    renderHome();
    updateNav("home");
    document.title = "洛阳之战 · 团队图文攻略";
    scrollWindowInstant(0);
    const pending = state.pendingScroll;
    state.pendingScroll = null;
    if (pending) {
      requestAnimationFrame(() => {
        document.getElementById(pending)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  requestAnimationFrame(() => {
    updateSpy();
    if (state.focusDiffAfterRender) {
      state.focusDiffAfterRender = false;
      document.querySelector(`.boss-hero .diff-btn[data-diff="${diff}"]`)?.focus({ preventScroll: true });
    }
  });
}

/* ------------------------------------------------------------------ *
 * 滚动联动目录
 * ------------------------------------------------------------------ */

let spyQueued = false;

function updateSpy() {
  const links = document.querySelectorAll(".toc-col a[data-toc]");
  if (!links.length) return;
  const blocks = [...document.querySelectorAll(".boss-main [data-spy]")];
  const line = window.scrollY + 128;
  let current = blocks[0] || null;
  for (const block of blocks) {
    if (block.getBoundingClientRect().top + window.scrollY <= line) current = block;
    else break;
  }
  const id = current ? current.id : "";
  links.forEach((link) => {
    const on = link.dataset.toc === id;
    link.classList.toggle("is-current", on);
    if (on) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function queueSpy() {
  if (spyQueued) return;
  spyQueued = true;
  requestAnimationFrame(() => {
    spyQueued = false;
    updateSpy();
  });
}

/* ------------------------------------------------------------------ *
 * 抽屉
 * ------------------------------------------------------------------ */

function drawerBossListHtml(diff) {
  return state.data.bosses
    .map(
      (boss, index) => `<li>
        <a href="${bossHref(boss.id, diff)}">
          <span class="num">${pad2(index + 1)}</span>
          <span><strong>${esc(boss.name)}</strong><small>${esc(boss.oneLiner)}</small></span>
          <span class="drawer-arrow" aria-hidden="true">${icon("arrow", 16)}</span>
        </a>
      </li>`,
    )
    .join("");
}

function renderDrawer() {
  const root = document.getElementById("drawer-root");
  if (!root) return;
  if (!state.drawer || !state.data) {
    root.innerHTML = "";
    return;
  }

  if (state.drawer === "toc") {
    const route = currentRoute();
    const boss = route.view === "boss" ? getBoss(route.id) : null;
    if (!boss) {
      state.drawer = null;
      root.innerHTML = "";
      return;
    }
    root.innerHTML = `<div class="drawer-layer">
      <div class="drawer-scrim" data-action="drawer-close"></div>
      <aside class="drawer drawer--toc" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div class="drawer-head">
          <h2 id="drawer-title">目录 · ${esc(boss.name)}</h2>
          <button class="icon-btn drawer-close" type="button" data-action="drawer-close" aria-label="关闭目录">${icon("close", 20)}</button>
        </div>
        ${tocMarkup(boss, state.diff)}
      </aside>
    </div>`;
    return;
  }

  root.innerHTML = `<div class="drawer-layer">
    <div class="drawer-scrim" data-action="drawer-close"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-head">
        <div>
          <p class="kicker">攻略目录</p>
          <h2 id="drawer-title">更多攻略</h2>
        </div>
        <button class="icon-btn drawer-close" type="button" data-action="drawer-close" aria-label="关闭更多攻略">${icon("close", 20)}</button>
      </div>
      <ul class="drawer-bosses">${drawerBossListHtml(state.diff)}</ul>
      <div class="drawer-links"><a href="#/">回到总览</a></div>
      <p class="drawer-note">小提示：速查里的任意一句都可以单独点按复制；攻略正文里的配图，点一下就能放大看。</p>
    </aside>
  </div>`;
}

function openDrawer(kind) {
  if (!state.data) return;
  state.drawerReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.drawer = kind;
  renderDrawer();
  document.documentElement.classList.add("is-locked");
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", "true"));
  requestAnimationFrame(() => {
    document.querySelector("#drawer-root .drawer-close")?.focus();
  });
}

function closeDrawer(restore = true) {
  if (!state.drawer) return;
  state.drawer = null;
  const root = document.getElementById("drawer-root");
  if (root) root.innerHTML = "";
  if (!state.lightbox) document.documentElement.classList.remove("is-locked");
  document.querySelectorAll('[aria-controls="drawer-root"]').forEach((el) => el.setAttribute("aria-expanded", "false"));
  if (restore) state.drawerReturn?.focus?.();
  state.drawerReturn = null;
}

/* ------------------------------------------------------------------ *
 * 灯箱
 * ------------------------------------------------------------------ */

function uniqueFigureIds() {
  const seen = new Set();
  const list = [];
  document.querySelectorAll("[data-figure]").forEach((el) => {
    const id = el.getAttribute("data-figure");
    if (id && !seen.has(id)) {
      seen.add(id);
      list.push(id);
    }
  });
  return list;
}

function renderLightbox() {
  const root = document.getElementById("lightbox-root");
  if (!root) return;
  if (!state.lightbox) {
    root.innerHTML = "";
    return;
  }
  const ids = uniqueFigureIds();
  if (!ids.length) {
    state.lightbox = null;
    root.innerHTML = "";
    return;
  }
  const total = ids.length;
  state.lightbox.index = Math.min(Math.max(0, state.lightbox.index), total - 1);
  const index = state.lightbox.index;
  const figure = getFigure(ids[index]);
  const alt = figureCaption(figure);
  const src = figure ? figureSrc(figure) : "";
  const credit = figure?.credit ? `图源：${figure.credit} · JX3BOX` : "图源：JX3BOX";
  root.innerHTML = `<div class="lightbox" role="dialog" aria-modal="true" aria-label="配图大图">
    <button class="lb-close" type="button" data-action="lb-close" aria-label="关闭大图">${icon("close", 22)}</button>
    ${total > 1 ? `<button class="lb-nav lb-prev" type="button" data-action="lb-prev" aria-label="上一张">${icon("chevronLeft", 22)}</button>` : ""}
    <figure class="lb-figure">
      <div class="lb-media" data-img-holder>${
        src
          ? `<img class="lb-img" src="${esc(src)}" alt="${esc(alt)}" decoding="async" />`
          : `<span class="img-fallback" role="img" aria-label="${esc(alt)}"><span>${esc(alt)}</span></span>`
      }</div>
      <figcaption class="lb-cap"><span class="lb-count">${index + 1} / ${total}</span><span>${esc(alt)}</span></figcaption>
    </figure>
    ${total > 1 ? `<button class="lb-nav lb-next" type="button" data-action="lb-next" aria-label="下一张">${icon("chevronRight", 22)}</button>` : ""}
    <span class="lb-credit">${esc(credit)}</span>
  </div>`;
}

function openLightbox(id) {
  if (!getFigure(id)) return;
  const ids = uniqueFigureIds();
  state.lightbox = { index: Math.max(0, ids.indexOf(id)) };
  state.lightboxReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  renderLightbox();
  document.documentElement.classList.add("is-locked");
  requestAnimationFrame(() => {
    document.querySelector("#lightbox-root .lb-close")?.focus();
  });
}

function stepLightbox(delta) {
  if (!state.lightbox) return;
  const ids = uniqueFigureIds();
  if (!ids.length) return;
  state.lightbox.index = (state.lightbox.index + delta + ids.length) % ids.length;
  renderLightbox();
  requestAnimationFrame(() => {
    document.querySelector(`#lightbox-root ${delta > 0 ? ".lb-next" : ".lb-prev"}`)?.focus();
  });
}

function closeLightbox(restore = true) {
  if (!state.lightbox) return;
  state.lightbox = null;
  const root = document.getElementById("lightbox-root");
  if (root) root.innerHTML = "";
  if (!state.drawer) document.documentElement.classList.remove("is-locked");
  if (restore) state.lightboxReturn?.focus?.();
  state.lightboxReturn = null;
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

async function handleCopy(kind, button) {
  let text = "";
  let message = "";
  if (kind === "run") {
    text = runAnnouncementText(state.diff);
    message = `已复制整场速查 · ${runAnnouncementLines(state.diff).length} 句`;
  } else if (kind === "boss") {
    const boss = getBoss(button?.dataset.copyBoss?.split("|")[0] || "");
    const diff = button?.dataset.copyBoss?.split("|")[1] || state.diff;
    if (boss) {
      text = bossAnnouncementText(boss, diff);
      message = `已复制本首领速查 · ${announcementLines(boss, diff).length} 句`;
    }
  } else if (kind === "line") {
    const [bossId, diff, index] = (button?.dataset.copyLine || "").split("|");
    const boss = getBoss(bossId);
    const line = boss ? announcementLines(boss, diff)[Number(index)] : "";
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
 * 目录跳转
 * ------------------------------------------------------------------ */

function jumpToToc(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const route = currentRoute();
  if (route.view === "boss") {
    history.replaceState(null, "", bossHref(route.id, state.diff, id));
  }
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.add("is-flash");
  window.setTimeout(() => el.classList.remove("is-flash"), 1900);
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

function onDifficultyClick(diff) {
  if (!DIFFS.includes(diff)) return;
  const route = currentRoute();
  const changed = diff !== state.diff;
  setDiffState(diff);
  if (route.view === "boss") {
    state.focusDiffAfterRender = true;
    if (changed) location.hash = bossHref(route.id, diff);
    else render();
    return;
  }
  if (!changed) return;
  const y = window.scrollY;
  render();
  scrollWindowInstant(y);
  document.querySelector(`.diff-ribbon .diff-btn[data-diff="${diff}"]`)?.focus({ preventScroll: true });
}

function bindGlobalEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.classList.contains("lightbox")) {
      closeLightbox(true);
      return;
    }

    const diffButton = target.closest("[data-diff]");
    if (diffButton) {
      event.preventDefault();
      onDifficultyClick(diffButton.dataset.diff);
      return;
    }

    const scrollButton = target.closest("[data-scroll]");
    if (scrollButton) {
      event.preventDefault();
      const which = scrollButton.dataset.scroll;
      if (state.drawer) closeDrawer(false);
      if (which === "top") window.scrollTo({ top: 0, behavior: "smooth" });
      else document.getElementById(which)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const homeLink = target.closest('a[data-nav="home"], a.brand');
    if (homeLink) {
      if (currentRoute().view === "home") {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    const dungeonLink = target.closest('a[data-nav="dungeon"]');
    if (dungeonLink) {
      event.preventDefault();
      if (currentRoute().view === "home") {
        document.getElementById("bosses")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        state.pendingScroll = "bosses";
        location.hash = "#/";
      }
      return;
    }

    const tocLink = target.closest("a[data-toc]");
    if (tocLink) {
      const route = currentRoute();
      if (route.view === "boss" && getBoss(route.id)) {
        event.preventDefault();
        const id = tocLink.getAttribute("data-toc");
        if (state.drawer) closeDrawer(false);
        jumpToToc(id);
        return;
      }
    }

    const copyRun = target.closest("[data-copy-run]");
    if (copyRun) {
      event.preventDefault();
      handleCopy("run", copyRun);
      return;
    }

    const copyBoss = target.closest("[data-copy-boss]");
    if (copyBoss) {
      event.preventDefault();
      handleCopy("boss", copyBoss);
      return;
    }

    const copyLine = target.closest("[data-copy-line]");
    if (copyLine) {
      event.preventDefault();
      handleCopy("line", copyLine);
      return;
    }

    const figureButton = target.closest("[data-figure]");
    if (figureButton) {
      event.preventDefault();
      if (!figureButton.disabled) openLightbox(figureButton.getAttribute("data-figure"));
      return;
    }

    const chip = target.closest("[data-search]");
    if (chip) {
      state.search = chip.getAttribute("data-search") || "";
      const input = document.getElementById("search-input");
      refreshSearchResults();
      input?.focus();
      return;
    }

    const actionButton = target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.getAttribute("data-action");
      if (action === "open-more") {
        event.preventDefault();
        openDrawer("more");
      } else if (action === "open-toc") {
        event.preventDefault();
        openDrawer("toc");
      } else if (action === "drawer-close") {
        event.preventDefault();
        closeDrawer(true);
      } else if (action === "lb-close") {
        event.preventDefault();
        closeLightbox(true);
      } else if (action === "lb-prev") {
        event.preventDefault();
        stepLightbox(-1);
      } else if (action === "lb-next") {
        event.preventDefault();
        stepLightbox(1);
      } else if (action === "search-clear") {
        event.preventDefault();
        state.search = "";
        refreshSearchResults();
        document.getElementById("search-input")?.focus();
      } else if (action === "reload") {
        event.preventDefault();
        location.reload();
      }
    }
  });

  document.addEventListener("input", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === "search-input") {
      state.search = target.value;
      refreshSearchResults();
    }
  });

  document.addEventListener("search", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === "search-input") {
      state.search = target.value;
      refreshSearchResults();
    }
  });

  document.addEventListener("submit", (event) => {
    const form = event.target instanceof Element ? event.target.closest("[data-search-form]") : null;
    if (!form) return;
    event.preventDefault();
    const first = document.querySelector("#search-results .result");
    if (first && state.search.trim()) {
      const href = first.getAttribute("href");
      if (href) location.hash = href;
    }
  });

  document.addEventListener("error", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const holder = img.closest("[data-img-holder]");
    if (!holder) return;
    const alt = img.getAttribute("alt") || "配图";
    const openButton = img.closest(".fig-open");
    if (openButton) {
      openButton.disabled = true;
      openButton.classList.add("is-failed");
    }
    img.remove();
    const fallback = document.createElement("span");
    fallback.className = "img-fallback";
    fallback.setAttribute("role", "img");
    fallback.setAttribute("aria-label", alt);
    fallback.innerHTML = `${icon("image", 22)}<span>${esc(alt)}</span>`;
    holder.appendChild(fallback);
  }, true);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.lightbox) {
        event.preventDefault();
        closeLightbox(true);
        return;
      }
      if (state.drawer) {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
    }
    if (state.lightbox) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === "Tab") {
        trapFocus(document.getElementById("lightbox-root"), event);
      }
      return;
    }
    if (state.drawer) {
      if (event.key === "Tab") trapFocus(document.getElementById("drawer-root"), event);
      return;
    }
    if (event.key === "/" && !isEditable(event.target)) {
      const input = document.getElementById("search-input");
      if (input) {
        event.preventDefault();
        input.focus();
        input.select?.();
      }
    }
  });

  window.addEventListener("hashchange", () => {
    const hadOverlay = Boolean(state.drawer || state.lightbox);
    const focusDiff = state.focusDiffAfterRender;
    if (state.drawer) closeDrawer(false);
    if (state.lightbox) closeLightbox(false);
    const active = document.activeElement;
    const hadFocus = active instanceof HTMLElement && active !== document.body;
    render();
    if (!focusDiff && (hadOverlay || hadFocus) && document.activeElement === document.body) {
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
  try {
    const response = await fetch(CLEAN_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`guide ${response.status}`);
    state.data = normalizeData(await response.json());
    if (!state.data.bosses.length) throw new Error("guide empty");
    try {
      const figureResponse = await fetch(FIGURES_URL, { cache: "no-cache" });
      if (figureResponse.ok) state.figures = normalizeFigures(await figureResponse.json());
    } catch {
      /* 配图清单读不到时，正文与速查照常显示 */
    }
    render();
  } catch {
    renderLoadError();
  }
}

boot();
