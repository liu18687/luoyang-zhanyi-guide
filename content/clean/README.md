# 洛阳之战 · 干净编辑稿（content/clean）

本目录是玩家向攻略站（`site/`）的正文数据源：先有五位首领的分稿，再合并成 `luoyang.json`。玩家可见正文只写已经确定的游戏攻略，不承载底稿、证据、冲突或数据库字段。

## 文件与合并顺序

| 顺序 | 首领 | `id` | 分稿 |
| --- | --- | --- | --- |
| 1 | 突利和顺 | `tuli_heshun` | `bosses/tuli-heshun.json` |
| 2 | 田承嗣 | `tian_chengsi` | `bosses/tian-chengsi.json` |
| 3 | 伊曼·寂夜 / 伊曼·逐焰 | `yiman_jieye_zhuyan` | `bosses/iman.json` |
| 4 | 阿史那承庆 | `ashina_chengqing` | `bosses/ashina-chengqing.json` |
| 5 | 史朝义 | `shi_chaoyi` | `bosses/shi-chaoyi.json` |

- 分稿包装：`{ "schema": "luoyang.readable-guide/v1", "boss": { ... } }`。
- 合并稿：`{ "schema": "luoyang.clean-guide/v1", "dungeon": { "name": "洛阳之战" }, "bosses": [按上表顺序的五位 boss] }`。
- 配图清单：`content/media/figures.json`（根节点 `figures` 数组，每张图至少有 `id`、`bossId`、`path`、`bytes`、`sha256`；`path` 相对 `content/media/`）。
- **只改分稿，不只手改合并稿**；分稿改动必须按上面的顺序重新合并，才会进入站点和校验。

## 数据结构（玩家可见字段）

```jsonc
{
  "id": "tuli_heshun",
  "name": "突利和顺",
  "aliases": ["突利和顺"],
  "oneLiner": "一句定位",
  "intro": "面向新玩家的简短概述",
  "difficultyNotes": ["10人普通：…", "25人普通：…", "25人英雄：…"],
  "difficulties": {
    "10n": {
      "overview": "这一档怎么打",
      "checklist": ["开打前确认的事"],
      "announcement": ["一句一行极简公告"],
      "phases": [
        {
          "title": "阶段名",
          "intro": "阶段导语",
          "mechanics": [
            {
              "name": "技能名",
              "oneLiner": "一句话结论",
              "howto": ["第一步", "第二步"],
              "watch": "注意事项（可选）",
              "thresholds": ["关键数字（可选）"],
              "figures": ["org-01"]
            }
          ]
        }
      ]
    },
    "25n": {},
    "25h": {}
  }
}
```

必填与可选：

- 首领：`id`、`name`、`oneLiner`、`intro`、`aliases`、`difficultyNotes`、`difficulties`。
- 每档：`overview`（非空字符串）、`checklist`（至少 1 条非空字符串）、`announcement`（字符串数组，条数见下）、`phases`（至少 1 个阶段）。
- 每阶段：`title`、`intro`（非空字符串）、`mechanics`（至少 1 个机制）。
- 每机制：`name`、`oneLiner`（非空字符串）、`howto`（至少 1 步的非空字符串数组）；`watch`、`thresholds`、`figures` 可选。
- 三档键固定为 `10n`（10人普通）、`25n`（25人普通）、`25h`（25人英雄）。
- 校验脚本兼容只含 `{"bosses":[...]}` 的顶层对象；若提供 `schema`，必须为 `luoyang.clean-guide/v1`；若提供 `dungeon`，必须带 `name: "洛阳之战"`。

## 编辑规范（也是玩家可读性门禁）

