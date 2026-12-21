# Omni UI Kit · 企业级高密度抗污染前端组件与设计系统套件 (`omni-ui-kit`)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

一套面向 **React 19 + Semi Design** 企业级中后台（CRM / ERP / SCM / 数据看板）的**可跨项目直接移植的独立前端组件库与 Agent Skills 套件**。本套件将高密度中后台实践沉淀为「四层 CSS 防污染装甲 + 框内前置标签一体化表单 + 五大高密度选择器 + 高密度企业列表套件（`OmniDataTable`） + 双承载抗污染企业表单套件（`OmniFormPage` / `OmniDrawerForm`） + Semi `html { zoom }` 补丁 + SVG 1:1 抗形变容器 + 自动化抗污染单测」，拆分为 **5 个高内聚的 Agent Skills**，并附带零外部依赖的一键接入脚本与离线交互式 HTML Demo。

> 本套件完全遵循标准 Plugin / Skills 规范，既可通过 `scripts/install-into-project.mjs` 一键将源码级组件、样式、补丁与契约单测复制进任意前端仓库，也可整包安装至 `~/.gemini/config/plugins/omni-ui-kit/` 作为全局 Plugin 跨项目复用。

---

## 核心特性一览

- **双锁四层防污染装甲**：所有样式收敛在 `.oui-root[data-oui="1"]` 与 `.oui-portal[data-oui-portal="1"]`，全部 `--oui-*` 令牌自带硬编码兜底（仅 `--oui-brand` 可选桥接宿主 `--brand-primary`，默认 `#0F5EA8`），稳压宿主 CSS 与晚加载 Semi 样式，且绝不反向污染宿主未改造页面。
- **默认极简商务视觉**：默认采用 `slotVariant="clean"`（纯白底 + 中间 `1px × 14px` 居中细竖线 `#e2e8f0`，无灰底标签槽）与 `labelAlign="auto"`（按字贴合）；可选 `slotVariant="tint"` 浅灰标签槽与 `labelAlign="fixed"` 定宽 `86px`；统一提供 `sm`（`28px` 工具栏）/ `md`（`32px` 全页表单默认）/ `lg`（`34px` 抽屉）三档高度。
- **五大独有高密度选择器 + Semi 原生 Switch 护盾**：覆盖单选/搜索、多选换行与 `+N` 折叠、引导线层级树选、部门+员工双栏联动选人（`popover` 宽浮层 + `modal` 居中弹窗双模式 + `50%` 正圆细环微头像）、与触发框严格等宽的多列均分级联，以及复用 Semi 原生 `<Switch>` 且自动将多字中文外置防折行变形的 `OmniSwitchField`。
- **高密度企业列表套件 (`OmniDataTable`)**：沉淀 12 条跨项目全局列表铁律——去纯标题页头 20px 呼吸顶距、`.oui-segment-track` 统一分段状态 Tab、四段式 `28px` 工具栏与筛选去重红线、六件套与三档量级表头漏斗（复用 `OmniOrgMemberPicker` / `OmniTreeSelect`）、紧密 `2px` 排序双箭头、真自适应列宽与 `td.is-tag-cell` 芯片内敛省略防框外孤儿 `...`、方案 A 操作列宽屏防拉伸、`416px` 页签内精密图例字段抽屉、中间手输跳页大表分页器及五态品牌空态插槽。
- **双承载抗污染企业表单套件 (`OmniFormPage` / `OmniDrawerForm`)**：沉淀 12 条跨项目全局表单铁律——全页去套框左轴通栏（`md 32px`）与 `560px` 页签内快捷抽屉（`lg 34px`）双承载决策、白底居中细竖线默认态、主体检索回填（`OmniLookupInput`）与等宽详情浮层、多行明细分组卡（`OmniRepeatableCardGroup`）与地址智能识别、负责人 `100%` 复用 `OmniOrgMemberPicker`、右侧目录+规范贴士整体粘性固定、左主列吸顶草稿/报错芯片精准定位（`OmniFormFloatingStack`）及页签内脏状态关闭守卫（`OmniUnsavedGuardModal`）。
- **100% 官方图标 & 贴底浮层**：全程使用 `@douyinfe/semi-icons`（`IconClear` 悬停原位替换 `IconChevronDown`、`IconClose`、`IconSearch`、`IconTick`、`IconMinus`、`IconChevronRight`），彻底告别手写字符 `×` 与浏览器原生 `<select>` 系统气泡。
- **缩放与图表抗畸变**：提供 `@douyinfe/semi-ui@2.105.2` 的 `html { zoom }` 浮层宽度补丁。`OmniResponsiveSvg` 根据布局尺寸调整 SVG 画布，`toLayoutPoint` 将指针坐标换算为布局坐标。折线、柱体、坐标轴等由业务方绘制，套件不包含成品图表。

