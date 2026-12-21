---
name: omni-dashboard-charts
description: 构建企业级高密度经营看板与 1:1 抗形变 SVG 图表。规范 OmniResponsiveSvg（ResizeObserver 优先读 el.clientWidth）、toLayoutPoint 缩放态 Tooltip 坐标逆算、窄屏刻度防碰撞、经营看板五层信息架构以及多页签工作区页签内浮层边界约束。
---

# Omni UI Kit 经营看板与 SVG 1:1 抗形变图表规范 (`omni-dashboard-charts`)

本 Skill 用于指导企业级经营看板、数据分析模块与自研轻量 SVG 图表的架构设计与工程落地，重点攻克中后台看板中最隐蔽的三大线上缺陷：**SVG 坐标文字/圆点非等比拉伸形变、`html { zoom }` 缩放态 Tooltip 漂移、以及多页签工作区弹窗/抽屉越界遮挡导航**。

套件提供响应式 SVG 容器和指针坐标换算。坐标轴、图元、数据映射和交互由调用方实现。

配套资产：
- 抗形变 SVG 容器与坐标逆算工具：[OmniResponsiveSvg.tsx](../../kit/components/OmniResponsiveSvg.tsx)
- Semi `html { zoom }` 浮层补丁：[@douyinfe__semi-ui@2.105.2.patch](../../kit/patches/@douyinfe__semi-ui@2.105.2.patch)
- 工具栏筛选组件参考：[omni-pickers-suite](../omni-pickers-suite/SKILL.md)

---

## 1. SVG / 图表 1:1 抗形变铁律

### 1.1 根因与绝对禁令
手写或定制 SVG 图表最常见的反模式是写死 `viewBox="0 0 640 230"` 再叠加 `preserveAspectRatio="none"` 与 `style={{ width: "100%", height: 230 }}`。一旦用户切换大屏/窄屏、折叠左侧菜单或切换页面缩放档位，浏览器会对整个 SVG 坐标系做非等比拉伸，导致：
- X/Y 轴刻度数字与图例文字被拉扁或拉宽发糊；
- 折线图数据圆点 `<circle>` 畸变为椭圆；
- 虚线网格 `strokeDasharray` 疏密失真。

**绝对禁令**：**严禁对任何包含坐标轴文字、数据圆点、虚线网格、柱体圆角或标注的 SVG 图表设置 `preserveAspectRatio="none"`。**

### 1.2 `OmniResponsiveSvg` 标准工程实现
所有自研 SVG 折线图、柱状图、组合图、迷你趋势图（Sparkline）与漏斗图必须包裹在 `OmniResponsiveSvg` 中：

1. **优先读取 `el.clientWidth`（免疫 `html { zoom }` 差异）**：
   - 使用 `ResizeObserver` 监听图表舞台容器尺寸变化；
   - 读取宽度时**优先取 `containerEl.clientWidth`**（不同浏览器在 `html { zoom }` 下对 `entry.contentRect.width` 的返回值存在缩放与未缩放分歧，而 `el.clientWidth` 始终稳定返回 CSS 布局像素宽）。
2. **1:1 同步 `width` / `height` / `viewBox`**：
   - 渲染 `<svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">`，保证在任意视口、侧栏折叠与全局缩放下，屏幕变换矩阵 **`CTM.a === CTM.d`**（横向/纵向形变比恒为 **`1.000`**）。
3. **动态坐标计算与原生浮层槽**：
   - 通过 render function `({ width, height, scaleX, scaleY }) => (...)` 按实时 `width` 重新计算绘图边距（`padLeft` / `padRight`）、X 轴步距、折线路径与圆点坐标，而非靠 CSS 硬拉伸画布；
   - 可选传入 `overlay` 属性将悬停 Tooltip 渲染于同一 stage 容器内的 SVG 之上，与 `toLayoutPoint` 坐标原点天然一致。