1. **先结论和动作，再原因。** 以开荒团长、新玩家能照着喊和做的口吻写：短句、可执行、按战斗阶段和技能组织；保留人数、层数、时限等真正有用的阈值。玩家可见正文不写来源、证据、置信度、冲突、版本争议、数据库字段或内部研发用语。
2. **不确定的内容直接不写。** 玩家可见字符串中禁用：`不确定`、`待核实`、`待确认`、`未知`、`冲突`、`证据`、`置信`、`原文未给`、`原文`、`版本`、`社区`、`研报`、`详情见`、`也许`、`或许`、`暂未`、`未证`、`？`、`?`、`signed`、`evidence`、`heuristic`、`TODO`；同一类底稿/数据库话术也禁用：`数据库`、`待补`、`待补全`、`存疑`、`待查`、`暂无`、`口径`、`取证`、`多解法对照`、`来源与说明`、`内部ID`、`英文码`、`百分比原文`、`版本争议`。
3. **`可能` 只保留已确认的自然语义。** 仅允许 `可能连吃` 和 `可能把杀机带进人群` 两类语境；其它 `可能` 一律判失败。当前命中 3 处、全部在白名单（路径与全文见下方验证记录）。
4. **禁止原始伤害百分比串、内部技能 ID、ASCII 粗口。** 如 `万(`、`%|`、`数字%` 表格串，`c45485` / `s45682` / `n137976` / `34095` 这类 ID，以及英文/拼音粗口。`60%`、`25%` 等阈值可以保留，但必须真的是触发线或效果比例；脚本会把所有 `数字%` 命中列出供人工复核。
5. **公告就是能一键复制的一句提醒。** 默认下限：`10n` 至少 4 条，`25n` / `25h` 至少 6 条（均可用参数调整）；每条必须非空、单行、长度按 Unicode 码点不超过 32 字符（当前最长 29）。每条只讲一件事：不允许分号（`；` / `;`）堆叠多句；`。` 只允许作为唯一句末标点，不得在句中或用多个句号串句。尽量控制在 30 个汉字以内，按战斗顺序排列。
6. **配图必须来自清单并真正服务理解。** `figures` 里只能写 `figures.json` 已有的 `id`，且该图的 `bossId` 必须匹配当前首领；全三档合计每位首领至少 3 个不同的有效配图 `id`。站位、时间轴、路线、流程类图可就地挂在对应机制上；来源与版权只在页脚或文档中低调注明，不写进玩家正文。不要编配图 id 或图源。
7. **玩家可见文本扫描的边界。** 禁用词、`可能`、原始伤害串、内部 ID、粗口、百分比只扫描玩家可见字符串；`schema`、`id`、`figures`（配图引用 id）、`bossId`、`figureId` 及以下划线开头的内部键不参与文本扫描。配图 id 另走配图清单校验。

## 重新合并

在仓库的 `luoyang-optimal/` 目录运行（零依赖，只读取分稿、写回 `content/clean/luoyang.json`）。改完任一分稿后执行一次：

```bash
cd luoyang-optimal
node --input-type=module <<'EOF'
import { readFileSync, writeFileSync } from "node:fs";

const SOURCES = [
  ["tuli-heshun", "tuli_heshun"],
  ["tian-chengsi", "tian_chengsi"],
  ["iman", "yiman_jieye_zhuyan"],
  ["ashina-chengqing", "ashina_chengqing"],
  ["shi-chaoyi", "shi_chaoyi"],
];

const bosses = SOURCES.map(([file, id]) => {
  const doc = JSON.parse(readFileSync(`content/clean/bosses/${file}.json`, "utf8"));
  if (doc.schema !== "luoyang.readable-guide/v1") throw new Error(`${file}: schema 不符`);
  if (!doc.boss || doc.boss.id !== id) throw new Error(`${file}: 首领 id 应为 ${id}`);
  return doc.boss;
});

const merged = {
  schema: "luoyang.clean-guide/v1",
  dungeon: { name: "洛阳之战" },
  bosses,
};

writeFileSync("content/clean/luoyang.json", `${JSON.stringify(merged, null, 2)}\n`);
console.log(`已合并 ${bosses.length} 位首领`);
EOF
```

本次验证时，5 份分稿的 `boss` 对象按上表顺序合并后与现有 `luoyang.json` 的 `bosses` 逐对象一致，且 `JSON.stringify(merged, null, 2) + "\n"` 与现有文件逐字节一致。