---

## 目录结构

```text
omni-ui-kit/
├── plugin.json                                       # Plugin 清单（支持一键打包/安装）
├── CHANGELOG.md                                      # 版本变更与升级注意事项
├── README.md                                         # 本使用指南与总览
├── rules/
│   └── AGENTS.md                                     # 跨项目设计系统铁律与 Skill 路由表（启用即生效）
├── skills/
│   ├── omni-ui-kit-core/SKILL.md                     # 1. 四层防污染装甲、令牌桥接、10 类控件边界与接入规范
│   ├── omni-pickers-suite/SKILL.md                   # 2. 框内前置标签五大选择器、官方图标与选人交互规范
│   ├── omni-dashboard-charts/SKILL.md                # 3. 高密度经营看板、SVG 1:1 抗形变与页签内浮层规范
│   ├── omni-table-suite/SKILL.md                     # 4. 高密度企业列表 12 条规范（工具栏去重、三档漏斗、字段抽屉与大表跳页）
│   └── omni-form-suite/SKILL.md                      # 5. 双承载企业表单 12 条规范（全页左轴、560px 抽屉、主体检索、草稿报错与脏守卫）
├── kit/
│   ├── styles/
│   │   ├── oui-tokens.css                            # Layer 2 独立自兜底 --oui-* 设计令牌
│   │   ├── oui-shield.css                            # Layer 1 & 3 双锁防污染防火墙与 Semi 护盾样式
│   │   ├── oui-pickers.css                           # 五大选择器面板、正圆头像、树引导线与级联样式
│   │   ├── oui-table.css                             # 高密度列表网格、三档漏斗、芯片内敛防孤儿省略号、抽屉与分页样式
│   │   └── oui-form.css                              # 双承载表单左轴骨架、主体检索、多行明细卡、吸顶横幅、抽屉与守卫样式
│   ├── components/
│   │   ├── types.ts                                  # 共享 TypeScript 类型定义（OmniFieldBaseProps 等）
│   │   ├── OmniDataTable.types.ts                    # 高密度企业列表类型契约（列配置、三档筛选、分页、偏好等）
│   │   ├── OmniDataTable.tsx                         # 高密度企业列表组件（OmniDataTable、OmniSegmentTabs、OmniStatusTag）
│   │   ├── OmniForm.types.ts                         # 双承载企业表单类型契约（分区目录、报错芯片、草稿、主体检索等）
│   │   ├── OmniFormPage.tsx                          # 全页去套框左轴表单、主体检索回填（OmniLookupInput）与多行明细卡组
│   │   ├── OmniDrawerForm.tsx                        # 560px 页签内快捷表单抽屉（lg 34px + 脏态遮罩锁定）
│   │   ├── OmniFormBanners.tsx                       # 左主列吸顶草稿条、报错芯片定位条与页签内脏状态守卫弹窗
│   │   ├── OmniFieldShell.tsx                        # 框内前置标签统一字段外壳（clean/tint、auto/fixed、报错/帮助）
│   │   ├── OmniInputs.tsx                            # 单行输入、数字步进、日期/范围、浅灰顶栏 TextArea、短单选与开关
│   │   ├── OmniSelect.tsx                            # 单选/可搜索贴底下拉选择器（基于 Semi Select）
│   │   ├── OmniMultiSelect.tsx                       # 多选标签下拉（搜索/全选/换行或单行 +N 折叠）
│   │   ├── OmniTreeSelect.tsx                        # 层级树选择器（引导竖线/三态勾选/高亮搜索）
│   │   ├── OmniOrgMemberPicker.tsx                   # 部门 + 员工双栏联动选人（popover / modal 双模式）
│   │   ├── OmniCascader.tsx                          # 多列等宽级联选择器（flex: 1 1 0 列均分）
│   │   ├── OmniResponsiveSvg.tsx                     # SVG 1:1 抗形变容器与 toLayoutPoint 缩放逆算工具
│   │   └── index.ts                                  # 统一 Barrel 导出入口
│   ├── patches/
│   │   └── @douyinfe__semi-ui@2.105.2.patch          # Semi 下拉浮层 html{zoom} 宽度二次放大修复补丁
│   └── tests/                                        # 组件契约与交互测试，含 Vitest 配置
│       ├── oui-shield.contract.test.tsx              # Layer 4 抗污染与双锁作用域自动化契约单测
│       ├── oui-table.contract.test.tsx               # 高密度企业列表防污染、漏斗、排序、抽屉与分页契约单测
│       ├── oui-form.contract.test.tsx                # 企业表单、抽屉与未保存确认框焦点管理
│       └── oui-pickers.keyboard.test.tsx             # 多选、树选、级联和选人键盘交互
├── demos/
│   ├── omni-pickers-showcase-demo.html               # 五大选择器离线可交互全特性演示页
│   ├── omni-forms-showcase-demo.html                 # 框内前置标签高密度表单与 10 类控件对照演示页
│   ├── omni-form-showcase-demo.html                  # 全局表单全特性完整演示页（全页左轴、主体检索、多行明细、560px 抽屉与脏守卫）
│   └── omni-table-showcase-demo.html                 # 高密度企业列表 12 条规范离线可交互全特性演示页
└── scripts/
    └── install-into-project.mjs                      # 零依赖 Node.js ESM 一键项目接入脚本
```

