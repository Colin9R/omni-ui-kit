---
name: omni-detail-suite
description: 在企业级中后台落地高密度抗污染平面详情页体系（OmniDetailPage、OmniDetailHeader、OmniDetailTabBar、OmniDetailSubTabs、OmniDetailRightRail、OmniDetailErrorBanner、OmniDetailOverview、OmniDetailKpiStrip、OmniDetailKpiHoverSlot、OmniDetailActionStrip、OmniDetailSplitCanvas、OmniDetailSection、OmniDetailFactsGrid、OmniDetailMiniTable），统一独立页签与无边框返回箭头、去重复动作红线、概览全宽无右栏与子页签可收折右栏分流、反卡片套娃三层平面与贯穿中轴十字双域、1px 细网格只读档案矩阵与内嵌穿透子表、Hover 诊断浮卡及数值输入实时防负数守卫。
---

# Omni UI Kit 高密度平面详情页套件规范 (`omni-detail-suite`)

本 Skill 沉淀 `omni-ui-kit` 的**企业级高密度平面详情页体系（`OmniDetailPage` + `OmniDetailOverview` + 12 条跨项目详情铁律）**，用于指导前端工程师与 AI 编码代理在任意 React 19 + Semi Design 中后台（CRM / ERP / SCM / 项目与单据管理）中彻底根治中后台详情页的典型顽疾：

- 卡片套卡片、一块一块碎片化拆分导致视觉割裂与空间浪费；
- 去掉卡片后纯白平铺缺乏视觉区隔，行动、风险/授信与静态档案混作一团；
- 单列竖状长条从头排到底，首屏信息密度失衡；
- 概览页被 310px 右侧审批/跟进栏长期挤压，失去全景扫描效率；
- 页头右上角与概览正文重复堆放相同动作按钮（如设置目标、移交等）；
- 详情页内嵌表格缺竖线/外框边界模糊、无法点击穿透到关联单据详情；
- 详情快捷编辑金额/目标输入仅在提交时报错，未在输入阶段实时拦阻负号；
- 同页多异步请求失败时上下叠放多条红色报错横幅、日志页签暴露英文列名与内部技术字段。

配套资产：
- 高密度平面详情离线交互演示：[omni-detail-showcase-demo.html](../../demos/omni-detail-showcase-demo.html)（开发源码 [detail.tsx](../../demos/detail.tsx)）
- 权威类型与 Props 契约：[OmniDetail.types.ts](../../kit/components/OmniDetail.types.ts)
- 详情壳层、顶栏、页签与按需右栏：[OmniDetailPage.tsx](../../kit/components/OmniDetailPage.tsx)
- 概览三层平面骨架、档案矩阵与内嵌穿透表：[OmniDetailOverview.tsx](../../kit/components/OmniDetailOverview.tsx)
- 详情专属四层防污染样式：[oui-detail.css](../../kit/styles/oui-detail.css)
- 详情抗污染与交互契约单测：[oui-detail.contract.test.tsx](../../kit/tests/oui-detail.contract.test.tsx)
- 关联前置技能：[omni-ui-kit-core](../omni-ui-kit-core/SKILL.md) · [omni-table-suite](../omni-table-suite/SKILL.md) · [omni-form-suite](../omni-form-suite/SKILL.md)

---

## 1. 12 条跨项目全局详情铁律

凡新建或重构企业级中后台业务实体详情页（客户、商机、报价、合同、订单、供应商、项目、满意度详情等），须逐条遵守以下 12 条硬规范：