## 校验

```bash
cd luoyang-optimal
node scripts/validate-clean-guide.mjs

# 查看 53 处数字百分比与 3 处“可能”的逐条命中
node scripts/validate-clean-guide.mjs --verbose

# 机器可读报告
node scripts/validate-clean-guide.mjs --json
```

脚本：`scripts/validate-clean-guide.mjs`。零第三方依赖，Node ≥ 18，只读，不写任何文件。退出码：`0` 全部通过、`1` 有硬性失败并逐字段列出、`2` 参数错误。

可选参数：

| 参数 | 默认 | 说明 |
| --- | --- | --- |
| `--data <path>` | `content/clean/luoyang.json` | 合并稿路径（可指向自测副本；兼容 `{bosses}` 顶层） |
| `--figures <path>` | `content/media/figures.json` | 配图清单路径 |
| `--media-dir <path>` | `content/media` | 配图文件根目录 |
| `--min-announcement <n>` | `6` | `25n` / `25h` 每档最少公告数 |
| `--min-announcement-10n <n>` | `4` | `10n` 每档最少公告数 |
| `--max-announcement-chars <n>` | `32` | 单条公告字符上限 |
| `--json` | 关 | 只输出 JSON 报告 |
| `--verbose` | 关 | 列出百分比与“可能”的全部命中 |

门禁覆盖：

1. 解析合并稿；检查 5 位首领、顺序与每位 `id`；兼容 `{bosses}` 顶层。
2. 每位首领的 `10n` / `25n` / `25h` 都存在；`overview`、`checklist`、`announcement`、`phases` 结构完整；至少 1 个阶段、每阶段至少 1 个机制；机制 `name` / `oneLiner` / `howto` 非空。
3. 公告条数下限（可配置）、非空、单行、≤32 字符、无分号/句号堆叠。
4. 玩家可见文本的禁用词与 `可能` 语境白名单扫描（排除 `schema` / `id` / `figures` 等内部键）。
5. 原始伤害百分比串、内部技能 ID、ASCII 粗口；`数字%` 只有在阈值/效果语境才放行，并列出全部命中供人工复核。
6. `figures` 引用的 `id` 必须在 `figures.json` 存在且 `bossId` 匹配；每位首领至少 3 个不同配图 `id`。清单内每张图的 `bytes` 与 `sha256` 必填；同时检查配图文件存在、非空、`bytes` 与 `sha256` 一致。
7. 输出每首领每档的公告数、公告平均字数、阶段数、机制数、引用图次数/去重数，以及玩家可见文本总字符和全局公告平均字数统计。

## 最新验证记录（2026-12-22 N-02 终稿，Asia/Shanghai）

运行环境：Node `v22.22.0`，工作目录 `luoyang-optimal/`。依据终审 N-02，只修正田承嗣 25H 的承剑者指代（`checklist[0]` 与 `announcement[12]`），按「重新合并」一节重建合并稿后，对终稿实际运行：

```bash
node scripts/validate-clean-guide.mjs
node site/tests/static-check.mjs
```

**结果：两个门禁均 exit 0**（`validate-clean-guide` 0 项错误；`static-check` 通过 71/71）。

- 当前终稿 `content/clean/luoyang.json`：**198934 字节**，SHA-256 `426dd864fe9751dd7930a29e028fd9d7a7d6c040efb23c4bc2b9540d45fc060f`（运行前后一致）。
- `content/clean/bosses/tian-chengsi.json`：30946 字节，SHA-256 `f27ad90e9e017f1fedc5bd1b9a7d8b32ba7f1b51985737128f8922e8e95c2de3`。其余四份分稿与 `content/media/figures.json` 本轮未改。
- 5 份分稿的 `boss` 按上表顺序合并后与 `luoyang.json` 的 `bosses[]` **逐对象一致**；`JSON.stringify(merged, null, 2) + "\n"` 与现有合并稿**逐字节一致**。
- 玩家可见文本扫描（合并稿与 5 份分稿）：旧指代三组关键词均 0 命中；`承过第一把剑的人`、`第一把的承剑者`、`第一把剑的承剑者` 在合并稿与对应分稿中各 1 处。
- 字符统计：玩家可见文本 1977 条 / 42011 字；公告 186 条 / 3278 字 / 平均 17.6 字（最短 10，最长 29）；数字百分比 53 处、“可能”白名单 3/3；禁用词 0、原始伤害串 0、内部 ID 0、ASCII 粗口 0。
- 配图：清单 35 张校验通过；正文引用 29 次、去重 20 个；每首领去重配图 3/3/4/4/6，均 ≥3。