```tsx
import { OmniResponsiveSvg, toLayoutPoint } from "@/omni-ui-kit/components";

<OmniResponsiveSvg height={236} minWidth={280} overlay={tooltipNode}>
  {({ width, height }) => {
    const pad = { top: 18, right: 16, bottom: 28, left: 52 };
    const plotW = Math.max(width - pad.left - pad.right, 1);
    const plotH = Math.max(height - pad.top - pad.bottom, 1);
    const step = plotW / Math.max(series.length, 1);
    const compactTick = step < 40;
    // 按 plotW / plotH 精确绘制网格、柱体、折线、圆点与刻度文字
    return <g>{/* ... */}</g>;
  }}
</OmniResponsiveSvg>
```

---

## 2. `html { zoom }` 缩放态 Tooltip 坐标逆算 (`toLayoutPoint`)

当宿主应用启用 `html { zoom }`（例如 `1.1` / `1.28` 适配高分屏）时，鼠标指针事件 `e.clientX - rect.left` 返回的是**缩放后的视口像素**，而容器内部绝对定位 Tooltip 的 `left / top` 属于**未缩放 CSS 布局像素**。直接相减会导致鼠标越往右/下移动，Tooltip 漂移越远。

**强制工程解**：统一使用 `OmniResponsiveSvg.tsx` 导出的 **`toLayoutPoint(stageEl, clientX, clientY)`**（返回 `OmniLayoutPoint: { x, y, scaleX, scaleY, width, height }`）：

```ts
// 用法示例：在鼠标移动事件中换算精准布局坐标
const pt = toLayoutPoint(stageEl, event.clientX, event.clientY);
// pt.x = (clientX - rect.left) / (rect.width / stageEl.clientWidth)
// pt.y = (clientY - rect.top) / (rect.height / stageEl.clientHeight)
```

**Tooltip 定位落地规范**：
- 将 `pt.x` / `pt.y` 结合 `pt.width` / `pt.height` 做一次容器边界防溢出钳位（如距右边界不足 Tooltip 宽时自动向左翻转 `pt.x - tooltipW - 12`）；
- Tooltip 容器设置 `pointer-events: none`，避免悬停闪烁抖动；
- 金额、数量、占比数字统一声明 `font-variant-numeric: tabular-nums`。

---

## 3. 窄屏刻度防碰撞与数据可读性策略

当用户把窗口拉窄、在双栏看板中展示 12 个月/30 天序列或展开右侧抽屉挤压主区时，必须依据实时 `step = plotW / count` 自动降级刻度密度：

| 单步宽度 `step` | 刻度文案与字号策略 | 示例 |
| :--- | :--- | :--- |
| **`step >= 56px`**（宽裕） | 展示完整周期标签，`11.5px` | `2026-10`、`26-10` |
| **`40px <= step < 56px`**（常规） | 展示精简标签，`11px` | `26/10`、`10月` |
| **`step < 40px`**（紧凑/窄屏） | 切换最短标签（`10月` / `10/1`）+ **`10.5px`** 字号；若仍 `< 26px` 则按 `Math.ceil(28 / step)` 步长抽稀显示首尾与关键节点 | `1月 · 3月 · 5月 … 12月` |

其他数值可读性约定：
- **Y 轴刻度**：采用易读紧凑量纲（如 `万` / `K` / `%`），避免左侧标签超过 6 位撑爆 `padLeft`；
- **等宽对齐**：所有 KPI 卡片主值、坐标轴数字、排行榜金额与环比涨跌幅统一启用 `font-variant-numeric: tabular-nums`。

---

## 4. 高密度经营看板五层信息架构

构建 CRM / ERP / 财务 / 供应链等高密度经营驾驶舱时，按以下五层从概览到明细递进排布：