1. **独立工作区页签承载与顶栏无边框返回箭头**：
   - 所有业务实体详情必须以**独立工作区页签**承载（标题格式：`XX详情 · 实体名`，加载中兜底 `XX详情 · #ID`），严禁在列表页签中原地覆盖切换。
   - 详情页顶栏最左侧按需通过 `OmniDetailHeader.onBack` 搭载**无外边框返回箭头图标按钮**（`<IconArrowLeft />`、`28×28px`、无文字、`border: 0; background: transparent; color: #4a5468; border-radius: 4px;`，悬停呈浅灰蓝底 `#f0f4f9` 与品牌主色 `var(--oui-brand)`），右侧以 `1px × 16px` 细竖线（`.oui-detail-back-divider`）分隔实体头像与标题；返回按钮必须配置 `aria-label` 与**向下弹出**的 `<Tooltip position="bottomLeft">` 避让顶部工作区页签栏。
2. **统一对齐基准、防外层横滚与去重复操作红线**：
   - 详情外层工作区清零容器四边留白与页头负外边距，统一以 `--oui-detail-pad`（桌面 `22px` / `<1180px` 降至 `18px` / `<760px` 降至 `14px`）对齐页头、一级 TabBar、反馈横幅与正文，禁止触发外层横向滚动条（内嵌宽表由局部 `.oui-detail-mini-table-wrap` 横滚承担）。
   - 顶栏操作区采用 `2px` 商务微圆角按钮（主动作品牌实心、次动作白底细边框）；**去重复操作红线**：凡右上角顶栏已存在的高频全局动作（如编辑实体、设置年度目标、实体移交等），**严禁在正文概览区块重复放置同功能按钮**，正文仅保留直达子页签或就地轻量动作（如「登记联络」「查看全部 →」「展开全量」）。
3. **概览全宽无右栏 vs 明细子页签按需挂载可收折右栏（`OmniDetailRightRail`）**：
   - **概览 / 360 总览页签严禁挂载右侧审批与跟进栏**：`OmniDetailPage` 默认 `hideRightRailTabs={["overview"]}`（亦可按页签显式设 `hideRightRail: true`），确保概览视图 100% 释放全宽承载横向平面多域信息。
   - 其余需要边看记录边查审批或写跟进的明细/过程型子页签（如订单、合同、拜访与联络、评审、日志等）按需挂载 **`OmniDetailRightRail`**：左侧 `14px` 竖线分隔条与居中折叠手柄（支持展开/收起切换与无障碍 `aria-expanded`）；审批与跟进双插槽并存时审批区自动限高 `max-height: 40%` 独立滚动；双插槽皆空时自动零占位隐藏。
4. **反卡片套娃、反块状碎片化、反单列竖排 —— 三层全宽无卡片平面架构**：
   - **严禁**把详情概览拆成一块块圆角边框阴影卡片（“卡片套卡片”）；**严禁**将核心概览区块单列从上到下竖排到底；亦**严禁**纯白底色平铺无清晰边界导致重点涣散。
   - 概览正文统一采用 **`OmniDetailOverview` 三层无卡片平面骨架**：
     - **Layer 1｜顶部全宽 KPI 一体指标带（`OmniDetailKpiStrip`）**：3–4 列无缝一体通栏，列间以 `1px` 细竖线分隔、底部以 `1px` 通栏横线收底；首格启用 `primary`（`5%` 品牌浅渐变底 + `1.12fr` 微强调宽度）；容器 `< 960px` 自动折为 `2×2` 网格。
     - **Layer 2｜全宽浅蓝焦点行动横带（`OmniDetailActionStrip`）**：紧贴 KPI 带下方，铺设 `4%` 品牌浅底全宽横带，左侧 `3px` 竖标标题 + 中间以 `1px` 细竖线分隔双/多行动槽（如「下次跟进计划」「最近跟进」）+ 右侧轻量快捷动作，先用一条横向色带把「下一步动作」锚定在首屏视觉焦点。
     - **Layer 3｜贯穿中轴十字双域（`OmniDetailSplitCanvas`）**：焦点横带下方直接由一条贯穿全高的 `1px` 中轴竖线一分为二，零外层圆角卡片套娃。