---

## 5 个核心 Skill 职责与触发场景

| Skill 名称 | 核心定位 | 典型使用场景 |
| :--- | :--- | :--- |
| **`omni-ui-kit-core`** | 套件接入底座、CSS 防污染架构与 10 类控件红线 | 新项目首次接入 `omni-ui-kit`、排查宿主样式串味、配置 `--oui-brand` 主色桥接、裁决某类表单控件是否适用框内前置标签、挂载 Semi `html { zoom }` 补丁与运行契约单测 |
| **`omni-pickers-suite`** | 统一表单外壳与五大高密度选择器规范 | 落地或重构工具栏筛选、全页表单、窄抽屉中的 `OmniFieldShell`、`OmniInputs`、`OmniSelect`、`OmniMultiSelect`、`OmniTreeSelect`、`OmniOrgMemberPicker`、`OmniCascader` 及官方图标/正圆头像交互 |
| **`omni-dashboard-charts`** | 经营看板架构、SVG 1:1 抗形变与页签内浮层 | 设计或重构高密度经营看板、消除 SVG 图表坐标文字拉扁/圆点变椭圆、修复 `html { zoom }` 下 Tooltip 偏移、窄屏刻度防碰撞以及多页签工作区弹窗/抽屉防越界 |
| **`omni-table-suite`** | 高密度企业列表 12 条全局规范与 `OmniDataTable` 落地 | 新建或重构企业级业务列表、清理工具栏与表头重复筛选、落地三档量级表头漏斗与 `OmniOrgMemberPicker` 复用、消除状态芯片框外孤儿 `...`、落地 `416px` 精密图例字段抽屉与大表中间手输跳页分页器 |
| **`omni-form-suite`** | 双承载企业表单 12 条全局规范与 `OmniFormPage` / `OmniDrawerForm` 落地 | 新建或重构全页主档建档/编辑表单（去套框左轴通栏 `md 32px`）与 `560px` 页签内快捷抽屉（`lg 34px`）、落地主体检索回填与等宽详情浮层、多行明细分组卡、右侧目录+贴士整体粘性固定、吸顶草稿报错跳转及脏状态关闭守卫 |

---

## 快速接入新项目

v1.1.0 面向 React 和 React DOM 19，`@douyinfe/semi-ui` 与 `@douyinfe/semi-icons` 均精确限定为 `2.105.2`。本仓使用 Node.js 22.23.4、pnpm 10.29.3 和 React 19.3.1。升级前请核对 [变更记录](./CHANGELOG.md)。

```bash
# 在使用 React 19 的宿主项目中安装这两个依赖
pnpm add -E @douyinfe/semi-ui@2.105.2 @douyinfe/semi-icons@2.105.2
```

### 方式零：固定 Git 标签

支持编译 TypeScript / TSX 源码的项目可从 GitHub 安装固定版本 `v1.1.0`。本版本不发布至 npm。

```bash
pnpm add '@colin9r/omni-ui-kit@github:Colin9R/omni-ui-kit#v1.1.0'
```