1. **第一层 · 顶部单行筛选控制条（`sm` `28px` 高度）**：
   - 左侧：分段期间切换（`role="tablist"`，如近 3/6/12 月）+ `OmniSelect` / `OmniOrgMemberPicker`（`size="sm"`，默认 `clean` 白底细竖线）+ 统计口径时间窗口标牌；
   - 中间：大段弹性留白；
   - 右侧：次级业务快捷入口 + `1px × 16px` 细竖线 + 紧凑图标刷新组。
2. **第二层 · 核心 KPI 指标条（4 格等宽）**：
   - 等宽大号主数值 + 环比/目标完成进度条或原币明细胶囊；点击卡片直接下钻凭证明细弹窗。
3. **第三层 · 主视觉双栏（约 `1.65 : 1`）**：
   - 左栏：`OmniResponsiveSvg` 趋势折线/柱状组合图，右上角支持「趋势图 / 月度数据表」一键双切；点击单月柱体/节点跨模块联动过滤下方看板；
   - 右栏：构成环形图或占比进度条列表（同样严禁非等比拉伸）。
4. **第四层 · 并排双 TOP 榜单（`1 : 1`）**：
   - 顶部采用分段 Tab 切换口径（如销售额 / 销售量、订单额 / 回款额 / 覆盖客户）；
   - 行内采用**三列两行结构**（名次徽标 + 主体两行名称与占比进度条 + 右侧固定动作按钮），防止长客户名/物料名挤压数值与按钮；点击行或按钮居中弹窗查看明细凭证。
5. **第五层 · 底部全量明细排行榜**：
   - 固定可见行数高度（如 10 行）+ 吸顶表头 + 滚动加载 + 搜索/筛选 + 导出；点击实体名称打开右侧速览抽屉。

---

## 5. 多页签工作区浮层边界约束

在具备顶部多页签栏与左侧主导航的中后台工作区中，看板下钻弹窗（`Modal`）、居中选人弹窗（`OmniOrgMemberPicker displayMode="modal"`）以及实体速览抽屉（`Drawer`）严禁直接挂到 `document.body` 盖住全局导航：

1. **强制传入 `getPopupContainer`**：显式挂载到当前激活页签的内容容器 DOM（`position: relative; overflow: hidden;`）；
2. **遮罩与包装层锁定容器内部**：通过 `position: absolute; inset: 0;` 将遮罩层、居中弹窗与右侧抽屉四边严格约束在当前页签内；
3. **居中弹窗安全滚屏**：设置 `centered` + `align-items: safe center` + `max-height: 100%` + 弹窗 body 内部滚动，绝不顶穿顶部页签栏或裁切底部确认按钮；
4. **切签无损保留现场**：切换至其他业务页签时，当前页签内的下钻弹窗或抽屉随原页签自然隐藏，切回原页签无损恢复上下文。

---

## 6. 经营看板与图表量化验收门禁

每次完成看板或 SVG 图表开发，必须在真实浏览器中逐项实测并记录：

- [ ] **静态零禁令**：代码全文检索不存在 `preserveAspectRatio="none"`；
- [ ] **1:1 抗形变实测**：在宽屏、窄屏、侧栏收起/展开以及全局 `html { zoom }` 各档位下，检测 `const ctm = svg.getScreenCTM(); Math.abs(ctm.a / ctm.d - 1) < 0.001`；
- [ ] **数据点正圆实测**：折线图数据圆点 `<circle>` 的 `getBoundingClientRect()` 满足 `Math.abs(rect.width - rect.height) <= 0.5`；
- [ ] **缩放态 Tooltip 零漂移**：在非 `1.0` 缩放档位下将鼠标悬停至图表中部与最右侧节点，Tooltip 紧贴对应数据点无偏移、无裁切；
- [ ] **窄屏刻度零重叠**：将容器压缩至 `<= 420px` 展示 12 期数据时，X 轴相邻刻度文字外接矩形无相交重叠；
- [ ] **页签内浮层零越界**：打开下钻弹窗与速览抽屉，四边完整落于工作区页签容器内部，顶部页签栏与左侧主导航栏保持清晰可见且可随时切换。