5. **贯穿中轴十字双域：色域底色差 + 贯穿细线 + 3px 语义左竖标清晰区隔**：
   - **左域（纯白 `#ffffff`，宽比 `1.18fr`）· 动态推进与活跃业务域**：放置高频扫描与持续变化的推进模块（如在办商机汇总与穿透表、年度目标达成进度、工商登记等），同域区块之间以通栏 `1px solid var(--oui-detail-line)` 横线分隔。
   - **右域（极淡冷灰 `#f8fafd`，宽比 `0.82fr`、`minmax(380px, 0.82fr)`）· 静态风险与主档域**：放置授信与账期、基础档案等查阅型结构化数据，凭借柔和冷灰底色与左域纯白画布形成一眼可辨的「动态推进 vs 静态主档」自然分区；容器 `< 960px` 自动平滑折叠为单列并由左边框切为上边框。
   - 所有平面分区统一使用 **`OmniDetailSection`**，标题左侧配 **`3px × 14px` 语义色竖标**（`brand` 推进/核心、`green` 达成/正向、`slate` 授信/档案/登记、`amber` 预警、`red` 风险）+ `13px/600` 标题 + 等宽计数胶囊 + 右侧穿透链接或展开/收起按钮。
6. **高密度 Hover 诊断浮卡（次级明细渐进式披露，`OmniDetailKpiHoverSlot`）**：
   - 满意度多维拆解、近半年售后清单等二阶诊断明细严禁直接摊满概览首屏；统一收敛至顶部 KPI 格内的 **`OmniDetailKpiHoverSlot`**，在鼠标悬停或键盘聚焦时于当前页签内向下弹出（默认 `position="bottomLeft"`）带规范顶栏与穿透链接的诊断浮卡，既保住首屏高信噪比，又保持零跳转直查明细。
7. **结构化 `1px` 网格只读档案矩阵（`OmniDetailFactsGrid`）与渐进折叠**：
   - 客户档案、授信账期、工商登记等键值信息**严禁无边散排（视觉漂浮无区隔）**，也严禁外包套娃小卡片；统一采用 **`OmniDetailFactsGrid`** 的 `1px` 完整边框网格矩阵（支持 `2 / 3 / 4 / 5` 列，长字段通过 `span: 2 | "full"` 跨列，核心额度项可用 `emphasized: true` 微蓝白底强调，编码/信用代码启用 `mono: true` 等宽排版）。
   - 多类属性在同一矩阵内通过 `#f4f7fb` 浅冷灰带左竖标的**子分组行（`group.title`）**自然区隔（如「基础属性与交易节点」「外部平台与主数据标识」「扩展与维护信息」）；低频扩展字段放进 `extraGroups` 默认收起，通过右上角「更多档案 / 收起档案」原地展开；矩阵底部通过 `footer` 紧贴无顶边浅底尾条承载同步状态与关联联系人穿透链接。
8. **详情内嵌业务子表完整 `1px` 横竖网格线与点击穿透（`OmniDetailMiniTable`）**：
   - 详情概览中的轻量内嵌子表（在办商机、近期订单、关联明细等）**必须具备完整的 `1px` 外框与单元格横竖网格线**（`border-collapse: collapse; th, td { border: 1px solid var(--oui-detail-line); }`），表头 `30px` 浅底、数据行 `35px`、金额/数值列声明 `align: "right"`（右对齐 + `tabular-nums`）。
   - 关联实体行必须支持**整行点击（`onRowClick`）与实体名称主链接按钮（`.oui-detail-mini-link`）点击穿透**直达目标实体独立详情页签；当用户拖选复制表格文字（`window.getSelection()?.toString()` 非空）时自动忽略行点击，避免误跳转。
