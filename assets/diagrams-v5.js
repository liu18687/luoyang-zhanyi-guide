/* 机制示意图 · Tactical Map v5 · 原生 ES Module · 零依赖
 *
 * 本模块只负责结构化视觉数据：
 *   - validateVisual(mechanism, visual)：tactical.visual/v5 的 S1–S6 可自动校验；
 *   - renderVisualV5(diagram)：全部 31 个模型的专用渲染，只读取 visual.model/facts；
 *   - visualDescription(diagram)：与 SVG <desc> 同源的读屏说明。
 *
 * 设计口径见 docs/verification/tactical-map-v5-visual-contract.md。
 * 所有可见文字来自 diagram.title / labels / notes、visual.facts 的字符串或受控固定词。
 * 不读取旧 diagram.kind/count/angle，不补默认人数，不制造没有来源的安全区。
 */

export const V5_SPEC_VERSION = "tactical-map-5.0";
export const VISUAL_SCHEMA = "tactical.visual/v5";

/** 31 模型，顺序与契约 §1 的三组一致。 */
export const VISUAL_MODELS = [
  "textBrief", "orderedSteps", "recognitionTable", "relationshipMap",
  "stateStack", "tankSwap", "formation", "spreadOut",
  "frontCone", "lineCleave", "groundCircle", "expandingZone", "stackGather", "soakZone",
  "markedSpread", "radialVolley", "fullFieldAoe", "pillarsHazard", "pillarsSafe", "fallingMarks",
  "persistentPools", "movePath", "movingHazard", "chaseKite", "addsFocus", "rotateAround",
  "swapPositions", "interruptCast", "objectInteraction", "forcedMove", "tether",
];

export const VISUAL_MODEL_LABEL = {
  textBrief: "机制提示",
  orderedSteps: "行动顺序",
  recognitionTable: "认招判定",
  relationshipMap: "对应关系",
  stateStack: "状态层数",
  tankSwap: "仇恨交接",
  formation: "常驻站位",
  spreadOut: "全员散开",
  frontCone: "朝向扇形",
  lineCleave: "长条预警",
  groundCircle: "地面圆圈",
  expandingZone: "扩张域",
  stackGather: "集合抱团",
  soakZone: "进圈分担",
  markedSpread: "点名散圈",
  radialVolley: "放射弹道",
  fullFieldAoe: "全场伤害",
  pillarsHazard: "危险立柱",
  pillarsSafe: "可站立柱",
  fallingMarks: "落点预警",
  persistentPools: "地面留存",
  movePath: "主动走位",
  movingHazard: "移动危险体",
  chaseKite: "追击带位",
  addsFocus: "小怪转火",
  rotateAround: "绕场巡游",
  swapPositions: "实际换位",
  interruptCast: "读条打断",
  objectInteraction: "物件互动",
  forcedMove: "强制位移",
  tether: "成对牵引",
};

/** 渲染器固定使用的图例/结构词，供静态白名单测试独立核对。 */
export const VISUAL_GENERIC_TEXT = [
  ...Object.values(VISUAL_MODEL_LABEL),
  "危险", "可站", "可交互", "可踩", "安全", "离开", "进入", "留在圈内", "圈外", "圈内",
  "原地跳", "集合", "分担", "共同分担", "换位", "追", "被追", "读条", "可打断", "拉断",
  "首领", "怪", "玩家", "被点", "物件", "立柱", "点", "尺度未标", "非等比示意",
  "按结构化事实绘制", "行动顺序", "看到", "应对", "其他", "默认",
  "转火", "停手", "控制", "忽略", "打断", "击退", "打断或击退", "驱散", "击杀来源",
  "接住", "收集", "击中", "打掉", "推动", "激活", "拦截", "摧毁",
  "起跳应对", "减伤应对", "抬血应对", "无位置性应对", "出界即失败", "前置",
  "先", "再", "两物之间靠外", "外侧", "内侧", "间隔", "之间", "背后", "正面", "左侧", "右侧",
  "接替者先进", "原站位者再出", "原站位者先进", "接替者再出", "同时换位",
  "圈外安全", "内圈安全", "外圈安全", "带到", "开阔处", "随机玩家", "最近的玩家",
  "其中一条指向随机玩家", "第", "轮", "条", "个方向", "只", "人", "层", "对", "尺", "秒", "°",
  "×", "→", "·", "≥", "≤", ">", "<", "约", "未标数量", "未标", "按顺序", "并集",
  "同时", "段", "每根", "站人", "空", "人数未标", "角度未标", "按段依次", "每处", "叠点",
  "人数", "角度", "尺度", "其余",
  "圆", "圆/人数未标", "圆人数未标", "按说明区分点名一人或每人脚下出圈",
  "两阶段", "阶段", "笔直", "对角线", "沿边", "首领脚下", "场中", "场边", "指定点",
  "中心", "外围", "内侧区域", "外侧区域", "缺口", "安全区", "危险区",
  "避开", "空中", "坦克", "坦克带边", "中央", "对面半场", "间隙", "宽", "长", "刚好", "不可打断时看前置",
  "读图", "做", "上限", "合计", "每区至少", "留场", "按轮次", "通过", "跑位", "跳跃", "传送",
  "方向未标", "拉向施法者", "拉向中心", "推向场边", "向外推", "向中心吸", "向两侧拉开",
  "接替者先进", "接替者再出", "原站位者先进", "原站位者再出", "同时换位",
  "全部平台可站", "当前仅一根高亮", "柱身与边角", "柱身危险", "环形危险", "仇恨", "首", "物", "怪", "点",
  "可接", "可推", "外侧", "内侧", "外", "内", "！", "!", "机制示意",
];

const MODEL_SET = new Set(VISUAL_MODELS);
const UNIT_ENUM = ["people", "adds", "objects", "pillars", "zones", "rects", "pairs", "stacks", "directions", "ft", "deg", "seconds"];
const OP_ENUM = ["eq", "gte", "gt", "lte", "lt", "approx"];
const ACTOR_ROLES = ["boss", "add", "marked", "player", "group", "object", "pillar", "point"];
const ROLE_UNIT = {
  marked: "people",
  player: "people",
  group: "people",
  add: "adds",
  object: "objects",
  pillar: "pillars",
};
const FORBIDDEN_LAYOUT_KEYS = new Set([
  "x", "y", "cx", "cy", "points", "path", "transform", "px", "fontSize", "color", "colour",
  "fill", "stroke", "x1", "y1", "x2", "y2", "d", "width", "height", "viewBox", "rotate",
  "opacity", "font", "class", "style", "id", "marker", "markerEnd", "dx", "dy", "rx", "ry",
  "tabindex", "href", "src", "ariaLabel",
]);
const STRING_MAX = 500;
const NAME_MAX = 120;
const Q_MAX = 500;

const MODEL_FACTS = {
  textBrief: ["keyPoint", "do"],
  orderedSteps: ["steps"],
  recognitionTable: ["rows", "default"],
  relationshipMap: ["links"],
  stateStack: ["state", "step", "max", "onMax", "action", "subject"],
  tankSwap: ["from", "to", "trigger", "limit"],
  formation: ["center", "groups", "gap", "rule"],
  spreadOut: ["who", "gap", "maxPerSpot"],
  frontCone: ["caster", "casts", "timing"],
  lineCleave: ["from", "aim", "n", "w", "l", "targets"],
  groundCircle: ["origin", "act", "who", "inside", "r"],
  expandingZone: ["origin", "shape", "grow", "safe", "r", "inner"],
  stackGather: ["at", "who", "exceptions"],
  soakZone: ["shape", "who", "zones", "perZoneMin", "at"],
  markedSpread: ["marked", "r"],
  radialVolley: ["from", "shape", "n", "targetRule"],
  fullFieldAoe: ["answer", "timing"],
  pillarsHazard: ["pillars", "danger"],
  pillarsSafe: ["pillars", "who", "center", "active", "usedPillars", "perPillar"],
  fallingMarks: ["marked", "marks", "at", "act", "r"],
  persistentPools: ["pools", "mode", "origin", "act"],
  movePath: ["mover", "to", "via", "destName"],
  movingHazard: ["hazard", "follow", "route", "r", "duration", "boundaryFail"],
  chaseKite: ["pursuer", "target", "dest", "destName", "cause"],
  addsFocus: ["adds", "action", "threshold", "note"],
  rotateAround: ["carrier", "center", "dir", "safe"],
  swapPositions: ["a", "b", "order", "rule"],
  interruptCast: ["caster", "by", "action", "requires"],
  objectInteraction: ["object", "verb", "by", "at", "need"],
  forcedMove: ["target", "by", "to", "r"],
  tether: ["pairs", "minApart", "action"],
};

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function own(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}
function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

/* ────────────────────────────── S1–S6 validation ────────────────────────────── */

function compactText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s，。、；：:,.!！?？'"“”‘’()（）【】\[\]《》<>—\-_/\\|·]/g, "");
}

function intToChinese(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 9999) return String(value);
  if (n === 0) return "零";
  const digits = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const units = ["", "十", "百", "千"];
  const parts = String(n).split("").reverse().map(Number);
  let out = "";
  let zeroPending = false;
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const d = parts[i];
    if (d === 0) {
      if (out) zeroPending = true;
      continue;
    }
    if (zeroPending) {
      out += "零";
      zeroPending = false;
    }
    out += digits[d] + units[i];
  }
  return out.replace(/^一十/, "十");
}

function numberForms(value) {
  const forms = new Set([String(value)]);
  if (Number.isInteger(value) && value >= 0 && value <= 9999) {
    const zh = intToChinese(value);
    forms.add(zh);
    forms.add(zh.replace(/^一十/, "十"));
    if (value === 2) forms.add("两");
    if (value === 1) forms.add("一");
  }
  return [...forms];
}

/* 角色称呼：没有专名时允许这些通用称呼（以及带人数前缀的短角色短语）。 */
const ROLE_TERMS = [
  "首领", "boss", "怪", "小怪", "怪物", "add", "坦克", "主t", "副t", "当前t", "一仇", "二仇",
  "仇恨目标", "治疗", "奶妈", "奶", "输出", "dps", "近战", "远程", "玩家", "全员", "全团",
  "大家", "所有人", "队友", "人群", "其他人", "其他玩家", "两组", "一组", "二组", "一组人",
  "二组人", "被点", "点名", "随机队友", "随机玩家", "另一人", "承担方", "承担者", "接手者",
  "接替的人", "原来的人", "当前目标", "目标", "众人", "全队", "团队", "全团人", "牵引位",
  "打断者", "打断的人", "执行者", "站圈的人", "圈内人", "圈外人", "外圈的人", "内圈的人",
  "除", "其余", "剩下", "轮换者", "被牵引", "被追", "追击者", "逃跑者", "带位者", "坦克组",
  "叠点",
];
function isRoleLikeName(name) {
  const text = compactText(name);
  if (!text) return false;
  if (text.length > 12) return false;
  return ROLE_TERMS.some((term) => text.includes(term));
}

function buildSourceText(mechanism, options = {}) {
  const pieces = [];
  const skip = new Set([
    "visual", "kind", "count", "angle", "atlasId", "dataset", "updatedAt", "difficulty",
    "schema", "bossId", "id", "phases", "difficulties", "bosses",
  ]);
  const walk = (value, depth) => {
    if (depth > 8 || value == null) return;
    if (typeof value === "string") {
      pieces.push(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, depth + 1);
      return;
    }
    if (isPlainObject(value)) {
      for (const [key, child] of Object.entries(value)) {
        if (skip.has(key)) continue;
        walk(child, depth + 1);
      }
    }
  };
  if (typeof mechanism === "string") pieces.push(mechanism);
  else walk(mechanism, 0);
  for (const value of [options.bossName, ...(Array.isArray(options.bossNames) ? options.bossNames : [])]) {
    if (typeof value === "string" && value.trim()) pieces.push(value);
  }
  if (typeof options.sourceText === "string") pieces.push(options.sourceText);
  return compactText(pieces.join("|"));
}

function sourceHasName(source, name) {
  const target = compactText(name);
  if (!target) return true;
  return source.includes(target) || isRoleLikeName(name);
}
function sourceHasNumber(source, value) {
  return numberForms(value).some((form) => source.includes(compactText(form)));
}

/**
 * 校验 diagram.visual。
 * @param {object|string} mechanism 当前机制（用于 S6 文案/名字/数字来源核对）；也接受纯文本。
 * @param {object} visual diagram.visual
 * @param {{bossName?:string,bossNames?:string[],sourceText?:string}} [options]
 * @returns {{ok:boolean,model:string,schema:string,errors:{code:string,path:string,message:string}[]}}
 */