```ts
// 应用入口引入完整样式（或按需逐份引入 @colin9r/omni-ui-kit/styles/oui-*.css）
import "@colin9r/omni-ui-kit/styles/all.css";

// 任意业务文件直接按包名导入组件与类型
import { OmniFormPage, OmniDrawerForm, OmniOrgMemberPicker, OmniFileUpload } from "@colin9r/omni-ui-kit";
```

将 `package.json` 和 `pnpm-lock.yaml` 一同纳入版本控制，后续升级时显式改用目标标签并更新锁文件。启用根节点缩放的宿主还需[挂载补丁](#缩放补丁与升级)。

### 方式一：一键脚本拷贝源码进业务仓库（源码完全可控）

`scripts/install-into-project.mjs` 零第三方依赖，仅使用 Node.js 内置 ESM 模块（`node:fs` / `node:path` / `node:url`）：

```bash
# 拉取 v1.1.0 源码。若本地已有该版本，跳过此步并替换下方源码路径
git clone --branch v1.1.0 --depth 1 https://github.com/Colin9R/omni-ui-kit.git ~/.local/share/omni-ui-kit

# 1. 先用 --dry-run 预览将复制的全部文件
node ~/.local/share/omni-ui-kit/scripts/install-into-project.mjs ./web/src/omni-ui-kit \
  --with-tests \
  --with-patch ./patches \
  --dry-run

# 2. 确认无误后正式接入（目标目录已存在时需显式加 --force）
node ~/.local/share/omni-ui-kit/scripts/install-into-project.mjs ./web/src/omni-ui-kit \
  --with-tests \
  --with-patch ./patches
```

接入后按脚本终端输出的 3 步完成启用：

1. **导入样式与组件**：在应用入口（或模块入口）按顺序引入 `styles/oui-tokens.css`、`styles/oui-shield.css`、`styles/oui-pickers.css`、`styles/oui-table.css`、`styles/oui-form.css`，从 `components` 导入所需 `Omni*` 组件（含 `OmniDataTable`、`OmniFormPage`、`OmniDrawerForm`、`OmniLookupInput`）。
2. **可选桥接主色与补丁**：默认主色为 `#0F5EA8`；若宿主已定义 `--brand-primary` 将自动继承，或通过 `.oui-root[data-oui="1"], .oui-portal[data-oui-portal="1"] { --oui-brand: #你的主色; }` 覆写。若宿主启用 `html { zoom }`，请按下节挂载补丁。
3. **运行测试**。宿主需支持 `react-jsx`，并安装 Vitest 4、jsdom 29、Testing Library React 16 和 DOM 10。复制测试后按目录运行，涵盖组件契约和键盘交互。

```bash
pnpm exec vitest run --config ./web/src/omni-ui-kit/tests/vitest.config.ts ./web/src/omni-ui-kit/tests
```

### 方式二：作为 Agent Plugin / Skills 安装（赋能 AI 编码协作）

- **单项目局部引入**：将 `skills/*` 复制至目标仓库 `.agents/skills/`，并将 `rules/AGENTS.md` 中的八条跨项目铁律合并至项目根目录 `AGENTS.md`。
- **本机全局 Plugin 安装**：将整个 `omni-ui-kit/` 目录复制或软链至 `~/.gemini/config/plugins/omni-ui-kit/`，即可在所有项目中直接调用全部 5 个 Skill。

---

## 缩放补丁与升级

1. 从旧版升级时，在宿主中同步更新 React、Semi UI 和图标依赖。先移除旧版 Semi 的补丁映射及对应旧补丁，再换用新文件。源码复制方式先预览冲突，确认不会覆盖业务改动后再更新。
2. 本仓已配置补丁。宿主使用 `html { zoom }` 时，需在自己的 pnpm 根目录登记，Git 依赖不会自动传递这项设置。方式一的 `--with-patch ./patches` 已复制文件。方式零可以在首次安装后执行以下命令。

```bash
mkdir -p patches
cp node_modules/@colin9r/omni-ui-kit/kit/patches/@douyinfe__semi-ui@2.105.2.patch patches/
```

3. 将以下内容合并到宿主根目录的 `package.json`，执行 `pnpm install` 并一同提交补丁与锁文件。

```json
{
  "pnpm": {
    "patchedDependencies": {
      "@douyinfe/semi-ui@2.105.2": "patches/@douyinfe__semi-ui@2.105.2.patch"
    }
  }
}
```

补丁同时修改 Semi 的 ES 与 CJS 入口，影响宿主使用同一版本的原生 Select、AutoComplete、Cascader 和 TreeSelect。它将触发器宽度换算为浮层的布局宽度。Select 默认按浮层外框匹配宽度，显式设置 `dropdownStyle` 的宽度限制时沿用自定义样式。其他版本需重新核对内部路径与样式后再适配。

## 键盘操作

- **表单抽屉**中，`Tab` 和 `Shift + Tab` 在当前层循环。若选择器已展开，按一次 `Esc` 收起选择器，再按一次才请求关闭抽屉。有未保存修改时，确认框默认聚焦「继续编辑」。按 `Esc` 返回原控件，关闭抽屉后焦点回到触发按钮。
- 在 `OmniDatePicker` 和 `OmniDateRangePicker` 中，按 `Alt + ↓` 打开日历，按 `Esc` 仅关闭日历并将焦点移回输入框。`Tab` 可在区间起止日期之间切换，焦点离开整个控件时日历收起。
- **多选、树选、级联和选人**均可按 `Enter`、空格或上下方向键打开。从搜索框按 `↓` 进入列表，用 `↑` / `↓` 移动，`Home` / `End` 跳到首尾，`Enter` 或空格选择，`Esc` 收起。
- **树选**用 `→` 展开或进入子节点，`←` 收起或返回父节点。**级联**用左右键切换层级。**选人**在当前部门按 `Enter` 进入成员列表，按 `←` 返回部门，多选后按「确定」提交。

## 本地验证

在套件根目录执行以下命令。Vitest 使用 jsdom，仅隔离 Semi 聚合入口中依赖 Canvas 的 Lottie 模块。

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test kit/tests --maxWorkers=1
```

请在实际挂载 React 组件的页面上复核上述键盘操作。将根节点 `zoom` 分别设为 `1`、`1.1`、`1.28` 后重新展开下拉。在空间充足且未指定宽度时，对比 Select 触发器和浮层外框的左缘与宽度，目标误差不超过 1 CSS 像素。确认长选项显示省略号，右侧勾选图标完整可见。再检查右边界翻转、自定义宽度和页签内挂载。

---

## 离线交互式演示（先确认视觉、再改生产代码）

四个独立 HTML 使用内联样式和脚本，供设计参考，不覆盖 v1.1.0 的 React 键盘与缩放验收。直接打开文件，可交互体验默认 `clean`（纯白底 + `1px × 14px` 细竖线）与 `tint`（浅灰槽）、`auto` 与 `fixed`、三档高度、报错态、五大选择器、10 类控件完整边界、高密度企业列表 12 条规范以及双承载全局表单 12 条规范：

- 五大选择器全特性演示：[omni-pickers-showcase-demo.html](./demos/omni-pickers-showcase-demo.html)
- 框内前置标签高密度表单与 10 类控件对照演示：[omni-forms-showcase-demo.html](./demos/omni-forms-showcase-demo.html)
- 全局表单全特性完整演示：[omni-form-showcase-demo.html](./demos/omni-form-showcase-demo.html)（含全页左轴通栏、主体检索回填、多联系人卡片、560px 页签内抽屉与脏守卫）
- 高密度企业列表全特性演示：[omni-table-showcase-demo.html](./demos/omni-table-showcase-demo.html)

---

## 推荐接入与研发协同工作流

```mermaid
flowchart LR
    A["1. 预览离线 Demo<br/>对齐表单 / 选择器 / 列表基线"] --> B["2. 一键脚本接入<br/>install-into-project.mjs"]
    B --> C["3. 建立防污染与补丁底座<br/>omni-ui-kit-core"]
    C --> D["4. 落地选择器与基础控件<br/>omni-pickers-suite"]
    C --> E["5. 落地全页与 560px 抽屉表单<br/>omni-form-suite"]
    C --> F["6. 落地高密度企业列表<br/>omni-table-suite"]
    C --> G["7. 落地看板与 1:1 SVG 图表<br/>omni-dashboard-charts"]
    D --> H["8. 契约单测与实机验收<br/>oui-shield + oui-table + oui-form + oui-pickers"]
    E --> H
    F --> H
    G --> H
```

---

## 许可证（License）

本项目采用 **MIT + NO CLAUDE License (`MITNC-1.0`)**（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`），详情见 [LICENSE](./LICENSE)：除条款第 2 节定义的排除方（Anthropic, PBC 及其关联方与爬虫/模型/训练评测系统）外，其他个人、研究者及商业实体均享有标准 MIT 同等宽松使用、修改与分发权利。