9. **一级可滚动详情 TabBar、轻量二级子 Tab 收口与 TabPane 自动留白退让**：
   - 一级 **`OmniDetailTabBar`** 恒高 `42px`，通过 `ResizeObserver` 自动测量页签总宽与可视宽，**仅在溢出时显示左右翻页箭头**，切换页签自动滚入可见区，完整支持 `ArrowLeft/ArrowRight/Home/End` 键盘导航。
   - **高重合度页签收口铁律**：避免详情顶栏 Tab 爆炸，高度重合的概览维度（如客户经营与客户概览）合并至概览；同主题细分类（如外勤拜访 / 客户来访 / 联络记录）收口到同一一级 Tab 下，使用轻量二级 **`OmniDetailSubTabs`**（`34px` 底线指示 + 等宽计数胶囊 + 完整键盘导航）切换。
   - 一级 TabPane 默认注入 `14px 22px 24px` 留白防止内嵌列表/日志贴边；承载全幅平面骨架（如概览）的 TabPane 声明 `fullBleed: true`（`.is-full-bleed`）自动退让外层 padding 为 `0` 杜绝双重留白。CSS 层**严禁编写嵌套 `:has()`**（CSS Selectors Level 4 禁止嵌套，浏览器会静默丢弃整条规则）。
10. **详情快捷数值表单实时防负数输入监听（`disallowNegative`）**：
    - 详情页右上角触发的年度销售目标、授信额度、数量上限等非负数值快捷表单，严禁仅在点击保存时才提示错误；必须使用 `OmniInput` / `OmniInputNumber` 的 **`disallowNegative`** 与 **`onNegativeAttempt`** 能力，在输入阶段实时 `onKeyDown` 拦截减号键（`-` / `−` / `－`），并在 `onChange`、粘贴或本地草稿恢复时自动剥离负号并即时展示字段提示。
11. **同页多异步查询聚合错误合并（`OmniDetailErrorBanner`）**：
    - 详情页常并发 4–6 个查询接口（主档、360 概览、目标进度、信用档案、满意度、工商等），**严禁在同一视图上下堆叠多条红色报错 Banner**；统一收集全部失败项传入 **`OmniDetailErrorBanner`**，合并为单条聚合告警并提供单一「重试失败项」动作一次触发全部失败查询重试。
12. **操作日志全中文映射与四层 CSS 防污染装甲**：
    - 详情页「日志」页签严禁直接暴露数据库英文下划线列名（如 `resource_status`、`sync_status`）或乐观锁/同步哈希等内部技术字段，必须 100% 映射为中文业务字段与中文语义值并过滤纯技术列。
    - `oui-detail.css` 全部规则严格锁死在 **`.oui-root[data-oui="1"]`** 与 **`.oui-portal[data-oui-portal="1"]`** 双锁作用域，免疫宿主全局 reset/Tailwind 污染且绝不反向污染宿主页面，并由 `oui-detail.contract.test.tsx` 自动化锁死。

---

## 2. 详情页布局与承载决策矩阵

| 决策维度 | 概览 / 360 总览页签 | 业务明细 / 关联子表页签（订单/商机/拜访/日志等） | 轻量单区实体详情（无多 Tab） |
| :--- | :--- | :--- | :--- |
| **承载页签** | 独立工作区页签（`XX详情 · 实体名`） | 同实体详情页签内切换一级 Tab | 独立工作区页签 |
| **右侧辅助栏（审批/跟进）** | **严禁挂载**（`hideRightRail: true`，释放 100% 全宽） | 按需挂载 `OmniDetailRightRail`（支持一键收起/展开） | 按需挂载 `OmniDetailRightRail` |
| **一级 TabPane 留白** | `fullBleed: true`（`padding: 0`，由内部平面分区对齐 `--oui-detail-pad`） | `fullBleed: false`（自动注入 `14px 22px 24px` 防贴边） | `fullBleed: false`（或按需 `true`） |
| **内容排布骨架** | 三层无卡片平面：KPI 一体带 → 浅蓝焦点行动横带 → 贯穿中轴十字双域（左纯白 `1.18fr` / 右冷灰 `#f8fafd` `0.82fr`） | 内嵌 `OmniDataTable`（去重复大标题页头）、或轻量二级 `OmniDetailSubTabs` 分流子视图 | 顶部摘要 KPI + 平面分区 + `OmniDetailFactsGrid` / `OmniDetailMiniTable` |
| **快捷编辑入口** | 顶栏右上角集中触发 `OmniDrawerForm`（`560px / lg 34px`），正文禁止重复按钮 | 列表工具栏右侧动作触发 `OmniDrawerForm` 或独立全页 `OmniFormPage` | 顶栏右上角触发 `OmniDrawerForm` 或全页编辑 |