```text
$ node scripts/validate-clean-guide.mjs
校验通过（0 项错误）。
  ✓ [结构与覆盖] 5 位首领按顺序；15/15 难度档完整；共 44 个阶段、159 个机制。
  ✓ [公告] 186 条均为非空单行短句，≤32 字符（最长 29），无分号/句号堆叠。
  ✓ [玩家可见文本] 禁用词 0；未授权“可能” 0（白名单 3/3）；原始伤害串 0；内部 ID 0；ASCII 粗口 0。
  ✓ [数字百分比] 53 处均位于阈值/效果语境，已逐条列出供人工复核。
  ✓ [配图] 清单 35 张文件/大小/SHA-256 校验通过；引用 29 次、去重 20 个；每首领去重配图 3/3/4/4/6（均≥3）。
EXIT=0

$ node site/tests/static-check.mjs
洛阳之战攻略站静态校验：通过 71/71｜首领 5｜配图 35｜整场公告 10n:40 / 25n:64 / 25h:82
EXIT=0
```

字段前后、底稿依据与逐项证据见 `docs/verification/readable-final-fix-report.md` §9。

## 上一轮历史验证记录（2026-12-22 20:07，Asia/Shanghai；sha/大小为当时快照，非当前终稿）

运行环境：Node `v22.22.0`，工作目录 `luoyang-optimal/`。在内容岗修复公告并重建合并稿后，对终稿实际运行：

```bash
node scripts/validate-clean-guide.mjs
```

**结果：exit 0，0 项错误，校验通过。** 本轮只更新 `scripts/validate-clean-guide.mjs` 与本文档；没有改动编辑正文、`content/clean/luoyang.json` 或 `site/`。字段路径中的数组下标从 0 开始。

- 被校验的 `content/clean/luoyang.json`：198490 字节，SHA-256 `959eeaf03d6a81bfbab854f222b22310994b2bf3156d107685da39875ee3222d`（运行前后一致）。
- 校验脚本 `scripts/validate-clean-guide.mjs` 的 SHA-256：`62bfd9ec736b38414cad137a2dac78f8fecc7167f452a055579904ee53344c47`。
- 5 份分稿的 `boss` 按上表顺序合并后与合并稿逐对象一致；按“重新合并”一节的代码序列化为 `JSON.stringify(merged, null, 2) + "\n"` 后，与现有 `luoyang.json` 逐字节一致（同为 198490 字节、同一 SHA-256）。

### 实际 stdout