export function validateVisual(mechanism, visual, options = {}) {
  const errors = [];
  const state = {
    errors,
    names: [],
    numbers: [],
    source: buildSourceText(mechanism, options),
    checkSource: false,
  };
  state.checkSource = state.source.length > 0;
  const fail = (code, path, message) => {
    state.errors.push({ code, path, message });
  };

  const structuralGuard = (value, path, depth = 0) => {
    if (depth > 14 || value == null) return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => structuralGuard(item, `${path}[${index}]`, depth + 1));
      return;
    }
    if (!isPlainObject(value)) return;
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_LAYOUT_KEYS.has(key)) {
        fail("S1_FORBIDDEN_LAYOUT_KEY", `${path}.${key}`, `facts 不允许版面/坐标键「${key}」（facts 只写事实，自动排版交给渲染器）`);
      }
      structuralGuard(child, `${path}.${key}`, depth + 1);
    }
  };

  if (!isPlainObject(visual)) {
    fail("S1_VISUAL_OBJECT", "visual", "diagram.visual 必须是对象");
    return { ok: false, model: "", schema: "", errors };
  }
  for (const key of Object.keys(visual)) {
    if (!["schema", "model", "facts"].includes(key)) {
      fail("S1_UNKNOWN_VISUAL_KEY", `visual.${key}`, `diagram.visual 含未允许字段「${key}」（只允许 schema/model/facts）`);
    }
  }
  const schema = typeof visual.schema === "string" ? visual.schema : "";
  if (schema !== VISUAL_SCHEMA) {
    fail("S1_SCHEMA", "visual.schema", `visual.schema 必须严格等于 ${VISUAL_SCHEMA}，实际 ${JSON.stringify(visual.schema)}`);
  }
  const model = typeof visual.model === "string" ? visual.model : "";
  if (!MODEL_SET.has(model)) {
    fail("S1_MODEL", "visual.model", `visual.model 不在 31 个模型枚举内：${JSON.stringify(visual.model)}`);
  }
  if (!isPlainObject(visual.facts)) {
    fail("S1_FACTS_OBJECT", "visual.facts", "visual.facts 必须是对象");
    return { ok: false, model, schema, errors };
  }
  structuralGuard(visual.facts, "facts");

  const facts = visual.facts;
  const factsPath = "facts";

  const onlyKeys = (object, allowed, path) => {
    for (const key of Object.keys(object)) {
      if (!allowed.includes(key)) fail("S1_UNKNOWN_FACT_KEY", `${path}.${key}`, `该模型 facts 不允许字段「${key}」`);
    }
  };
  const requireString = (object, key, path, opts = {}) => {
    const at = `${path}.${key}`;
    if (!own(object, key) || object[key] === undefined) {
      if (opts.required !== false) fail("S2_REQUIRED", at, `缺少必填字符串字段 ${key}`);
      return "";
    }
    const value = object[key];
    if (typeof value !== "string") {
      fail("S2_TYPE", at, `${key} 必须是字符串`);
      return "";
    }
    const text = value.trim();
    const max = opts.max ?? STRING_MAX;
    if (!text) fail("S2_STRING_EMPTY", at, `${key} 不能为空字符串`);
    else if (text.length > max) fail("S2_STRING_LENGTH", at, `${key} 过长（${text.length} > ${max}）`);
    if (opts.enum && !opts.enum.includes(value)) {
      fail("S2_ENUM", at, `${key} 必须是 ${opts.enum.join(" / ")} 之一，实际 ${JSON.stringify(value)}`);
    }
    return value;
  };
  const requireBool = (object, key, path) => {
    const at = `${path}.${key}`;
    if (!own(object, key) || object[key] === undefined) return;
    if (typeof object[key] !== "boolean") fail("S2_TYPE", at, `${key} 必须是布尔值`);
  };
  const requireArray = (object, key, path, min, max) => {
    const at = `${path}.${key}`;
    if (!own(object, key) || object[key] === undefined) {
      fail("S2_REQUIRED", at, `缺少必填数组字段 ${key}`);
      return null;
    }
    if (!Array.isArray(object[key])) {
      fail("S2_TYPE", at, `${key} 必须是数组`);
      return null;
    }
    if (object[key].length < min || object[key].length > max) {
      fail("S2_ARRAY_LENGTH", at, `${key} 需要 ${min}–${max} 项，实际 ${object[key].length}`);
      return null;
    }
    return object[key];
  };
  const requireQ = (value, path, units, opts = {}) => {
    if (!isPlainObject(value)) {
      fail("S2_TYPE", path, "Q 必须是对象 {n,unit,op?}");
      return null;
    }
    for (const key of Object.keys(value)) {
      if (!["n", "unit", "op"].includes(key)) fail("S2_Q_KEYS", `${path}.${key}`, `Q 不允许字段「${key}」`);
    }
    const n = value.n;
    // 距离类 Q(ft) 允许来自原文的小数（如「4.3 尺」）；角度/人数/条数等计数类仍必须为正整数。
    const ftDecimalsAllowed = units.length === 1 && units[0] === "ft";
    const numeric = typeof n === "number" && Number.isFinite(n) && n > 0;
    const decimalOk = ftDecimalsAllowed && numeric && Math.abs(n * 100 - Math.round(n * 100)) < 1e-9;
    if (!Number.isInteger(n) && !decimalOk) {
      fail("S2_Q_N", `${path}.n`, `${ftDecimalsAllowed ? "Q.n 必须是正整数或最多两位小数的正数" : "Q.n 必须是正整数（不能是字符串/浮点/0）"}，实际 ${JSON.stringify(n)}`);
    } else if (numeric && n > (opts.max ?? Q_MAX)) {
      fail("S2_Q_N", `${path}.n`, `Q.n 超出可绘制上限 ${opts.max ?? Q_MAX}：${n}`);
    }
    if (!UNIT_ENUM.includes(value.unit)) {
      fail("S2_Q_UNIT", `${path}.unit`, `Q.unit 不在单位枚举内：${JSON.stringify(value.unit)}`);
    } else if (!units.includes(value.unit)) {
      fail("S2_Q_UNIT", `${path}.unit`, `Q.unit 必须是 ${units.join(" | ")}，实际 ${value.unit}`);
    }
    if (own(value, "op") && !OP_ENUM.includes(value.op)) {
      fail("S2_Q_OP", `${path}.op`, `Q.op 必须是 ${OP_ENUM.join(" | ")} 之一`);
    }
    if (opts.angle && numeric && (n < 1 || n > 359)) {
      fail("S4_ANGLE_RANGE", `${path}.n`, `frontCone.angle 必须在 1–359° 内（360° 改 groundCircle），实际 ${n}`);
    }
    if (opts.positive !== false && numeric && n > 0 && units.length > 0 && UNIT_ENUM.includes(value.unit) && units.includes(value.unit)) {
      state.numbers.push({ path, n, alt: opts.alt || [] });
    }
    return value;
  };
  const requireQField = (object, key, path, units, opts = {}) => {
    const at = `${path}.${key}`;
    if (!own(object, key) || object[key] === undefined) {
      if (opts.required) fail("S2_REQUIRED", at, `缺少必填数量字段 ${key}`);
      return null;
    }
    return requireQ(object[key], at, units, opts);
  };
  const requireActor = (value, path, allowedRoles, opts = {}) => {
    if (!isPlainObject(value)) {
      fail("S2_TYPE", path, "Actor 必须是对象 {role,name?,n?}");
      return null;
    }
    if (!allowedRoles.includes(value.role)) {
      fail("S4_ACTOR_ROLE", `${path}.role`, `该字段的 Actor.role 必须是 ${allowedRoles.join(" | ")}，实际 ${JSON.stringify(value.role)}`);
    }
    if (!ACTOR_ROLES.includes(value.role)) {
      fail("S2_ACTOR_ROLE", `${path}.role`, `Actor.role 不在枚举内：${JSON.stringify(value.role)}`);
    }
    for (const key of Object.keys(value)) {
      if (!["role", "name", "n", ...(opts.extraKeys || [])].includes(key)) {
        fail("S2_ACTOR_KEYS", `${path}.${key}`, `Actor 不允许字段「${key}」`);
      }
    }
    if (own(value, "name") && value.name !== undefined) {
      if (typeof value.name !== "string" || !value.name.trim()) {
        fail("S2_ACTOR_NAME", `${path}.name`, "Actor.name 若提供必须是非空字符串");
      } else if (value.name.trim().length > NAME_MAX) {
        fail("S2_ACTOR_NAME", `${path}.name`, `Actor.name 过长（> ${NAME_MAX}）`);
      } else {
        state.names.push({ path: `${path}.name`, name: value.name.trim() });
      }
    }
    if (value.role === "boss" || value.role === "point") {
      if (own(value, "n") && value.n !== undefined) {
        fail("S4_ACTOR_BOSS_N", `${path}.n`, `${value.role} 是单体实体，不允许携带 n`);
      }
    } else if (own(value, "n") && value.n !== undefined) {
      const unit = ROLE_UNIT[value.role];
      const q = requireQ(value.n, `${path}.n`, unit ? [unit] : UNIT_ENUM, opts.nOpts || {});
      if (q && unit && q.unit !== unit) {
        fail("S3_ACTOR_UNIT", `${path}.n.unit`, `Actor(${value.role}).n.unit 必须为 ${unit}`);
      }
    } else if (opts.requireN) {
      fail("S2_REQUIRED", `${path}.n`, `Actor(${value.role}) 必须带 n 以表达明确人数/数量`);
    }
    return value;
  };
  const requireGap = (object, path, opts = {}) => {
    const at = `${path}.gap`;
    if (!own(object, "gap") || object.gap === undefined) {
      if (opts.required) fail("S2_REQUIRED", at, "缺少 gap");
      return null;
    }
    const gap = object.gap;
    if (!isPlainObject(gap)) {
      fail("S2_TYPE", at, "gap 必须是对象");
      return null;
    }
    for (const key of Object.keys(gap)) {
      if (!["min", "max", "unit"].includes(key)) fail("S2_GAP_KEYS", `${at}.${key}`, `gap 不允许字段「${key}」`);
    }
    for (const key of ["min", "max"]) {
      const v = gap[key];
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
        fail("S2_GAP_NUMBER", `${at}.${key}`, `gap.${key} 必须是非负有限数字`);
      } else {
        state.numbers.push({ path: `${at}.${key}`, n: v, alt: [] });
      }
    }
    if (typeof gap.min === "number" && typeof gap.max === "number" && gap.max < gap.min) {
      fail("S3_GAP_RANGE", at, `gap.max=${gap.max} 小于 gap.min=${gap.min}`);
    }
    if (gap.unit !== "ft") fail("S2_Q_UNIT", `${at}.unit`, `gap.unit 必须是 ft，实际 ${JSON.stringify(gap.unit)}`);
    return gap;
  };

  const allowed = MODEL_FACTS[model];
  if (allowed) {
    onlyKeys(facts, allowed, factsPath);
  }

  /* 每个模型的结构/单位/角色/动作约束。 */
  if (model === "textBrief") {
    requireString(facts, "keyPoint", factsPath, { max: 300 });
    requireString(facts, "do", factsPath, { required: false, max: 300 });
  } else if (model === "orderedSteps") {
    const steps = requireArray(facts, "steps", factsPath, 2, 8);
    if (steps) steps.forEach((step, index) => {
      if (typeof step !== "string" || !step.trim()) fail("S2_STRING_EMPTY", `${factsPath}.steps[${index}]`, "步骤必须是非空字符串");
      else if (step.trim().length > 300) fail("S2_STRING_LENGTH", `${factsPath}.steps[${index}]`, "步骤文本过长（> 300）");
    });
  } else if (model === "recognitionTable") {
    const rows = requireArray(facts, "rows", factsPath, 2, 6);
    if (rows) rows.forEach((row, index) => {
      const at = `${factsPath}.rows[${index}]`;
      if (!isPlainObject(row)) return fail("S2_TYPE", at, "row 必须是对象 {when,then}");
      onlyKeys(row, ["when", "then"], at);
      requireString(row, "when", at, { max: 240 });
      requireString(row, "then", at, { max: 240 });
    });
    requireString(facts, "default", factsPath, { required: false, max: 240 });
  } else if (model === "relationshipMap") {
    const links = requireArray(facts, "links", factsPath, 1, 10);
    if (links) links.forEach((link, index) => {
      const at = `${factsPath}.links[${index}]`;
      if (!isPlainObject(link)) return fail("S2_TYPE", at, "link 必须是对象 {from,to,verb,after?}");
      onlyKeys(link, ["from", "to", "verb", "after"], at);
      requireString(link, "from", at, { max: 80 });
      requireString(link, "to", at, { max: 80 });
      requireString(link, "verb", at, { max: 80 });
      requireString(link, "after", at, { required: false, max: 80 });
    });
  } else if (model === "stateStack") {
    requireString(facts, "state", factsPath, { max: 120 });
    requireQField(facts, "step", factsPath, ["stacks"]);
    const maxQ = requireQField(facts, "max", factsPath, ["stacks"]);
    requireString(facts, "onMax", factsPath, { required: false, max: 160 });
    requireString(facts, "action", factsPath, { required: false, max: 240 });
    if (own(facts, "subject") && facts.subject !== undefined) requireActor(facts.subject, `${factsPath}.subject`, ACTOR_ROLES);
    if (!own(facts, "max") && !own(facts, "onMax")) fail("S2_REQUIRED", `${factsPath}.max`, "stateStack 的 max 与 onMax 至少一个必填");
    if (facts.step && maxQ && Number.isInteger(facts.step.n) && facts.step.n > maxQ.n) {
      fail("S3_STACK_RANGE", `${factsPath}.step.n`, `step.n=${facts.step.n} 大于 max.n=${maxQ.n}`);
    }
    if (facts.onMax && typeof facts.onMax === "string") state.names.push({ path: `${factsPath}.onMax`, name: facts.onMax });
  } else if (model === "tankSwap") {
    requireString(facts, "from", factsPath, { max: 120 });
    requireString(facts, "to", factsPath, { max: 120 });
    requireString(facts, "trigger", factsPath, { max: 240 });
    requireString(facts, "limit", factsPath, { required: false, max: 240 });
  } else if (model === "formation") {
    if (!own(facts, "center")) fail("S2_REQUIRED", `${factsPath}.center`, "缺少必填 center");
    else requireActor(facts.center, `${factsPath}.center`, ACTOR_ROLES);
    const groups = requireArray(facts, "groups", factsPath, 1, 6);
    const AT_ENUM = ["withCenter", "separate", "leftHalf", "rightHalf", "center", "edge", "far"];
    if (groups) groups.forEach((group, index) => {
      const at = `${factsPath}.groups[${index}]`;
      requireActor(group, at, ["boss", "add", "marked", "player", "group", "object", "pillar", "point"], { extraKeys: ["at"] });
      if (!isPlainObject(group)) return;
      if (!AT_ENUM.includes(group.at)) fail("S2_ENUM", `${at}.at`, `groups[].at 必须是 ${AT_ENUM.join(" | ")} 之一`);
    });
    requireGap(facts, factsPath);
    requireString(facts, "rule", factsPath, { required: false, max: 240 });
  } else if (model === "spreadOut") {
    requireActor(facts.who, `${factsPath}.who`, ["group", "player"]);
    requireQField(facts, "gap", factsPath, ["ft"]);
    const maxQ = requireQField(facts, "maxPerSpot", factsPath, ["people"]);
    if (maxQ && facts.who && facts.who.n && maxQ.n > facts.who.n.n) {
      fail("S3_SPREAD_MAX", `${factsPath}.maxPerSpot.n`, `maxPerSpot(${maxQ.n}) 不能大于 who.n(${facts.who.n.n})`);
    }
  } else if (model === "frontCone") {
    requireActor(facts.caster, `${factsPath}.caster`, ["boss", "add"]);
    requireString(facts, "timing", factsPath, { required: false, enum: ["simultaneous", "sequential"] });
    const casts = requireArray(facts, "casts", factsPath, 1, 4);
    if (casts) casts.forEach((cast, index) => {
      const at = `${factsPath}.casts[${index}]`;
      if (!isPlainObject(cast)) return fail("S2_TYPE", at, "cast 必须是对象");
      onlyKeys(cast, ["facing", "angle", "r"], at);
      requireString(cast, "facing", at, { required: true, enum: ["front", "back", "left", "right"] });
      const angleQ = requireQField(cast, "angle", at, ["deg"], { angle: true, max: 359 });
      // 终审 E03：原文以「半场范围」表述 180° 时，允许 angle=180 由该语义词背书（仍必须原文出现「半场」）。
      if (angleQ && angleQ.n === 180) {
        for (let i = state.numbers.length - 1; i >= 0; i -= 1) {
          if (state.numbers[i].path === `${at}.angle`) { state.numbers[i].words = ["半场"]; break; }
        }
      }
      requireQField(cast, "r", at, ["ft"]);
    });
  } else if (model === "lineCleave") {
    const from = requireActor(facts.from, `${factsPath}.from`, ["boss", "add", "marked"]);
    requireString(facts, "aim", factsPath, { required: true, enum: ["forward", "eachMarked"] });
    const nQ = requireQField(facts, "n", factsPath, ["rects"], { required: true });
    requireQField(facts, "w", factsPath, ["ft"]);
    requireQField(facts, "l", factsPath, ["ft"]);
    let targets = null;
    if (own(facts, "targets") && facts.targets !== undefined) targets = requireActor(facts.targets, `${factsPath}.targets`, ["marked"], { requireN: true });
    if (facts.aim === "forward") {
      if (nQ && nQ.n !== 1) fail("S3_LINE_COUNT", `${factsPath}.n.n`, `aim=forward 时 n 必须为 1，实际 ${nQ.n}`);
      if (targets) fail("S4_LINE_TARGETS", `${factsPath}.targets`, "aim=forward 不允许 targets（每条独立矩形仅用于 eachMarked）");
    } else if (facts.aim === "eachMarked" && nQ) {
      if (from && from.role === "marked") {
        if (!from.n) fail("S4_LINE_SOURCE", `${factsPath}.from.n`, "aim=eachMarked 且 from=marked 时 from 必须带 n.unit=people");
        else if (nQ.n !== from.n.n) fail("S3_LINE_COUNT", `${factsPath}.n.n`, `aim=eachMarked 时 n(${nQ.n}) 必须等于被点人数 from.n(${from.n.n})`);
      } else {
        if (!targets) fail("S4_LINE_SOURCE", `${factsPath}.targets`, "aim=eachMarked 且 from 不是 marked 时必须提供 targets(marked) 及数量");
        else if (nQ.n !== targets.n.n) fail("S3_LINE_COUNT", `${factsPath}.n.n`, `aim=eachMarked 时 n(${nQ.n}) 必须等于 targets.n(${targets.n.n})`);
      }
    }
  } else if (model === "groundCircle") {
    const origin = requireActor(facts.origin, `${factsPath}.origin`, ["boss", "add", "marked", "point"]);
    requireString(facts, "act", factsPath, { required: true, enum: ["leave", "enter", "jump", "insideStays"] });
    if (own(facts, "who") && facts.who !== undefined) {
      if (typeof facts.who !== "string" || !facts.who.trim() || facts.who.trim().length > 40) {
        fail("S2_WHO", `${factsPath}.who`, "who 必须是 marked/others/all 或长度 ≤40 的角色短语");
      }
    }
    if (own(facts, "inside") && facts.inside !== undefined) {
      requireString(facts, "inside", factsPath, { max: 120 });
    }
    requireQField(facts, "r", factsPath, ["ft"]);
    if (facts.act === "enter" || facts.act === "insideStays") {
      if (!own(facts, "inside") || typeof facts.inside !== "string" || !facts.inside.trim()) {
        fail("S5_CIRCLE_INSIDE", `${factsPath}.inside`, `${facts.act} 必须填写 inside（谁/什么应当在圈内）`);
      }
    }
    if (facts.act === "insideStays") {
      if (!origin || origin.role !== "marked") fail("S5_CIRCLE_STAYS_ROLE", `${factsPath}.origin.role`, "insideStays 要求 origin.role=marked");
      if (origin && origin.name !== facts.inside) fail("S5_CIRCLE_STAYS_NAME", `${factsPath}.inside`, "insideStays 要求 origin.name 与 inside 完全一致");
    }
  } else if (model === "expandingZone") {
    requireActor(facts.origin, `${factsPath}.origin`, ["boss", "point"]);
    requireString(facts, "shape", factsPath, { required: true, enum: ["disc", "annulus"] });
    requireString(facts, "grow", factsPath, { required: true, enum: ["none", "outward", "inward"] });
    requireString(facts, "safe", factsPath, { required: true, enum: ["inside", "outside", "none"] });
    const rQ = requireQField(facts, "r", factsPath, ["ft"]);
    const innerQ = requireQField(facts, "inner", factsPath, ["ft"]);
    if (facts.shape === "disc" && facts.safe === "inside") fail("S4_DISC_SAFE", `${factsPath}.safe`, "shape=disc 从脚底到边全填，禁止 safe=inside");
    if (innerQ && facts.shape !== "annulus") fail("S4_INNER_SHAPE", `${factsPath}.inner`, "inner 仅 annulus 可用");
    if (rQ && innerQ && innerQ.n >= rQ.n) fail("S3_INNER_RADIUS", `${factsPath}.inner.n`, `annulus.inner(${innerQ.n}) 必须小于 r(${rQ.n})`);
    if (facts.shape === "annulus" && !innerQ) fail("S2_REQUIRED", `${factsPath}.inner`, "shape=annulus 必须填写 inner 表示内半径");
  } else if (model === "stackGather") {
    requireActor(facts.at, `${factsPath}.at`, ["boss", "marked", "point"]);
    requireActor(facts.who, `${factsPath}.who`, ["group", "player", "marked"]);
    requireString(facts, "exceptions", factsPath, { required: false, max: 240 });
  } else if (model === "soakZone") {
    requireString(facts, "shape", factsPath, { required: true, enum: ["circle", "cone", "rect"] });
    const who = requireActor(facts.who, `${factsPath}.who`, ["group", "player", "marked"]);
    const zones = requireQField(facts, "zones", factsPath, ["zones"]);
    const per = requireQField(facts, "perZoneMin", factsPath, ["people"]);
    requireString(facts, "at", factsPath, { required: false, max: 80 });
    if (who && who.n && zones && per && who.n.n < zones.n * per.n) {
      fail("S3_SOAK_PEOPLE", `${factsPath}.who.n.n`, `who.n(${who.n.n}) 小于 zones×perZoneMin(${zones.n * per.n})，每区画不够下限`);
    }
  } else if (model === "markedSpread") {
    requireActor(facts.marked, `${factsPath}.marked`, ["marked"], { requireN: true });
    requireQField(facts, "r", factsPath, ["ft"]);
  } else if (model === "radialVolley") {
    requireActor(facts.from, `${factsPath}.from`, ["boss", "add"]);
    requireString(facts, "shape", factsPath, { required: true, enum: ["circle", "cone", "rect"] });
    requireQField(facts, "n", factsPath, ["directions"], { required: true });
    requireString(facts, "targetRule", factsPath, { required: false, enum: ["oneAtRandomPlayer"] });
  } else if (model === "fullFieldAoe") {
    requireString(facts, "answer", factsPath, { required: true, enum: ["jump", "mitigate", "heal", "none"] });
    requireString(facts, "timing", factsPath, { required: false, max: 120 });
  } else if (model === "pillarsHazard") {
    requireQField(facts, "pillars", factsPath, ["pillars"], { required: true });
    requireString(facts, "danger", factsPath, { required: true, enum: ["body", "bodyAndCorners", "ring"] });
  } else if (model === "pillarsSafe") {
    requireQField(facts, "pillars", factsPath, ["pillars"], { required: true });
    const who = requireActor(facts.who, `${factsPath}.who`, ["group", "player"]);
    if (own(facts, "center") && facts.center !== undefined) requireActor(facts.center, `${factsPath}.center`, ["boss", "object"]);
    requireString(facts, "active", factsPath, { required: false, enum: ["all", "one"] });
    const used = requireQField(facts, "usedPillars", factsPath, ["pillars"]);
    const per = requireQField(facts, "perPillar", factsPath, ["people"]);
    if (used && !per) fail("S2_REQUIRED", `${factsPath}.perPillar`, "给 usedPillars 时必须同时给 perPillar");
    if (per && !used) fail("S2_REQUIRED", `${factsPath}.usedPillars`, "给 perPillar 时必须同时给 usedPillars");
    if (used && facts.pillars && used.n > facts.pillars.n) {
      fail("S3_USED_PILLARS", `${factsPath}.usedPillars.n`, `usedPillars(${used.n}) 不能大于 pillars(${facts.pillars.n})`);
    }
    if (per && who && who.n) {
      if (per.n > who.n.n) fail("S3_PER_PILLAR", `${factsPath}.perPillar.n`, `perPillar(${per.n}) 不能大于 who.n(${who.n.n})`);
      if (used && used.n * per.n > who.n.n) {
        fail("S3_PER_PILLAR", `${factsPath}.perPillar.n`, `usedPillars×perPillar(${used.n * per.n}) 不能大于 who.n(${who.n.n})`);
      }
    }
  } else if (model === "fallingMarks") {
    const marked = requireActor(facts.marked, `${factsPath}.marked`, ["marked"], { requireN: true });
    const marks = requireQField(facts, "marks", factsPath, ["zones"], { required: true });
    requireString(facts, "at", factsPath, { required: true, enum: ["markedFeet", "targets"] });
    requireString(facts, "act", factsPath, { required: true, enum: ["leave"] });
    requireQField(facts, "r", factsPath, ["ft"]);
    if (marked && marked.n && marks && marked.n.n !== marks.n) {
      fail("S3_FALLING_MARKS", `${factsPath}.marks.n`, `marks(${marks.n}) 必须等于 marked.n(${marked.n.n})`);
    }
  } else if (model === "persistentPools") {
    requireQField(facts, "pools", factsPath, ["zones"], { required: true });
    requireString(facts, "mode", factsPath, { required: true, enum: ["persistent", "sequential"] });
    requireString(facts, "origin", factsPath, { required: true, enum: ["boss", "marked", "edge"] });
    requireString(facts, "act", factsPath, { required: true, enum: ["leave", "enter", "tankKite", "avoid"] });
  } else if (model === "movePath") {
    requireActor(facts.mover, `${factsPath}.mover`, ["player", "marked", "group"]);
    requireString(facts, "to", factsPath, { required: true, enum: ["oppositeHalf", "center", "edge", "designated", "outside", "behindBoss"] });
    requireString(facts, "via", factsPath, { required: false, enum: ["run", "leap", "teleport"] });
    requireString(facts, "destName", factsPath, { required: false, max: 80 });
    if (facts.to === "designated" && !trimmed(facts.destName)) {
      fail("S5_MOVEPATH_DEST", `${factsPath}.destName`, "to=designated 必须填写 destName");
    }
  } else if (model === "movingHazard") {
    requireActor(facts.hazard, `${factsPath}.hazard`, ["boss", "add", "object"]);
    requireString(facts, "follow", factsPath, { required: true, enum: ["randomPlayer", "nearest", "none"] });
    requireString(facts, "route", factsPath, { required: true, enum: ["diagonal", "straight", "edge"] });
    requireQField(facts, "r", factsPath, ["ft"]);
    requireQField(facts, "duration", factsPath, ["seconds"]);
    requireBool(facts, "boundaryFail", factsPath);
  } else if (model === "chaseKite") {
    requireActor(facts.pursuer, `${factsPath}.pursuer`, ["boss", "add", "marked"]);
    requireActor(facts.target, `${factsPath}.target`, ["marked", "group", "player"]);
    requireString(facts, "dest", factsPath, { required: true, enum: ["open", "center", "edge", "designated", "object", "diagonal"] });
    requireString(facts, "destName", factsPath, { required: false, max: 80 });
    requireString(facts, "cause", factsPath, { required: false, max: 120 });
    if ((facts.dest === "object" || facts.dest === "designated") && !trimmed(facts.destName)) {
      fail("S5_CHASE_DEST", `${factsPath}.destName`, `dest=${facts.dest} 必须填写 destName`);
    }
  } else if (model === "addsFocus") {
    const adds = requireArray(facts, "adds", factsPath, 1, 8);
    if (adds) adds.forEach((add, index) => requireActor(add, `${factsPath}.adds[${index}]`, ["add"]));
    requireString(facts, "action", factsPath, { required: true, enum: ["focus", "stopAt", "control", "ignore"] });
    requireString(facts, "threshold", factsPath, { required: false, max: 120 });
    requireString(facts, "note", factsPath, { required: false, max: 240 });
  } else if (model === "rotateAround") {
    const carrier = requireActor(facts.carrier, `${factsPath}.carrier`, ["object", "add", "boss"]);
    requireActor(facts.center, `${factsPath}.center`, ["boss", "object", "point"]);
    requireString(facts, "dir", factsPath, { required: true, enum: ["cw", "ccw", "unspecified"] });
    requireString(facts, "safe", factsPath, { required: false, enum: ["betweenOuter", "outside", "inside", "gap"] });
    // 契约同时写“carrier 必须带 n”和“boss 不带 n”：boss 载体按单体处理，其他载体必须带 n。
    if (carrier && carrier.role !== "boss" && !carrier.n) {
      fail("S3_CARRIER_COUNT", `${factsPath}.carrier.n`, "rotateAround 的 carrier 必须带 n（物体/怪物按枚计数）");
    }
  } else if (model === "swapPositions") {
    requireActor(facts.a, `${factsPath}.a`, ["player", "group"]);
    requireActor(facts.b, `${factsPath}.b`, ["player", "group"]);
    requireString(facts, "order", factsPath, { required: true, enum: ["parallel", "bFirst", "aFirst"] });
    requireString(facts, "rule", factsPath, { required: false, max: 240 });
  } else if (model === "interruptCast") {
    requireActor(facts.caster, `${factsPath}.caster`, ["boss", "add"]);
    requireActor(facts.by, `${factsPath}.by`, ["player", "group"]);
    requireString(facts, "action", factsPath, { required: true, enum: ["interrupt", "knockback", "interruptOrKnockback", "dispel", "killSource"] });
    requireString(facts, "requires", factsPath, { required: false, max: 160 });
  } else if (model === "objectInteraction") {
    requireActor(facts.object, `${factsPath}.object`, ["object", "pillar"]);
    requireString(facts, "verb", factsPath, { required: true, enum: ["catch", "collect", "hit", "break", "push", "activate", "intercept", "destroy"] });
    const by = requireActor(facts.by, `${factsPath}.by`, ["player", "group"]);
    requireString(facts, "at", factsPath, { required: false, enum: ["air", "aroundBoss", "center", "edge", "scattered"] });
    const need = requireQField(facts, "need", factsPath, ["people"]);
    if (by && by.n && need && by.n.n < need.n) fail("S3_OBJECT_NEED", `${factsPath}.need.n`, `need(${need.n}) 大于执行者 by.n(${by.n.n})`);
  } else if (model === "forcedMove") {
    const target = requireActor(facts.target, `${factsPath}.target`, ["player", "group", "marked"]);
    requireActor(facts.by, `${factsPath}.by`, ["boss", "object", "point"]);
    requireString(facts, "to", factsPath, { required: true, enum: ["toCaster", "toCenter", "toEdge", "outward", "inward"] });
    requireQField(facts, "r", factsPath, ["ft"]);
    if (target && target.role === "boss") fail("S4_FORCED_TARGET", `${factsPath}.target.role`, "forcedMove.target 不能是 boss");
  } else if (model === "tether") {
    requireQField(facts, "pairs", factsPath, ["pairs"], { required: true, altFromDouble: true });
    requireQField(facts, "minApart", factsPath, ["ft"], { required: true });
    requireString(facts, "action", factsPath, { required: true, enum: ["separate"] });
    if (facts.pairs && Number.isInteger(facts.pairs.n)) {
      state.numbers.push({ path: `${factsPath}.pairs.derivedPlayers`, n: facts.pairs.n * 2, alt: [] });
    }
  }

  /* S6：名字/数字必须能回指当前机制文案或同页 boss 名。 */
  if (state.checkSource) {
    const src = state.source;
    for (const entry of state.names) {
      if (!sourceHasName(src, entry.name)) {
        fail("S6_NAME", entry.path, `「${entry.name}」未在当前机制正文/图注或同页 boss 名中出现，也不是角色称呼`);
      }
    }
    for (const entry of state.numbers) {
      const ok = sourceHasNumber(src, entry.n)
        || (entry.alt || []).some((alt) => sourceHasNumber(src, alt))
        || (entry.words || []).some((word) => src.includes(compactText(word)));
      if (!ok) {
        fail("S6_NUMBER", entry.path, `数字 ${entry.n} 未在当前机制正文/图注/阈值或同页 boss 名中找到来源`);
      }
    }
  }

  return { ok: errors.length === 0, model, schema, errors };
}

/** 给 CLI 输出用的短格式化：`[code] path: message`。 */
export function formatVisualErrors(result) {
  return (result?.errors || []).map((error) => `[${error.code}] ${error.path}: ${error.message}`);
}

/* ────────────────────────────── rendering helpers ────────────────────────────── */

const FS = 21;  // v5 最小字号（SVG 单位）；桌面 480 → 21 CSS px，390 宽约 16.4 CSS px。
const FONT = `system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;
const W = 480;
const PAD = 24;
const INNER = W - PAD * 2;
const COL = {
  sheet: "#07111E",
  panel: "#0A1728",
  panel2: "#0D2037",
  floor: "#0E1F35",
  floor2: "#0A192B",
  wall: "#446A92",
  wall2: "#274868",
  grid: "#1A3450",
  ink: "#EDF4FD",
  ink2: "#C9D9EC",
  muted: "#9BB1CB",
  muted2: "#738DA9",
  red: "#FF7B7B",
  red2: "#FFA8A8",
  redDeep: "#FF5E5E",
  green: "#58E0A8",
  green2: "#9BF2CE",
  blue: "#6FC2FF",
  blueDeep: "#3C9AE8",
  amber: "#FFC66D",
  violet: "#CFB0FF",
  pink: "#FF9BC2",
  white: "#F4FAFF",
  dark: "#07111E",
};
const MARKER_COLORS = {
  red: COL.red, green: COL.green, blue: COL.blue, amber: COL.amber,
  violet: COL.violet, pink: COL.pink, white: COL.white, muted: COL.muted,
};
const uidSeq = { v: 0 };

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function nn(v) {
  const r = Math.round(Number(v) * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
}
function sText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}
function cW(ch, fs) {
  if (ch === " ") return fs * 0.3;
  const c = ch.codePointAt(0);
  if (c >= 0x2e80) return fs;
  if ("…→←↑↓".includes(ch)) return fs;
  if ("°×%≥≤".includes(ch)) return fs * 0.6;
  if (/[A-Z]/.test(ch)) return fs * 0.68;
  if (/[a-z]/.test(ch)) return fs * 0.56;
  if (/[0-9]/.test(ch)) return fs * 0.62;
  if (/[.,:;!?|]/.test(ch)) return fs * 0.34;
  return fs * 0.46;
}
function sW(value, fs) {
  let w = 0;
  for (const ch of String(value)) w += cW(ch, fs);
  return w;
}
function tokenize(value) {
  const out = [];
  let i = 0;
  const str = String(value ?? "");
  while (i < str.length) {
    const ch = str[i];
    if (/[A-Za-z0-9%+\-−./×≥≤°]/.test(ch)) {
      let j = i;
      while (j < str.length && /[A-Za-z0-9%+\-−./×≥≤°]/.test(str[j])) j += 1;
      out.push(str.slice(i, j));
      i = j;
      continue;
    }
    if (ch === " ") {
      if (out.length) out[out.length - 1] += " ";
      i += 1;
      continue;
    }
    if ("，。、；：！？）】》”’…".includes(ch) && out.length) {
      out[out.length - 1] += ch;
      i += 1;
      continue;
    }
    out.push(ch);
    i += 1;
  }
  return out;
}
function wrapV(value, fs, maxW) {
  const raw = sText(value);
  if (!raw) return [];
  const tokens = tokenize(raw);
  const lines = [];
  let cur = "";
  for (const tok of tokens) {
    if (!cur) {
      if (sW(tok, fs) > maxW) {
        let chunk = "";
        for (const ch of tok) {
          if (chunk && sW(chunk + ch, fs) > maxW) { lines.push(chunk); chunk = ""; }
          chunk += ch;
        }
        cur = chunk;
      } else cur = tok;
      continue;
    }
    if (sW(cur + tok, fs) <= maxW) cur += tok;
    else { lines.push(cur.trimEnd()); cur = tok.trimStart(); }
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  return lines;
}
function vText(x, y, value, opts = {}) {
  const {
    fs = FS, fill = COL.ink, weight = 500, anchor = "start", cls = "", opacity = 1,
    halo = false, haloColor = COL.sheet, spacing = 0,
  } = opts;
  const attrs = [
    `x="${nn(x)}"`, `y="${nn(y)}"`, `font-size="${fs}"`, `font-weight="${weight}"`,
    `fill="${fill}"`, `text-anchor="${anchor}"`,
  ];
  if (halo) attrs.push(`stroke="${haloColor}"`, 'stroke-width="4"', 'stroke-linejoin="round"', 'paint-order="stroke"', 'stroke-opacity=".9"');
  if (opacity !== 1) attrs.push(`opacity="${opacity}"`);
  if (spacing) attrs.push(`letter-spacing="${spacing}"`);
  if (cls) attrs.push(`class="${cls}"`);
  return `<text ${attrs.join(" ")}>${esc(value)}</text>`;
}
function wrapTextV(x, y, value, opts = {}) {
  const { fs = FS, lh = fs + 7, maxW = INNER, fill = COL.ink, weight = 500, anchor = "start", cls = "", halo = false, maxLines = 0 } = opts;
  let lines = wrapV(value, fs, maxW);
  if (maxLines > 0 && lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(1, lines[maxLines - 1].length - 1))}…`;
  }
  const anchorX = anchor === "middle" ? x : anchor === "end" ? x : x;
  return {
    lines,
    h: lines.length * lh,
    svg: lines.map((line, index) => vText(anchorX, y + index * lh, line, { fs, fill, weight, anchor, cls, halo })).join(""),
  };
}
function arrowPath(d, colorKey, uid, opts = {}) {
  const { dash = "", width = 3.4, cls = "tm5-arrow", opacity = 1, extra = "" } = opts;
  const color = MARKER_COLORS[colorKey] || colorKey;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"` +
    (dash ? ` stroke-dasharray="${dash}"` : "") +
    (opacity !== 1 ? ` opacity="${opacity}"` : "") +
    (cls ? ` class="${cls}"` : "") +
    ` marker-end="url(#${uid}-mk-${colorKey})"${extra}/>`;
}
function linePath(x1, y1, x2, y2, color, opts = {}) {
  const { width = 2, dash = "", opacity = 1, cls = "" } = opts;
  return `<line x1="${nn(x1)}" y1="${nn(y1)}" x2="${nn(x2)}" y2="${nn(y2)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"` +
    (dash ? ` stroke-dasharray="${dash}"` : "") + (opacity !== 1 ? ` opacity="${opacity}"` : "") +
    (cls ? ` class="${cls}"` : "") + `/>`;
}
function v5Defs(uid) {
  const markers = Object.entries(MARKER_COLORS).map(([key, color]) =>
    `<marker id="${uid}-mk-${key}" viewBox="0 0 16 16" refX="12.5" refY="8" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto"><path d="M1.5 2 L14.5 8 L1.5 14 Z" fill="${color}"/></marker>`
  ).join("");
  return `<defs>
    <pattern id="${uid}-haz" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="9" height="9" fill="#FF6B6B" fill-opacity=".18"/>
      <line x1="0" y1="0" x2="0" y2="9" stroke="#FF9C9C" stroke-opacity=".46" stroke-width="1.6"/>
    </pattern>
    <pattern id="${uid}-hazsoft" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="12" height="12" fill="#FF6B6B" fill-opacity=".08"/>
      <line x1="0" y1="0" x2="0" y2="12" stroke="#FF9C9C" stroke-opacity=".3" stroke-width="1.4"/>
    </pattern>
    <pattern id="${uid}-safe" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="10" height="10" fill="#58E0A8" fill-opacity=".12"/>
      <line x1="0" y1="0" x2="0" y2="10" stroke="#9BF2CE" stroke-opacity=".38" stroke-width="1.4"/>
    </pattern>
    <pattern id="${uid}-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0 H0 V24" fill="none" stroke="#254868" stroke-opacity=".34" stroke-width="1"/>
    </pattern>
    <clipPath id="${uid}-arena"><rect x="${PAD + 4}" y="${0}" width="${INNER - 8}" height="9999" rx="14"/></clipPath>
    ${markers}
  </defs>`;
}

/* 场地面板：不依赖旧 kind，纯中性俯视场地。 */
function arena(x, y, w, h, uid, opts = {}) {
  const { clip = false, fill = COL.floor, grid = true } = opts;
  const id = clip ? ` clip-path="url(#${uid}-arena)"` : "";
  return `<g class="tm5-arena">
    <rect x="${nn(x)}" y="${nn(y)}" width="${nn(w)}" height="${nn(h)}" rx="16" fill="${COL.panel}" stroke="#213C59" stroke-width="1.4"/>
    <g${id}>
      <rect x="${nn(x + 4)}" y="${nn(y + 4)}" width="${nn(w - 8)}" height="${nn(h - 8)}" rx="12" fill="${fill}" stroke="${COL.wall}" stroke-width="1.8"/>
      ${grid ? `<rect x="${nn(x + 5)}" y="${nn(y + 5)}" width="${nn(w - 10)}" height="${nn(h - 10)}" rx="11" fill="url(#${uid}-grid)"/>` : ""}
    </g>
  </g>`;
}

/* ────────────────────────────── actors ────────────────────────────── */

function actorName(actor) {
  return actor && typeof actor.name === "string" ? actor.name.trim() : "";
}
function actorCount(actor) {
  if (!actor || !actor.n || !Number.isInteger(actor.n.n)) return null;
  return actor.n.n;
}
function actorRoleLabel(role) {
  return { boss: "首领", add: "怪", player: "玩家", group: "玩家", marked: "被点", object: "物件", pillar: "立柱", point: "点" }[role] || "";
}