---

## 3. 核心组件与样式 API 速查

### 3.1 样式导入顺序（严格按序）

```ts
import "@colin9r/omni-ui-kit/styles/all.css";
// 或按需逐份引入（oui-detail.css 依赖 tokens 与 shield）：
import "@/omni-ui-kit/styles/oui-tokens.css";
import "@/omni-ui-kit/styles/oui-shield.css";
import "@/omni-ui-kit/styles/oui-detail.css";
```

### 3.2 模块与核心组件清单

| 文件路径 | 导出组件 / 类型 | 核心职责与关键 Props |
| :--- | :--- | :--- |
| **`kit/components/OmniDetail.types.ts`** | `OmniDetailPageProps`、`OmniDetailHeaderProps`、`OmniDetailTabItem`、`OmniDetailSubTabItem`、`OmniDetailRightRailProps`、`OmniDetailErrorItem`、`OmniDetailKpiItem`、`OmniDetailActionSlot`、`OmniDetailFactGroup`、`OmniDetailMiniColumn` | 声明详情外壳、无边框返回页头、一二级页签、按需可折叠右栏、聚合错误条与概览三层平面组件契约。 |
| **`kit/components/OmniDetailPage.tsx`** | `OmniDetailPage`、`OmniDetailHeader`、`OmniDetailTabBar`、`OmniDetailSubTabs`、`OmniDetailRightRail`、`OmniDetailErrorBanner` | 1) **`OmniDetailPage`**：双锁防污染详情壳，默认对 `overview` 隐藏右栏、对其余子页签按需挂载可收折右栏，自动按 `fullBleed` 控制 TabPane 留白。<br>2) **`OmniDetailHeader`**：通栏顶栏，传 `onBack` 自动渲染 `28×28` 无外边框返回箭头 + 向下 Tooltip + `1×16` 细竖线。<br>3) **`OmniDetailTabBar` / `OmniDetailSubTabs`**：`42px` 溢出可滚一级页签栏与 `34px` 轻量二级子页签（均支持键盘导航与计数胶囊）。<br>4) **`OmniDetailRightRail`**：审批（双槽并存限高 40%）+ 跟进双槽可收折右栏，双空自动零占位。<br>5) **`OmniDetailErrorBanner`**：同页多异步查询聚合错误单条展示 + 单一重试按钮。 |
| **`kit/components/OmniDetailOverview.tsx`** | `OmniDetailOverview`、`OmniDetailKpiStrip`、`OmniDetailKpiHoverSlot`、`OmniDetailActionStrip`、`OmniDetailSplitCanvas`、`OmniDetailSection`、`OmniDetailFactsGrid`、`OmniDetailMiniTable` | 1) **`OmniDetailKpiStrip` / `OmniDetailKpiHoverSlot`**：Layer 1 全宽一体 KPI 带（首格 `primary` 渐变强调）与 Hover/聚焦诊断浮卡。<br>2) **`OmniDetailActionStrip`**：Layer 2 全宽浅蓝焦点行动横带（左竖标标题 + 细竖线分槽 + 右侧动作）。<br>3) **`OmniDetailSplitCanvas` / `OmniDetailSection`**：Layer 3 贯穿中轴十字双域（左纯白 `1.18fr` vs 右冷灰 `#f8fafd` `0.82fr`）与 `3px` 语义左竖标平面分区。<br>4) **`OmniDetailFactsGrid`**：`1px` 细网格只读矩阵 + `#f4f7fb` 子分组条 + 可折叠扩展组 + 无顶边尾条。<br>5) **`OmniDetailMiniTable`**：完整 `1px` 横竖网格线内嵌业务子表，支持整行点击穿透且划词复制不误跳。 |
| **`kit/components/OmniInputs.tsx`** | `OmniInput`、`OmniInputNumber`（增强 `disallowNegative` + `onNegativeAttempt`） | 详情快捷金额/目标抽屉开启 `disallowNegative` 即可在 `onKeyDown` 与 `onChange` 实时拦截并剥离负号，立即回调提示。 |