```text
洛阳之战 · 干净编辑稿玩家可读性门禁
数据：content/clean/luoyang.json
配图清单：content/media/figures.json（35 张）
schema：luoyang.clean-guide/v1

【每首领每档统计】
1. 突利和顺（tuli_heshun）｜ 去重配图 3 个：ext-111110-01、org-01、ext-111268-01
   10人普通 10n：公告 7 条（平均 17.3 字）｜ 阶段 1 ｜ 机制 4 ｜ 引用图 0 次（去重 0 个）
   25人普通 25n：公告 10 条（平均 18.1 字）｜ 阶段 2 ｜ 机制 7 ｜ 引用图 2 次（去重 2 个）
   25人英雄 25h：公告 12 条（平均 20.3 字）｜ 阶段 3 ｜ 机制 9 ｜ 引用图 1 次（去重 1 个）
2. 田承嗣（tian_chengsi）｜ 去重配图 3 个：ext-111110-03、org-02、ext-111268-02
   10人普通 10n：公告 9 条（平均 16.7 字）｜ 阶段 2 ｜ 机制 6 ｜ 引用图 0 次（去重 0 个）
   25人普通 25n：公告 12 条（平均 16.1 字）｜ 阶段 3 ｜ 机制 9 ｜ 引用图 2 次（去重 2 个）
   25人英雄 25h：公告 15 条（平均 16.3 字）｜ 阶段 3 ｜ 机制 11 ｜ 引用图 1 次（去重 1 个）
3. 伊曼·寂夜 / 伊曼·逐焰（yiman_jieye_zhuyan）｜ 去重配图 4 个：org-03、org-04、ext-111110-04、ext-111110-05
   10人普通 10n：公告 8 条（平均 12.9 字）｜ 阶段 4 ｜ 机制 9 ｜ 引用图 2 次（去重 2 个）
   25人普通 25n：公告 10 条（平均 12.4 字）｜ 阶段 4 ｜ 机制 12 ｜ 引用图 3 次（去重 3 个）
   25人英雄 25h：公告 13 条（平均 12.5 字）｜ 阶段 4 ｜ 机制 13 ｜ 引用图 4 次（去重 4 个）
4. 阿史那承庆（ashina_chengqing）｜ 去重配图 4 个：org-05、ext-111110-07、ext-111110-06、org-06
   10人普通 10n：公告 9 条（平均 18.3 字）｜ 阶段 3 ｜ 机制 4 ｜ 引用图 0 次（去重 0 个）
   25人普通 25n：公告 16 条（平均 18.0 字）｜ 阶段 3 ｜ 机制 11 ｜ 引用图 3 次（去重 3 个）
   25人英雄 25h：公告 19 条（平均 18.7 字）｜ 阶段 6 ｜ 机制 18 ｜ 引用图 2 次（去重 2 个）
5. 史朝义（shi_chaoyi）｜ 去重配图 6 个：org-10、org-07、ext-111110-08、org-08、org-09、ext-111268-05
   10人普通 10n：公告 7 条（平均 18.3 字）｜ 阶段 1 ｜ 机制 4 ｜ 引用图 0 次（去重 0 个）
   25人普通 25n：公告 16 条（平均 20.8 字）｜ 阶段 2 ｜ 机制 16 ｜ 引用图 5 次（去重 5 个）
   25人英雄 25h：公告 23 条（平均 20.4 字）｜ 阶段 3 ｜ 机制 26 ｜ 引用图 4 次（去重 4 个）

字符统计：玩家可见文本 1977 条 / 总字符 41857 字（含标点，Unicode 码点计）；公告 186 条 / 合计 3262 字 / 平均 17.5 字（最短 10，最长 27）。
文本扫描：“可能” 3 处（语境白名单 3/3 通过）；禁用词 0、原始伤害串 0、内部 ID 0、ASCII 粗口 0；数字% 53 处（阈值/效果语境 53，供人工复核）。

校验通过（0 项错误）。
  ✓ [结构与覆盖] 5 位首领按顺序；15/15 难度档完整；共 44 个阶段、159 个机制。
  ✓ [公告] 186 条均为非空单行短句，≤32 字符（最长 27），无分号/句号堆叠。
  ✓ [玩家可见文本] 禁用词 0；未授权“可能” 0（白名单 3/3）；原始伤害串 0；内部 ID 0；ASCII 粗口 0。
  ✓ [数字百分比] 53 处均位于阈值/效果语境，已逐条列出供人工复核（加 --verbose 查看）。
  ✓ [配图] 清单 35 张文件/大小/SHA-256 校验通过；引用 29 次、去重 20 个；每首领去重配图 3/3/4/4/6（均≥3）。
```

### 每首领每档统计

公告字数与总字符均按 Unicode 码点计，含标点与字符串内部空格。