/** 单个角色图形。role=marked 仍用玩家形，只额外加被点环。 */
function actorToken(role, x, y, opts = {}) {
  const {
    r = 12, scale = 1, highlighted = false, interactive = false, platform = false,
    hazard = false, active = true, uid = "", cls = "", dim = false, rotation = null,
    label = "", labelCls = "tm5-name",
  } = opts;
  const opacity = dim ? 0.42 : 1;
  const rr = r * scale;
  const shapeClass = role === "group" ? "tm5-player tm5-group-member" : (role === "player" || role === "marked") ? "tm5-player tm5-" + role : `tm5-${role}`;
  let g = `<g class="tm5-actor ${shapeClass}${cls ? ` ${cls}` : ""}" data-role="${role}"${active ? "" : ' data-active="false"'}` +
    (opacity !== 1 ? ` opacity="${opacity}"` : "") +
    (highlighted ? ' data-highlighted="true"' : "") + `>`;
  if (role === "boss") {
    const s = rr;
    g += `<polygon points="${nn(x)},${nn(y - s - 3)} ${nn(x + s + 3)},${nn(y - s * 0.45)} ${nn(x + s + 3)},${nn(y + s * 0.45)} ${nn(x)},${nn(y + s + 3)} ${nn(x - s - 3)},${nn(y + s * 0.45)} ${nn(x - s - 3)},${nn(y - s * 0.45)}" fill="#3A2024" stroke="${highlighted ? COL.amber : "#FFC66D"}" stroke-width="2.4"/>`;
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(s * 0.56)}" fill="#FFE3B0" fill-opacity=".14" stroke="#FFD9A0" stroke-opacity=".5" stroke-width="1"/>`;
    g += vText(x, y + 7.6 * scale, "首", { fs: Math.round(21 * scale), weight: 800, fill: "#FFE8BD", anchor: "middle", cls: "tm5-glyph" });
  } else if (role === "add") {
    const s = rr;
    g += `<rect x="${nn(x - s)}" y="${nn(y - s)}" width="${nn(s * 2)}" height="${nn(s * 2)}" rx="${nn(s * 0.38)}" transform="rotate(45 ${nn(x)} ${nn(y)})" fill="#3A1722" stroke="${COL.red}" stroke-width="2.2"/>`;
    g += `<rect x="${nn(x - s * 0.58)}" y="${nn(y - s * 0.58)}" width="${nn(s * 1.16)}" height="${nn(s * 1.16)}" rx="${nn(s * 0.24)}" fill="none" stroke="#FFC6C6" stroke-opacity=".42" stroke-width="1"/>`;
    g += vText(x, y + 7.2 * scale, "怪", { fs: Math.round(21 * scale), weight: 800, fill: "#FFE2DE", anchor: "middle", cls: "tm5-glyph" });
  } else if (role === "object") {
    const s = rr;
    const color = hazard ? COL.red : (interactive ? COL.green : COL.blue);
    g += `<rect x="${nn(x - s)}" y="${nn(y - s)}" width="${nn(s * 2)}" height="${nn(s * 2)}" rx="${nn(s * 0.42)}" fill="${interactive ? "#0C2B2B" : "#13283C"}" stroke="${color}" stroke-width="2.2"/>`;
    g += `<path d="M ${nn(x - s * 0.55)} ${nn(y)} L ${nn(x)} ${nn(y - s * 0.55)} L ${nn(x + s * 0.55)} ${nn(y)} L ${nn(x)} ${nn(y + s * 0.55)} Z" fill="none" stroke="${color}" stroke-opacity=".75" stroke-width="1.5"/>`;
    g += vText(x, y + 7.2 * scale, "物", { fs: Math.round(21 * scale), weight: 800, fill: interactive ? "#D6FFEF" : "#E2F1FF", anchor: "middle", cls: "tm5-glyph" });
  } else if (role === "pillar") {
    const s = rr * 0.95;
    const color = platform ? COL.green : (hazard ? COL.red : (interactive ? COL.green : "#A6C0DE"));
    g += `<rect x="${nn(x - s)}" y="${nn(y - s)}" width="${nn(s * 2)}" height="${nn(s * 2)}" rx="3" fill="${platform ? "#0D2A26" : "#1A2F47"}" stroke="${color}" stroke-width="2"/>`;
    g += `<rect x="${nn(x - s * 0.66)}" y="${nn(y - s * 0.66)}" width="${nn(s * 1.32)}" height="${nn(s * 1.32)}" rx="2" fill="none" stroke="${color}" stroke-opacity=".7" stroke-width="1.1"/>`;
    g += `<path d="M ${nn(x - s * 0.42)} ${nn(y + s * 0.3)} L ${nn(x - s * 0.12)} ${nn(y - s * 0.05)} L ${nn(x + s * 0.12)} ${nn(y + s * 0.3)} L ${nn(x + s * 0.4)} ${nn(y - s * 0.05)}" fill="none" stroke="${color}" stroke-opacity=".65" stroke-width="1.5"/>`;
    if (platform) g += vText(x, y + 7.2 * scale, "站", { fs: Math.round(21 * scale), weight: 800, fill: "#D6FFEF", anchor: "middle", cls: "tm5-glyph" });
  } else if (role === "point") {
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr)}" fill="#0D2033" fill-opacity=".7" stroke="${COL.blue}" stroke-width="2"/>`;
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr * 0.42)}" fill="none" stroke="${COL.blue}" stroke-opacity=".8" stroke-width="1.4"/>`;
    g += `<path d="M ${nn(x - rr * 0.7)} ${nn(y)} H ${nn(x + rr * 0.7)} M ${nn(x)} ${nn(y - rr * 0.7)} V ${nn(y + rr * 0.7)}" stroke="${COL.blue}" stroke-width="1.3" opacity=".7"/>`;
  } else {
    const isMarked = role === "marked";
    const ring = isMarked ? COL.amber : COL.blue;
    if (highlighted || isMarked) {
      g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr + 5)}" fill="none" stroke="${ring}" stroke-width="2" stroke-dasharray="4 4" opacity=".95"/>`;
    }
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr + 1.8)}" fill="#06111F"/>`;
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr)}" fill="${isMarked ? "#FFF0D8" : COL.white}" stroke="${isMarked ? COL.amber : COL.blue}" stroke-width="1.8"/>`;
    g += `<circle cx="${nn(x)}" cy="${nn(y)}" r="${nn(rr * 0.32)}" fill="#0B2035"/>`;
    if (isMarked) {
      g += `<path d="M ${nn(x)} ${nn(y - rr - 10)} l 5 7 h -10 z" fill="${COL.amber}"/>`;
      g += vText(x, y + 7.2 * scale, "点", { fs: Math.round(21 * scale), weight: 800, fill: "#4B2C00", anchor: "middle", cls: "tm5-glyph" });
    }
  }
  g += `</g>`;
  return g;
}

/** 未知人数的群体：一个抽象人群徽标，明确不是按人数画出的玩家 token。 */
function groupGlyph(x, y, opts = {}) {
  const { role = "group", color = COL.blue, label = "", cls = "", uid = "", width = 74, active = true, danger = false, compact = false } = opts;
  const stroke = danger ? COL.red : color;
  if (compact) {
    // 紧凑不可数标记：只画虚线群体框 + 省略号；调用方另在说明行标「人数未标」。
    const cw = Math.max(52, width);
    let cg = `<g class="tm5-group${cls ? ` ${cls}` : ""}" data-role="${role}" data-count-known="false"${active ? "" : ' data-active="false"'}>`;
    cg += `<rect x="${nn(x - cw / 2)}" y="${nn(y - 21)}" width="${nn(cw)}" height="42" rx="21" fill="#102238" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
    cg += vText(x, y + 8, "…", { fs: 24, fill: COL.ink2, weight: 800, anchor: "middle", cls: "tm5-group-mark" });
    cg += `</g>`;
    return cg;
  }
  // 终审 E06/E12：未知人数绝不画「恰好 3 个」与玩家 token 同形的白点；
  // 改为虚线群体框 + 明确的「人数未标」，图形本身不可数。
  const w = Math.max(width, 90);
  let g = `<g class="tm5-group${cls ? ` ${cls}` : ""}" data-role="${role}" data-count-known="false"${active ? "" : ' data-active="false"'}>`;
  g += `<rect x="${nn(x - w / 2)}" y="${nn(y - 21)}" width="${nn(w)}" height="42" rx="21" fill="#102238" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
  g += vText(x, y + 7.5, "人数未标", { fs: 21, fill: COL.ink2, weight: 700, anchor: "middle", cls: "tm5-group-count-unknown" });
  g += `</g>`;
  return g;
}

/** 仅供布局用：返回 actorTokens 实际会占用的外接框（与 actorTokens 同一套间距公式）。 */
function actorGridDims(actor, opts = {}) {
  const { role = actor?.role || "player", gapX = 27, gapY = 26, cols = null, r = 11.5, scale = 1, maxCols = 4 } = opts;
  const count = actorCount(actor);
  const rad = r * scale;
  const tight = role === "add" ? 2 * Math.SQRT2 * rad + 4
    : role === "boss" ? 2 * rad + 10
    : role === "object" ? 2 * rad + 6
    : role === "pillar" ? 2 * rad * 0.95 + 6
    : role === "marked" ? 2 * rad + 14
    : 2 * rad + 6;
  const gx = Math.max(gapX, Math.ceil(tight));
  const gy = Math.max(gapY, Math.ceil(tight));
  if (count === null) {
    if (role === "group") return { count: null, cols: 1, rows: 1, gx, gy, halfW: 37, halfH: 21 };
    const extra = role === "add" ? Math.SQRT2 * rad - rad + 2
      : role === "marked" ? 6 : role === "boss" ? 4 : 2;
    return { count: null, cols: 1, rows: 1, gx, gy, halfW: rad + extra, halfH: rad + extra };
  }
  const c = cols || Math.min(maxCols, Math.max(1, Math.ceil(Math.sqrt(count))));
  const rowz = Math.ceil(count / c);
  const pad = role === "marked" ? 6 : role === "boss" ? 4 : 2;
  return { count, cols: c, rows: rowz, gx, gy, halfW: ((c - 1) / 2) * gx + rad + pad, halfH: ((rowz - 1) / 2) * gy + rad + pad };
}

/** 按 Actor.n 画出确切数量的 token（无 n：单个/群体 glyph，不补默认人数）。 */
function actorTokens(actor, cx, cy, opts = {}) {
  const {
    role = actor?.role || "player", gapX = 27, gapY = 26, cols = null, r = 11.5, scale = 1,
    uid = "", interactive = false, platform = false, hazard = false, dim = false, maxCols = 4,
  } = opts;
  const count = actorCount(actor);
  const effRole = role;
  if (count === null) {
    if (effRole === "group") return groupGlyph(cx, cy, { role: effRole, uid, color: opts.color || COL.blue });
    return actorToken(effRole, cx, cy, { r, scale, uid, interactive, platform, hazard, dim, ...opts.tokenOpts });
  }
  const c = cols || Math.min(maxCols, Math.max(1, Math.ceil(Math.sqrt(count))));
  const rows = Math.ceil(count / c);
  // 最小间距由真实图元外接框决定：菱形/六边形/被点环都比普通玩家圆更大。
  // 旧版固定 gapX 26 / gapY 25 会让 n>=2 的图元互相压住（尤其 add 菱形与 marked 环）。
  const rad = r * scale;
  const tight = effRole === "add" ? 2 * Math.SQRT2 * rad + 4
    : effRole === "boss" ? 2 * rad + 10
    : effRole === "object" ? 2 * rad + 6
    : effRole === "pillar" ? 2 * rad * 0.95 + 6
    : effRole === "marked" ? 2 * rad + 14
    : 2 * rad + 6;
  const gx = Math.max(gapX, Math.ceil(tight));
  const gy = Math.max(gapY, Math.ceil(tight));
  let g = "";
  for (let i = 0; i < count; i += 1) {
    const col = i % c;
    const row = Math.floor(i / c);
    const x = cx + (col - (c - 1) / 2) * gx;
    const y = cy + (row - (rows - 1) / 2) * gy;
    g += actorToken(effRole, x, y, { r, scale, uid, interactive, platform, hazard, dim, ...opts.tokenOpts });
  }
  return g;
}
function countLayout(actor, opts = {}) {
  const count = actorCount(actor);
  if (count === null) return { count: null, rows: 1, cols: 1 };
  const maxCols = opts.maxCols || 4;
  const cols = Math.min(maxCols, Math.max(1, Math.ceil(Math.sqrt(count))));
  return { count, rows: Math.ceil(count / cols), cols };
}

/** 数量标签：只有 Q 存在才调用。 */
function numLabel(x, y, text, opts = {}) {
  const { fill = COL.ink2, bg = "#0B1B2E", stroke = "#29435F", anchor = "middle", fs = FS, cls = "tm5-num" } = opts;
  const w = sW(text, fs) + 20;
  const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  return `<g class="${cls}"><rect x="${nn(left)}" y="${nn(y - fs - 4)}" width="${nn(w)}" height="${nn(fs + 11)}" rx="${nn((fs + 11) / 2)}" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>` +
    vText(left + w / 2, y, text, { fs, fill, weight: 700, anchor: "middle" }) + `</g>`;
}
function unitShort(unit) {
  return { people: "人", adds: "只", objects: "个", pillars: "根", zones: "个", rects: "条", pairs: "对", stacks: "层", directions: "个方向", ft: "尺", deg: "°", seconds: "秒" }[unit] || "";
}
function qText(q, opts = {}) {
  if (!q || !Number.isInteger(q.n)) return "";
  const unit = opts.unit || unitShort(q.unit);
  const op = q.op && q.op !== "eq" ? { gte: "≥", gt: ">", lte: "≤", lt: "<", approx: "约" }[q.op] || "" : "";
  return opts.template ? opts.template(q, op, unit) : `${op}${q.n} ${unit}`.trim();
}
function missingScale(opts = {}) {
  return numLabel(PAD + 6, opts.y ?? 0, "尺度未标", { anchor: "start", fill: COL.muted, stroke: "#2B4663", cls: "tm5-scale-missing" });
}

/* 标题头：只使用模型固定标签与 diagram.title。 */
function v5Header(model, title) {
  const label = VISUAL_MODEL_LABEL[model] || "机制示意";
  // 26px 标题的浏览器实际字宽略高于估算值；留 36px 安全边距，避免 1px 级右越界。
  const lines = wrapV(title || label, 26, INNER - 36);
  const y = 74;
  const lh = 34;
  const h = y + (lines.length - 1) * lh + 18;
  const svg = `<g class="tm5-header">
    <rect x="${PAD}" y="17" width="4" height="24" rx="2" fill="${COL.blue}"/>
    ${vText(PAD + 14, 36, label, { fs: FS, fill: COL.blue, weight: 700, cls: "tm5-eyebrow" })}
    ${lines.map((line, i) => vText(PAD, y + i * lh, line, { fs: 26, fill: COL.ink, weight: 800, cls: "tm5-title" })).join("")}
    <line x1="${PAD}" y1="${nn(h)}" x2="${W - PAD}" y2="${nn(h)}" stroke="#1E3A56" stroke-width="1.2"/>
  </g>`;
  return { svg, h };
}

/* 底部：原文 labels（不改写）与 notes（已转义），以及来源边界。 */
function v5Footer(labels, notes, startY, opts = {}) {
  let y = startY;
  let svg = "";
  const cleanLabels = (Array.isArray(labels) ? labels : []).map((value) => sText(value)).filter(Boolean);
  if (cleanLabels.length) {
    y += 10;
    svg += `<line x1="${PAD}" y1="${nn(y)}" x2="${W - PAD}" y2="${nn(y)}" stroke="#1C354E" stroke-width="1"/>`;
    y += 30;
    svg += vText(PAD, y, "读图", { fs: FS, fill: COL.muted, weight: 700, cls: "tm5-legend-head" });
    cleanLabels.forEach((label, index) => {
      y += 12;
      const wrapped = wrapV(label, FS, INNER - 46);
      wrapped.forEach((line, lineIndex) => {
        y += 28;
        if (lineIndex === 0) {
          // 可见清单与 <desc> 的「按编号」一致：每条 label 有编号徽标，label 原文不改写。
          // 诚实提示卡不输出任何 <circle>，编号徽标改用同尺寸圆角方标。
          svg += opts.squareBadges
            ? `<rect x="${PAD - 1.5}" y="${nn(y - 20.5)}" width="27" height="27" rx="8" fill="#102238" stroke="${COL.blue}" stroke-width="1.4"/>`
            : `<circle cx="${PAD + 12}" cy="${nn(y - 7)}" r="13.5" fill="#102238" stroke="${COL.blue}" stroke-width="1.4"/>`;
          svg += vText(PAD + 12, y - 0.5, String(index + 1), { fs: FS, fill: COL.blue, weight: 800, anchor: "middle", cls: "tm5-legend-no" });
        }
        svg += vText(PAD + 36, y, line, { fs: FS, fill: COL.ink2, weight: 500, cls: "tm5-label" });
      });
    });
  }
  const note = sText(notes);
  if (note) {
    y += 14;
    const wrapped = wrapV(note, FS, INNER - 24);
    const boxH = wrapped.length * 29 + 28;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(boxH)}" rx="11" fill="#0B1B2E" stroke="#27425D" stroke-width="1.1"/>`;
    wrapped.forEach((line, index) => {
      svg += vText(PAD + 12, y + 28 + index * 29, line, { fs: FS, fill: COL.ink2, weight: 500, cls: "tm5-note" });
    });
    y += boxH;
  }
  y += 12;
  svg += vText(PAD, y + 12, "按结构化事实绘制 · 非等比示意", { fs: FS, fill: COL.muted2, weight: 500, cls: "tm5-boundary" });
  return { svg, h: y + 24 - startY };
}




/* ────────────────────────────── 1.1 说明卡与关系（8） ────────────────────────────── */

function renderTextBrief(f) {
  const key = sText(f.keyPoint) || "机制提示";
  const keyLines = wrapV(key, 31, INNER - 44);
  const keyH = keyLines.length * 43;
  const doText = sText(f.do);
  const doLines = doText ? wrapV(doText, 23, INNER - 74) : [];
  const doH = doLines.length ? doLines.length * 32 + 44 : 0;
  const h = 26 + keyH + 18 + doH + 20;
  let svg = `<rect x="${PAD}" y="0" width="${INNER}" height="${nn(h)}" rx="18" fill="#0B1C30" stroke="#2A4967" stroke-width="1.4"/>`;
  svg += `<rect x="${PAD}" y="0" width="5" height="${nn(h)}" rx="2.5" fill="${COL.amber}"/>`;
  keyLines.forEach((line, i) => {
    svg += vText(PAD + 24, 52 + i * 43, line, { fs: 31, fill: COL.ink, weight: 800, cls: "tm5-keypoint" });
  });
  if (doLines.length) {
    const y = 30 + keyH + 4;
    svg += `<rect x="${PAD + 18}" y="${nn(y)}" width="${INNER - 36}" height="${nn(doH - 10)}" rx="12" fill="#102A3E" stroke="#2F5874" stroke-width="1.2"/>`;
    svg += numLabel(PAD + 32, y + 31, "做", { anchor: "start", fill: COL.amber, stroke: "#715A2D", cls: "tm5-do-tag" });
    doLines.forEach((line, i) => {
      svg += vText(PAD + 84, y + 33 + i * 32, line, { fs: 23, fill: COL.ink2, weight: 500, cls: "tm5-do" });
    });
  }
  return { svg, h: h + 6, defs: false };
}

function renderOrderedSteps(f) {
  const steps = Array.isArray(f.steps) ? f.steps.map((v) => sText(v)).filter(Boolean) : [];
  let y = 8;
  let svg = "";
  const rowInfo = steps.map((step, index) => {
    const lines = wrapV(step, 23, 368);
    const rh = Math.max(66, lines.length * 32 + 24);
    const row = { step, lines, rh, y, index };
    y += rh;
    return row;
  });
  y = 8;
  rowInfo.forEach((row, i) => {
    const cy = row.y + 26;
    if (i < rowInfo.length - 1) {
      svg += linePath(46, row.y + 50, 46, row.y + row.rh + 8, COL.blue, { width: 2.2, opacity: 0.55 });
    }
    svg += `<circle cx="46" cy="${nn(cy)}" r="16" fill="#0D2A44" stroke="${COL.blue}" stroke-width="1.8"/>`;
    svg += vText(46, cy + 8, String(i + 1), { fs: FS, fill: COL.ink, weight: 800, anchor: "middle", cls: "tm5-step-no" });
    row.lines.forEach((line, li) => {
      svg += vText(80, row.y + 34 + li * 32, line, { fs: 23, fill: COL.ink2, weight: 500, cls: "tm5-step-text" });
    });
    row.y = row.y + row.rh;
    y = row.y;
  });
  return { svg, h: Math.max(80, y + 12), defs: false };
}

function renderRecognitionTable(f) {
  const rows = Array.isArray(f.rows) ? f.rows : [];
  const left = PAD + 6;
  const right = W - PAD - 6;
  const mid = 236;
  const colLeftW = 186;
  const colRightW = 186;
  let y = 0;
  let svg = `<rect x="${left - 4}" y="0" width="${right - left + 8}" height="40" rx="10" fill="#10263D" stroke="#29445F" stroke-width="1.1"/>`;
  svg += vText(left + 12, 27, "看到", { fs: FS, fill: COL.amber, weight: 700, cls: "tm5-table-head" });
  svg += vText(mid + 10, 27, "应对", { fs: FS, fill: COL.blue, weight: 700, cls: "tm5-table-head" });
  y = 48;
  const allRows = rows.map((row) => ({ when: sText(row.when), then: sText(row.then) }));
  if (sText(f.default)) allRows.push({ when: "其他", then: sText(f.default), isDefault: true });
  allRows.forEach((row, i) => {
    const l1 = wrapV(row.when, FS, colLeftW - 34);
    const l2 = wrapV(row.then, FS, colRightW - 16);
    const lines = Math.max(l1.length, l2.length);
    const rh = Math.max(58, lines * 28 + 22);
    if (i % 2 === 0) {
      svg += `<rect x="${left - 4}" y="${nn(y)}" width="${right - left + 8}" height="${nn(rh)}" rx="10" fill="#0C1E33" stroke="#1E3954" stroke-width="1"/>`;
    }
    l1.forEach((line, li) => {
      svg += vText(left + 10, y + 31 + li * 28, line, { fs: FS, fill: row.isDefault ? COL.muted : COL.ink2, weight: row.isDefault ? 500 : 600, cls: "tm5-when" });
    });
    l2.forEach((line, li) => {
      svg += vText(mid + 10, y + 31 + li * 28, line, { fs: FS, fill: row.isDefault ? COL.muted : "#D8ECFF", weight: 500, cls: "tm5-then" });
    });
    svg += linePath(mid - 4, y + 12, mid - 4, y + rh - 12, "#29445F", { width: 1.1 });
    svg += vText(mid - 18, y + Math.min(rh - 14, 34), "→", { fs: FS, fill: COL.blue, weight: 700, anchor: "middle", cls: "tm5-table-arrow" });
    y += rh + 8;
  });
  return { svg, h: y + 4, defs: false };
}

function renderRelationshipMap(f, ctx) {
  const links = Array.isArray(f.links) ? f.links : [];
  let y = 4;
  let svg = "";
  links.forEach((link, i) => {
    const from = sText(link.from);
    const to = sText(link.to);
    const verb = sText(link.verb);
    const after = sText(link.after);
    // 三列各有独立宽度：左右卡片 120、中间关系列 124、after 136。
    // 任何一段原文都可能很长（from/to/verb/after），必须全部折行而不是右溢出。
    const fromLines = wrapV(from, FS, 120);
    const toLines = wrapV(to, FS, 120);
    const verbLines = wrapV(verb, FS, 124);
    const afterLines = after ? wrapV(`→ ${after}`, FS, 136) : [];
    const nameLines = Math.max(fromLines.length, toLines.length);
    const cardTextH = nameLines * 27;
    const centerH = verbLines.length * 26 + 18 + (afterLines.length ? afterLines.length * 27 + 8 : 0);
    const rh = Math.max(92, Math.max(cardTextH, centerH) + 36);
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(rh)}" rx="14" fill="#0C1E33" stroke="#223F5B" stroke-width="1.1"/>`;
    svg += `<rect x="${PAD + 6}" y="${nn(y + 8)}" width="132" height="${nn(rh - 16)}" rx="10" fill="#12253A" stroke="#3A5E82" stroke-width="1.1" class="tm5-rel-from-card"/>`;
    svg += `<rect x="${W - PAD - 138}" y="${nn(y + 8)}" width="132" height="${nn(rh - 16)}" rx="10" fill="#12253A" stroke="#3A5E82" stroke-width="1.1" class="tm5-rel-to-card"/>`;
    // 名字在各自卡片里垂直居中，行距 27。
    const nameBase = y + 8 + ((rh - 16) - cardTextH) / 2 + 21;
    fromLines.forEach((line, li) => { svg += vText(PAD + 72, nameBase + li * 27, line, { fs: FS, fill: COL.ink, weight: 700, anchor: "middle", cls: "tm5-rel-from" }); });
    toLines.forEach((line, li) => { svg += vText(W - PAD - 72, nameBase + li * 27, line, { fs: FS, fill: COL.ink, weight: 700, anchor: "middle", cls: "tm5-rel-to" }); });
    // 中间列：verb 在上，箭头在其下，after 再在箭头下。三者用同一列垂直流排版，绝不相互压字。
    const verbBase = y + 18 + 21;
    verbLines.forEach((line, li) => {
      svg += vText(W / 2, verbBase + li * 26, line, { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", cls: "tm5-rel-verb" });
    });
    const arrowY = verbBase + (verbLines.length - 1) * 26 + 22;
    svg += arrowPath(`M ${PAD + 144} ${nn(arrowY)} L ${W - PAD - 144} ${nn(arrowY)}`, "amber", ctx.uid, { width: 2.5, cls: "tm5-rel-arrow tm5-arrow" });
    afterLines.forEach((line, li) => {
      svg += vText(W / 2, arrowY + 28 + li * 27, line, { fs: FS, fill: COL.green, weight: 600, anchor: "middle", cls: "tm5-rel-after" });
    });
    y += rh + 10;
  });
  return { svg, h: y + 4, defs: true };
}

function renderStateStack(f) {
  const state = sText(f.state);
  const stepN = Number.isInteger(f.step?.n) ? f.step.n : null;
  const maxN = Number.isInteger(f.max?.n) ? f.max.n : null;
  let y = 0;
  let svg = `<rect x="${PAD}" y="0" width="${INNER}" height="64" rx="14" fill="#171D3A" stroke="#4C4380" stroke-width="1.3"/>`;
  svg += vText(PAD + 16, 41, state, { fs: 26, fill: "#E7D8FF", weight: 800, cls: "tm5-state-name" });
  if (f.subject && actorName(f.subject)) {
    svg += vText(W - PAD - 14, 40, actorName(f.subject), { fs: FS, fill: COL.muted, weight: 500, anchor: "end", cls: "tm5-state-subject" });
  }
  y = 82;
  const slots = maxN !== null ? maxN : 1;
  const perRow = Math.min(Math.max(1, slots), 8);
  const cellW = Math.min(40, Math.floor((INNER - 24) / perRow));
  const gap = Math.max(8, Math.floor((INNER - 24 - perRow * cellW) / Math.max(1, perRow - 1)));
  const rows = Math.ceil(slots / perRow);
  for (let i = 0; i < slots; i += 1) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const rowCount = Math.min(perRow, slots - row * perRow);
    const startX = W / 2 - (rowCount * cellW + (rowCount - 1) * gap) / 2;
    const cx = startX + col * (cellW + gap);
    const cy = y + row * 48;
    const filled = stepN !== null ? i < stepN : false;
    svg += `<rect class="tm5-stack-cell" data-filled="${filled}" x="${nn(cx)}" y="${nn(cy)}" width="${nn(cellW)}" height="34" rx="8" fill="${filled ? "#6B4FA6" : "#101B33"}" stroke="${filled ? "#D7BAFF" : "#3C466C"}" stroke-width="1.4"/>`;
    if (filled) svg += `<path d="M ${nn(cx + cellW / 2 - 6)} ${nn(cy + 18)} l 5 5 l 8 -10" fill="none" stroke="#F3E8FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const gaugeText = stepN !== null && maxN !== null ? `${stepN} / ${maxN} 层` : stepN !== null ? `${stepN} 层` : maxN !== null ? `${maxN} 层` : "";
  if (gaugeText) svg += numLabel(W - PAD, y + rows * 48 + 16, gaugeText, { anchor: "end", fill: "#E7D8FF", stroke: "#5C4A8A", cls: "tm5-stack-count" });
  y += rows * 48 + 30;
  if (sText(f.onMax)) {
    const lines = wrapV(`上限：${sText(f.onMax)}`, 23, INNER - 36);
    const bh = lines.length * 31 + 20;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#2E1722" stroke="#7D3C4E" stroke-width="1.2"/>`;
    lines.forEach((line, i) => { svg += vText(PAD + 16, y + 30 + i * 31, line, { fs: 23, fill: "#FFD6DD", weight: 600, cls: "tm5-stack-onmax" }); });
    y += bh + 10;
  }
  if (sText(f.action)) {
    const lines = wrapV(`应对：${sText(f.action)}`, 22, INNER - 36);
    const bh = lines.length * 30 + 20;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#0F2438" stroke="#2D5578" stroke-width="1.2"/>`;
    lines.forEach((line, i) => { svg += vText(PAD + 16, y + 30 + i * 30, line, { fs: 22, fill: COL.ink2, weight: 500, cls: "tm5-stack-action" }); });
    y += bh + 8;
  }
  return { svg, h: Math.max(y, 126), defs: false };
}