---

## 4. 标准落地 TSX 示例

```tsx
import { useState } from "react";
import {
  OmniDetailActionStrip,
  OmniDetailErrorBanner,
  OmniDetailFactsGrid,
  OmniDetailKpiHoverSlot,
  OmniDetailKpiStrip,
  OmniDetailMiniTable,
  OmniDetailOverview,
  OmniDetailPage,
  OmniDetailSection,
  OmniDetailSplitCanvas,
  OmniDetailSubTabs,
  OmniStatusTag,
} from "@colin9r/omni-ui-kit";

export function CustomerDetailView({ getTabContainer }: { getTabContainer: () => HTMLElement }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [visitSub, setVisitSub] = useState("visits");
  const [profileExpanded, setProfileExpanded] = useState(false);

  return (
    <OmniDetailPage
      activeTabKey={activeTab}
      onTabChange={setActiveTab}
      hideRightRailTabs={["overview"]}
      header={{
        title: "华东精密装备制造有限公司",
        avatar: "华",
        onBack: () => openCustomerListTab(),
        backTooltip: "返回客户列表",
        getPopupContainer: getTabContainer,
        titleExtra: <OmniStatusTag tone="green" text="启用" />,
        summary: "KH-20261218-0001 · 企业客户 · 私海客户 · 客户等级 S · 负责人 王明辉",
        actions: (
          <>
            <button type="button" className="oui-detail-btn is-primary" onClick={openEditPage}>编辑客户</button>
            <button type="button" className="oui-detail-btn" onClick={openTargetDrawer}>年度目标</button>
            <button type="button" className="oui-detail-btn" onClick={openHandoverDrawer}>客户移交</button>
          </>
        ),
      }}
      banner={
        failedErrors.length > 0 ? (
          <OmniDetailErrorBanner errors={failedErrors} onRetry={retryAllFailed} />
        ) : null
      }
      rightRail={{
        approval: <ApprovalPanel />,
        followup: <FollowupTimeline />,
        getPopupContainer: getTabContainer,
      }}
      tabs={[
        {
          key: "overview",
          label: "概览",
          fullBleed: true,
          hideRightRail: true,
          content: (
            <OmniDetailOverview ariaLabel="客户 360 总览">
              <OmniDetailKpiStrip
                items={[
                  { key: "target", primary: true, label: "2026 年度销售目标", value: "328.45", unit: "万元", sub: "目标 400.00 万元 · 达成 82.11%" },
                  {
                    key: "qcds",
                    render: () => (
                      <OmniDetailKpiHoverSlot
                        cardTitle="满意度多维诊断与近半年售后"
                        cardAction={<button type="button" className="oui-detail-link-btn" onClick={openQcdsTab}>进入详情 →</button>}
                        cardContent={<QcdsHoverBody />}
                        getPopupContainer={getTabContainer}
                        trigger={
                          <>
                            <span className="oui-detail-kpi-label">综合满意度</span>
                            <strong className="oui-detail-kpi-value">92.4<em className="oui-detail-kpi-unit">分</em></strong>
                            <small className="oui-detail-kpi-sub">近半年售后 1 笔 · 悬停看明细</small>
                          </>
                        }
                      />
                    ),
                  },
                  { key: "docs", label: "执行中单据", value: "3 份 / 5 笔", sub: "未完结合同 / 未完结订单" },
                  { key: "credit", label: "授信与应收健康", value: "120.00", unit: "万元", sub: "可用额度 68.50 万元 · 无逾期" },
                ]}
              />
              <OmniDetailActionStrip
                title="近期行动"
                slots={[
                  { key: "next", label: "下次跟进计划", content: "12月25日 14:00 · 确认 Q1 批量交付排期" },
                  { key: "recent", label: "最近跟进", content: "2026-12-20 · 现场拜访采购与研发负责人，确认打样合格" },
                ]}
                action={<button type="button" className="oui-detail-link-btn" onClick={openFollowupDrawer}>登记联络</button>}
              />
              <OmniDetailSplitCanvas
                left={
                  <>
                    <OmniDetailSection
                      title="在办商机"
                      badge={<span className="oui-detail-count-pill">2 项</span>}
                      actions={<button type="button" className="oui-detail-link-btn" onClick={() => setActiveTab("deals")}>查看全部商机 →</button>}
                    >
                      <OmniDetailMiniTable
                        rowKey="id"
                        dataSource={openDeals}
                        onRowClick={(deal) => openDealDetailTab(deal.id)}
                        columns={[
                          {
                            key: "title",
                            title: "商机名称",
                            render: (_, row) => (
                              <button
                                type="button"
                                className="oui-detail-mini-link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDealDetailTab(row.id);
                                }}
                              >
                                {row.title}
                              </button>
                            ),
                          },
                          { key: "stage", title: "当前阶段", dataIndex: "stage" },
                          { key: "amount", title: "预估金额", dataIndex: "amountText", align: "right" },
                        ]}
                      />
                    </OmniDetailSection>
                  </>
                }
                right={
                  <>
                    <OmniDetailSection title="授信与账期" tone="slate">
                      <OmniDetailFactsGrid columns={2} groups={creditGroups} />
                    </OmniDetailSection>
                    <OmniDetailSection
                      title="客户档案"
                      tone="slate"
                      actions={
                        <button
                          type="button"
                          className="oui-detail-link-btn"
                          aria-expanded={profileExpanded}
                          aria-controls="customer-profile-extra"
                          onClick={() => setProfileExpanded((v) => !v)}
                        >
                          {profileExpanded ? "收起档案" : "更多档案"}
                        </button>
                      }
                    >
                      <OmniDetailFactsGrid
                        columns={3}
                        groups={profileGroups}
                        extraGroups={profileExtraGroups}
                        expanded={profileExpanded}
                        extraId="customer-profile-extra"
                      />
                    </OmniDetailSection>
                  </>
                }
              />
            </OmniDetailOverview>
          ),
        },
        {
          key: "visits",
          label: "拜访与联络",
          content: (
            <div>
              <OmniDetailSubTabs
                activeKey={visitSub}
                onChange={setVisitSub}
                items={[
                  { key: "visits", label: "外勤拜访", count: 4 },
                  { key: "visitors", label: "客户来访", count: 2 },
                  { key: "maintenance", label: "联络记录", count: 9 },
                ]}
              />
              {/* 对应子列表 */}
            </div>
          ),
        },
      ]}
    />
  );
}
```