| 首领 | 难度 | 公告条数 | 公告平均字数 | 阶段数 | 机制数 | 引用配图次数 | 去重配图数 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 突利和顺 | 10人普通 `10n` | 7 | 17.3 | 1 | 4 | 0 | 0 |
| 1 突利和顺 | 25人普通 `25n` | 10 | 18.1 | 2 | 7 | 2 | 2 |
| 1 突利和顺 | 25人英雄 `25h` | 12 | 20.3 | 3 | 9 | 1 | 1 |
| 2 田承嗣 | 10人普通 `10n` | 9 | 16.7 | 2 | 6 | 0 | 0 |
| 2 田承嗣 | 25人普通 `25n` | 12 | 16.1 | 3 | 9 | 2 | 2 |
| 2 田承嗣 | 25人英雄 `25h` | 15 | 16.3 | 3 | 11 | 1 | 1 |
| 3 伊曼·寂夜 / 伊曼·逐焰 | 10人普通 `10n` | 8 | 12.9 | 4 | 9 | 2 | 2 |
| 3 伊曼·寂夜 / 伊曼·逐焰 | 25人普通 `25n` | 10 | 12.4 | 4 | 12 | 3 | 3 |
| 3 伊曼·寂夜 / 伊曼·逐焰 | 25人英雄 `25h` | 13 | 12.5 | 4 | 13 | 4 | 4 |
| 4 阿史那承庆 | 10人普通 `10n` | 9 | 18.3 | 3 | 4 | 0 | 0 |
| 4 阿史那承庆 | 25人普通 `25n` | 16 | 18.0 | 3 | 11 | 3 | 3 |
| 4 阿史那承庆 | 25人英雄 `25h` | 19 | 18.7 | 6 | 18 | 2 | 2 |
| 5 史朝义 | 10人普通 `10n` | 7 | 18.3 | 1 | 4 | 0 | 0 |
| 5 史朝义 | 25人普通 `25n` | 16 | 20.8 | 2 | 16 | 5 | 5 |
| 5 史朝义 | 25人英雄 `25h` | 23 | 20.4 | 3 | 26 | 4 | 4 |
| **合计** | **15 档** | **186** | **17.5** | **44** | **159** | **29** | **20** |

逐档公告数：`10n` 40 条、`25n` 64 条、`25h` 82 条。每首领三档合计的去重有效配图数为 3 / 3 / 4 / 4 / 6，均达到至少 3 个。玩家可见文本共 1977 条字符串、41857 字符；公告共 186 条、3262 字，平均 17.5 字，最短 10 字、最长 27 字（上限 32）。

### 逐项核对

| 门禁 | 最终结果 |
| --- | --- |
| 结构与覆盖 | 通过。5 位首领顺序与 `id` 正确；15/15 难度档齐全；各档 `overview`、`checklist`、`announcement`、`phases` 结构完整，各阶段 `title` / `intro` 非空且至少 1 个机制，机制 `name` / `oneLiner` / `howto` 非空。合计 44 个阶段、159 个机制。 |
| 公告 | 通过。186 条全部非空、单行、≤32 字符（最长 27），没有分号串句或句号堆叠。数量下限：`10n` 至少 4 条、`25n` / `25h` 至少 6 条，可用参数调整；当前各档 40 / 64 / 82 条。 |
| 禁用词 | 通过。禁用词与扩展数据库话术命中 0。`可能` 命中 3 处，3/3 通过已确认的自然语义白名单（明细见下）。 |
| 原始伤害串 / 内部 ID / 粗口 | 通过。原始伤害百分比串 0、内部技能 ID 0、ASCII 粗口 0。 |
| 数字百分比 | 通过语境关键词检查，并已人工逐条复核 53 处：都是转阶段血线、每层受伤提高、回血、减伤、减速等阈值或效果比例，不是原始伤害表。分布：60% 11 处、15% 13 处、70% 7 处、5% 2 处、90% 3 处、20% 4 处、80% 5 处、30% 8 处。`--verbose` 可查看全部字段与原文。 |
| 配图 | 通过。`figures.json` 35/35 张：`bytes` / `sha256` 必填字段齐全，文件存在且非空，大小与哈希匹配。正文引用配图 29 次、去重 20 个；全部引用 `id` 存在于清单且 `bossId` 匹配当前首领；每首领三档合计去重配图 3 / 3 / 4 / 4 / 6，均 ≥3。 |