function renderTankSwap(f, ctx) {
  const from = sText(f.from);
  const to = sText(f.to);
  let svg = "";
  const cardW = 182;
  const cardH = 102;
  const leftX = PAD;
  const rightX = W - PAD - cardW;
  const drawCard = (x, title, accent, cls) => {
    let g = `<rect class="${cls}" x="${nn(x)}" y="8" width="${cardW}" height="${cardH}" rx="14" fill="#11253A" stroke="${accent}" stroke-opacity=".72" stroke-width="1.6"/>`;
    g += `<path d="M ${nn(x + 28)} 22 l 14 5 v 14 c 0 10 -6 16 -14 20 c -8 -4 -14 -10 -14 -20 v -14 z" fill="none" stroke="${accent}" stroke-width="2"/>`;
    const lines = wrapV(title, 23, cardW - 32);
    lines.forEach((line, i) => {
      g += vText(x + cardW / 2, 80 + i * 28 - (lines.length > 1 ? 14 : 0), line, { fs: 23, fill: COL.ink, weight: 700, anchor: "middle", cls: "tm5-tank-name" });
    });
    return g;
  };
  svg += drawCard(leftX, from, COL.amber, "tm5-tank-card tm5-tank-from");
  svg += drawCard(rightX, to, COL.blue, "tm5-tank-card tm5-tank-to");
  svg += arrowPath(`M ${leftX + cardW + 6} 58 H ${rightX - 8}`, "amber", ctx.uid, { width: 3.2, cls: "tm5-swap-arrow tm5-arrow" });
  svg += vText(W / 2, 44, "仇恨", { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", cls: "tm5-fixed" });
  let y = 132;
  const triggerLines = wrapV(sText(f.trigger), 23, INNER - 34);
  const bh = triggerLines.length * 31 + 24;
  svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#0D2236" stroke="#2B4C6B" stroke-width="1.2"/>`;
  triggerLines.forEach((line, i) => { svg += vText(PAD + 16, y + 32 + i * 31, line, { fs: 23, fill: COL.ink2, weight: 500, cls: "tm5-trigger" }); });
  y += bh + 10;
  if (sText(f.limit)) {
    const limitLines = wrapV(sText(f.limit), 22, INNER - 34);
    const lh = limitLines.length * 30 + 20;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(lh)}" rx="12" fill="#291823" stroke="#6C3B4C" stroke-width="1.2"/>`;
    limitLines.forEach((line, i) => { svg += vText(PAD + 16, y + 30 + i * 30, line, { fs: 22, fill: "#FFD3D9", weight: 500, cls: "tm5-limit" }); });
    y += lh + 8;
  }
  return { svg, h: y + 6, defs: true };
}

function renderFormation(f, ctx) {
  const arenaH = 400;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const centerActor = f.center || { role: "boss" };
  const centerPt = { x: W / 2, y: 126 };
  const occupied = [];
  const hits = (r) => occupied.some((o) => Math.min(r[2], o[2]) - Math.max(r[0], o[0]) > 2 && Math.min(r[3], o[3]) - Math.max(r[1], o[1]) > 2);
  svg += actorTokens(centerActor, centerPt.x, centerPt.y, { uid: ctx.uid, r: 21, maxCols: 2, gapX: 46, gapY: 42 });
  const centerDims = actorGridDims(centerActor, { role: centerActor.role || "boss", r: 21, maxCols: 2, gapX: 46, gapY: 42 });
  occupied.push([centerPt.x - centerDims.halfW, centerPt.y - centerDims.halfH, centerPt.x + centerDims.halfW, centerPt.y + centerDims.halfH]);
  if (actorName(centerActor)) {
    const lines = wrapV(actorName(centerActor), FS, 150);
    // 中心实体可能是 add（菱形/大 bbox）而不只是 boss：名字基线按真实 halfH 上移。
    const firstBaseline = centerPt.y - centerDims.halfH - 10 - (lines.length - 1) * 26;
    const widest = Math.max(...lines.map((line) => sW(line, FS)), 0);
    lines.forEach((line, i) => { svg += vText(centerPt.x, firstBaseline + i * 26, line, { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-center-name" }); });
    occupied.push([centerPt.x - widest / 2, firstBaseline - 24, centerPt.x + widest / 2, firstBaseline + (lines.length - 1) * 26 + 6]);
  }
  // 槽位给标签留出真实空间：separate 两条必须相隔 > 一行名字 + 两组 token 半高。
  const SLOTS = {
    withCenter: [[240, 212], [140, 232], [340, 232]],
    separate: [[374, 114], [374, 234]],
    leftHalf: [[84, 150], [84, 238]],
    rightHalf: [[396, 150], [396, 238]],
    center: [[240, 212], [160, 240], [320, 240]],
    edge: [[240, 286], [180, 286], [300, 286]],
    far: [[66, 46], [414, 46], [66, 94]],
  };
  const used = {};
  const placements = [];
  for (const group of Array.isArray(f.groups) ? f.groups : []) {
    const at = group.at || "withCenter";
    used[at] = used[at] || 0;
    const list = SLOTS[at] || SLOTS.withCenter;
    const idx = used[at];
    const slot = list[Math.min(idx, list.length - 1)];
    const extraY = idx >= list.length ? (idx - list.length + 1) * 104 : 0;
    used[at] += 1;
    placements.push({ group, at, x: slot[0], y: slot[1] + extraY });
  }
  for (const p of placements) {
    const actors = p.group;
    const role = actors.role === "group" ? "group" : actors.role || "player";
    // formation 的 group 用玩家形；role=marked 仍为玩家形加被点环。
    const effRole = role === "group" ? "group" : role === "marked" ? "marked" : role === "object" || role === "pillar" || role === "add" || role === "boss" ? role : "player";
    svg += actorTokens(actors, p.x, p.y, { role: effRole, uid: ctx.uid, r: 10.5, maxCols: 3, gapX: 25, gapY: 24 });
    const dims = actorGridDims(actors, { role: effRole, r: 10.5, maxCols: 3, gapX: 25, gapY: 24 });
    const tokenBox = [p.x - dims.halfW, p.y - dims.halfH, p.x + dims.halfW, p.y + dims.halfH];
    occupied.push(tokenBox);
    const label = actorName(actors);
    if (!label) continue;
    const lines = wrapV(label, FS, 130);
    const widest = Math.max(...lines.map((line) => sW(line, FS)), 0);
    const labelW = Math.min(130, widest) / 2 + 3;
    const mk = (above) => {
      const blockH = lines.length * 26;
      const y0 = above ? p.y - dims.halfH - 12 - blockH : p.y + dims.halfH + 14;
      return { y0, first: y0 + 22, box: [p.x - labelW, y0, p.x + labelW, y0 + blockH + 4] };
    };
    const above = mk(true), below = mk(false);
    const within = (c) => c.box[1] >= 8 && c.box[3] <= arenaH - 6;
    // 默认上方（读名字在 token 上更自然），冲突时换到下方；两者都冲突时选冲突更少的（布局已按槽位留距）。
    let chosen = null;
    if (within(above) && !hits(above.box)) chosen = above;
    else if (within(below) && !hits(below.box)) chosen = below;
    else chosen = hits(above.box) && !hits(below.box) ? below : above;
    occupied.push(chosen.box);
    lines.forEach((line, i) => {
      svg += vText(p.x, chosen.first + i * 26, line, { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", halo: true, cls: `tm5-actor-name tm5-group-name tm5-at-${p.at}` });
    });
  }
  // 间距标尺：用绿色虚线把 center→目标组连起来；距离 pill 沿线采样避开 token/名字框。
  if (f.gap) {
    const target = placements.find((p) => p.at !== "withCenter" && p.at !== "center") || placements[0];
    if (target) {
      const x1 = centerPt.x + (target.x >= centerPt.x ? 24 : -24);
      const y1 = centerPt.y + 6;
      const x2 = target.x + (target.x >= centerPt.x ? -24 : 24);
      const y2 = target.y;
      svg += `<path class="tm5-gap-ruler" d="M ${nn(x1)} ${nn(y1)} L ${nn(x2)} ${nn(y2)}" fill="none" stroke="${COL.green}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      svg += `<circle cx="${nn(x1)}" cy="${nn(y1)}" r="3" fill="${COL.green}"/><circle cx="${nn(x2)}" cy="${nn(y2)}" r="3" fill="${COL.green}"/>`;
      const label = `${f.gap.min}–${f.gap.max} 尺`;
      const lw = sW(label, FS) + 20;
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      const px0 = -uy, py0 = ux;
      let placed = null;
      for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) {
        for (const off of [0, -30, 30, -50, 50, -70, 70]) {
          const cx0 = x1 + (x2 - x1) * t + px0 * off;
          const cy0 = y1 + (y2 - y1) * t + py0 * off;
          const box = [cx0 - lw / 2, cy0 - FS - 6, cx0 + lw / 2, cy0 + 8];
          if (box[0] < PAD + 2 || box[2] > W - PAD - 2 || box[1] < 8 || box[3] > arenaH - 8) continue;
          if (hits(box)) continue;
          placed = { cx: cx0, cy: cy0, box };
          break;
        }
        if (placed) break;
      }
      if (placed) {
        occupied.push(placed.box);
        svg += numLabel(placed.cx, placed.cy, label, { fill: COL.green, stroke: "#246B55", cls: "tm5-gap-label" });
      } else {
        svg += numLabel(PAD + 4, arenaH + 26, label, { anchor: "start", fill: COL.green, stroke: "#246B55", cls: "tm5-gap-label" });
      }
    }
  }
  let y = arenaH + 10;
  if (sText(f.rule)) {
    const lines = wrapV(sText(f.rule), 22, INNER - 20);
    lines.forEach((line, i) => { svg += vText(PAD + 4, y + 24 + i * 30, line, { fs: 22, fill: COL.ink2, weight: 500, cls: "tm5-rule" }); });
    y += lines.length * 30 + 8;
  }
  return { svg, h: y + 2, defs: true };
}

function renderSpreadOut(f, ctx) {
  const who = f.who || { role: "group" };
  const n = actorCount(who);
  const cap = Number.isInteger(f.maxPerSpot?.n) ? f.maxPerSpot.n : null;
  const capText = cap !== null ? `每处≤${cap} 人` : "";
  let arenaH = 250;
  let svg = "";
  const cx = W / 2;
  if (n !== null && cap !== null) {
    // 有每处上限 + 明确总人数：按簇分组，每簇恰好不超过 maxPerSpot 人。
    const clusterCount = Math.ceil(n / cap);
    const sizes = Array.from({ length: clusterCount }, (_, i) => Math.min(cap, n - i * cap));
    const cols = clusterCount <= 2 ? clusterCount : 3;
    const rows = Math.ceil(clusterCount / cols);
    const rc = Math.min(32, Math.max(18, 9 + cap * 2.6));
    const cellH = 2 * rc + 28;
    arenaH = 30 + rows * cellH + 24;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    sizes.forEach((size, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = PAD + (col + 0.5) * (INNER / cols);
      const y = 30 + row * cellH + cellH / 2;
      svg += `<circle class="tm5-spot-cluster" data-spot-index="${i}" data-spot-size="${size}" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rc + 10)}" fill="none" stroke="${COL.blue}" stroke-width="1.6" stroke-dasharray="5 4" opacity=".72"/>`;
      const points = size === 1 ? [[x, y]] : ringPositions(size, x, y, rc, rc, -90);
      points.forEach(([tx, ty]) => { svg += actorToken("player", tx, ty, { r: size > 3 ? 7.2 : 9 }); });
      if (size > 1 && f.gap) {
        const a = points[0], b = points[1];
        svg += `<path class="tm5-gap-ruler" d="M ${fmt(a[0])} ${fmt(a[1])} L ${fmt(b[0])} ${fmt(b[1])}" stroke="${COL.green}" stroke-width="1.4" stroke-dasharray="4 3" opacity=".8"/>`;
      }
    });
    if (actorName(who)) svg += vText(PAD + 10, arenaH - 14, actorName(who), { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-actor-name tm5-spread-name" });
  } else if (n !== null) {
    // n 存在：散开为环形站位，恰好 n 个玩家 token（没有每处上限字段）。
    arenaH = 250;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    const cy = 112;
    const radius = n <= 2 ? 82 : Math.min(112, Math.max(64, n * 9));
    const pts = [];
    for (let i = 0; i < n; i += 1) {
      const a = (-90 + (360 * i) / n) * Math.PI / 180;
      const x = cx + radius * Math.cos(a);
      const y = cy + radius * Math.sin(a) * 0.78;
      pts.push([x, y]);
      svg += actorToken("player", x, y, { r: 11.5 });
    }
    if (f.gap && pts.length >= 2) {
      let best = null;
      for (let i = 0; i < pts.length; i += 1) for (let j = i + 1; j < pts.length; j += 1) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (!best || d < best.d) best = { a: pts[i], b: pts[j], d };
      }
      if (best) {
        const dx = best.b[0] - best.a[0], dy = best.b[1] - best.a[1];
        const len = Math.hypot(dx, dy) || 1;
        const x1 = best.a[0] + (dx / len) * 15, y1 = best.a[1] + (dy / len) * 15;
        const x2 = best.b[0] - (dx / len) * 15, y2 = best.b[1] - (dy / len) * 15;
        svg += `<path class="tm5-gap-ruler" d="M ${nn(x1)} ${nn(y1)} L ${nn(x2)} ${nn(y2)}" fill="none" stroke="${COL.green}" stroke-width="1.7" stroke-dasharray="5 4"/>`;
        const mdx = (x1 + x2) / 2 - cx, mdy = (y1 + y2) / 2 - cy;
        const mlen = Math.hypot(mdx, mdy) || 1;
        // 两 token 之间的净空放不下 "N 尺" pill；沿径向外移，既指向距离标尺又不压 token。
        svg += numLabel((x1 + x2) / 2 + (mdx / mlen) * 36, (y1 + y2) / 2 - 2 + (mdy / mlen) * 32, `${f.gap.n} 尺`, { fill: COL.green, stroke: "#246B55", cls: "tm5-gap-label" });
      }
    }
    if (actorName(who)) {
      svg += vText(PAD + 10, arenaH - 14, actorName(who), { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-actor-name tm5-spread-name" });
    }
  } else {
    // 人数未标：只画两个不可数虚线群体框（不再画 3 个白点），也不补默认人数。
    arenaH = 250;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    svg += groupGlyph(W / 2 - 82, 108, { role: "group", color: COL.blue, uid: ctx.uid });
    svg += groupGlyph(W / 2 + 82, 108, { role: "group", color: COL.blue, uid: ctx.uid });
    svg += `<path class="tm5-gap-ruler" d="M ${W / 2 - 22} 112 H ${W / 2 + 22}" stroke="${COL.green}" stroke-width="2" stroke-dasharray="5 4"/>`;
    svg += `<path d="M ${W / 2 - 22} 104 v 16 M ${W / 2 + 22} 104 v 16" stroke="${COL.green}" stroke-width="2"/>`;
    if (f.gap) svg += numLabel(W / 2, 82, `${f.gap.n} 尺`, { fill: COL.green, stroke: "#246B55", cls: "tm5-gap-label" });
    if (actorName(who)) {
      svg += vText(PAD + 10, arenaH - 14, actorName(who), { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-actor-name tm5-spread-name" });
    }
  }
  let y = arenaH + 4;
  if (capText) svg += numLabel(PAD + 4, y + 21, capText, { anchor: "start", fill: COL.amber, stroke: "#6C5732", cls: "tm5-spread-cap" });
  if (n !== null) svg += numLabel(W - PAD - 4, y + 21, `${n} 人`, { anchor: "end", fill: COL.ink2 });
  else svg += numLabel(W - PAD - 4, y + 21, "人数未标", { anchor: "end", fill: COL.muted, stroke: "#2B4663", cls: "tm5-who-unknown" });
  return { svg, h: y + 38, defs: true };
}

function rad(deg) { return (deg * Math.PI) / 180; }
function pt(cx, cy, r, deg) { return [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))]; }
function fmt(v) { return nn(v); }
function poly(points) { return points.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" "); }
function wedgePathD(cx, cy, r, centerDeg, halfDeg) {
  const a0 = centerDeg - halfDeg;
  const a1 = centerDeg + halfDeg;
  const [x0, y0] = pt(cx, cy, r, a0);
  const [x1, y1] = pt(cx, cy, r, a1);
  const large = halfDeg * 2 > 180 ? 1 : 0;
  return `M ${fmt(cx)} ${fmt(cy)} L ${fmt(x0)} ${fmt(y0)} A ${fmt(r)} ${fmt(r)} 0 ${large} 1 ${fmt(x1)} ${fmt(y1)} Z`;
}
function rectAlongD(cx, cy, deg, start, width, length) {
  const dx = Math.cos(rad(deg)), dy = Math.sin(rad(deg));
  const px = -dy * width / 2, py = dx * width / 2;
  const sx = cx + dx * start, sy = cy + dy * start;
  const ex = sx + dx * length, ey = sy + dy * length;
  return `M ${fmt(sx + px)} ${fmt(sy + py)} L ${fmt(ex + px)} ${fmt(ey + py)} L ${fmt(ex - px)} ${fmt(ey - py)} L ${fmt(sx - px)} ${fmt(sy - py)} Z`;
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function ringPositions(count, cx, cy, rx, ry, startDeg = -90) {
  const out = [];
  if (count <= 0) return out;
  if (count === 1) return [[cx, cy]];
  for (let i = 0; i < count; i += 1) {
    const a = startDeg + (360 * i) / count;
    out.push([cx + rx * Math.cos(rad(a)), cy + ry * Math.sin(rad(a))]);
  }
  return out;
}

function renderFrontCone(f, ctx) {
  const caster = f.caster || { role: "boss" };
  const casts = Array.isArray(f.casts) ? f.casts : [];
  const timing = f.timing === "simultaneous" ? "simultaneous" : "sequential";
  const facingDeg = { front: -90, back: 90, left: 180, right: 0 };
  const facingLabel = { front: "正面", back: "背后", left: "左侧", right: "右侧" };
  const hasMissingAngle = casts.some((cast) => !Number.isInteger(cast.angle?.n));
  const castParts = (cast) => {
    const parts = [facingLabel[cast.facing] || ""];
    if (Number.isInteger(cast.angle?.n)) parts.push(`${cast.angle.n}°`); else parts.push("角度未标");
    if (Number.isInteger(cast.r?.n)) parts.push(`${cast.r.n} 尺`); else parts.push("尺度未标");
    return parts.filter(Boolean).join(" · ");
  };
  // 缺 angle 的保守回退：不画任何有面积的扇形，只画一条虚线方向箭头并明示「角度未标」。
  const drawDirection = (x, y, facing, index, length, maxY) => {
    const deg = facingDeg[facing] ?? -90;
    const [x1, y1] = pt(x, y, 17, deg);
    const [x2, y2] = pt(x, y, length, deg);
    let out = arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`, "muted", ctx.uid, { width: 2.8, dash: "6 5", cls: "tm5-cone-direction tm5-arrow", extra: ` data-facing="${facing}" data-cast-index="${index}"` });
    // 角度未标由图形下方的同源 caption / 同时标签承载，避免压住朝向基准与段号。
    return out;
  };

  if (casts.length > 1 && timing === "sequential") {
    // 终审 E05：先后多段按段分帧，每帧只画这一段，不再把多扇并集涂满整圆。
    const frameH = 158, gap = 16;
    const ccx = PAD + 92;
    const capX = PAD + 190;
    const capW = W - PAD - 12 - capX;
    let svg = "";
    casts.forEach((cast, index) => {
      const top = index * (frameH + gap);
      const ccy = top + 92;
      svg += arena(PAD, top, INNER, frameH, ctx.uid, { grid: false });
      svg += `<circle cx="${PAD + 28}" cy="${top + 28}" r="15" fill="#1A0E14" stroke="${COL.red}" stroke-width="1.5"/>`;
      svg += vText(PAD + 28, top + 35, String(index + 1), { fs: FS, fill: "#FFE4E4", weight: 800, anchor: "middle", cls: "tm5-cast-index" });
      svg += vText(PAD + 50, top + 35, `第 ${index + 1} 段`, { fs: FS, fill: COL.ink2, weight: 700, cls: "tm5-cast-step" });
      const deg = facingDeg[cast.facing] ?? -90;
      if (Number.isInteger(cast.angle?.n)) {
        const half = cast.angle.n / 2;
        const rpx = Number.isInteger(cast.r?.n) ? clamp(34 + cast.r.n * 0.8, 42, 58) : 50;
        svg += `<path class="tm5-hazard tm5-cone" data-facing="${cast.facing}" data-cast-index="${index}" data-frame-index="${index}" d="${wedgePathD(ccx, ccy, rpx, deg, half)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2" stroke-opacity=".86"/>`;
      } else {
        svg += drawDirection(ccx, ccy, cast.facing, index, 46, top + frameH - 10);
      }
      svg += actorTokens(caster, ccx, ccy, { uid: ctx.uid, r: 15, maxCols: 2, gapX: 38, gapY: 36 });
      const lines = wrapV(castParts(cast), FS, capW);
      lines.forEach((line, li) => {
        if (top + 52 + li * 27 < top + frameH - 6) svg += vText(capX, top + 52 + li * 27, line, { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-cone-caption" });
      });
      if (index < casts.length - 1) {
        svg += arrowPath(`M ${ccx} ${top + frameH - 4} V ${top + frameH + gap + 2}`, "muted", ctx.uid, { width: 2.2, cls: "tm5-cast-sequence-arrow" });
      }
    });
    const total = casts.length * frameH + (casts.length - 1) * gap;
    let y = total;
    svg += numLabel(PAD + 4, y + 26, `${actorName(caster) || "首领"} · 按段依次`, { anchor: "start", fill: COL.amber, stroke: "#6C5732", cls: "tm5-casts-note" });
    return { svg, h: y + 50, defs: true };
  }

  const arenaH = 286;
  const cx = W / 2, cy = 142;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const facingCounts = {};
  casts.forEach((cast) => { const key = cast.facing || "front"; facingCounts[key] = (facingCounts[key] || 0) + 1; });
  const facingSeen = {};
  casts.forEach((cast, index) => {
    const facing = cast.facing || "front";
    const center = facingDeg[facing];
    const hasAngle = Number.isInteger(cast.angle?.n);
    const rpx = Number.isInteger(cast.r?.n) ? clamp(34 + cast.r.n * 2.0, 54, 122) : 94;
    if (hasAngle) {
      const half = cast.angle.n / 2;
      svg += `<path class="tm5-hazard tm5-cone" data-facing="${facing}" data-cast-index="${index}" d="${wedgePathD(cx, cy, rpx, center, half)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2" stroke-opacity=".86"/>`;
    } else {
      svg += drawDirection(cx, cy, facing, index, Math.min(rpx, 92), arenaH - 12);
    }
    if (casts.length > 1) {
      const rank = facingSeen[facing] || 0;
      facingSeen[facing] = rank + 1;
      const same = facingCounts[facing] || 1;
      const rBadge = Math.max(34, rpx - 16);
      const half = hasAngle ? cast.angle.n / 2 : 22;
      const minStep = (2 * Math.asin(Math.min(1, 17 / rBadge)) * 180) / Math.PI;
      const step = same > 1 ? Math.max(Math.min(36, (half * 0.85) / ((same - 1) / 2)), minStep) : 0;
      const off = same > 1 ? (rank - (same - 1) / 2) * step : 0;
      const [bx, by] = pt(cx, cy, rBadge, center + off);
      svg += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="15" fill="#1A0E14" stroke="${COL.red}" stroke-width="1.5"/>`;
      svg += vText(bx, by + 7, String(index + 1), { fs: FS, fill: "#FFE4E4", weight: 800, anchor: "middle", cls: "tm5-cast-index" });
    }
  });
  svg += actorTokens(caster, cx, cy, { uid: ctx.uid, r: 18, maxCols: 2, gapX: 44, gapY: 42 });
  svg += arrowPath(`M ${cx} ${cy - 46} V ${cy - 70}`, "muted", ctx.uid, { width: 2, cls: "tm5-facing-ref" });
  svg += vText(cx + 22, 36, "正面", { fs: FS, fill: COL.muted, weight: 600, anchor: "start", halo: true, cls: "tm5-facing-label" });
  if (actorName(caster)) svg += vText(PAD + 10, arenaH - 12, actorName(caster), { fs: FS, fill: COL.amber, weight: 700, anchor: "start", halo: true, cls: "tm5-actor-name" });
  if (casts.length > 1) {
    // 只有 timing=simultaneous 才同帧叠加并标同时/并集；sequential 已在上面分帧返回。
    svg += numLabel(PAD + 8, 28, hasMissingAngle ? "同时 · 角度未标" : "同时 · 并集", { anchor: "start", fill: COL.amber, stroke: "#6C5732", cls: "tm5-casts-note" });
  }
  let y = arenaH + 8;
  for (let i = 0; i < casts.length; i += 1) {
    const text = (casts.length > 1 ? `${i + 1} · ` : "") + castParts(casts[i]);
    const lines = wrapV(text, FS, INNER - 20);
    lines.forEach((line, li) => { svg += vText(PAD + 4, y + 24 + li * 27, line, { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-cone-caption" }); });
    y += lines.length * 27 + 6;
  }
  return { svg, h: y + 12, defs: true };
}

function renderLineCleave(f, ctx) {
  const aim = f.aim;
  const n = Number.isInteger(f.n?.n) ? f.n.n : 1;
  const wpx = Number.isInteger(f.w?.n) ? clamp(12 + f.w.n * 3.2, 18, 58) : 30;
  const lpx = Number.isInteger(f.l?.n) ? clamp(38 + f.l.n * 2.6, 58, 132) : 104;
  const from = f.from || { role: "boss" };
  const cx = W / 2;
  let arenaH = 306;
  let cy = 160;
  let svg = "";
  if (aim === "forward") {
    // 施放者锚点在底部：按 n 的真实网格高度算名字位置与 arena 高度（旧版固定 sy+38 会压住 n=3 的菱形 token）。
    const fromRole = from.role === "marked" ? "marked" : from.role;
    const fromDims = actorGridDims(from, { role: fromRole, r: 17, maxCols: 3 });
    const sy = 256;
    const nameLines = actorName(from) ? wrapV(actorName(from), FS, INNER - 20) : [];
    arenaH = sy + fromDims.halfH + 28 + (nameLines.length - 1) * 26 + 22;
    cy = sy;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    const startOffset = Math.max(24, fromDims.halfH + 12);
    const rectD = rectAlongD(cx, sy, -90, startOffset, wpx, lpx);
    svg += `<path class="tm5-hazard tm5-line" d="${rectD}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2" stroke-opacity=".86"/>`;
    svg += actorTokens(from, cx, sy, { uid: ctx.uid, role: fromRole, r: 17, maxCols: 3 });
    nameLines.forEach((line, i) => {
      svg += vText(cx, sy + fromDims.halfH + 28 + i * 26, line, { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", halo: true, cls: "tm5-actor-name" });
    });
    if (f.targets) {
      svg += actorTokens(f.targets, cx, sy - startOffset - lpx - 26, { uid: ctx.uid, role: "marked", r: 10, maxCols: Math.max(1, Math.min(4, f.targets.n?.n || 1)) });
    }
  } else if (from.role === "marked") {
    // from=marked：每个被点者各自向面朝方向外放一条（保持既有语义）。
    const total = n;
    const cy0 = 168;
    const ringR = total <= 1 ? 0 : Math.min(64, Math.max(40, 12 * total));
    arenaH = total > 1 ? 336 : 306;
    cy = cy0;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    const positions = ringPositions(total, cx, cy0, ringR, ringR, -90);
    positions.forEach(([x, y], i) => {
      const a = total === 1 ? -90 : -90 + (360 * i) / total;
      const d = rectAlongD(x, y, a, 17, wpx, lpx);
      svg += `<path class="tm5-hazard tm5-line" data-line-index="${i}" d="${d}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="1.9" stroke-opacity=".86"/>`;
      svg += actorToken("marked", x, y, { r: total > 5 ? 9 : 11.5 });
    });
  } else {
    // 终审 E07：from=boss/add 且 aim=eachMarked 是「施法者冲向各被点者」，
    // 矩形必须从施法者出发、以 marked 为终点；不再从被点者向外反画。
    const total = n;
    const R = total <= 1 ? 132 : total === 2 ? 142 : 150;
    const nameLines = actorName(from) ? wrapV(actorName(from), FS, INNER - 16) : [];
    arenaH = Math.max(292, R + 112 + Math.max(0, nameLines.length - 1) * 25);
    const casterY = arenaH - 60;
    cy = casterY;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    const casterDims = actorGridDims(from, { role: from.role, r: 15, maxCols: 3 });
    svg += actorTokens(from, cx, casterY, { uid: ctx.uid, r: 15, maxCols: 3 });
    nameLines.forEach((line, i) => {
      svg += vText(cx, casterY + casterDims.halfH + 27 + i * 25, line, { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name" });
    });
    const a0 = -152, a1 = -28;
    for (let i = 0; i < total; i += 1) {
      const a = total === 1 ? -90 : a0 + ((a1 - a0) * i) / (total - 1);
      const tx = cx + R * Math.cos(rad(a));
      const ty = casterY + R * Math.sin(rad(a));
      const dist = Math.hypot(tx - cx, ty - casterY);
      const startOffset = Math.max(22, casterDims.halfH + 10);
      const len = Math.max(20, dist - startOffset);
      const deg = a;
      const d = rectAlongD(cx, casterY, deg, startOffset, wpx, len);
      svg += `<path class="tm5-hazard tm5-line tm5-line-to-marked" data-line-index="${i}" data-line-target="${i}" data-target-x="${fmt(tx)}" data-target-y="${fmt(ty)}" d="${d}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="1.9" stroke-opacity=".86"/>`;
      // 方向箭头：从施法者指向被点者（终点前一点收住，不压 token）。
      const ux = Math.cos(rad(deg)), uy = Math.sin(rad(deg));
      const arrowStart = startOffset + 6;
      const arrowEnd = Math.max(arrowStart + 12, dist - 17);
      svg += arrowPath(`M ${fmt(cx + ux * arrowStart)} ${fmt(casterY + uy * arrowStart)} L ${fmt(cx + ux * arrowEnd)} ${fmt(casterY + uy * arrowEnd)}`, "amber", ctx.uid, { width: 2.4, cls: "tm5-line-arrow tm5-arrow", extra: ` data-line-index="${i}" data-target-x="${fmt(tx)}" data-target-y="${fmt(ty)}"` });
      svg += actorToken("marked", tx, ty, { r: total > 5 ? 9 : 11.5 });
    }
  }
  // 尺寸/条数只使用 facts 中真实存在的数字。
  const captionParts = [];
  if (Number.isInteger(f.n?.n)) captionParts.push(`${f.n.n} 条`);
  if (Number.isInteger(f.w?.n) && Number.isInteger(f.l?.n)) captionParts.push(`${f.w.n} × ${f.l.n} 尺`);
  else if (Number.isInteger(f.w?.n)) captionParts.push(`宽 ${f.w.n} 尺`);
  else if (Number.isInteger(f.l?.n)) captionParts.push(`长 ${f.l.n} 尺`);
  let y = arenaH + 8;
  if (aim === "eachMarked") y += 4;
  if (captionParts.length) svg += numLabel(PAD + 4, y + 20, captionParts.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-line-caption" });
  if (!Number.isInteger(f.w?.n) || !Number.isInteger(f.l?.n)) svg += numLabel(W - PAD - 2, y + 20, "尺度未标", { anchor: "end", fill: COL.muted, stroke: "#2B4663", cls: "tm5-scale-missing" });
  if (aim === "forward" && f.w && f.l) {
    const fromDims = actorGridDims(from, { role: from.role === "marked" ? "marked" : from.role, r: 17, maxCols: 3 });
    const rectTop = cy - Math.max(24, fromDims.halfH + 12) - lpx;
    svg += vText(W - PAD - 4, rectTop + 30, `${f.w.n}×${f.l.n}`, { fs: FS, fill: "#FFE0E0", weight: 700, anchor: "end", halo: true, cls: "tm5-line-size" });
  }
  return { svg, h: y + 40, defs: true };
}

function renderGroundCircle(f, ctx) {
  const origin = f.origin || { role: "point" };
  const act = f.act || "leave";
  const rQ = f.r;
  const count = origin.role === "marked" && Number.isInteger(origin.n?.n) ? origin.n.n : 1;
  const rpx = Number.isInteger(rQ?.n) ? clamp(36 + rQ.n * 2.4, 48, 92) : (count > 1 ? 42 : 68);
  const cols = count > 1 ? Math.min(2, count) : 1;
  const rows = Math.ceil(count / cols);
  const cellW = INNER / cols;
  const cellH = rpx * 2 + 92;
  // 圈下还要放 inside 文案 / 圈外人徽标下的 who 文案：多留 16px。
  const arenaH = rows * cellH + 56;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  let first = null;
  for (let i = 0; i < count; i += 1) {
    const col = i % cols, row = Math.floor(i / cols);
    const cx = PAD + (col + 0.5) * cellW;
    const cy = 38 + row * cellH + rpx + 10;
    if (i === 0) first = { cx, cy };
    svg += `<circle class="tm5-hazard tm5-circle" data-circle-index="${i}" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rpx)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2.2" stroke-opacity=".9"/>`;
    // 外环细线只描边危险范围，不填任何假内洞。
    svg += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rpx + 5)}" fill="none" stroke="${COL.red}" stroke-opacity=".26" stroke-width="1"/>`;
    if (origin.role === "marked") {
      svg += actorToken("marked", cx, cy, { r: count > 1 ? 11 : 13 });
      if (i === 0 && act !== "insideStays" && act !== "jump" && actorName(origin)) {
        // 被点的落点也要有名字（如「随机玩家落点」），标在圈顶，不改圆心语义。
        const nameLines = wrapV(actorName(origin), FS, Math.max(80, cellW - 20));
        nameLines.forEach((line, li) => {
          svg += vText(cx, cy - rpx - 14 - (nameLines.length - 1 - li) * 26, line, { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-origin-name" });
        });
      }
      if (act === "leave") {
        // 每个被点者/每个圈各有一条向外离开箭头；多列时向各自外侧走，避免穿邻圈。
        const dir = cols > 1 ? (col === 0 ? -1 : 1) : 1;
        svg += arrowPath(`M ${fmt(cx + dir * (rpx - 4))} ${fmt(cy - 4)} Q ${fmt(cx + dir * (rpx + 22))} ${fmt(cy - 24)} ${fmt(cx + dir * (rpx + 36))} ${fmt(cy - 34)}`, "blue", ctx.uid, { width: 3, cls: "tm5-leave-arrow tm5-arrow" });
      }
    } else if (origin.role !== "point") {
      svg += actorTokens(origin, cx, cy, { uid: ctx.uid, r: 17, maxCols: 2, gapX: 42, gapY: 40 });
    } else if (i === 0 && actorName(origin)) {
      // point 就是圆圈本身：把名字标在圈顶，不再在圆心画一个点 token 压住 inside 文案。
      svg += vText(cx, cy - rpx - 14, actorName(origin), { fs: FS, fill: COL.blue, weight: 700, anchor: "middle", halo: true, cls: "tm5-origin-name" });
    }
    if (i === 0) {
      if (act === "insideStays" && origin.role === "marked") {
        svg += vText(cx, cy - rpx - 16, "留在圈内", { fs: FS, fill: COL.green, weight: 700, anchor: "middle", halo: true, cls: "tm5-stays-tag" });
      }
      if (act === "enter" || act === "insideStays") {
        const insideText = sText(f.inside);
        if (origin.role !== "marked") {
          const lines = wrapV(insideText, FS, Math.min(150, rpx * 2 - 24));
          if (origin.role === "point") {
            lines.forEach((line, li) => {
              svg += vText(cx, cy + 6 + (li - (lines.length - 1) / 2) * 26, line, { fs: FS, fill: "#FFE5E5", weight: 700, anchor: "middle", halo: true, haloColor: "#1A0E14", cls: "tm5-inside-name" });
            });
          } else {
            // 圆圈中心已经画了 origin 的 boss/add token：inside 文案下移到圈外，
            // 否则会直接压在 token 上（旧版就是“首 × 近战和T”）。
            lines.forEach((line, li) => {
              svg += vText(cx, cy + rpx + 28 + li * 26, line, { fs: FS, fill: "#FFE5E5", weight: 700, anchor: "middle", halo: true, haloColor: "#0E1F35", cls: "tm5-inside-name" });
            });
          }
        }
      }
    }
  }
  const primary = first || { cx: W / 2, cy: 120 };
  const { cx, cy } = primary;
  if (act === "leave") {
    const who = f.who || (origin.role === "marked" ? "marked" : "all");
    if (who !== "marked") {
      // 未标人数的离开人群：抽象群体 + 向外箭头，不补默认人数。
      const gx = clamp(cx + rpx + (count === 1 ? 54 : 36), PAD + 46, W - PAD - 46);
      svg += groupGlyph(gx, clamp(cy - rpx * 0.2, 58, arenaH - 60), { uid: ctx.uid, role: "group", color: COL.blue });
      svg += arrowPath(`M ${fmt(cx + rpx - 4)} ${fmt(cy - 8)} Q ${fmt(cx + rpx + 28)} ${fmt(cy - 36)} ${fmt(gx - 28)} ${fmt(cy - 32)}`, "blue", ctx.uid, { width: 3, cls: "tm5-leave-arrow tm5-arrow" });
      svg += arrowPath(`M ${fmt(cx - 18)} ${fmt(cy + rpx - 12)} Q ${fmt(cx - 44)} ${fmt(cy + rpx + 16)} ${fmt(cx - 60)} ${fmt(cy + rpx + 36)}`, "blue", ctx.uid, { width: 3, cls: "tm5-leave-arrow tm5-arrow" });
    } else if (origin.role !== "marked") {
      svg += actorToken("marked", cx, cy, { r: 12 });
      svg += arrowPath(`M ${fmt(cx + 18)} ${fmt(cy - 6)} Q ${fmt(cx + rpx + 6)} ${fmt(cy - 28)} ${fmt(cx + rpx + 28)} ${fmt(cy - 32)}`, "blue", ctx.uid, { width: 3, cls: "tm5-leave-arrow tm5-arrow" });
    }
  } else if (act === "enter") {
    // 圈外一个未知人数的群体向圈内进入；use dashed group glyph 避免默认人数。
    const gx = PAD + 46, gy = Math.min(arenaH - 42, cy + rpx + 36);
    svg += groupGlyph(gx, gy, { uid: ctx.uid, role: "group", color: COL.blue });
    svg += arrowPath(`M ${fmt(gx + 24)} ${fmt(gy - 12)} Q ${fmt(gx + 76)} ${fmt(gy - 44)} ${fmt(cx - rpx - 12)} ${fmt(cy + 12)}`, "blue", ctx.uid, { width: 3.2, cls: "tm5-enter-arrow tm5-arrow" });
    if (sText(f.who) && !["all", "others", "marked"].includes(sText(f.who))) {
      // 群体徽标高 42（gy±21）：who 文案必须排到徽标下方，不能压在图案上；
      // who 可能是整句短语（“带腐蚀毒的玩家”），中心夹住范围避免左越界。
      const whoW = sW(sText(f.who), FS);
      const whoX = clamp(gx, PAD + whoW / 2, W - PAD - whoW / 2);
      svg += vText(whoX, gy + 52, sText(f.who), { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", cls: "tm5-who-phrase" });
    }
  } else if (act === "jump") {
    // 原地起跳：只有向上的跃起弧，没有水平逃离箭头。
    svg += groupGlyph(cx, cy + rpx + 38, { uid: ctx.uid, role: "group", color: COL.blue });
    svg += arrowPath(`M ${fmt(cx - 16)} ${fmt(cy - 24)} Q ${fmt(cx - 28)} ${fmt(cy - 86)} ${fmt(cx + 12)} ${fmt(cy - 92)}`, "blue", ctx.uid, { width: 3.2, cls: "tm5-jump-arc tm5-arrow" });
    svg += vText(cx + 20, cy - 96, "原地跳", { fs: FS, fill: COL.green, weight: 700, anchor: "middle", halo: true, cls: "tm5-jump-tag" });
  } else if (act === "insideStays") {
    // 其他人在圈外：抽象群体放在圈外两侧，不报人数。
    const leftX = clamp(cx - rpx - 54, PAD + 40, W - PAD - 40);
    const rightX = clamp(cx + rpx + 54, PAD + 40, W - PAD - 40);
    const gy = Math.min(arenaH - 36, cy + rpx + 38);
    if (leftX < cx - rpx + 5) svg += groupGlyph(leftX, gy, { uid: ctx.uid, role: "group", color: COL.blue });
    if (rightX > cx + rpx - 5) svg += groupGlyph(rightX, gy, { uid: ctx.uid, role: "group", color: COL.blue });
    svg += vText(cx, gy + 38, "圈外", { fs: FS, fill: COL.muted, weight: 600, anchor: "middle", cls: "tm5-outside-tag" });
  }
  let y = arenaH + 4;
  const radiusText = Number.isInteger(rQ?.n) ? `${rQ.n} 尺` : "尺度未标";
  svg += numLabel(PAD + 4, y + 22, radiusText, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: Number.isInteger(rQ?.n) ? "tm5-radius" : "tm5-scale-missing" });
  if (count > 1) svg += numLabel(W - PAD - 2, y + 22, `${count} 个圈`, { anchor: "end", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-circle-count" });
  return { svg, h: y + 44, defs: true };
}

/* marked origin 没有有效正整数 n 时，不能默认画一个被点圈：用无几何提示卡。 */
function renderGroundCircleHonestCard() {
  const h = 126;
  let svg = `<rect x="${PAD}" y="0" width="${INNER}" height="${h}" rx="18" fill="#0B1C30" stroke="#6C5732" stroke-width="1.4"/>`;
  svg += `<rect x="${PAD}" y="0" width="5" height="${h}" rx="2.5" fill="${COL.amber}"/>`;
  svg += vText(PAD + 24, 50, "圆 / 人数未标", { fs: 27, fill: COL.amber, weight: 800, cls: "tm5-honest-head" });
  svg += vText(PAD + 24, 94, "按说明区分点名一人或每人脚下出圈", { fs: 22, fill: COL.ink, weight: 600, cls: "tm5-honest-note" });
  return { svg, h: h + 6, defs: false };
}

function renderExpandingZone(f, ctx) {
  const arenaH = 300;
  const cx = W / 2, cy = 146;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const rpx = Number.isInteger(f.r?.n) ? clamp(44 + f.r.n * 1.05, 62, 108) : 76;
  let innerPx = 0;
  if (f.shape === "annulus") {
    innerPx = Number.isInteger(f.inner?.n) && Number.isInteger(f.r?.n) ? Math.max(12, rpx * (f.inner.n / f.r.n)) : rpx * 0.48;
  }
  const safe = f.safe;
  if (safe === "outside") {
    svg += `<circle class="tm5-safe" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rpx + 22)}" fill="url(#${ctx.uid}-safe)" stroke="${COL.green}" stroke-width="1.8" stroke-dasharray="6 5" opacity=".95"/>`;
  }
  if (f.shape === "disc") {
    svg += `<circle class="tm5-hazard tm5-expanding-disc" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rpx)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2.3"/>`;
  } else {
    if (safe === "inside") {
      svg += `<circle class="tm5-safe tm5-expanding-hole" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(innerPx)}" fill="url(#${ctx.uid}-safe)" stroke="${COL.green}" stroke-width="1.8" stroke-dasharray="6 5"/>`;
    }
    const outerD = `M ${fmt(cx - rpx)} ${fmt(cy)} A ${fmt(rpx)} ${fmt(rpx)} 0 1 0 ${fmt(cx + rpx)} ${fmt(cy)} A ${fmt(rpx)} ${fmt(rpx)} 0 1 0 ${fmt(cx - rpx)} ${fmt(cy)} Z ` +
      `M ${fmt(cx - innerPx)} ${fmt(cy)} A ${fmt(innerPx)} ${fmt(innerPx)} 0 1 1 ${fmt(cx + innerPx)} ${fmt(cy)} A ${fmt(innerPx)} ${fmt(innerPx)} 0 1 1 ${fmt(cx - innerPx)} ${fmt(cy)} Z`;
    svg += `<path class="tm5-hazard tm5-expanding-annulus" d="${outerD}" fill="url(#${ctx.uid}-haz)" fill-rule="evenodd" stroke="${COL.red}" stroke-width="2.2"/>`;
  }
  svg += actorTokens(f.origin || { role: "boss" }, cx, cy, { uid: ctx.uid, r: 17 });
  if (actorName(f.origin)) svg += vText(cx, cy + 46, actorName(f.origin), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name" });
  if (f.grow === "outward" || f.grow === "inward") {
    const arrows = f.grow === "outward"
      ? [[-45, rpx - 4, rpx + 28], [135, rpx - 4, rpx + 28], [45, innerPx + 4, rpx - 24], [-135, innerPx + 4, rpx - 24]]
      : [[-45, rpx + 26, rpx - 4], [135, rpx + 26, rpx - 4], [45, rpx - 24, innerPx + 6], [-135, rpx - 24, innerPx + 6]];
    for (const [deg, r0, r1] of arrows) {
      const [x0, y0] = pt(cx, cy, Math.max(8, r0), deg);
      const [x1, y1] = pt(cx, cy, Math.max(8, r1), deg);
      if (x0 === x1 && y0 === y1) continue;
      svg += arrowPath(`M ${fmt(x0)} ${fmt(y0)} L ${fmt(x1)} ${fmt(y1)}`, "amber", ctx.uid, { width: 2.8, cls: "tm5-grow-arrow tm5-arrow" });
    }
  }
  if (safe === "outside") svg += vText(W - PAD - 10, cy - rpx - 30, "圈外安全", { fs: FS, fill: COL.green, weight: 700, anchor: "end", halo: true, cls: "tm5-safe-label" });
  if (safe === "inside") svg += vText(cx, cy - innerPx - 10, "内圈安全", { fs: FS, fill: COL.green, weight: 700, anchor: "middle", halo: true, cls: "tm5-safe-label" });
  let y = arenaH + 6;
  const chips = [];
  if (Number.isInteger(f.r?.n)) chips.push(`${f.shape === "annulus" ? "外" : ""}${f.r.n} 尺`);
  if (f.shape === "annulus" && Number.isInteger(f.inner?.n)) chips.push(`内 ${f.inner.n} 尺`);
  if (chips.length) svg += numLabel(PAD + 4, y + 20, chips.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-expanding-size" });
  else svg += numLabel(PAD + 4, y + 20, "尺度未标", { anchor: "start", fill: COL.muted, stroke: "#2B4663", cls: "tm5-scale-missing" });
  return { svg, h: y + 42, defs: true };
}

function renderStackGather(f, ctx) {
  const arenaH = 288;
  const cx = W / 2, cy = 130;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const at = f.at || { role: "boss" };
  const who = f.who || { role: "group" };
  const whoCount = actorCount(who);
  const whoRole = who.role === "marked" ? "marked" : "player";
  // 聚拢在 at 周围：n 存在才画恰好 n 个，否则只画抽象群体。
  let placedTop = null;
  if (whoCount !== null) {
    const placed = [];
    let remaining = whoCount;
    let ring = 0;
    while (remaining > 0) {
      const capacity = ring === 0 ? 8 : 12;
      const take = Math.min(capacity, remaining);
      const radius = (whoRole === "marked" ? 56 : at.role === "marked" ? 48 : 42) + ring * 30;
      for (let i = 0; i < take; i += 1) {
        const a = -90 + (360 * i) / take + (ring % 2 ? 15 : 0);
        placed.push([cx + radius * Math.cos(rad(a)) * 1.12, cy + radius * Math.sin(rad(a)) * 0.84]);
      }
      remaining -= take;
      ring += 1;
    }
    placedTop = Math.min(...placed.map((pt) => pt[1]));
    svg += placed.map(([x, y]) => actorToken(whoRole, x, y, { r: whoRole === "marked" ? 10 : 9.5 })).join("");
  } else if (who.role === "player" || who.role === "marked") {
    // 单个 player/marked 没有 n 时仍是单体玩家，不画成未知人数的群体徽标。
    svg += actorToken(who.role === "marked" ? "marked" : "player", cx, cy + 54, { r: 11.5 });
  } else {
    const gx = cx, cyg = cy + 54;
    svg += groupGlyph(gx, cyg, { uid: ctx.uid, role: "group", color: COL.blue });
  }
  // 终审 E13：at.role=marked 不是「聚点上的另一个被点者」。中心改画叠点标记/圈，
  // 只由 who.n 个玩家去叠，不再多画一个玩家形 token（旧版合计 6 个）。
  const atIsMarkedStack = at.role === "marked";
  if (atIsMarkedStack) {
    svg += `<g class="tm5-stack-point" data-role="stack-point" data-count-known="false">`;
    svg += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="24" fill="#172B40" fill-opacity=".72" stroke="${COL.amber}" stroke-width="2" stroke-dasharray="5 4"/>`;
    svg += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="13" fill="none" stroke="${COL.amber}" stroke-width="1.4" opacity=".8"/>`;
    svg += `<path d="M ${fmt(cx - 7)} ${fmt(cy)} H ${fmt(cx + 7)} M ${fmt(cx)} ${fmt(cy - 7)} V ${fmt(cy + 7)}" stroke="${COL.amber}" stroke-width="1.6" opacity=".85"/>`;
    svg += vText(cx, cy + 7, "叠点", { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-stack-point-label" });
    svg += `</g>`;
  } else {
    svg += actorTokens(at, cx, cy, { uid: ctx.uid, r: 18 });
  }
  // at 的名字不能放在“聚拢 ring 的顶部 token”上（旧版 cy-34 正好压住顶圈玩家）；
  // 有精确 token 时上移到最顶 token 之上，无人数（群体徽标）时保持原位。
  if (actorName(at) && !atIsMarkedStack) {
    const atNameY = placedTop === null ? cy - 34 : Math.min(cy - 34, placedTop - 38);
    svg += vText(cx, atNameY, actorName(at), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name" });
  }
  // 从四周收拢的箭头。
  svg += arrowPath(`M ${PAD + 22} ${cy + 82} Q ${cx - 94} ${cy + 98} ${cx - 38} ${cy + 32}`, "blue", ctx.uid, { width: 3, cls: "tm5-gather-arrow tm5-arrow" });
  svg += arrowPath(`M ${W - PAD - 22} ${cy + 82} Q ${cx + 94} ${cy + 98} ${cx + 38} ${cy + 32}`, "blue", ctx.uid, { width: 3, cls: "tm5-gather-arrow tm5-arrow" });
  svg += arrowPath(`M ${PAD + 28} ${cy - 40} Q ${cx - 102} ${cy - 76} ${cx - 34} ${cy - 22}`, "blue", ctx.uid, { width: 3, cls: "tm5-gather-arrow tm5-arrow" });
  svg += arrowPath(`M ${W - PAD - 28} ${cy - 40} Q ${cx + 102} ${cy - 76} ${cx + 34} ${cy - 22}`, "blue", ctx.uid, { width: 3, cls: "tm5-gather-arrow tm5-arrow" });
  let y = arenaH + 8;
  if (whoCount !== null) svg += numLabel(PAD + 4, y + 20, `${whoCount} 人`, { anchor: "start", fill: COL.ink2, cls: "tm5-gather-count" });
  if (actorName(who)) svg += vText(W - PAD - 4, y + 20, actorName(who), { fs: FS, fill: COL.ink2, weight: 600, anchor: "end", cls: "tm5-actor-name" });
  y += 30;
  if (sText(f.exceptions)) {
    const lines = wrapV(sText(f.exceptions), 22, INNER - 34);
    const bh = lines.length * 30 + 22;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#291B16" stroke="#7C5434" stroke-width="1.2"/>`;
    lines.forEach((line, i) => { svg += vText(PAD + 16, y + 30 + i * 30, line, { fs: 22, fill: "#FFE2BC", weight: 500, cls: "tm5-exceptions" }); });
    y += bh + 8;
  }
  return { svg, h: Math.max(y, 322), defs: true };
}

function renderSoakZone(f, ctx) {
  const shape = f.shape || "circle";
  const zonesN = Number.isInteger(f.zones?.n) ? f.zones.n : 1;
  const perMin = Number.isInteger(f.perZoneMin?.n) ? f.perZoneMin.n : null;
  const cols = zonesN <= 2 ? zonesN : Math.min(zonesN, 2);
  const rows = Math.ceil(zonesN / cols);
  const colsPer = perMin ? Math.ceil(Math.sqrt(perMin)) : 0;
  const rowsPer = perMin ? Math.ceil(perMin / colsPer) : 0;
  const peopleGap = 15;
  const perBlockW = perMin ? (colsPer - 1) * peopleGap : 0;
  const perBlockH = perMin ? (rowsPer - 1) * peopleGap : 0;
  const zoneW = cols === 1 ? 300 : 200;
  const baseH = shape === "circle" ? Math.max(104, perBlockW + 36, perBlockH + 56) : 116;
  const cellW = INNER / cols;
  const cellH = baseH + 42;
  const arenaH = rows * cellH + 26;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  for (let z = 0; z < zonesN; z += 1) {
    const c = z % cols, r = Math.floor(z / cols);
    const cx = PAD + (c + 0.5) * cellW;
    const cy = 30 + r * cellH + baseH / 2;
    const w = zoneW, h = baseH;
    let zoneSvg = `<g class="tm5-soak-zone tm5-zone" data-zone-index="${z}" data-shape="${shape}">`;
    if (shape === "circle") {
      zoneSvg += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(Math.min(baseH / 2, 68))}" fill="#123044" stroke="${COL.blue}" stroke-width="2" stroke-dasharray="6 4"/>`;
    } else if (shape === "cone") {
      zoneSvg += `<path d="${wedgePathD(cx, cy - 46, 98, 90, 38)}" fill="#123044" stroke="${COL.blue}" stroke-width="2" stroke-dasharray="6 4"/>`;
    } else {
      zoneSvg += `<rect x="${fmt(cx - 84)}" y="${fmt(cy - 44)}" width="168" height="88" rx="10" fill="#123044" stroke="${COL.blue}" stroke-width="2" stroke-dasharray="6 4"/>`;
    }
    zoneSvg += `<circle cx="${fmt(cx - (shape === "rect" ? 72 : 44))}" cy="${fmt(cy - (shape === "rect" ? 30 : 38))}" r="12" fill="#0A1B2E" stroke="${COL.blue}" stroke-width="1"/>`;
    zoneSvg += vText(cx - (shape === "rect" ? 72 : 44), cy - (shape === "rect" ? 30 : 38) + 7, String(z + 1), { fs: FS, fill: COL.ink2, weight: 700, anchor: "middle", cls: "tm5-zone-no" });
    if (perMin) {
      const startX = cx - perBlockW / 2;
      const startY = cy - perBlockH / 2 + (shape === "cone" ? 12 : 0);
      zoneSvg += `<g class="tm5-zone-people" data-zone-index="${z}" data-need="${perMin}">`;
      for (let i = 0; i < perMin; i += 1) {
        const col = i % colsPer, row = Math.floor(i / colsPer);
        zoneSvg += actorToken("player", startX + col * peopleGap, startY + row * peopleGap, { r: 6.2 });
      }
      zoneSvg += `</g>`;
      zoneSvg += numLabel(cx, cy + baseH / 2 - 2, `${perMin} 人`, { fill: COL.ink, stroke: "#3E6489", cls: "tm5-soak-min" });
    } else {
      zoneSvg += groupGlyph(cx, cy - 14, { uid: ctx.uid, role: "group", color: COL.blue, width: 62, compact: true });
      zoneSvg += vText(cx, cy + 38, "共同分担", { fs: FS, fill: COL.ink, weight: 700, anchor: "middle", cls: "tm5-soak-common" });
    }
    zoneSvg += `</g>`;
    svg += zoneSvg;
  }
  let y = arenaH + 4;
  const captions = [];
  if (Number.isInteger(f.zones?.n)) captions.push(`${f.zones.n} 个分担区`);
  if (Number.isInteger(f.perZoneMin?.n)) captions.push(`每区至少 ${f.perZoneMin.n} 人`);
  else captions.push("人数未标");
  if (captions.length) svg += numLabel(PAD + 4, y + 22, captions.join(" · "), { anchor: "start", fill: COL.ink2, cls: "tm5-soak-caption" });
  if (sText(f.at)) {
    // at 可能是整句来源短语（“小怪和被点者的连线上”），旧版右对齐单行会压 caption 并越界。
    y += 46;
    const atLines = wrapV(sText(f.at), FS, INNER - 16);
    atLines.forEach((line, i) => {
      svg += vText(PAD + 4, y + 20 + i * 28, line, { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-soak-at" });
    });
    y += atLines.length * 28;
  }
  return { svg, h: y + 34, defs: true };
}

function renderMarkedSpread(f, ctx) {
  const marked = f.marked || { role: "marked", n: { n: 1, unit: "people" } };
  const n = actorCount(marked) || 1;
  const baseR = Number.isInteger(f.r?.n) ? clamp(18 + f.r.n * 1.6, 22, 30) : 27;
  const ringR = n === 1 ? 0 : n === 2 ? 72 : 128;
  const rpx = n > 6 ? Math.min(baseR, Math.max(8, ringR * Math.sin(Math.PI / n) - 4)) : baseR;
  const arenaH = n === 1 ? 254 : 340;
  const cx = W / 2, cy = arenaH / 2;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const positions = ringPositions(n, cx, cy, ringR, ringR, -90);
  positions.forEach(([x, y], i) => {
    const a = -90 + (360 * i) / n;
    svg += `<circle class="tm5-hazard tm5-marked-circle" data-circle-index="${i}" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rpx)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2"/>`;
    svg += actorToken("marked", x, y, { r: rpx > 18 ? 11 : 9 });
    const [x1, y1] = pt(x, y, rpx + 4, a);
    const [x2, y2] = pt(x, y, rpx + 34, a);
    const ex = clamp(x2, PAD + 12, W - PAD - 12);
    const ey = clamp(y2, 12, arenaH - 12);
    svg += arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(ex)} ${fmt(ey)}`, "blue", ctx.uid, { width: 3, cls: "tm5-leave-arrow tm5-arrow" });
  });
  let y = arenaH + 4;
  const rText = Number.isInteger(f.r?.n) ? `${f.r.n} 尺` : "尺度未标";
  svg += numLabel(PAD + 4, y + 22, `${n} 个圈 · ${rText}`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-marked-count" });
  if (actorName(marked)) svg += vText(W - PAD - 4, y + 22, actorName(marked), { fs: FS, fill: COL.ink2, weight: 600, anchor: "end", cls: "tm5-actor-name" });
  return { svg, h: y + 44, defs: true };
}

function renderRadialVolley(f, ctx) {
  const arenaH = 300;
  const cx = W / 2, cy = 148;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const from = f.from || { role: "boss" };
  const n = Number.isInteger(f.n?.n) ? f.n.n : 1;
  const targetRule = f.targetRule === "oneAtRandomPlayer";
  const angles = [];
  for (let i = 0; i < n; i += 1) angles.push(-90 + (360 * i) / n);
  if (targetRule) {
    // 一条射线明确指向随机玩家：把它放到第 1 条方向的远端，并在该点画玩家 token。
  }
  angles.forEach((a, i) => {
    const isTarget = targetRule && i === 0;
    const len = isTarget ? 112 : 104;
    if (f.shape === "circle") {
      const [ex, ey] = pt(cx, cy, len, a);
      const md = `M ${fmt(cx + 24 * Math.cos(rad(a)))} ${fmt(cy + 24 * Math.sin(rad(a)))} L ${fmt(ex)} ${fmt(ey)}`;
      svg += `<path class="tm5-hazard tm5-volley-beam${isTarget ? " tm5-target-beam" : ""}" data-beam-index="${i}" d="${md}" fill="none" stroke="${isTarget ? COL.amber : COL.red}" stroke-width="${isTarget ? 5 : 3}" stroke-linecap="round" marker-end="url(#${ctx.uid}-mk-${isTarget ? "amber" : "red"})"/>`;
      svg += `<circle class="tm5-hazard tm5-volley-orb" data-beam-index="${i}" cx="${fmt(ex)}" cy="${fmt(ey)}" r="${isTarget ? 15 : 12}" fill="url(#${ctx.uid}-haz)" stroke="${isTarget ? COL.amber : COL.red}" stroke-width="2"/>`;
    } else if (f.shape === "cone") {
      svg += `<path class="tm5-hazard tm5-volley-cone${isTarget ? " tm5-target-beam" : ""}" data-beam-index="${i}" d="${wedgePathD(cx, cy, len, a, 13)}" fill="url(#${ctx.uid}-haz)" stroke="${isTarget ? COL.amber : COL.red}" stroke-width="1.8"/>`;
    } else {
      const d = rectAlongD(cx, cy, a, 26, isTarget ? 20 : 17, len - 26);
      svg += `<path class="tm5-hazard tm5-volley-rect${isTarget ? " tm5-target-beam" : ""}" data-beam-index="${i}" d="${d}" fill="url(#${ctx.uid}-haz)" stroke="${isTarget ? COL.amber : COL.red}" stroke-width="1.8"/>`;
    }
    if (isTarget) {
      const [px, py] = pt(cx, cy, len + 20, a);
      svg += actorToken("player", clamp(px, PAD + 26, W - PAD - 26), clamp(py, 30, arenaH - 26), { r: 11, highlighted: true });
      svg += vText(clamp(px, PAD + 60, W - PAD - 60), clamp(py + 40, arenaH - 10, arenaH), "随机玩家", { fs: FS, fill: COL.amber, weight: 600, anchor: "middle", halo: true, cls: "tm5-volley-target-label" });
    }
  });
  svg += actorTokens(from, cx, cy, { uid: ctx.uid, r: 18 });
  if (actorName(from)) {
    const vrDims = actorGridDims(from, { role: from.role || "boss", r: 18 });
    svg += vText(cx, Math.min(arenaH - 10, cy + vrDims.halfH + 26), actorName(from), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name" });
  }
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, `${n} 个方向`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-volley-count" });
  if (targetRule) svg += vText(W - PAD - 4, y + 22, "其中一条指向随机玩家", { fs: FS, fill: COL.amber, weight: 600, anchor: "end", cls: "tm5-volley-rule" });
  return { svg, h: y + 44, defs: true };
}

function renderFullFieldAoe(f, ctx) {
  const arenaH = 212;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid, { fill: "#1B1220" });
  // 整场斜纹：整块填满，没有任何“安全口”或内圈留白。
  svg += `<rect class="tm5-field tm5-hazard tm5-fullfield" x="${PAD + 6}" y="6" width="${INNER - 12}" height="${arenaH - 12}" rx="12" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="1.5" stroke-opacity=".72"/>`;
  svg += `<path d="M ${W / 2} 76 L ${W / 2 + 26} 112 H ${W / 2 + 8} L ${W / 2 + 8} 138 H ${W / 2 - 8} L ${W / 2 - 8} 112 H ${W / 2 - 26} Z" fill="#2A1119" stroke="${COL.red}" stroke-width="2"/>`;
  svg += vText(W / 2, 124, "!", { fs: 27, fill: "#FFD8D8", weight: 800, anchor: "middle", cls: "tm5-fullfield-mark" });
  const answers = { jump: "起跳应对", mitigate: "减伤应对", heal: "抬血应对", none: "无位置性应对" };
  let y = arenaH + 10;
  const answer = answers[f.answer] || "无位置性应对";
  // timing 是原文里的整句，最长可到 40+ 字：必须按框宽折行放进自己的应对条，
  // 不能像旧版那样右对齐单行冲出画布（会盖住 answer 与右边缘）。
  const timingRaw = sText(f.timing);
  const timingLines = timingRaw ? wrapV(timingRaw, FS, INNER - 36) : [];
  const boxH = timingLines.length ? 50 + timingLines.length * 28 + 4 : 64;
  svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(boxH)}" rx="14" fill="#151F34" stroke="#3A5D86" stroke-width="1.3"/>`;
  svg += vText(PAD + 18, y + 39, answer, { fs: 25, fill: COL.ink, weight: 800, cls: "tm5-aoe-answer" });
  timingLines.forEach((line, i) => {
    svg += vText(PAD + 18, y + 70 + i * 28, line, { fs: FS, fill: COL.amber, weight: 600, cls: "tm5-aoe-timing" });
  });
  y += boxH + 10;
  return { svg, h: y + 2, defs: true };
}

function renderPillarsHazard(f, ctx) {
  const n = Number.isInteger(f.pillars?.n) ? f.pillars.n : 1;
  const arenaH = 290;
  const cx = W / 2, cy = 138;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  let positions;
  if (n === 4) positions = [[cx - 108, cy - 62], [cx + 108, cy - 62], [cx + 108, cy + 64], [cx - 108, cy + 64]];
  else if (n === 1) positions = [[cx, cy]];
  else positions = ringPositions(n, cx, cy, 104, 72, -90);
  if (f.danger === "bodyAndCorners" || f.danger === "ring") {
    const perimeter = positions.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    if (f.danger === "bodyAndCorners") {
      svg += `<polygon class="tm5-hazard tm5-pillar-polygon" points="${poly(perimeter)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2.2" stroke-opacity=".9"/>`;
    } else {
      svg += `<polygon class="tm5-hazard tm5-pillar-ring" points="${poly(perimeter)}" fill="none" stroke="url(#${ctx.uid}-haz)" stroke-width="26" stroke-linejoin="round" opacity=".9"/>`;
      svg += `<polygon points="${poly(perimeter)}" fill="none" stroke="${COL.red}" stroke-width="1.4" stroke-dasharray="5 5" opacity=".8"/>`;
    }
  }
  positions.forEach(([x, y], i) => {
    if (f.danger === "body") {
      svg += `<circle class="tm5-hazard tm5-pillar-aura" cx="${fmt(x)}" cy="${fmt(y)}" r="31" fill="url(#${ctx.uid}-hazsoft)" stroke="${COL.red}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    }
    svg += actorToken("pillar", x, y, { r: 20, hazard: true, uid: ctx.uid });
  });
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, `${n} 根 · ${{ body: "柱身危险", bodyAndCorners: "柱身与边角", ring: "环形危险" }[f.danger] || "危险"}`, { anchor: "start", fill: "#FFD6D6", stroke: "#783B46", cls: "tm5-pillar-caption" });
  return { svg, h: y + 44, defs: true };
}

function renderPillarsSafe(f, ctx) {
  const n = Number.isInteger(f.pillars?.n) ? f.pillars.n : 1;
  const arenaH = 310;
  const cx = W / 2, cy = 136;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  if (f.center) {
    svg += actorTokens(f.center, cx, cy, { uid: ctx.uid, r: 18, maxCols: 2, gapX: 44, gapY: 42 });
    // 中心名字不浮在中场（会压住下方站人平台），统一放到底部说明行。
  } else {
    svg += `<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#2C4C6A" stroke-width="1.4" stroke-dasharray="5 5"/>`;
  }
  const who = f.who || { role: "group" };
  const whoCount = actorCount(who);
  const activeMode = f.active === "one" ? "one" : "all";
  const positions = n === 1 ? [[cx, cy - 78]] : ringPositions(n, cx, cy, 106, 78, -90);
  // 终审 E11：有显式占位分配才画「哪几根站几人」；绝不把 who.n 用 i%n 摊平到所有柱上。
  const usedCount = Number.isInteger(f.usedPillars?.n) ? f.usedPillars.n : null;
  const perCount = Number.isInteger(f.perPillar?.n) ? f.perPillar.n : null;
  const hasAllocation = usedCount !== null && perCount !== null;
  positions.forEach(([x, y], i) => {
    const empty = hasAllocation && i >= usedCount;
    const active = (activeMode === "all" || i === 0) && !empty;
    const w = 68, h = 46;
    svg += `<g class="tm5-platform${empty ? " tm5-platform-empty-platform" : ""}" data-platform-index="${i}" data-active="${active}"${hasAllocation ? ` data-used="${!empty}"` : ""}${empty ? ' data-empty="true"' : ""}${active ? ' data-highlighted="true"' : ""}${active ? "" : ' opacity=".46"'}>`;
    svg += `<path d="M ${fmt(x - w / 2 + 10)} ${fmt(y - h / 2)} H ${fmt(x + w / 2 - 10)} L ${fmt(x + w / 2)} ${fmt(y - h / 2 + 10)} V ${fmt(y + h / 2)} H ${fmt(x - w / 2)} V ${fmt(y - h / 2 + 10)} Z" fill="${active ? "#0E2C28" : "#122033"}" stroke="${active ? COL.green : "#60758C"}" stroke-width="2.2"/>`;
    svg += `<path d="M ${fmt(x - w / 2 + 10)} ${fmt(y - h / 2)} L ${fmt(x)} ${fmt(y - h / 2 - 13)} L ${fmt(x + w / 2 - 10)} ${fmt(y - h / 2)}" fill="none" stroke="${active ? COL.green : "#60758C"}" stroke-width="1.7"/>`;
    if (hasAllocation) {
      if (!empty) {
        svg += `<g class="tm5-platform-people" data-platform-index="${i}" data-per-pillar="${perCount}">`;
        const cols = Math.min(3, Math.max(1, perCount));
        const totalRows = Math.ceil(perCount / cols);
        for (let j = 0; j < perCount; j += 1) {
          const col = j % cols, row = Math.floor(j / cols);
          const totalRowsJ = Math.ceil(perCount / cols) || totalRows;
          svg += actorToken("player", x + (col - (cols - 1) / 2) * 14, y + (row - (totalRowsJ - 1) / 2) * 14 - 1, { r: 5.8 });
        }
        svg += `</g>`;
      } else {
        svg += vText(x, y + 8, "空", { fs: FS, fill: "#8DA3BD", weight: 700, anchor: "middle", cls: "tm5-platform-empty" });
      }
    }
    svg += `</g>`;
  });
  let y = arenaH + 4;
  const parts = hasAllocation
    ? [`${n} 根立柱`, `站人 ${usedCount} 根`, `每根 ${perCount} 人`]
    : [`${n} 根立柱`, activeMode === "one" ? "当前仅一根高亮" : "全部平台可站"];
  svg += numLabel(PAD + 4, y + 22, parts.join(" · "), { anchor: "start", fill: COL.green, stroke: "#246B55", cls: "tm5-platform-caption" });
  if (whoCount !== null) svg += numLabel(W - PAD - 2, y + 22, `${whoCount} 人`, { anchor: "end", fill: COL.ink2 });
  else svg += numLabel(W - PAD - 2, y + 22, "人数未标", { anchor: "end", fill: COL.muted, stroke: "#2B4663", cls: "tm5-who-unknown" });
  if (actorName(who)) svg += vText(PAD + 4, y + 58, actorName(who), { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-actor-name tm5-who-name" });
  if (f.center && actorName(f.center)) svg += vText(W - PAD - 4, y + 58, actorName(f.center), { fs: FS, fill: COL.amber, weight: 600, anchor: "end", cls: "tm5-actor-name tm5-center-name" });
  return { svg, h: y + 78, defs: true };
}

function renderFallingMarks(f, ctx) {
  const marked = f.marked || { role: "marked", n: { n: 1, unit: "people" } };
  const n = actorCount(marked) || (Number.isInteger(f.marks?.n) ? f.marks.n : 1);
  const arenaH = 356;
  const cx = W / 2, cy = 178;
  const ringR = n === 1 ? 0 : n === 2 ? 74 : 112;
  const baseR = Number.isInteger(f.r?.n) ? clamp(16 + f.r.n * 1.4, 20, 28) : 25;
  const rpx = n > 1 ? Math.min(baseR, Math.max(7, ringR * Math.sin(Math.PI / n) - 5)) : baseR;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const positions = ringPositions(n, cx, cy, ringR, ringR, -90);
  const innerR = Math.max(18, ringR - rpx - 30);
  const innerPositions = n > 2 ? ringPositions(n, cx, cy, innerR, innerR, -90) : positions;
  positions.forEach(([x, y], i) => {
    const a = -90 + (360 * i) / n;
    svg += `<circle class="tm5-hazard tm5-fall-circle tm5-mark-circle" data-circle-index="${i}" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rpx)}" fill="url(#${ctx.uid}-haz)" stroke="${COL.red}" stroke-width="2"/>`;
    const [sx, sy] = pt(x, y, rpx + 4, a);
    const maxEnd = n === 1 ? 66 : rpx + 40;
    const [ex0, ey0] = pt(x, y, maxEnd, a);
    const ex = clamp(ex0, PAD + 14, W - PAD - 14);
    const ey = clamp(ey0, 14, arenaH - 14);
    svg += `<path class="tm5-leave-path tm5-leave-arrow tm5-arrow" data-circle-index="${i}" d="M ${fmt(sx)} ${fmt(sy)} L ${fmt(ex)} ${fmt(ey)}" fill="none" stroke="${COL.blue}" stroke-width="3.2" stroke-linecap="round" marker-end="url(#${ctx.uid}-mk-blue)"/>`;
    if (f.at === "targets") {
      const [mx, my] = innerPositions[i];
      svg += actorToken("marked", mx, my, { r: 10 });
    } else {
      svg += actorToken("marked", x, y, { r: rpx > 19 ? 11 : 9 });
    }
  });
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, `${n} 个落点 · ${Number.isInteger(f.r?.n) ? `${f.r.n} 尺` : "尺度未标"}`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-fall-caption" });
  return { svg, h: y + 44, defs: true };
}




/* ────────────────────────────── 3. 移动、物体与动作（11） ────────────────────────────── */

function poolCircle(cx, cy, r, uid, act) {
  const good = act === "enter";
  const fill = good ? `url(#${uid}-safe)` : `url(#${uid}-haz)`;
  const stroke = good ? COL.green : COL.red;
  return `<circle class="tm5-pool ${good ? "tm5-pool-good" : "tm5-hazard tm5-pool-hazard"}" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`;
}

/* 场地边缘的池：不再排在中央列，而是让危险带/可踩带贴紧场地边界。 */
function edgePerimeter(fx, fy, fw, fh, fr) {
  const sw = Math.max(0, fw - 2 * fr);
  const sh = Math.max(0, fh - 2 * fr);
  const arc = (Math.PI * fr) / 2;
  const segs = [
    { len: sw, at: (t) => [fx + fr + t, fy] },
    { len: arc, at: (t) => { const a = -Math.PI / 2 + t / fr; return [fx + fw - fr + Math.cos(a) * fr, fy + fr + Math.sin(a) * fr]; } },
    { len: sh, at: (t) => [fx + fw, fy + fr + t] },
    { len: arc, at: (t) => { const a = t / fr; return [fx + fw - fr + Math.cos(a) * fr, fy + fh - fr + Math.sin(a) * fr]; } },
    { len: sw, at: (t) => [fx + fw - fr - t, fy + fh] },
    { len: arc, at: (t) => { const a = Math.PI / 2 + t / fr; return [fx + fr + Math.cos(a) * fr, fy + fh - fr + Math.sin(a) * fr]; } },
    { len: sh, at: (t) => [fx, fy + fh - fr - t] },
    { len: arc, at: (t) => { const a = Math.PI + t / fr; return [fx + fr + Math.cos(a) * fr, fy + fr + Math.sin(a) * fr]; } },
  ];
  const P = segs.reduce((total, seg) => total + seg.len, 0);
  const offset = sw / 2; // s=0 在顶边中点，顺时针。
  const at = (s) => {
    let t = (((s + offset) % P) + P) % P;
    for (const seg of segs) {
      if (t <= seg.len + 1e-9) return seg.at(Math.min(t, seg.len));
      t -= seg.len;
    }
    return segs[0].at(0);
  };
  return { P, at };
}

function edgeArcPath(at, s0, s1) {
  const length = Math.max(0, s1 - s0);
  const steps = Math.max(2, Math.ceil(length / 5));
  let d = "";
  for (let k = 0; k <= steps; k += 1) {
    const [x, y] = at(s0 + (length * k) / steps);
    d += `${k === 0 ? "M" : " L"} ${fmt(x)} ${fmt(y)}`;
  }
  return d;
}

function renderPersistentPoolsEdge(f, ctx, n, act, mode) {
  const arenaH = 306;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const fx = PAD + 18, fy = 18, fw = INNER - 36, fh = arenaH - 36, fr = 18;
  const bandW = 26;
  const edge = edgePerimeter(fx, fy, fw, fh, fr);
  const P = edge.P;
  const good = act === "enter";
  const bandFill = good ? `url(#${ctx.uid}-safe)` : `url(#${ctx.uid}-haz)`;
  const bandLine = good ? COL.green : COL.red;
  const center = [W / 2, arenaH / 2];
  const arcs = [];
  if (n === 1 && good) {
    // 单个可踩的池是一滩，不是整圈：只沿顶边画一段贴边带。
    const half = P * 0.11;
    arcs.push({ i: 0, s0: -half, s1: half });
  } else if (n === 1) {
    arcs.push({ i: 0, s0: 0, s1: P, ring: true });
  } else {
    const gap = 10; // 只是相邻两条边带的可见间隔，不代表距离。
    for (let i = 0; i < n; i += 1) {
      const s0 = (P * i) / n + gap / 2;
      const s1 = (P * (i + 1)) / n - gap / 2;
      arcs.push({ i, s0, s1 });
    }
  }

  arcs.forEach((arc) => {
    const cls = `tm5-pool tm5-edge-pool ${good ? "tm5-pool-good" : "tm5-hazard"}`;
    if (arc.ring) {
      svg += `<rect class="${cls} tm5-edge-ring" data-edge="true" data-pool-index="${arc.i}" data-pool-n="${n}" x="${fmt(fx)}" y="${fmt(fy)}" width="${fmt(fw)}" height="${fmt(fh)}" rx="${fr}" fill="none" stroke="${bandFill}" stroke-width="${bandW}"/>`;
      svg += `<rect class="tm5-edge-outline" x="${fmt(fx)}" y="${fmt(fy)}" width="${fmt(fw)}" height="${fmt(fh)}" rx="${fr}" fill="none" stroke="${bandLine}" stroke-width="1.4" stroke-opacity=".78"/>`;
    } else {
      const d = edgeArcPath(edge.at, arc.s0, arc.s1);
      svg += `<path class="${cls} tm5-edge-band" data-edge="true" data-pool-index="${arc.i}" data-pool-n="${n}" d="${d}" fill="none" stroke="${bandFill}" stroke-width="${bandW}" stroke-linecap="butt"/>`;
      svg += `<path class="tm5-edge-outline" d="${d}" fill="none" stroke="${bandLine}" stroke-width="1.4" stroke-opacity=".78"/>`;
    }
  });

  const inwardAt = (s) => {
    const [x, y] = edge.at(s);
    const dx = center[0] - x, dy = center[1] - y;
    const len = Math.hypot(dx, dy) || 1;
    return { x, y, ux: dx / len, uy: dy / len };
  };

  if (act === "leave" || act === "enter") {
    arcs.forEach((arc) => {
      const a = inwardAt(arc.ring ? 0 : (arc.s0 + arc.s1) / 2);
      if (act === "leave") {
        const x1 = a.x + a.ux * 21, y1 = a.y + a.uy * 21;
        const x2 = a.x + a.ux * (bandW / 2 + 46), y2 = a.y + a.uy * (bandW / 2 + 46);
        svg += arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`, "blue", ctx.uid, { width: 2.8, cls: "tm5-leave-arrow tm5-arrow", extra: ` data-pool-index="${arc.i}"` });
      } else {
        const x1 = a.x + a.ux * (bandW / 2 + 52), y1 = a.y + a.uy * (bandW / 2 + 52);
        const x2 = a.x + a.ux * (bandW / 2 + 16), y2 = a.y + a.uy * (bandW / 2 + 16);
        svg += arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`, "green", ctx.uid, { width: 2.8, cls: "tm5-enter-arrow tm5-arrow", extra: ` data-pool-index="${arc.i}"` });
      }
    });
  }

  // 多池/按轮次时只标序号，不去造半径或距离数字。
  arcs.forEach((arc) => {
    if (arc.ring || !(n > 1 || mode === "sequential")) return;
    const a = inwardAt((arc.s0 + arc.s1) / 2);
    const bx = a.x + a.ux * 94, by = a.y + a.uy * 94;
    if (mode === "sequential") {
      svg += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="15" fill="#0C2136" stroke="${COL.blue}" stroke-width="1.5"/>`;
      svg += vText(bx, by + 8, String(arc.i + 1), { fs: FS, fill: COL.ink, weight: 800, anchor: "middle", cls: "tm5-pool-round-no" });
      svg += vText(bx, by + 36, `第 ${arc.i + 1} 轮`, { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", cls: "tm5-pool-round" });
    } else {
      svg += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="14" fill="#0A192B" stroke="${COL.blue}" stroke-width="1.4"/>`;
      svg += vText(bx, by + 7, String(arc.i + 1), { fs: FS, fill: COL.ink, weight: 800, anchor: "middle", cls: "tm5-pool-no" });
    }
  });

  if (act === "tankKite") {
    const tx = fx + 54, ty = arenaH - 74;
    svg += actorToken("player", tx, ty, { r: 11.5, highlighted: true });
    svg += vText(tx + 28, ty + 6, "坦克", { fs: FS, fill: COL.blue, weight: 700, cls: "tm5-tank-label" });
    svg += arrowPath(`M ${fmt(tx + 58)} ${fmt(ty)} Q ${fmt((tx + 58 + W - PAD - 74) / 2)} ${fmt(ty - 36)} ${fmt(W - PAD - 74)} ${fmt(ty - 8)}`, "blue", ctx.uid, { width: 3, cls: "tm5-kite-path tm5-arrow" });
  }

  let y = arenaH + 8;
  svg += numLabel(PAD + 4, y + 22, [`${n} 个`, "沿边", mode === "sequential" ? "按轮次" : "留场"].join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-pool-caption" });
  const actLabel = { leave: "离开", enter: "可踩", tankKite: "坦克带边", avoid: "避开" }[act];
  if (actLabel) svg += vText(W - PAD - 4, y + 22, actLabel, { fs: FS, fill: act === "enter" ? COL.green : COL.ink2, weight: 600, anchor: "end", cls: "tm5-pool-act" });
  return { svg, h: y + 42, defs: true };
}

function renderPersistentPools(f, ctx) {
  const n = Number.isInteger(f.pools?.n) ? f.pools.n : 1;
  const mode = f.mode || "persistent";
  const act = f.act || "avoid";
  const origin = f.origin || "boss";
  if (origin === "edge") return renderPersistentPoolsEdge(f, ctx, n, act, mode);
  let svg = "";
  let h = 0;
  if (mode === "sequential") {
    // 顺序轮次：每一轮独立成行并编号，且每行只画一个池，不把多池叠成同时存在。
    const arenaH = n * 86 + 34;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    for (let i = 0; i < n; i += 1) {
      const cy = 46 + i * 86;
      svg += `<circle cx="${PAD + 32}" cy="${fmt(cy)}" r="17" fill="#0C2136" stroke="${COL.blue}" stroke-width="1.5"/>`;
      svg += vText(PAD + 32, cy + 8, String(i + 1), { fs: FS, fill: COL.ink, weight: 800, anchor: "middle", cls: "tm5-pool-round-no" });
      svg += poolCircle(PAD + 108, cy, 28, ctx.uid, act);
      svg += vText(PAD + 154, cy + 8, `第 ${i + 1} 轮`, { fs: FS, fill: COL.ink2, weight: 600, cls: "tm5-pool-round" });
      if (i < n - 1) svg += arrowPath(`M ${PAD + 32} ${cy + 22} V ${cy + 62}`, "muted", ctx.uid, { width: 2, cls: "tm5-round-arrow" });
    }
    h = arenaH + 10;
  } else {
    const cols = Math.min(n, 3);
    const rows = Math.ceil(n / cols);
    const arenaH = 86 + rows * 98 + 34;
    svg += arena(PAD, 0, INNER, arenaH, ctx.uid);
    if (origin === "boss") {
      svg += actorToken("boss", W / 2, 46, { r: 18 });
      if (act === "tankKite") {
        // 坦克带边：只画一个坦克角色，不报人数。
      }
    } else if (origin === "edge") {
      svg += vText(PAD + 12, 34, "场边", { fs: FS, fill: COL.muted, weight: 600, cls: "tm5-pool-edge-label" });
    }
    const r = n <= 2 ? 34 : 30;
    for (let i = 0; i < n; i += 1) {
      const col = i % cols, row = Math.floor(i / cols);
      const cx = PAD + (col + 0.5) * (INNER / cols);
      const cy = 116 + row * 98;
      svg += poolCircle(cx, cy, r, ctx.uid, act);
      if (origin === "marked") svg += actorToken("marked", cx, cy, { r: 10 });
      if (act === "leave") {
        const a = -90 + (360 * i) / Math.max(1, n);
        const [x1, y1] = pt(cx, cy, r + 4, -60 + i * 35);
        const [x2, y2] = pt(cx, cy, r + 30, -60 + i * 35);
        svg += arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(clamp(x2, PAD + 12, W - PAD - 12))} ${fmt(clamp(y2, 26, arenaH - 16))}`, "blue", ctx.uid, { width: 2.8, cls: "tm5-leave-arrow tm5-arrow" });
      } else if (act === "enter") {
        const [x1, y1] = pt(cx, cy, r + 26, -90 - i * 20);
        const [x2, y2] = pt(cx, cy, r + 6, -90 - i * 20);
        svg += arrowPath(`M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`, "green", ctx.uid, { width: 2.8, cls: "tm5-enter-arrow tm5-arrow" });
      }
    }
    if (act === "tankKite") {
      svg += actorToken("player", PAD + 66, arenaH - 34, { r: 11.5, highlighted: true });
      svg += vText(PAD + 92, arenaH - 28, "坦克", { fs: FS, fill: COL.blue, weight: 700, cls: "tm5-tank-label" });
      svg += arrowPath(`M ${PAD + 56} ${arenaH - 52} Q ${PAD + 150} ${arenaH - 68} ${W - PAD - 96} ${arenaH - 48}`, "blue", ctx.uid, { width: 3, cls: "tm5-kite-path tm5-arrow" });
    }
    h = arenaH + 10;
  }
  let y = h;
  const caption = [`${n} 个`, mode === "sequential" ? "按轮次" : "留场"];
  svg += numLabel(PAD + 4, y + 22, caption.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-pool-caption" });
  const actLabel = { leave: "离开", enter: "可踩", tankKite: "坦克带边", avoid: "避开" }[act];
  if (actLabel) svg += vText(W - PAD - 4, y + 22, actLabel, { fs: FS, fill: act === "enter" ? COL.green : COL.ink2, weight: 600, anchor: "end", cls: "tm5-pool-act" });
  return { svg, h: y + 42, defs: true };
}

function flagToken(x, y, label, opts = {}) {
  const { color = COL.green, cls = "tm5-destination" } = opts;
  let g = `<g class="${cls}">`;
  g += `<path d="M ${fmt(x)} ${fmt(y + 18)} V ${fmt(y - 18)}" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
  g += `<path d="M ${fmt(x)} ${fmt(y - 18)} H ${fmt(x + 24)} L ${fmt(x + 18)} ${fmt(y - 10)} L ${fmt(x + 24)} ${fmt(y - 2)} H ${fmt(x)} Z" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
  g += `<path d="M ${fmt(x - 7)} ${fmt(y + 18)} H ${fmt(x + 7)}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
  g += `</g>`;
  if (label) {
    const lines = wrapV(label, FS, 150);
    const widest = Math.max(...lines.map((line) => sW(line, FS)), 0);
    const cx = clamp(x + 4, PAD + widest / 2 + 4, W - PAD - widest / 2 - 6);
    lines.forEach((line, i) => {
      g += vText(cx, clamp(y + 42 + i * 25, 24, 540), line, { fs: FS, fill: COL.ink, weight: 700, anchor: "middle", halo: true, cls: "tm5-destination-label" });
    });
  }
  return g;
}

function renderMovePath(f, ctx) {
  const arenaH = 286;
  const cx = W / 2, cy = 144;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  // 半场分界只在对面半场目标时提供阅读参照，不暗示安全区。
  if (f.to === "oppositeHalf") svg += linePath(PAD + 10, cy, W - PAD - 10, cy, COL.muted2, { width: 1.2, dash: "6 6", opacity: 0.55, cls: "tm5-half-divider" });
  const mover = f.mover || { role: "player" };
  const via = f.via || "run";
  let start, end, destLabel, control = null;
  if (f.to === "oppositeHalf") { start = [cx, 248]; end = [cx, 52]; destLabel = "对面半场"; }
  else if (f.to === "center") { start = [cx - 108, 230]; end = [cx, cy]; destLabel = "中央"; }
  else if (f.to === "edge") { start = [cx - 104, cy]; end = [W - PAD - 30, cy]; destLabel = "场边"; }
  else if (f.to === "designated") { start = [cx - 112, 230]; end = [cx + 86, 92]; destLabel = sText(f.destName) || "指定点"; }
  else if (f.to === "outside") { start = [cx, cy]; end = [W - PAD - 10, cy - 52]; destLabel = "圈外"; }
  else if (f.to === "behindBoss") { start = [cx - 98, 226]; end = [cx, cy + 88]; destLabel = "首领背后"; }
  else { start = [cx - 106, 228]; end = [cx + 84, 86]; destLabel = "指定点"; }
  if (f.to === "behindBoss") {
    svg += actorToken("boss", cx, cy - 24, { r: 19 });
    svg += arrowPath(`M ${cx} ${cy - 60} V ${cy - 92}`, "muted", ctx.uid, { width: 2, cls: "tm5-boss-facing" });
    svg += vText(cx, cy - 102, "正面", { fs: FS, fill: COL.muted, weight: 500, anchor: "middle", cls: "tm5-facing-label" });
  }
  svg += actorTokens(mover, start[0], start[1], { uid: ctx.uid, role: mover.role === "group" ? "group" : mover.role === "marked" ? "marked" : "player", r: 11, maxCols: 3, gapX: 24, gapY: 23 });
  let pathD;
  if (via === "leap") {
    control = [(start[0] + end[0]) / 2, Math.min(start[1], end[1]) - 60];
    pathD = `M ${fmt(start[0])} ${fmt(start[1] - 18)} Q ${fmt(control[0])} ${fmt(control[1])} ${fmt(end[0])} ${fmt(end[1] + 6)}`;
  } else if (via === "teleport") {
    pathD = `M ${fmt(start[0])} ${fmt(start[1] - 18)} L ${fmt(end[0])} ${fmt(end[1] + 4)}`;
  } else {
    control = [start[0] + (end[0] - start[0]) * 0.38 + 26, start[1] + (end[1] - start[1]) * 0.5];
    pathD = `M ${fmt(start[0])} ${fmt(start[1] - 18)} Q ${fmt(control[0])} ${fmt(control[1])} ${fmt(end[0])} ${fmt(end[1] + 10)}`;
  }
  svg += arrowPath(pathD, via === "leap" ? "amber" : "blue", ctx.uid, { width: via === "teleport" ? 2.7 : 3.3, dash: via === "teleport" ? "5 6" : via === "leap" ? "9 5" : "", cls: `tm5-move-path tm5-move-${via} tm5-arrow` });
  if (via === "teleport") {
    svg += `<circle cx="${fmt(start[0])}" cy="${fmt(start[1] - 18)}" r="8" fill="none" stroke="${COL.blue}" stroke-width="2"/><circle cx="${fmt(end[0])}" cy="${fmt(end[1] + 4)}" r="8" fill="none" stroke="${COL.blue}" stroke-width="2"/>`;
  }
  svg += flagToken(end[0], end[1], destLabel, { color: COL.green });
  if (actorName(mover)) svg += vText(PAD + 8, 30, actorName(mover), { fs: FS, fill: COL.ink2, weight: 600, anchor: "start", halo: true, cls: "tm5-actor-name tm5-mover-name" });
  let y = arenaH + 4;
  const viaLabel = { run: "跑位", leap: "跳跃", teleport: "传送" }[via] || "跑位";
  const parts = [`通过：${viaLabel}`];
  if (actorCount(mover) !== null) parts.push(`${actorCount(mover)} 人`);
  svg += numLabel(PAD + 4, y + 22, parts.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-move-caption" });
  return { svg, h: y + 44, defs: true };
}

function renderMovingHazard(f, ctx) {
  const arenaH = 290;
  const cy = 146;
  const hazard = f.hazard || { role: "boss" };
  const rQ = f.r;
  const rpx = Number.isInteger(rQ?.n) || typeof rQ?.n === "number" ? clamp(15 + rQ.n * 1.7, 18, 32) : 24;
  const route = f.route || "straight";
  const hzR = Math.max(13, rpx * 0.72);
  const hzDims = actorGridDims(hazard, { role: hazard.role || "boss", r: hzR });
  const startY = route === "diagonal" ? 52 : route === "edge" ? 60 : cy;
  let startX = route === "diagonal" ? PAD + 52 : route === "edge" ? PAD + 54 : PAD + 58;
  startX = Math.max(startX, PAD + 14 + hzDims.halfW);
  let endX = W - PAD - 46;
  let endY = route === "diagonal" || route === "edge" ? arenaH - 58 : cy;
  let pathD;
  let points;
  if (route === "diagonal") {
    endX = W - PAD - 46;
    endY = arenaH - 58;
    pathD = `M ${fmt(startX)} ${fmt(startY)} L ${fmt(endX)} ${fmt(endY)}`;
    points = [0.28, 0.5, 0.72].map((t) => [startX + (endX - startX) * t, startY + (endY - startY) * t]);
  } else if (route === "edge") {
    const edgeX = W - PAD - 28;
    const edgeY = arenaH - 56;
    endX = edgeX; endY = edgeY;
    const cr = 26;
    pathD = `M ${fmt(startX)} ${fmt(startY)} H ${fmt(edgeX - cr)} Q ${fmt(edgeX)} ${fmt(startY)} ${fmt(edgeX)} ${fmt(startY + cr)} V ${fmt(edgeY)}`;
    points = [
      [startX + (edgeX - startX) * 0.35, startY],
      [edgeX, startY + cr + 32],
      [edgeX, Math.max(startY + cr + 58, edgeY - 26)],
    ];
  } else {
    endX = W - PAD - 46;
    endY = cy;
    pathD = `M ${fmt(startX)} ${fmt(startY)} L ${fmt(endX)} ${fmt(endY)}`;
    points = [0.28, 0.5, 0.72].map((t) => [startX + (endX - startX) * t, startY + (endY - startY) * t]);
  }
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  svg += `<path class="tm5-hazard tm5-trajectory-band" d="${pathD}" fill="none" stroke="${COL.red}" stroke-width="${Math.max(22, rpx * 1.8)}" stroke-opacity=".13" stroke-linecap="round"/>`;
  svg += `<path class="tm5-hazard tm5-trajectory" d="${pathD}" fill="none" stroke="url(#${ctx.uid}-haz)" stroke-width="${Math.max(16, rpx * 1.4)}" stroke-linecap="round"/>`;
  svg += `<path class="tm5-trajectory-edge" d="${pathD}" fill="none" stroke="${COL.red}" stroke-width="1.8" stroke-dasharray="8 7" stroke-opacity=".8"/>`;
  points.forEach(([x, y], i) => {
    svg += `<circle class="tm5-hazard tm5-trajectory-ghost" data-ghost-index="${i}" cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rpx)}" fill="${COL.red}" fill-opacity=".1" stroke="${COL.red}" stroke-opacity=".52" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  });
  const followTarget = f.follow === "randomPlayer" || f.follow === "nearest";
  // 末端方向：straight 右向，diagonal 沿对角线，edge 最后一段竖直向下。
  const ux = route === "edge" ? 0 : (endX - startX) / Math.hypot(endX - startX, endY - startY);
  const uy = route === "edge" ? 1 : (endY - startY) / Math.hypot(endX - startX, endY - startY);
  const arrowStartX = endX - ux * 46, arrowStartY = endY - uy * 46;
  const arrowEndX = endX - ux * (followTarget ? 24 : 4), arrowEndY = endY - uy * (followTarget ? 24 : 4);
  svg += arrowPath(`M ${fmt(arrowStartX)} ${fmt(arrowStartY)} L ${fmt(arrowEndX)} ${fmt(arrowEndY)}`, "red", ctx.uid, { width: 2.6, cls: "tm5-trajectory-arrow" });
  // 真实危险体位于轨迹起点；n>1 时是网格，名字放在整个网格之上。
  const hzOpts = { uid: ctx.uid, r: hzR, ...(hazard.role === "object" ? { hazard: true } : {}) };
  svg += actorTokens(hazard, startX, startY, hzOpts);
  if (actorName(hazard)) {
    const aboveY = startY - hzDims.halfH - 14;
    const hzNameY = aboveY >= 28 ? aboveY : startY + hzDims.halfH + 30;
    svg += vText(startX, hzNameY, actorName(hazard), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name" });
  }
  if (followTarget) {
    // 终审 E09/E14：目标 token 必须坐在所画路线的终点；轨迹就是从 hazard 到目标的同一直线/对角线。
    // 删除旧版指向「另一个位置」的弯曲 follow 箭头。
    svg += `<g class="tm5-follow-target" data-x="${fmt(endX)}" data-y="${fmt(endY)}">` + actorToken("player", endX, endY, { r: 11, highlighted: true }) + `</g>`;
    const labelY = Math.min(arenaH - 8, endY + 36);
    svg += vText(W - PAD - 4, labelY, f.follow === "randomPlayer" ? "随机玩家" : "最近的玩家", { fs: FS, fill: COL.amber, weight: 600, anchor: "end", halo: true, cls: "tm5-follow-label" });
  }
  let y = arenaH + 4;
  const parts = [];
  if (Number.isFinite(rQ?.n)) parts.push(`${rQ.n} 尺`);
  if (Number.isInteger(f.duration?.n)) parts.push(`${f.duration.n} 秒`);
  svg += numLabel(PAD + 4, y + 22, parts.length ? parts.join(" · ") : "尺度未标", { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-moving-caption" });
  y += 34;
  if (f.boundaryFail === true) {
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="42" rx="11" fill="#2B1720" stroke="#7D3C4E" stroke-width="1.2"/>`;
    svg += vText(PAD + 16, y + 28, "出界即失败", { fs: 23, fill: "#FFD3DA", weight: 700, cls: "tm5-boundary-fail" });
    y += 50;
  }
  return { svg, h: y + 2, defs: true };
}

function renderChaseKite(f, ctx) {
  const arenaH = 292;
  const cx = W / 2, cy = 148;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid, { fill: "#0D1D30" });
  const pursuer = f.pursuer || { role: "add" };
  const target = f.target || { role: "player" };
  const px = 136, tx = 334;
  const pursuerRole = pursuer.role === "marked" ? "marked" : pursuer.role === "boss" ? "boss" : "add";
  svg += `<g class="tm5-pursuer" data-pursuer-role="${pursuerRole}">` + actorTokens(pursuer, px, cy, { uid: ctx.uid, role: pursuerRole, r: 12, maxCols: 3, gapX: 26, gapY: 25 }) + `</g>`;
  const targetRole = target.role === "group" ? "group" : target.role === "marked" ? "marked" : "player";
  svg += `<g class="tm5-target" data-target-role="${target.role}">` + actorTokens(target, tx, cy, { uid: ctx.uid, role: targetRole, r: 11.5, maxCols: 3, gapX: 25, gapY: 24 }) + `</g>`;
  if (actorName(pursuer)) svg += vText(px, cy - 52, actorName(pursuer), { fs: FS, fill: pursuerRole === "marked" ? COL.amber : COL.red2, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-pursuer-name" });
  if (actorName(target)) svg += vText(tx, cy - 48, actorName(target), { fs: FS, fill: COL.ink2, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-target-name" });
  svg += arrowPath(`M ${px + 40} ${cy - 14} Q ${cx} ${cy - 58} ${tx - 38} ${cy - 10}`, "pink", ctx.uid, { width: 3, cls: "tm5-chase-arrow tm5-arrow" });
  svg += arrowPath(`M ${px + 40} ${cy + 16} Q ${cx} ${cy + 54} ${tx - 38} ${cy + 12}`, "pink", ctx.uid, { width: 3, cls: "tm5-chase-arrow tm5-arrow" });
  // 「追」放到两条追击箭头下方，避开上方较长的目标名字与目的地旗标文字。
  svg += vText(cx, cy + 64, "追", { fs: 23, fill: COL.pink, weight: 800, anchor: "middle", halo: true, cls: "tm5-fixed" });
  let flagAt = null;
  let destLabel = "";
  if (f.dest === "open") {
    // 开阔处：只画渐远的带位箭头，不画“安全区”固定终点。
    svg += arrowPath(`M ${tx - 18} ${cy - 28} Q ${cx + 10} ${cy - 88} ${cx - 40} ${cy - 102}`, "blue", ctx.uid, { width: 2.8, dash: "7 6", cls: "tm5-kite-arrow tm5-arrow" });
    svg += vText(cx - 46, cy - 112, "开阔处", { fs: FS, fill: COL.blue, weight: 600, anchor: "middle", halo: true, cls: "tm5-open-dest" });
  } else {
    if (f.dest === "center") { flagAt = [cx - 35, cy - 86]; destLabel = "场中"; }
    else if (f.dest === "edge") { flagAt = [W - PAD - 44, cy - 8]; destLabel = "场边"; }
    else if (f.dest === "diagonal") { flagAt = [W - PAD - 58, arenaH - 54]; destLabel = "对角"; }
    else if (f.dest === "object" || f.dest === "designated") { flagAt = [W - PAD - 66, arenaH - 88]; destLabel = sText(f.destName) || "指定点"; }
    else { flagAt = [cx, cy - 70]; destLabel = "指定点"; }
    const fromX = f.dest === "edge" ? tx + 28 : tx - 22;
    const fromY = f.dest === "edge" ? cy - 30 : cy - 36;
    svg += arrowPath(`M ${fmt(fromX)} ${fmt(fromY)} Q ${fmt((fromX + flagAt[0]) / 2)} ${fmt(Math.min(fromY, flagAt[1]) - 30)} ${fmt(flagAt[0] - 4)} ${fmt(flagAt[1] + 18)}`, "blue", ctx.uid, { width: 3, cls: "tm5-kite-arrow tm5-arrow" });
    svg += flagToken(flagAt[0], flagAt[1], destLabel, { color: COL.green });
  }
  let y = arenaH + 4;
  const parts = [];
  // 用来源单位：pursuer 可以是 add（只）或 marked（人），不能一律写“人”。
  if (pursuer && pursuer.n && Number.isInteger(pursuer.n.n)) parts.push(qText(pursuer.n));
  if (target && target.n && Number.isInteger(target.n.n)) parts.push(qText(target.n));
  if (parts.length) svg += numLabel(PAD + 4, y + 22, parts.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-chase-caption" });
  y += 44;
  if (sText(f.cause)) {
    const causeLines = wrapV(sText(f.cause), FS, INNER - 34);
    const bh = causeLines.length * 29 + 18;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#201C37" stroke="#5D4E91" stroke-width="1.1"/>`;
    causeLines.forEach((line, i) => {
      svg += vText(PAD + 16, y + 30 + i * 29, line, { fs: FS, fill: COL.violet, weight: 600, cls: "tm5-cause" });
    });
    y += bh + 8;
  }
  return { svg, h: y + 4, defs: true };
}

function renderAddsFocus(f, ctx) {
  const adds = Array.isArray(f.adds) ? f.adds : [];
  const action = f.action || "focus";
  const actionInfo = {
    focus: { label: "转火", color: COL.amber, bg: "#281F14", border: "#755A2E" },
    stopAt: { label: "停手", color: COL.blue, bg: "#112338", border: "#345B7F" },
    control: { label: "控制", color: COL.violet, bg: "#1E1B37", border: "#544888" },
    ignore: { label: "忽略", color: COL.muted, bg: "#172234", border: "#40556E" },
  }[action] || { label: "转火", color: COL.amber, bg: "#281F14", border: "#755A2E" };
  // threshold 是来源整句（可到 40+ 字）：超宽时在顶部条内折行并让条高增长。
  const thrRaw = sText(f.threshold);
  const actionW = sW(actionInfo.label, 25);
  const thrLines = thrRaw ? wrapV(thrRaw, 22, Math.max(120, Math.floor((INNER - 32 - actionW - 18) * 0.86))) : [];
  const barH = thrLines.length > 1 ? 16 + thrLines.length * 27 : 52;
  let svg = `<rect x="${PAD}" y="0" width="${INNER}" height="${barH}" rx="13" fill="${actionInfo.bg}" stroke="${actionInfo.border}" stroke-width="1.2"/>`;
  svg += vText(PAD + 16, 34, actionInfo.label, { fs: 25, fill: actionInfo.color, weight: 800, cls: "tm5-adds-action" });
  thrLines.forEach((line, i) => {
    svg += vText(W - PAD - 14, (thrLines.length > 1 ? 30 : 34) + i * 27, line, { fs: 22, fill: COL.ink, weight: 800, anchor: "end", cls: "tm5-adds-threshold" });
  });
  let y = barH + 12;
  let allCounted = true;
  let total = 0;
  adds.forEach((add, index) => {
    const count = actorCount(add);
    if (count === null) allCounted = false; else total += count;
    const occupied = count === null ? 1 : count;
    const cols = Math.min(occupied, 4);
    const rows = Math.ceil(occupied / cols);
    // add 菱形 rotated 45° 的 bbox 是 2√2·r=32.5：旧版 30×28 间距会让多只“怪”互相压。
    const rowGap = 37;
    const rh = Math.max(74, rows * rowGap + 24);
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(rh)}" rx="12" fill="#0C1E33" stroke="#243F5A" stroke-width="1.1"/>`;
    const colsShow = Math.min(cols, occupied);
    const startX = PAD + 26;
    for (let i = 0; i < occupied; i += 1) {
      const col = i % cols, row = Math.floor(i / cols);
      // 左对齐按格排 token，名称列从 token 网格右侧之后开始，避免 n>1 时压住 token。
      const x = startX + col * rowGap;
      const yy = y + 38 + row * rowGap + (rows === 1 ? (rh - 46) / 2 : 0);
      svg += actorToken("add", x, yy, { r: 11.5 });
    }
    const textX = startX + colsShow * rowGap + 12;
    const name = actorName(add) || "怪";
    const nameLines = wrapV(name, 23, Math.max(76, W - PAD - 20 - textX - (count !== null ? 74 : 12)));
    const nameY = y + 38 + (rh < 112 ? 0 : 4);
    nameLines.slice(0, 2).forEach((line, li) => { svg += vText(textX, nameY + li * 28, line, { fs: 23, fill: COL.ink, weight: 700, cls: "tm5-add-name" }); });
    if (count !== null) svg += numLabel(W - PAD - 8, y + 34, `${count} 只`, { anchor: "end", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-add-count" });
    y += rh + 8;
  });
  if (allCounted && adds.length) svg += numLabel(PAD + 4, y + 22, `${total} 只 · 合计`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-adds-total" });
  y += 30;
  if (sText(f.note)) {
    const lines = wrapV(sText(f.note), 22, INNER - 34);
    const bh = lines.length * 30 + 22;
    svg += `<rect x="${PAD}" y="${nn(y)}" width="${INNER}" height="${nn(bh)}" rx="12" fill="#0D2236" stroke="#2B4C6B" stroke-width="1.2"/>`;
    lines.forEach((line, i) => { svg += vText(PAD + 16, y + 30 + i * 30, line, { fs: 22, fill: COL.ink2, weight: 500, cls: "tm5-adds-note" }); });
    y += bh + 8;
  }
  return { svg, h: y + 4, defs: false };
}

function renderRotateAround(f, ctx) {
  const arenaH = 300;
  const cx = W / 2, cy = 150;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const carrier = f.carrier || { role: "object", n: { n: 1, unit: "objects" } };
  const center = f.center || { role: "boss" };
  const dir = f.dir || "unspecified";
  const safe = f.safe;
  const n = actorCount(carrier) || 1;
  const R = 94;
  const carrierRole = carrier.role === "object" ? "object" : carrier.role === "add" ? "add" : "boss";
  svg += `<circle class="tm5-orbit" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${R}" fill="none" stroke="#385A7C" stroke-width="1.4" stroke-dasharray="5 7"/>`;
  if (safe === "outside") {
    svg += `<circle class="tm5-safe tm5-orbit-safe" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${R + 30}" fill="none" stroke="url(#${ctx.uid}-safe)" stroke-width="26" opacity=".9"/>`;
    svg += vText(cx, cy - R - 40, "外侧", { fs: FS, fill: COL.green, weight: 700, anchor: "middle", cls: "tm5-safe-label" });
  } else if (safe === "inside") {
    svg += `<circle class="tm5-safe tm5-orbit-safe" cx="${fmt(cx)}" cy="${fmt(cy)}" r="48" fill="url(#${ctx.uid}-safe)" stroke="${COL.green}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    // 「内侧」放在安全内圈上方，与下方居中的首领名字至少隔开一行，避免 2px 压字。
    svg += vText(cx, cy - 27, "内侧", { fs: FS, fill: COL.green, weight: 700, anchor: "middle", halo: true, cls: "tm5-safe-label" });
  }
  if (safe === "gap" || safe === "betweenOuter") {
    const safeR = safe === "betweenOuter" ? R + 22 : R;
    for (let i = 0; i < n; i += 1) {
      const mid = -90 + (360 * i) / n + 180 / n;
      const span = Math.min(24, (360 / n) * 0.34);
      const [x0, y0] = pt(cx, cy, safeR, mid - span);
      const [x1, y1] = pt(cx, cy, safeR, mid + span);
      svg += `<path class="tm5-safe tm5-orbit-safe" d="M ${fmt(x0)} ${fmt(y0)} A ${safeR} ${safeR} 0 0 1 ${fmt(x1)} ${fmt(y1)}" fill="none" stroke="${COL.green}" stroke-width="${safe === "betweenOuter" ? 18 : 12}" stroke-linecap="round" opacity=".32"/>`;
    }
    svg += vText(cx, cy + R + 44, safe === "betweenOuter" ? "两物之间靠外" : "间隙", { fs: FS, fill: COL.green, weight: 600, anchor: "middle", cls: "tm5-safe-label" });
  }
  if (dir === "cw" || dir === "ccw") {
    // 真实方向有来源时才画旋转箭头；unspecified 只画环形站位。
    const sweep = dir === "cw" ? 1 : 0;
    for (let i = 0; i < 2; i += 1) {
      const a0 = dir === "cw" ? -150 + i * 150 : -20 - i * 150;
      const a1 = dir === "cw" ? a0 + 62 : a0 - 62;
      const [x0, y0] = pt(cx, cy, R, a0);
      const [x1, y1] = pt(cx, cy, R, a1);
      svg += arrowPath(`M ${fmt(x0)} ${fmt(y0)} A ${R} ${R} 0 0 ${sweep} ${fmt(x1)} ${fmt(y1)}`, "amber", ctx.uid, { width: 2.6, cls: "tm5-orbit-arrow tm5-arrow" });
    }
  }
  const positions = n === 1 ? [[cx, cy - R]] : ringPositions(n, cx, cy, R, R, -90);
  positions.forEach(([x, y], i) => {
    if (carrierRole === "object") {
      svg += actorToken("object", x, y, { r: n > 8 ? 12 : 15, hazard: true, interactive: false });
    } else {
      svg += actorToken(carrierRole, x, y, { r: n > 8 ? 10 : 12 });
    }
  });
  svg += actorTokens(center, cx, cy, { uid: ctx.uid, r: 17 });
  if (actorName(center)) svg += vText(cx, cy + 46, actorName(center), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-center-name" });
  let y = arenaH + 4;
  const unit = carrier.n?.unit === "adds" ? "只" : "个";
  const parts = [`${n} ${unit}`, { cw: "顺时针", ccw: "逆时针", unspecified: "方向未标" }[dir] || "方向未标"];
  svg += numLabel(PAD + 4, y + 22, parts.join(" · "), { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-orbit-caption" });
  return { svg, h: y + 44, defs: true };
}

function renderSwapPositions(f, ctx) {
  const arenaH = 286;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const a = f.a || { role: "player" }, b = f.b || { role: "player" };
  const order = f.order || "parallel";
  const ax = 138, bx = 342, cy = 126;
  svg += `<circle class="tm5-swap-spot" cx="${ax}" cy="${cy}" r="50" fill="#0D2236" stroke="${COL.blue}" stroke-dasharray="6 5" stroke-width="1.6"/>`;
  svg += `<circle class="tm5-swap-spot" cx="${bx}" cy="${cy}" r="50" fill="#0D2236" stroke="${COL.violet}" stroke-dasharray="6 5" stroke-width="1.6"/>`;
  svg += actorTokens(a, ax, cy, { uid: ctx.uid, role: a.role === "group" ? "group" : "player", r: 11.5, maxCols: 3, gapX: 25, gapY: 24 });
  svg += actorTokens(b, bx, cy, { uid: ctx.uid, role: b.role === "group" ? "group" : "player", r: 11.5, maxCols: 3, gapX: 25, gapY: 24 });
  // 两个真实地点，两条相反方向的交换箭头。
  const aCurve = `M ${ax + 44} ${cy - 14} Q ${W / 2} ${cy - 78} ${bx - 46} ${cy - 10}`;
  const bCurve = `M ${bx - 44} ${cy + 18} Q ${W / 2} ${cy + 82} ${ax + 46} ${cy + 14}`;
  svg += arrowPath(aCurve, "blue", ctx.uid, { width: 3.3, cls: "tm5-swap-arrow tm5-swap-arrow-a tm5-arrow", extra: ' data-from="a"' });
  svg += arrowPath(bCurve, "violet", ctx.uid, { width: 3.3, cls: "tm5-swap-arrow tm5-swap-arrow-b tm5-arrow", extra: ' data-from="b"' });
  const badgeA = (x, y, no) => `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="15" fill="#0A192B" stroke="${COL.blue}" stroke-width="1.4"/>` + vText(x, y + 7, String(no), { fs: FS, fill: COL.ink, weight: 800, anchor: "middle", cls: "tm5-swap-order" });
  if (order === "bFirst") {
    svg += badgeA(W / 2 - 22, cy - 54, 1);
    svg += badgeA(W / 2 + 22, cy + 56, 2);
    svg += vText(W / 2, 36, "接替者先进", { fs: FS, fill: COL.blue, weight: 700, anchor: "middle", cls: "tm5-swap-order-label" });
  } else if (order === "aFirst") {
    svg += badgeA(W / 2 - 22, cy - 54, 1);
    svg += badgeA(W / 2 + 22, cy + 56, 2);
    svg += vText(W / 2, 36, "原站位者先进", { fs: FS, fill: COL.blue, weight: 700, anchor: "middle", cls: "tm5-swap-order-label" });
  } else {
    svg += vText(W / 2, 42, "同时换位", { fs: FS, fill: COL.blue, weight: 700, anchor: "middle", cls: "tm5-swap-order-label" });
  }
  if (actorName(a)) svg += vText(ax, cy + 74, actorName(a), { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", cls: "tm5-actor-name tm5-swap-name" });
  if (actorName(b)) svg += vText(bx, cy + 74, actorName(b), { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", cls: "tm5-actor-name tm5-swap-name" });
  let y = arenaH + 2;
  if (actorCount(a) !== null && actorCount(b) !== null) svg += numLabel(PAD + 4, y + 22, `${actorCount(a)} + ${actorCount(b)} = ${actorCount(a) + actorCount(b)} 人`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-swap-total" });
  else if (actorCount(a) !== null) svg += numLabel(PAD + 4, y + 22, `${actorCount(a)} 人`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-swap-total" });
  else if (actorCount(b) !== null) svg += numLabel(PAD + 4, y + 22, `${actorCount(b)} 人`, { anchor: "start", fill: COL.ink2, stroke: "#2C4967", cls: "tm5-swap-total" });
  y += 34;
  if (sText(f.rule)) {
    const lines = wrapV(sText(f.rule), 22, INNER - 8);
    lines.forEach((line, i) => { svg += vText(PAD + 4, y + 24 + i * 29, line, { fs: 22, fill: COL.ink2, weight: 500, cls: "tm5-swap-rule" }); });
    y += lines.length * 29 + 6;
  }
  return { svg, h: y + 4, defs: true };
}

function renderInterruptCast(f, ctx) {
  const cx = 170, cy = 128;
  const hasReq = sText(f.requires);
  const reqLines = hasReq ? wrapV(`前置：${sText(f.requires)}`, FS, INNER - 28) : [];
  const rh = hasReq ? reqLines.length * 27 + 18 : 0;
  // 读条环 + “读条”标签必须整体排在 requires 框下方：旧版 ringY 只下移 18，
  // 多行前置会直接压在“读条”上；arenaH 随 ringY 一起长高。
  const ringY = hasReq ? Math.max(cy + 18, 10 + rh + 104) : cy;
  const arenaH = ringY + 102;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  if (hasReq) {
    svg += `<rect x="${PAD + 8}" y="10" width="${INNER - 16}" height="${nn(rh)}" rx="11" fill="#2A2115" stroke="#765A2F" stroke-width="1.2"/>`;
    reqLines.forEach((line, i) => { svg += vText(PAD + 20, 34 + i * 27, line, { fs: FS, fill: "#FFE1AE", weight: 600, cls: "tm5-interrupt-requires" }); });
  }
  const caster = f.caster || { role: "boss" };
  const by = f.by || { role: "group" };
  // 读条环：外环 + 进度弧 + 刻度，不使用无来源的读条时长数字。
  svg += `<circle class="tm5-cast-ring-track" cx="${cx}" cy="${ringY}" r="58" fill="none" stroke="#3A2B1F" stroke-width="9"/>`;
  const [sx, sy] = pt(cx, ringY, 58, -90);
  const [ex, ey] = pt(cx, ringY, 58, 156);
  svg += `<path class="tm5-cast-ring" d="M ${fmt(sx)} ${fmt(sy)} A 58 58 0 1 1 ${fmt(ex)} ${fmt(ey)}" fill="none" stroke="${COL.amber}" stroke-width="9" stroke-linecap="round"/>`;
  for (let i = 0; i < 8; i += 1) {
    const [x1, y1] = pt(cx, ringY, 65, i * 45);
    const [x2, y2] = pt(cx, ringY, 70, i * 45);
    svg += linePath(x1, y1, x2, y2, "#8C6D40", { width: 1.2, opacity: 0.7 });
  }
  svg += actorTokens(caster, cx, ringY, { uid: ctx.uid, r: 18 });
  if (actorName(caster)) svg += vText(cx, ringY + 92, actorName(caster), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-caster-name" });
  svg += vText(cx, ringY - 78, "读条", { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-cast-label" });
  const bx = 342, bcy = ringY + 4;
  svg += actorTokens(by, bx, bcy, { uid: ctx.uid, role: by.role === "group" ? "group" : "player", r: 11.5, maxCols: 3, gapX: 25, gapY: 24 });
  if (actorName(by)) svg += vText(bx, bcy + 64, actorName(by), { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-by-name" });
  const actionLabels = { interrupt: "打断", knockback: "击退", interruptOrKnockback: "打断或击退", dispel: "驱散", killSource: "击杀来源" };
  const col = f.action === "dispel" ? COL.violet : COL.amber;
  svg += arrowPath(`M ${bx - 46} ${bcy - 8} Q ${cx + 90} ${ringY - 50} ${cx + 62} ${ringY - 8}`, "amber", ctx.uid, { width: 3.2, cls: "tm5-interrupt-arrow tm5-arrow" });
  svg += `<circle cx="${fmt(cx + 64)}" cy="${fmt(ringY - 8)}" r="23" fill="#271C12" stroke="${COL.amber}" stroke-width="2"/>`;
  svg += `<path d="M ${fmt(cx + 54)} ${fmt(ringY - 20)} L ${fmt(cx + 74)} ${fmt(ringY + 4)} M ${fmt(cx + 74)} ${fmt(ringY - 20)} L ${fmt(cx + 54)} ${fmt(ringY + 4)}" stroke="${COL.amber}" stroke-width="2.6" stroke-linecap="round"/>`;
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, actionLabels[f.action] || "打断", { anchor: "start", fill: col, stroke: "#725A31", cls: "tm5-interrupt-action" });
  return { svg, h: y + 44, defs: true };
}

function renderObjectInteraction(f, ctx) {
  const cx = W / 2;
  const object = f.object || { role: "object" };
  const by = f.by || { role: "group" };
  const verb = f.verb || "interact";
  const verbLabels = { catch: "接住", collect: "收集", hit: "击中", break: "打掉", push: "推动", activate: "激活", intercept: "拦截", destroy: "摧毁" };
  const executors = Number.isInteger(f.need?.n) ? f.need.n : actorCount(by);
  const objRole = object.role === "pillar" ? "pillar" : "object";
  const objDims = actorGridDims(object, { role: objRole, r: 20, maxCols: 4 });
  const halfH = objDims.halfH;
  const halfW = objDims.halfW;
  // 物件在上、执行者在下，按 n 的网格实际高度向下流式排；
  // 旧版把名字/执行者/首领标签钉死在 126/172/220/226，n>=3 就会互压。
  const oy = 26 + halfH;
  let ox = cx;
  if (f.at === "edge") ox = W - PAD - 60 - halfW;
  const objNameBase = oy + halfH + 28;
  const airGroundY = oy + halfH + 82;
  const bossY = oy + halfH + 74;
  let execCols = 0;
  let execRows = 0;
  if (executors !== null) {
    execCols = Math.min(executors, 6);
    execRows = Math.ceil(executors / execCols);
  }
  let execTop;
  if (f.at === "aroundBoss") execTop = bossY + 62 + 26;
  else if (f.at === "air") execTop = airGroundY + 26;
  else execTop = objNameBase + 24;
  const execCenterY = executors !== null
    ? execTop + 13 + ((execRows - 1) / 2) * 27
    : execTop + 21;
  const execBottom = executors !== null ? execCenterY + ((execRows - 1) / 2) * 27 + 13 : (by.role === "player" ? execCenterY + 13 : execCenterY + 21);
  const byNameLines = actorName(by) ? wrapV(actorName(by), FS, INNER - 30) : [];
  const byNameBase = execBottom + 28;
  const arenaH = byNameLines.length ? byNameBase + (byNameLines.length - 1) * 26 + 22 : execBottom + 24;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  if (f.at === "aroundBoss") {
    svg += `<circle cx="${cx}" cy="${fmt(bossY)}" r="42" fill="none" stroke="#3A5D82" stroke-width="2" stroke-dasharray="6 5"/>`;
    svg += actorToken("boss", cx, bossY, { r: 20 });
    svg += vText(cx, bossY + 62, "首领", { fs: FS, fill: COL.amber, weight: 600, anchor: "middle", halo: true, cls: "tm5-around-boss-label" });
  }
  if (f.at === "air") {
    svg += `<ellipse cx="${fmt(ox)}" cy="${fmt(airGroundY)}" rx="26" ry="7" fill="#060F1C" stroke="#2D5578" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    svg += linePath(ox, oy + halfH, ox, airGroundY - 9, COL.green, { width: 1.6, dash: "4 5", opacity: 0.6, cls: "tm5-air-line" });
  }
  svg += actorTokens(object, ox, oy, { uid: ctx.uid, role: objRole, r: 20, interactive: true, platform: false, maxCols: 4 });
  if (actorName(object)) {
    if (f.at === "air") {
      // 悬空物件的竖直连线在中间：名字放到物件右侧并折行，避开竖线/阴影。
      const nx = ox + halfW + 16;
      const avail = Math.max(70, W - PAD - 8 - nx);
      const nameLines = wrapV(actorName(object), FS, avail);
      nameLines.forEach((line, i) => {
        svg += vText(nx, oy + 7 + (i - (nameLines.length - 1) / 2) * 26, line, { fs: FS, fill: COL.green, weight: 700, anchor: "start", halo: true, cls: "tm5-actor-name tm5-object-name" });
      });
    } else {
      const nameLines = wrapV(actorName(object), FS, 180);
      const widest = Math.max(...nameLines.map((line) => sW(line, FS)), 0);
      const nameX = clamp(ox, PAD + widest / 2 + 2, W - PAD - widest / 2 - 2);
      nameLines.forEach((line, i) => {
        svg += vText(nameX, objNameBase + i * 26, line, { fs: FS, fill: COL.green, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-object-name" });
      });
    }
  }
  // 执行者
  if (executors !== null) {
    const span = (execCols - 1) * 27;
    svg += `<g class="tm5-interact-executors" data-need="${executors}">`;
    for (let i = 0; i < executors; i += 1) {
      const col = i % execCols, row = Math.floor(i / execCols);
      const x = cx - span / 2 + col * 27;
      const y = execCenterY + (row - (execRows - 1) / 2) * 27;
      svg += actorToken("player", x, y, { r: 10.5 });
    }
    svg += `</g>`;
  } else if (by.role === "player") {
    svg += actorToken("player", cx, execCenterY + 1, { r: 11 });
  } else {
    svg += groupGlyph(cx, execCenterY, { uid: ctx.uid, role: "group", color: COL.blue });
  }
  // 旧版固定左下角：长 by 名会横穿过中央的 group 徽标。改为在内容下居中、折行。
  byNameLines.forEach((line, i) => {
    svg += vText(cx, byNameBase + i * 26, line, { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", cls: "tm5-actor-name tm5-by-name" });
  });
  // 交互箭头/冲击星：全部使用绿色系，物件不是危险红。
  const fromY = execTop - 8;
  if (verb === "push") {
    svg += arrowPath(`M ${cx - 40} ${fromY} Q ${cx - 30} ${oy + 30} ${ox - 28} ${oy + 20}`, "green", ctx.uid, { width: 3, cls: "tm5-interact-arrow tm5-arrow" });
    svg += arrowPath(`M ${ox + 26} ${oy + 8} H ${ox + 72}`, "green", ctx.uid, { width: 3.2, cls: "tm5-interact-arrow tm5-push-arrow tm5-arrow" });
  } else if (verb === "hit" || verb === "break" || verb === "destroy") {
    svg += arrowPath(`M ${cx - 22} ${fromY} Q ${cx - 10} ${oy + 62} ${ox - 16} ${oy + 28}`, "amber", ctx.uid, { width: 3, cls: "tm5-interact-arrow tm5-hit-arrow tm5-arrow" });
    svg += `<path class="tm5-impact" d="M ${ox + 14} ${oy - 18} l 7 9 l 10 -6 l -4 11 l 10 7 l -12 2 l -1 12 l -9 -8 l -11 4 l 5 -10 l -8 -8 l 12 -1 z" fill="#FFE3A6" stroke="${COL.amber}" stroke-width="1.1"/>`;
  } else if (verb === "activate") {
    svg += `<circle class="tm5-activate-pulse" cx="${fmt(ox)}" cy="${fmt(oy)}" r="38" fill="none" stroke="${COL.green}" stroke-width="2" stroke-dasharray="5 5"/>`;
    svg += arrowPath(`M ${cx - 8} ${fromY} Q ${cx} ${oy + 52} ${ox} ${oy + 30}`, "green", ctx.uid, { width: 3, cls: "tm5-interact-arrow tm5-arrow" });
  } else {
    // catch / collect / intercept / 未识别：从执行者指向绿色物件，表示可接/可收集。
    svg += arrowPath(`M ${cx - 18} ${fromY} Q ${cx - 20} ${oy + 54} ${ox - 8} ${oy + 30}`, "green", ctx.uid, { width: 3, cls: "tm5-interact-arrow tm5-arrow" });
    svg += arrowPath(`M ${cx + 26} ${fromY} Q ${cx + 34} ${oy + 52} ${ox + 20} ${oy + 30}`, "green", ctx.uid, { width: 3, cls: "tm5-interact-arrow tm5-arrow" });
  }
  let y = arenaH + 4;
  const parts = [verbLabels[verb] || verb];
  if (Number.isInteger(f.need?.n)) parts.push(`刚好 ${f.need.n} 人`);
  svg += numLabel(PAD + 4, y + 22, parts.join(" · "), { anchor: "start", fill: COL.green, stroke: "#246B55", cls: "tm5-interact-caption" });
  if (f.at === "air") svg += vText(W - PAD - 4, y + 22, "空中", { fs: FS, fill: COL.ink2, weight: 600, anchor: "end", cls: "tm5-interact-at" });
  return { svg, h: y + 44, defs: true };
}

function renderForcedMoveOutward(f, ctx) {
  // 终审 E01/E02：to=outward 只能是「从 by 经 target，向外」的一条射线/一个箭头；
  // 若来源给出 r:Q(ft)，以 by 为圆心画对应半径圈并标注。
  const target = f.target || { role: "group" };
  const by = f.by || { role: "boss" };
  const rQ = f.r;
  const hasR = typeof rQ?.n === "number" && Number.isFinite(rQ.n) && rQ.n > 0;
  const rpx = hasR ? clamp(46 + rQ.n * 2.0, 52, 128) : 0;
  const cx = W / 2;
  const byY = 84;
  const arenaH = hasR ? Math.max(286, Math.ceil(byY + rpx + 62)) : 286;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  if (hasR) {
    svg += `<circle class="tm5-hazard tm5-force-radius" cx="${fmt(cx)}" cy="${fmt(byY)}" r="${fmt(rpx)}" fill="url(#${ctx.uid}-haz)" fill-opacity=".5" stroke="${COL.red}" stroke-width="2" stroke-dasharray="7 5"/>`;
    svg += vText(cx + rpx + 8, byY + 7, `${rQ.n} 尺`, { fs: FS, fill: "#FFE0E0", weight: 700, anchor: "start", halo: true, haloColor: "#1A0E14", cls: "tm5-force-radius-label" });
  }
  const byDims = actorGridDims(by, { role: by.role, r: 17 });
  svg += actorTokens(by, cx, byY, { uid: ctx.uid, r: 17, ...(by.role === "object" ? { interactive: true } : {}) });
  if (actorName(by)) svg += vText(cx, Math.max(26, byY - byDims.halfH - 12), actorName(by), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-by-name" });
  const targetRole = target.role === "marked" ? "marked" : target.role === "group" ? "group" : "player";
  const targetY = hasR ? byY + Math.max(58, Math.min(rpx * 0.72, 82)) : 170;
  const targetDims = actorGridDims(target, { role: targetRole, r: 11, maxCols: 3, gapX: 25, gapY: 24 });
  svg += actorTokens(target, cx, targetY, { uid: ctx.uid, role: targetRole, r: 11, maxCols: 3, gapX: 25, gapY: 24 });
  if (actorName(target)) {
    const nx = cx + targetDims.halfW + 14;
    const avail = Math.max(70, W - PAD - 6 - nx);
    const nameLines = wrapV(actorName(target), FS, avail);
    const base = targetY + 8 - ((nameLines.length - 1) * 26) / 2;
    nameLines.forEach((line, i) => {
      svg += vText(nx, base + i * 26, line, { fs: FS, fill: COL.ink2, weight: 600, anchor: "start", halo: true, cls: "tm5-actor-name tm5-target-name" });
    });
  }
  const startY = targetY + targetDims.halfH + 9;
  const endY = Math.min(arenaH - 18, hasR ? Math.max(byY + rpx + 34, startY + 22) : arenaH - 30);
  svg += arrowPath(`M ${fmt(cx)} ${fmt(startY)} L ${fmt(cx)} ${fmt(Math.max(startY + 14, endY))}`, "amber", ctx.uid, { width: 3.3, cls: "tm5-force-arrow tm5-arrow", extra: ' data-force-index="0" data-direction="outward"' });
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, Number.isFinite(rQ?.n) ? `向外推 · ${rQ.n} 尺` : "向外推", { anchor: "start", fill: COL.amber, stroke: "#6C5732", cls: "tm5-force-caption" });
  return { svg, h: y + 44, defs: true };
}

function renderForcedMove(f, ctx) {
  if ((f.to || "toCenter") === "outward") return renderForcedMoveOutward(f, ctx);
  const arenaH = 286;
  const cx = W / 2, cy = 144;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const target = f.target || { role: "group" };
  const by = f.by || { role: "boss" };
  const to = f.to || "toCenter";
  const targetRole = target.role === "marked" ? "marked" : target.role === "group" ? "group" : "player";
  let sx = cx, sy = 150;
  if (to === "toCaster" || to === "toCenter") { sx = PAD + 92; sy = 160; }
  else if (to === "toEdge") { sx = cx; sy = 160; }
  else if (to === "outward") { sx = cx; sy = 160; }
  else if (to === "inward") { sx = PAD + 100; sy = 160; }
  // by 图形：受力源/拉回点
  let bx = cx, byy = 116;
  if (to === "toCaster") { bx = cx; byy = 122; }
  else if (to === "toCenter") { bx = cx; byy = 122; }
  svg += actorTokens(by, bx, byy, { uid: ctx.uid, r: 17, ...(by.role === "object" ? { interactive: true } : {}) });
  if (actorName(by)) svg += vText(bx, byy - 34, actorName(by), { fs: FS, fill: COL.amber, weight: 700, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-by-name" });
  svg += actorTokens(target, sx, sy, { uid: ctx.uid, role: targetRole, r: 11, maxCols: 3, gapX: 25, gapY: 24 });
  if (actorName(target)) svg += vText(clamp(sx, PAD + 46, W - PAD - 46), Math.min(arenaH - 6, sy + 52), actorName(target), { fs: FS, fill: COL.ink2, weight: 600, anchor: "middle", halo: true, cls: "tm5-actor-name tm5-target-name" });
  const arrow = (d, idx) => arrowPath(d, "amber", ctx.uid, { width: 3.3, cls: "tm5-force-arrow tm5-arrow", extra: ` data-force-index="${idx}"` });
  if (to === "toCaster" || to === "toCenter") {
    svg += arrow(`M ${sx + 46} ${sy - 6} Q ${(sx + bx) / 2} ${sy - 44} ${bx - 28} ${byy + 22}`, 0);
  } else if (to === "toEdge") {
    svg += arrow(`M ${sx + 34} ${sy - 12} Q ${cx + 88} ${sy - 58} ${W - PAD - 28} ${sy - 56}`, 0);
    svg += arrow(`M ${sx + 34} ${sy + 12} Q ${cx + 88} ${sy + 54} ${W - PAD - 28} ${Math.min(arenaH - 20, sy + 66)}`, 1);
  } else if (to === "outward") {
    svg += arrow(`M ${sx + 28} ${sy - 12} L ${W - PAD - 32} ${sy - 76}`, 0);
    svg += arrow(`M ${sx + 28} ${sy + 12} L ${W - PAD - 32} ${Math.min(arenaH - 24, sy + 76)}`, 1);
    svg += arrow(`M ${sx - 28} ${sy - 12} L ${PAD + 32} ${sy - 76}`, 2);
    svg += arrow(`M ${sx - 28} ${sy + 12} L ${PAD + 32} ${Math.min(arenaH - 24, sy + 76)}`, 3);
  } else if (to === "inward") {
    svg += arrow(`M ${PAD + 28} ${sy - 64} Q ${cx - 70} ${sy - 50} ${bx - 36} ${byy + 10}`, 0);
    svg += arrow(`M ${W - PAD - 28} ${sy - 64} Q ${cx + 70} ${sy - 50} ${bx + 36} ${byy + 10}`, 1);
    svg += arrow(`M ${PAD + 28} ${Math.min(arenaH - 22, sy + 64)} Q ${cx - 70} ${sy + 52} ${bx - 34} ${byy + 26}`, 2);
    svg += arrow(`M ${W - PAD - 28} ${Math.min(arenaH - 22, sy + 64)} Q ${cx + 70} ${sy + 52} ${bx + 34} ${byy + 26}`, 3);
  }
  let y = arenaH + 4;
  const label = { toCaster: "拉向施法者", toCenter: "拉向中心", toEdge: "推向场边", outward: "向外推", inward: "向中心吸" }[to] || "受力位移";
  svg += numLabel(PAD + 4, y + 22, Number.isInteger(f.r?.n) ? `${label} · ${f.r.n} 尺` : label, { anchor: "start", fill: COL.amber, stroke: "#6C5732", cls: "tm5-force-caption" });
  return { svg, h: y + 44, defs: true };
}

function renderTether(f, ctx) {
  const n = Number.isInteger(f.pairs?.n) ? f.pairs.n : 1;
  const rowH = 86;
  const arenaH = 36 + n * rowH;
  const cx = W / 2;
  let svg = arena(PAD, 0, INNER, arenaH, ctx.uid);
  const leftX = 150, rightX = 330;
  for (let i = 0; i < n; i += 1) {
    const cy = 62 + i * rowH;
    // 每对恰有两个玩家 token：2×pairs 人。
    svg += actorToken("player", leftX, cy, { r: 12.5 });
    svg += actorToken("player", rightX, cy, { r: 12.5 });
    // 成对连线
    svg += linePath(leftX + 16, cy, rightX - 16, cy, COL.violet, { width: 2.2, dash: "7 5", opacity: 0.86, cls: "tm5-tether-link" });
    svg += `<path class="tm5-tether-link-mark" d="M ${cx - 9} ${cy - 9} L ${cx + 9} ${cy + 9} M ${cx + 9} ${cy - 9} L ${cx - 9} ${cy + 9}" stroke="${COL.violet}" stroke-width="2.2" stroke-linecap="round"/>`;
    // 向外拉断箭头
    svg += arrowPath(`M ${leftX - 18} ${cy} H ${leftX - 58}`, "blue", ctx.uid, { width: 3.2, cls: "tm5-tether-arrow tm5-arrow", extra: ` data-pair-index="${i}"` });
    svg += arrowPath(`M ${rightX + 18} ${cy} H ${rightX + 58}`, "blue", ctx.uid, { width: 3.2, cls: "tm5-tether-arrow tm5-arrow", extra: ` data-pair-index="${i}"` });
    svg += vText(cx, cy - 20, qText(f.minApart), { fs: FS, fill: "#E6D8FF", weight: 700, anchor: "middle", halo: true, cls: "tm5-tether-distance" });
    // 对号
    svg += `<circle cx="${PAD + 20}" cy="${fmt(cy)}" r="14" fill="#161B33" stroke="${COL.violet}" stroke-width="1.2"/>`;
    svg += vText(PAD + 20, cy + 7, String(i + 1), { fs: FS, fill: COL.ink2, weight: 700, anchor: "middle", cls: "tm5-pair-no" });
  }
  let y = arenaH + 4;
  svg += numLabel(PAD + 4, y + 22, `${n} 对 · ${n * 2} 人`, { anchor: "start", fill: "#E6D8FF", stroke: "#5C4A8A", cls: "tm5-tether-caption" });
  svg += vText(W - PAD - 4, y + 22, "向两侧拉开", { fs: FS, fill: COL.blue, weight: 600, anchor: "end", cls: "tm5-tether-action" });
  return { svg, h: y + 44, defs: true };
}

const VISUAL_RENDERERS = {
  textBrief: renderTextBrief,
  orderedSteps: renderOrderedSteps,
  recognitionTable: renderRecognitionTable,
  relationshipMap: renderRelationshipMap,
  stateStack: renderStateStack,
  tankSwap: renderTankSwap,
  formation: renderFormation,
  spreadOut: renderSpreadOut,
  frontCone: renderFrontCone,
  lineCleave: renderLineCleave,
  groundCircle: renderGroundCircle,
  expandingZone: renderExpandingZone,
  stackGather: renderStackGather,
  soakZone: renderSoakZone,
  markedSpread: renderMarkedSpread,
  radialVolley: renderRadialVolley,
  fullFieldAoe: renderFullFieldAoe,
  pillarsHazard: renderPillarsHazard,
  pillarsSafe: renderPillarsSafe,
  fallingMarks: renderFallingMarks,
  persistentPools: renderPersistentPools,
  movePath: renderMovePath,
  movingHazard: renderMovingHazard,
  chaseKite: renderChaseKite,
  addsFocus: renderAddsFocus,
  rotateAround: renderRotateAround,
  swapPositions: renderSwapPositions,
  interruptCast: renderInterruptCast,
  objectInteraction: renderObjectInteraction,
  forcedMove: renderForcedMove,
  tether: renderTether,
};

/* ────────────────────────────── v5 public render ────────────────────────────── */

/** groundCircle 的 marked origin 未给有效正整数 n：数量语义不确定，必须以诚实提示卡呈现。 */
export function isGroundCircleCountUnmarked(diagram) {
  const v = diagram && diagram.visual;
  if (!v || v.schema !== VISUAL_SCHEMA || v.model !== "groundCircle") return false;
  const origin = v.facts && v.facts.origin;
  if (!origin || origin.role !== "marked") return false;
  const n = origin.n && origin.n.n;
  return !(Number.isInteger(n) && n > 0);
}

export function isVisualV5(diagram) {
  return Boolean(diagram && diagram.visual && diagram.visual.schema === VISUAL_SCHEMA);
}

export function visualDescription(diagram) {
  const v = diagram?.visual || {};
  const model = v.model;
  const label = VISUAL_MODEL_LABEL[model] || "机制示意";
  const title = sText(diagram?.title) || sText(v.facts?.keyPoint) || label;
  const labels = (Array.isArray(diagram?.labels) ? diagram.labels : []).map((x) => sText(x)).filter(Boolean);
  const notes = Array.isArray(diagram?.notes) ? diagram.notes.map((x) => String(x ?? "")).join("") : sText(diagram?.notes);
  const honestCircle = isGroundCircleCountUnmarked(diagram);
  const textOnly = model === "textBrief" || model === "orderedSteps" || model === "recognitionTable" || honestCircle;
  const parts = [];
  parts.push(textOnly ? `机制提示卡。` : `机制示意图（${label}）。`);
  parts.push(`${title}。`);
  if (labels.length) parts.push(`按编号：${labels.map((l, i) => `${i + 1}、${l}`).join("；")}。`);
  else parts.push("本图未提供编号标签。");
  if (notes) parts.push(`${notes}${/[。！？.!?]$/.test(notes) ? "" : "。"}`);
  if (honestCircle) parts.push("圆/人数未标：按说明区分点名一人或每人脚下出圈。");
  parts.push(textOnly ? "本条不绘制空间示意。" : "按结构化视觉事实绘制，非等比示意；图元数量与角色来自 visual facts。");
  return parts.join("");
}

export function renderVisualV5(diagram) {
  // 浏览器验收用的轻量计数：证明每张 v5 都是经 renderDiagram→renderVisualV5 真渲染出来，而不是静态写死。
  if (typeof globalThis !== "undefined") globalThis.__TM5_RENDER_CALLS__ = (globalThis.__TM5_RENDER_CALLS__ || 0) + 1;
  const visual = diagram?.visual || {};
  const model = MODEL_SET.has(visual.model) ? visual.model : "textBrief";
  const facts = isPlainObject(visual.facts) ? visual.facts : {};
  const uid = `tm5-${++uidSeq.v}`;
  const label = VISUAL_MODEL_LABEL[model] || "机制示意";
  const honestCircle = isGroundCircleCountUnmarked(diagram);
  const title = sText(diagram?.title) || sText(facts.keyPoint) || label;
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const desc = visualDescription(diagram);
  const header = v5Header(model, title);
  const renderer = honestCircle ? renderGroundCircleHonestCard : (VISUAL_RENDERERS[model] || renderTextBrief);
  const body = renderer(facts, { uid }) || { svg: "", h: 80, defs: false };
  const bodyY = header.h + 18;
  const footerTop = bodyY + body.h + 14;
  // v5Footer 的 y 是相对 footer 组内坐标（组由 footerTop 平移），因此这里从 0 起算。
  const footer = v5Footer(diagram?.labels, diagram?.notes, 0, { squareBadges: honestCircle });
  const H = Math.round(footerTop + footer.h + 12);
  const defsBlock = body.defs === false ? "" : v5Defs(uid);
  const titleText = `${title}（${label}）`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="${titleId} ${descId}" font-family='${FONT}' data-diagram-version="${V5_SPEC_VERSION}" data-visual-schema="${VISUAL_SCHEMA}" data-visual-model="${model}" data-visual-model-label="${esc(label)}"${honestCircle ? ' data-visual-honest="groundCircle-unmarked"' : ""} class="diagram-svg diagram-svg--v5 diagram-svg--${model} tm5-svg tm5-${model}">
  <title id="${titleId}">${esc(titleText)}</title>
  <desc id="${descId}">${esc(desc)}</desc>
  ${defsBlock}
  <rect width="${W}" height="${H}" rx="20" fill="${COL.sheet}"/>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="19.25" fill="none" stroke="#23405F" stroke-width="1.5"/>
  ${header.svg}
  <g class="tm5-body tm5-body--${model}${honestCircle ? " tm5-body--honest" : ""}" data-model="${model}" transform="translate(0 ${nn(bodyY)})">${body.svg}</g>
  <g class="tm5-footer" transform="translate(0 ${nn(footerTop)})">${footer.svg}</g>
</svg>`;
}

export { uidSeq as _visualUid };