---

## 5. 反模式红线（严禁触碰）

- **严禁卡片套卡片 / 碎片块堆砌**：禁止给详情概览的每个小区块外包带圆角、边框、阴影和灰缝的独立 `<Card>`，必须用三层平面（KPI 一体带 + 浅蓝焦点横带 + 贯穿中轴十字双域）替代。
- **严禁概览单列竖状长条排布**：禁止将商机、目标、授信、档案从头竖排到底，必须在宽屏启用贯穿中轴十字双域并由容器查询 `@container` 在 `< 960px` 自动降级单列。
- **严禁纯白无区隔排版**：去掉卡片后必须通过色域底色差（左纯白 `#ffffff` vs 右极淡冷灰 `#f8fafd` + 顶部浅蓝行动横带）、`1px` 贯穿分割线、`3px` 语义左竖标及 `1px` 档案细网格建立清晰视觉层级。
- **严禁在概览 Tab 挂载右侧审批/跟进栏**：概览页必须释放 100% 全宽；右侧辅助栏仅按需出现在非概览子页签。
- **严禁页头与正文重复放置相同业务动作**：右上角顶栏已有「年度目标」「客户移交」「编辑」时，正文区禁止再放同功能按钮。
- **严禁内嵌子表缺少竖线或不支持点击穿透**：概览中的商机、订单等轻量业务表必须具备完整 `1px` 横竖网格线，且点击行/名称链接能穿透进入对应实体详情页签（同时保护划词复制不误跳转）。
- **严禁详情数值输入只在提交时拦截负数**：年度目标、金额、数量等非负输入必须启用 `disallowNegative` 实时按键与变更拦截。
- **严禁同页多请求失败上下叠放多条报错横幅**：必须收敛为单条 `OmniDetailErrorBanner` 与单一重试入口。
- **严禁在详情样式中编写嵌套 `:has()`**：避免浏览器静默丢弃整条 CSS 规则；禁止为全幅概览与 TabPane 叠加双重 padding。
- **严禁给顶栏无边框返回箭头加外框或向上弹出 Tooltip**：返回箭头必须保持 `28×28` 零外框 + 向下弹出 Tooltip（`position="bottomLeft"`），严禁被顶部工作区页签栏遮挡。