禁用词只扫描玩家可见字符串，排除了 `schema`、`id`、`bossId`、`figureId`、`figures` 及下划线开头的内部键。对“可能”的 3 处白名单命中逐条列明：

- `.bosses[4].difficulties.10n.checklist[4]`：把减伤和抬血排好：啸天和戾月崩斩都可能连吃，别省技能。
- `.bosses[4].difficulties.25n.phases[0].mechanics[5].watch`：只要有一个人站圈外，就可能把杀机带进人群。
- `.bosses[4].difficulties.25h.phases[0].mechanics[5].watch`：只要有一个人站圈外，就可能把杀机带进人群。

对脚本禁用词表之外的话术做了人工抽查，玩家可见文本未见其他非游戏化不确定或数据库术语；数字百分比已全部结合上下文复核。另做一次性只读图片检查（不是 Node 门禁的依赖）：用 Pillow 对 35 张图逐张 `verify()` / `load()` 全部可解码，宽高与 `figures.json` 中的 `width` / `height` 一致，合计 569 帧（含 GIF 多帧）。

### 输入文件哈希（校验前后一致）

| 输入 | SHA-256 |
| --- | --- |
| `content/clean/luoyang.json` | `959eeaf03d6a81bfbab854f222b22310994b2bf3156d107685da39875ee3222d` |
| `content/clean/bosses/tuli-heshun.json` | `40edd0f96dffb389796f783d5ea8c8de61d7064a7a691f0162a59f5a70375e10` |
| `content/clean/bosses/tian-chengsi.json` | `e1a8f973cdf0f7949ad0bac80d4d709dee4169033d6272458e119228eb76a4b1` |
| `content/clean/bosses/iman.json` | `3bd52dd1c539970eeedc051d116901f3b175b25ef432d5d7b57080dc2323b9c2` |
| `content/clean/bosses/ashina-chengqing.json` | `2f49c236cb6d53fa9363e0d30deff5192a97da5dccf1d6e41ea960860565733a` |
| `content/clean/bosses/shi-chaoyi.json` | `04d1bd97a78813edda42a19e2d7727ea0bd95ef932674281652593e994ae6fac` |
| `content/media/figures.json` | `fa3c8b591cd02225cc8393cc01b10461c6e3bcecb32e00d2715304fa72419523` |

### 门禁回归自测（只写 `/tmp` 临时副本）

用临时副本做过 32 项回归，**32/32 符合预期**：正常基线 2 项（原稿；仅保留 `{ "bosses": [...] }` 顶层）均 exit 0，其余 30 项注入违规时均 exit 1，并在 stdout 的 `errors[].field` 与普通输出中给出具体字段。覆盖：

- 缺档（缺 `25h`）、某阶段没有机制、`overview` 为空、机制 `oneLiner` 为空；
- `10n` 公告只剩 3 条、`25n` 只剩 5 条、`--min-announcement 30` 可配置下限；
- 公告超过 32 字、分号串句、句号堆叠、含换行；
- 禁用词（`原文未给`、`也许`）、白名单外的 `可能`、内部技能 ID（`c45485`、`34095`）、ASCII 粗口、原始串 `万(` 与 `%|`、没有阈值/效果语境的 `数字%`；
- 不存在的配图 id、`bossId` 不匹配、某首领去重配图不足 3 个；
- 首领顺序错、`schema` 错、`dungeon.name` 错、首领数少于 5；
- 配图清单缺 `sha256` 字段、某图 SHA-256 不匹配、某图文件缺失。

自测副本已清理，没有写回任何仓库数据。
