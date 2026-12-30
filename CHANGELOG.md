# 变更记录

## v1.3.5

### 新增

- **detail** 补强流程办理工作台规范并新增平面核验矩阵与图集带组件 (`49daba9`)

## v1.3.4

### 修复

- **pickers** 去除组织与成员选择器居中弹窗两侧的留白和重复边框 (`c27d7b3`)

## v1.3.3

### 新增

- **release** 一键升级版本、生成变更记录并推送正式标签 (`4f1745e`)

### 持续集成

- publish releases and demos from version tags and changelog notes (`e26367f`)
- publish five offline demos to each stable release and track latest downloads (`933b620`)
- deploy five demos from the latest stable release to GitHub Pages (`45d3ba7`)

### 文档

- align the live demo button with the page links (`caf395c`)
- add live demo links and a clickable preview to the README (`5dd9bdb`)
- link the five v1.3.2 offline demos in the README (`3d251c6`)

## v1.3.2

- 带前置标签的选择器在空间充足时将下拉面板对齐标签分隔线和触发框右缘，窄框下按整框布局。修复页面缩放和展开中调整容器宽度时的对齐问题。
- 修复单选搜索高亮、回车选中后重新展开丢失勾选标记的问题，避免中文输入法确认候选词时误选。
- 区分级联菜单的父级浏览状态与末级选中状态，修复多列裁切和表格高级筛选选项文字截断。
- 将下拉样式限定在对应浮层内，避免影响详情卡和附件分类菜单的显示与点击。
- **源码升级** 请同步更新 `kit/components/` 和 `kit/styles/`，并包含新增的 `kit/components/useTailDropdownLayout.ts`。现有组件调用方式不变。

## v1.3.1

- **新增 `OmniCategorizedUpload`（分类直传窄槽附件上传 · 方案 3 标准形态）**：在 `kit/components/OmniUpload.tsx` 与 `kit/styles/oui-form.css` 新增第五类抗污染上传控件，按固定资料分类并排渲染等宽窄槽（默认自动匹配 2/3/4 列，≥5 类按 3 列自动折行，与全页 3 列字段栅格 0px 对齐），彻底消除「上传前先选默认分类下拉」与「通栏上传框过宽」痛点；每槽独立点击/拖拽直传，支持跨栏拖拽换分类、Semi 贴底「换类」浮层（`.oui-portal[data-oui-portal="1"]`）、行内就地改名、在线预览、移除、`renderItemExtra` 扩展与槽位级真实进度条。同步补齐契约单测与 `omni-form-suite` / `rules/AGENTS.md` 规范。

## v1.3.0

- **全页表单默认按正常全宽铺满容器（`OmniFormPage` + `oui-form.css`）**：取消 `max-width: 1140px` 与左主列 `860px` 固定缩窄限宽，默认采用 `width: 100%; max-width: none; padding: 18px 24px 0;` 与弹性两栏 `minmax(0, 1fr) 204px`（吸底操作栏同步全宽贴底），消除桌面宽屏两侧留白与三栏/宽表挤压。
- **原生内置宽表明细破栏与专注明细模式**：`OmniFormPage` 新增 `wideDetail`、`focusDetail`、`focusBadge`、`focusSummary`、`exitFocusLabel`、`onExitFocusDetail`，`OmniFormSection` 新增 `fullBleed` 与 `focusTarget`，支持上半区 `.oui-wide-upper` 三栏紧凑+右轨随滚让位、下方 100% 破栏宽表与纯 CSS 专注态（不卸载表单节点、完整保留草稿与撤销栈）；规范同步写入 `skills/omni-form-suite/SKILL.md` 与 `rules/AGENTS.md`。
- **新增高密度平面详情页套件（第 6 个 Agent Skill：`omni-detail-suite`）**：新增 `OmniDetailPage`、`OmniDetailHeader`、`OmniDetailTabBar`、`OmniDetailSubTabs`、`OmniDetailRightRail`、`OmniDetailErrorBanner`、`OmniDetailOverview`、`OmniDetailKpiStrip`、`OmniDetailKpiHoverSlot`、`OmniDetailActionStrip`、`OmniDetailSplitCanvas`、`OmniDetailSection`、`OmniDetailFactsGrid`、`OmniDetailMiniTable`、`oui-detail.css`、契约单测与离线详情演示页 `omni-detail-showcase-demo.html`。
- **非负数值输入实时防负号守卫**：`OmniInput` / `OmniInputNumber` 新增 `disallowNegative` 与 `onNegativeAttempt`，在按键、变更与粘贴阶段实时拦阻负号。

## v1.2.0

- [四个示例](./README.md#离线示例)改为直接复用套件组件和样式。`pnpm demo` 启动开发预览，`pnpm build:demos` 将可独立打开的 HTML 写入 `dist/demos/`。仓库中的同名 HTML 保留为开发入口。
- 更新 Semi 的 ES 和 CJS [缩放补丁](./README.md#缩放补丁与升级)。父容器尚未挂载时，`getPopupTriggerWidth` 改用触发器所在文档的 `body` 计算缩放，避免读取空容器的 `currentCSSZoom` 导致白屏。**从 v1.1.0 升级时，须覆盖旧同名补丁并重新运行 `pnpm install`。** Semi 版本 2.105.2 和补丁路径均不变。
- 修正 `OmniFormPage` 在缩放下的目录高亮和错误字段定位，跳转时为吸顶提示条预留空间。
- 表头的枚举和成员筛选支持键盘导航与选择。字段设置抽屉增加焦点约束，关闭后将焦点返回触发控件。在列宽按钮上按 `Enter` 或空格可编辑数值。

## v1.1.0

- 抽屉和未保存确认框增加焦点约束与关闭后的焦点恢复。多选、树选、级联和选人支持[键盘导航与选择](./README.md#键盘操作)。
- `OmniDatePicker` 和 `OmniDateRangePicker` 支持 `Alt + ↓` 打开日历，`Esc` 仅关闭日历并返回输入框。`Tab` 可切换区间起止日期，离开控件时收起日历。
- 修复 `OmniSelect` 限宽时长选项被直接截断的问题，文字末尾显示省略号，保留右侧勾选图标。
- 将 React 与 React DOM 的 peer 范围收紧到 19.x，将 Semi UI 和 Semi Icons 固定到 2.105.2。原先依赖 React 18 或其他 Semi 版本的宿主需先评估升级。
- 迁移 Semi 下拉宽度补丁，覆盖 ES 和 CJS。旧补丁引用了 Semi Foundation 未提供的 `getElementZoom`，现改用浮层容器的 CSS 缩放值，缺少该属性时读取根元素的计算样式。使用根节点缩放的宿主需同步替换补丁和映射。
- 补充 TypeScript、Vitest 和 jsdom 运行配置。文档明确仓库包含 5 个 Agent Skills，SVG 能力包括响应式容器和坐标换算。
- 按 [接入与升级说明](./README.md#快速接入新项目) 从 GitHub 安装固定标签 `v1.1.0`。本版本不发布至 npm，许可条款保持不变。