---

## 6. 详情页上线前验收门禁清单

每次新建或重构企业级实体详情页后，交付前须逐项核验并通过以下门禁：

- [ ] **契约单测全绿**：运行 `vitest run <target-dir>/tests/oui-detail.contract.test.tsx <target-dir>/tests/oui-shield.contract.test.tsx`，双锁隔离、零嵌套 `:has()` 与全部详情交互契约 100% 通过；
- [ ] **独立页签与无边框返回箭头合规**：详情在独立工作区页签打开；顶栏返回箭头 `28×28` 无外框、右侧 `1×16` 细竖线、向下 Tooltip 不被顶栏裁切；无外层横向滚动条；
- [ ] **概览无右栏全宽平面架构达标**：概览页签不展示右侧审批/跟进栏，完整呈现「KPI 一体带 → 浅蓝焦点行动横带 → 左纯白 / 右冷灰贯穿中轴十字双域」，零卡片套娃、零单列竖排、零与顶栏重复的操作按钮；
- [ ] **非概览子页签右栏与二级子 Tab 正常**：切换至订单/拜访等非概览子页签时按需挂载 `OmniDetailRightRail` 且支持折叠/展开；多同类子视图已用 `OmniDetailSubTabs` 收口并支持方向键切换；
- [ ] **档案网格与内嵌穿透子表达标**：客户档案与授信均采用 `OmniDetailFactsGrid` 完整 `1px` 细网格 + 子分组条 + 更多/收起切换；在办商机等内嵌表具备完整 `1px` 横竖网格线，点击行或名称可穿透至目标实体详情且划词复制不误跳；
- [ ] **Hover 诊断浮卡与数值防负数监听生效**：KPI 悬停/聚焦浮卡落于页签容器内且不越界；年度目标等非负快捷抽屉开启 `disallowNegative`，键入或粘贴负号实时拦截并即时提示；
- [ ] **聚合错误与中文日志合规**：多接口并发失败时仅呈现单条 `OmniDetailErrorBanner` 并可一键重试；日志页签零英文列名与技术字段泄露。
