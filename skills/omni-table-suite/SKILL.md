---
name: omni-table-suite
description: 在企业级中后台落地高密度抗污染标准列表与数据表格体系（OmniDataTable、OmniSegmentTabs、OmniStatusTag），统一去纯标题页头 20px 呼吸顶距、四段式 28px 工具栏与筛选去重红线、六件套与三档量级表头漏斗（复用 OmniOrgMemberPicker / OmniTreeSelect）、紧密 2px 排序双箭头、真自适应列宽防框外孤儿省略号、方案 A 行内操作列与 416px 精密图例字段抽屉、中间手输跳页大表分页器及五态品牌空态插槽。
---

# Omni UI Kit 高密度企业列表套件规范 (`omni-table-suite`)

本 Skill 沉淀 `omni-ui-kit` 的**企业级高密度标准数据列表体系（`OmniDataTable` + 12 条全局列表硬规范）**，用于指导前端工程师与 AI 编码代理在任意 React 19 + Semi Design 中后台（CRM / ERP / SCM / 运营管理台）中统一落地高密度业务列表，彻底消除“顶部筛选项与表头筛选重复堆砌、标签边框外冒出孤儿省略号、排序箭头松散漂移、十万级大表分页难以直达、字段抽屉穿透页签栏”等常见中后台列表顽疾。

配套资产：
- 高密度企业列表离线交互演示：[omni-table-showcase-demo.html](../../demos/omni-table-showcase-demo.html)
- 权威类型与 Props 契约：[OmniDataTable.types.ts](../../kit/components/OmniDataTable.types.ts)
- 列表专属防污染样式：[oui-table.css](../../kit/styles/oui-table.css)
- 列表抗污染与交互契约单测：[oui-table.contract.test.tsx](../../kit/tests/oui-table.contract.test.tsx)
- 关联前置技能：[omni-ui-kit-core](../omni-ui-kit-core/SKILL.md) · [omni-pickers-suite](../omni-pickers-suite/SKILL.md)

---

## 1. 页面壳层、20px 呼吸顶距与分段状态 Tab（规范 1–2）

### 1.1 去纯标题大页头与 20px 呼吸顶距
- 在多页签工作区或侧栏导航已明确页面名称的场景中，**严禁在列表上方再叠放一块重复的纯标题大卡片页头**（包含业务操作按钮或全局统计摘要的复合头部除外）。
- 列表滚动容器顶部统一保持 **`20px` 呼吸留白**（由内容区滚动容器 `padding-top: 20px` 承担），**严禁给外层 `<main>` 或多页签容器添加 `margin-top`**，避免页签内抽屉与弹窗遮罩顶部露出白缝或引发滚动裁切死区。

### 1.2 统一分段状态 Tab（`.oui-segment-track` / `OmniSegmentTabs`）
- 全站列表顶部的状态分桶切换统一采用 **`.oui-segment-track` + `.oui-segment-tab`**（语义无障碍结构 `role="tablist"` + `button[role="tab"][aria-selected]`）与 **`.oui-segment-count`** 等宽数字计数徽标（`font-variant-numeric: tabular-nums`）。
- 通过 `OmniDataTable` 的 `segmentTabs`、`activeSegmentKey`、`onSegmentChange`、`segmentExtra` 一键驱动（独立使用场景也可直接渲染 `OmniSegmentTabs`）。
- **严禁**使用 `RadioGroup` 按钮组或页面私有样式另起炉灶替代分段状态 Tab。

---

## 2. 四段式 28px 工具栏与筛选去重红线（规范 3）

列表工具栏（`.oui-toolbar`）所有控件高度恒锁 **`28px`**（不随数据行密度变化），严格遵循「左筛选 → 中留白 → 右业务动作 → 末尾固定图标组」四段式布局：

```text
[ 28px 模糊搜索 ] [ 特定专属快捷项* ] [ 高级筛选 ]    ←── 大段弹性留白 ──→    [ 次级按钮 ] [ 主操作按钮 ] | [ 刷新 | 列设置 ]
```

1. **左侧筛选区（`.oui-toolbar-filters`）与去重铁律**：
   - 组成：`28px` 模糊搜索框（`.oui-table-search`，`searchable` / `searchValue` / `onSearchChange`）+ 特定专属快捷项（`specificFilters`）+ 高级筛选入口（`advancedFilterEnabled`）。
   - **筛选去重红线（严禁重复平铺）**：`specificFilters` 槽位**仅限**以下三类控件：
     1. 表头无对应列的视角开关（如「只看关注」「仅看我的待办」）；
     2. 影响全表数据口径的全局作用域切换器（如「销货组织」「财务账套」）；
     3. 业务明确裁定“每次进页必点”的 1–2 个高频快捷项。
   - **表头已具备漏斗筛选的常规业务列（如客户等级、负责人、资源状态、行业、审批状态等），严禁在顶部工具栏重复平铺下拉框！**
2. **中间弹性留白**：通过右侧 `.oui-toolbar-actions { margin-left: auto }` 隔开查询与操作，严禁将业务按钮堆到左侧。
3. **右侧 `2px` 商务微圆角业务按钮（`actions`）**：
   - 与详情页操作栏共用同一套 `2px` 商务微圆角语言：主操作按钮用品牌主色实心（`.oui-btn-tool.is-primary`），次级按钮用浅灰蓝轻底（`.oui-btn-tool`，`background: #f3f6fa; color: #253649;`），悬停显现细边框并切品牌主色。
4. **末尾固定双联图标组**：
   - 业务按钮与末尾功能组之间以 **`1px × 16px`** 细竖线（`.oui-fixed-divider`）分隔；
   - `刷新`（`onRefresh`）与 `列设置`（`enableColumnSettings`）收口为 **`#f5f7fb` 轻灰底双联图标胶囊**（`.oui-fixed-group`），永久固定在工具栏最右末尾，严禁移离或拆散。

---

## 3. 六件套闭环、三档量级表头漏斗与紧密排序双箭头（规范 4）

### 3.1 六件套完整闭环
全站所有业务数据列表（**含客户端分页与服务端分页**）必须统一基于 `OmniDataTable` 落地并完整具备以下六项能力，禁止缺项或自建裸 `<table>` 替代：
1. **列表头筛选**（漏斗面板）
2. **列表头排序**（支持多列组合排序）
3. **模糊搜索**（工具栏左侧）
4. **高级筛选**（多条件组合过滤）
5. **刷新**（末尾双联组左侧）
6. **列设置**（末尾双联组右侧，打开 416px 字段设置抽屉）

### 3.2 三档量级表头漏斗与专属选择器复用
通过列配置 `column.filter`（`OmniTableColumnFilterConfig`）声明表头筛选，枚举维度按选项量级**自动三档升级**，高基数组织/分类维度直接复用 `omni-pickers-suite` 成熟组件：

| 量级 / 维度 | `filter.type` 配置 | 表头漏斗交互形态与硬要求 |
| :--- | :--- | :--- |
| **≤ 8 项枚举** | `type: "enum"`, `options` | **第一档 · 极简直列复选**：直接列出全部选项复选框，不堆砌多余搜索框，点选即筛 |
| **9–50 项枚举** | `type: "enum"`, `options` | **第二档 · 搜索增强多选**：内建关键词实时搜索 + `.oui-hl` 命中高亮 + 全选/清空 + 「仅看已选」过滤 |
| **> 50 项枚举** | `type: "enum"`, `remoteSearch` | **第三档 · 远程防抖懒加载**：防抖调用 `remoteSearch({ keyword, page, pageSize })`，底部提供「加载更多」（`.oui-hf-loadmore`）与总条数反馈 |
| **人员 / 部门列** | `type: "org-member"`, `departments`, `orgSelectionMode` | **直接复用 `OmniOrgMemberPicker` 双栏组织选人浮层**（左部门树 + 右员工列表 + `26×26` 正圆微头像），杜绝超长扁平下拉拉人 |
| **多级层级分类列** | `type: "custom"`, `renderPanel` | **直接复用 `OmniTreeSelect`**（缩进引导竖线 + 三态复选 + 路径高亮搜索） |
| **文本 / 数值列** | `type: "text" \| "number"` | 支持包含、等于或大于/小于阈值筛选 |

> **服务端分页字典解耦铁律**：使用 `serverPagination` 时，枚举列的 `options` 必须来源于稳定的字典接口或远程查询，**严禁从当前页 `dataSource` 行数据中去重反推选项**（否则切换页码或加筛选后，其他合法枚举项会从漏斗中消失）。

### 3.3 紧密 2px 排序双箭头与激活条件 Chips 条
- **紧密 `2px` 排序双箭头**：表头排序图标容器 `.oui-sort-carets` 严格锁定上下两枚箭头各 **`8×5px`**、竖向间距 **`gap: 2px`**、整体总高 **`12px`**，且容器与内层 `<span>` 强制 **`line-height: 0; font-size: 0;`**，彻底杜绝默认行高撑开导致上下箭头松散飘离。
- **多列组合排序优先级**：支持多列叠加排序，激活列头右侧紧凑展示优先级序号徽标（`.oui-sort-rank`，如 `1`、`2`）。
- **激活查询 Chips 条**：所有已生效的搜索词、表头漏斗与高级筛选条件统一收敛于表头上方 `.oui-chips-bar`，每项以 `.oui-query-chip` 呈现并支持点击官方 `IconClose` 单个移除或右侧「一键清空」。

---

## 4. 高密度网格、三档行高与冻结列阴影（规范 5）

- **清爽网格基线**：表头背景 `#f7f9fc`（`--oui-head-bg`），列间与行间采用清晰的 `1px solid #eef1f6`（`--oui-grid-line`）细线，偶行极浅斑马纹 `#fafcfe`。
- **自动消双线与冻结阴影**：表格末列以及紧挨右冻结操作列的前导列（`.is-before-fixed-right`）自动移除 `border-right` 避免出现双重竖线；左冻结末列（`.is-fixed-left-last`）与右冻结操作列（`.is-fixed-right`）以 `2px solid #dce3ee` 界定，横向滚动时自动按 `.has-scroll-left` / `.has-scroll-right` 浮现柔和边界投影。
- **三档扫描密度（`density`）**：
  - `compact`（紧凑）：数据行 **`32px`** / 表头 `30px`（超大数据密集巡检）；
  - `normal`（标准，默认）：数据行 **`36px`** / 表头 `32px`（常规企业列表主力档）；
  - `loose`（宽松）：数据行 **`42px`** / 表头 `34px`（含双行副文案或大屏舒适浏览）。
- **行悬停亮边**：鼠标悬停行时整行铺设极浅品牌底，并在首列内侧点亮 **`2px` 品牌主色亮边**（`box-shadow: inset 2px 0 0 var(--oui-brand)`）。

---

## 5. 七类单元格排版、真自适应列宽与防框外孤儿省略号铁律（规范 6）

### 5.1 七类标准单元格排版规范

| 单元格类型 | 统一排版规范与组件复用 |
| :--- | :--- |
| **1. 业务编码** | 等宽数字（`tabular-nums` / monospace）展示 + 悬停/行内一键复制图标 |
| **2. 主实体名称** | 品牌主色可点击直达详情（不再在操作列单独占「详情/查看」按钮）+ 右侧亮/暗星标关注图标 |
| **3. 人员 / 负责人** | 复用 `omni-pickers-suite` 的 **`20×20px` `50%` 正圆 `1px` 同色细环微头像**（`.oui-avatar`）+ 姓名 |
| **4. 语义状态** | **严禁纯文字**；统一使用 **`OmniStatusTag`**（`.oui-status-tag`，六色 `OmniStatusTone = "green" \| "blue" \| "indigo" \| "amber" \| "red" \| "grey"` + 可选 `6×6px` 状态点），同时保持排序/筛选/导出走纯中文标签 |
| **5. 数值 / 金额 / 占比** | 列声明 `align: "right"`（`.is-num`），强制右对齐 + `font-variant-numeric: tabular-nums` |
| **6. 行内二值开关** | 直接复用 Semi 原生 **`small (26×16px)`** 纯净 `<Switch>`，**严禁在胶囊内塞入「启用/停用」等双字中文**导致竖排折行裁切 |
| **7. 文本 / 日期时间** | 单行省略 + `title` 悬浮查看完整内容；日期时间启用 `tabular-nums` 齐平 |

### 5.2 真·自适应列宽 + 防框外孤儿 `...` 铁律
- **真·自适应列宽**：当某列未设置用户自定义像素宽（即 `customWidth === null`，字段抽屉显示 `自适应`）时，`OmniDataTable` 依据列头标题、本页单元格文本（优先取 `column.measureText`，否则取 `getValue`/`dataIndex`）与内置图标开销，在 `[minWidth, maxWidth]` 区间内自动撑全列宽，常规视口下免截断。
- **杜绝 Tag 边框外冒出孤儿 `...`**：
  - 凡渲染 `OmniStatusTag` 或状态芯片的列，必须显式声明 **`isTagCell: true`**；
  - CSS 层对 `td.is-tag-cell` 强制 **`text-overflow: clip !important`**（禁止 `<td>` 自身在芯片边框右侧追加孤儿省略号）；
  - `.oui-status-tag` 锁定 `max-width: 100%; overflow: hidden;`，内部文字包裹在 **`.oui-tag-text`**（`min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`）并设置原生 `title` 提示全文。即使用户手动把状态列拖窄到极小宽度，省略号也严格内敛在芯片圆角边框内部，视觉干净利落。

---

## 6. 方案 A 行内操作列与宽屏防拉伸（规范 7）

- **右冻结 + 极简无底色文字**：通过 `rowActions` 与 `visibleRowActionCount`（默认 `1`，推荐仅外露最高频主操作如「编辑」，进入详情统一点击主实体名称）生成右侧冻结操作列。
- **精细间距与细竖线**：行内按钮（`.oui-act-btn`）采用无底色品牌文字（`height: 24px; padding: 0 5px; border-radius: 4px; font-weight: 500`，hover 显 `8%` 语义浅底），相邻动作之间以 **`1px × 12px`** 细竖线（`.oui-act-sep`）分隔。
- **「更多 ⌄」贴底菜单与危险项必沉底红线**：超出 `visibleRowActionCount` 的次级操作统一收口进「**更多 ⌄**」贴底下拉菜单（`.oui-more-menu`，替代纯 `...` 图标）；**只要行内存在任意常规主操作，所有带有 `danger: true` 的危险操作（如删除、作废、移出）一律强制沉入「更多 ⌄」底部红字区**（上方以 `.oui-more-divider` 分隔并以 `.is-danger` 红字警示），严禁在行内直接外露危险按钮。
- **宽屏防拉伸红线**：当视口可用宽度大于各列总宽时，多余宽度**仅按比例分摊给非操作数据列**，**严禁拉伸右冻结操作列**导致操作按钮右侧留出大块荒漠空白。

---

## 7. 动态批量勾选动作条（规范 8）

- 开启 `selectable` 后，首列渲染三态复选框（`.oui-table-cb`，支持当前页全选 / 半选官方 `IconMinus` / 取消全选）。
- **零勾选零占位**：当 `selectedRowKeys.length === 0` 时，不渲染任何空槽或占位高度；
- **勾选即浮现**：勾选 `≥ 1` 项后，在工具栏下方立即展开品牌浅底批量操作条（`.oui-batch-bar`），高亮显示「已选 N 项」、业务批量操作按钮（`batchActions`，危险动作自动应用 `.is-danger` 红框警示）及「取消选择」链接。

---

## 8. 页签内 416px 精密图例字段设置抽屉（方案 A，规范 9）

点击工具栏最右端列设置按钮，在当前工作区页签容器内部右侧滑出 **`416px` 精密图例抽屉**（`.oui-drawer`，`enableColumnSettings` 默认 `true`）：

1. **顶部检索与实时统计**：提供字段名搜索框 + 「仅看已显」快速切换，下方展示 `已显 / 冻结 / 锁定` 实时等宽统计条（`.oui-col-summary`）。
2. **精密图例表头与 38px 紧凑行**：主体面板（`.oui-col-panel`）顶部固定图例行 `字段名称 / 显 / 锁 / 冻 / 宽度`（`.oui-col-header`），每列占 `38px` 紧凑行（`.oui-col-row`），左冻结列左侧带有 `2px` 品牌主色竖条标识（`.is-pinned`）。
3. **拖拽排序与防越界保护**：支持原生拖拽排序调整列次序；被锁定列（`locked: true`）自动拦截跨位越界拖动；关键主列（`hideable: false`）禁止误隐藏。
4. **双击宽度标签改像素 / 恢复自适应**：最右侧宽度列默认展示 `自适应`（自定义像素时展示如 `160px` 并点亮 `.is-custom`）；**双击宽度标签**弹出紧凑输入编辑自定义像素值，或一键恢复 `自适应`。
5. **恢复默认可撤销**：抽屉底栏提供「恢复默认」重置全部列偏好，并在重置后给出可即时「撤销」的安全回退提示。
6. **右贴边零圆角与蒙层覆盖铁律**：右滑抽屉本体强制 **`border-radius: 0`**（右侧贴边严禁出现圆角），半透明遮罩层须 100% 覆盖表格数据区、粘性表头与左右冻结列。若宿主采用 Semi `<SideSheet getPopupContainer={...}>` 实现页签内字段抽屉，注意 Semi 会在传入 `getPopupContainer` 时将容器类从 `.semi-sidesheet-fixed`（自带 `z-index: 1000`）切换为 `.semi-sidesheet-popup`（`z-index: auto`），**必须在宿主容器 CSS 中显式提升 `.semi-sidesheet` 的 `z-index`（如 `1200`）并将 `.semi-sidesheet-inner` 的 `border-radius` 归零**，防止蒙层被表格固定列遮挡或右侧出现圆角。

---

## 9. 底部分页器中间手输跳页（规范 10）

底部分页栏（`.oui-table-footer`）统一采用「左轻量说明（可选 `footerHint`）+ 右紧凑大表分页器（`.oui-pagination-wrap`）」结构，彻底抛弃在十万级数据下冗长难用的多页码按钮排阵：

```text
共 128,450 条    [ 20 条/页 ⌄ ]    <  [  1248  ] / 6423  >
```

- **组成元素**：`共 X 条`（等宽数字 `.oui-total-text`）+ Semi 原生贴底每页条数选择器（`pageSizeOptions`）+ 上一页 `<` + **中间手输页码输入框 `.oui-page-input`** + `/ 总页数` + 下一页 `>`。
- **大页数自动扩宽铁律**：
  - 总页数 `< 100`：默认宽度 **`40px`**；
  - 总页数 `≥ 100`（三位数）：自动附加 `.is-wide-3`，宽度扩至 **`48px`**；
  - 总页数 `≥ 1000`（四位数及以上）：自动附加 `.is-wide-4`，宽度扩至 **`62px`**，杜绝千页/万页数字被输入框截断。
- **校验与双模式**：按下 `Enter` 或失焦自动解析并钳位至 `[1, totalPages]` 触发跳转（非法输入自动回弹至当前页码）；传入 `serverPagination` 走受控服务端分页，省略则自动启用客户端分页。

---

## 10. 五态完整覆盖与品牌空态插槽（规范 11）

任何列表页面都严禁仅渲染干瘪的“暂无数据”纯文字。`OmniDataTable` 原生闭环覆盖以下五种界面状态：

| 状态 | 触发条件 | 标准视觉与交互行为 |
| :--- | :--- | :--- |
| **1. 有数据态** | `!loading && !error && rows.length > 0` | 渲染高密度网格、冻结列与底部分页器 |
| **2. 骨架屏加载态** | `loading === true` | 按可见列比例渲染柔和流光骨架条（`.oui-skel-bar`），稳住列表高度防首屏跳动 |
| **3. 空列表态** | `!loading && !error && rows.length === 0` 且无筛选条件 | 居中展示空态插画 + 主副文案（`emptyTitle` / `emptyCaption`）+ 可选引导动作（`emptyAction`，如「新建客户」） |
| **4. 筛选无结果态** | `!loading && !error && rows.length === 0` 且存在搜索/筛选条件 | 自动切换 `variant="search"` 插画与引导文案，并提供「一键清空筛选」按钮 |
| **5. 请求失败合并重试态** | `Boolean(error)` | 合并整表体区域展示错误插画（`variant="error"`）+ 明确错误说明 +「重新加载」按钮（`onRetry`） |

**品牌空态插槽（`renderStateArtwork`）**：
通过 `renderStateArtwork={(variant) => ...}`（`variant: "empty" | "search" | "error"`）无侵入接入宿主品牌插画（例如在星云精密项目中直接接入 `<BrandMascot variant={variant} />` 与标准品牌插画诙谐文案），保持组件库跨项目零品牌硬编码。

---

## 11. 四层防污染装甲与页签内浮层约束（规范 12）

1. **双锁样式隔离**：`oui-table.css` 全部规则严格收敛在 **`.oui-root[data-oui="1"]`**（列表本体、工具栏、分页栏、416px 抽屉）与 **`.oui-portal[data-oui-portal="1"]`**（表头三档漏斗、高级筛选、「更多 ⌄」下拉菜单、条数选择器），既稳压宿主全局 `table/th/td/button/input` 重置样式，又绝不反向影响宿主既有未改造原生表格。
2. **样式导入顺序（严格按序）**：
   ```ts
   import "@/omni-ui-kit/styles/oui-tokens.css";
   import "@/omni-ui-kit/styles/oui-shield.css";
   import "@/omni-ui-kit/styles/oui-pickers.css";
   import "@/omni-ui-kit/styles/oui-table.css";
   ```
3. **页签内浮层强制锁定**：多页签工作区使用 `OmniDataTable` 时**必须传入 `getPopupContainer`** 指向当前激活页签容器 DOM（`position: relative; overflow: hidden;`），确保表头漏斗、组织选人浮层、「更多 ⌄」菜单及 416px 字段设置抽屉四边完整落于当前页签内部，切换页签时自然随原页签隐藏、严禁穿透遮挡顶部页签栏或左侧导航。

---

## 12. 快速集成参考片段

```tsx
import {
  OmniDataTable,
  OmniStatusTag,
  OmniSelect,
  type OmniTableColumn,
  type OmniRowAction,
} from "@/omni-ui-kit/components";

interface CustomerRow {
  id: string;
  code: string;
  name: string;
  grade: "A" | "B" | "C";
  ownerName: string;
  status: "active" | "warning" | "frozen";
  statusLabel: string;
  annualAmount: number;
}

const columns: OmniTableColumn<CustomerRow>[] = [
  { id: "code", title: "客户编码", dataIndex: "code", fixed: "left", locked: true, minWidth: 148 },
  {
    id: "name",
    title: "客户名称",
    dataIndex: "name",
    fixed: "left",
    hideable: false,
    minWidth: 200,
    maxWidth: 320,
    sortable: true,
    render: (_, row) => (
      <a className="oui-entity-link" onClick={() => openDetail(row.id)}>
        {row.name}
      </a>
    ),
  },
  {
    id: "grade",
    title: "客户等级",
    dataIndex: "grade",
    isTagCell: true, // 必填：开启 td.is-tag-cell 防 Tag 框外孤儿 ...
    sortable: true,
    filter: {
      type: "enum", // ≤8 项自动启用第一档极简直列复选
      options: gradeDictOptions, // 来自稳定字典接口，严禁从当前页反推
    },
    render: (_, row) => <OmniStatusTag tone="blue" text={`${row.grade} 类核心客户`} />,
  },
  {
    id: "ownerName",
    title: "负责人",
    dataIndex: "ownerName",
    filter: {
      type: "org-member", // 高基数人员列直接复用 OmniOrgMemberPicker 双栏选人
      departments: orgDepartments,
      orgSelectionMode: "multi-user",
    },
  },
  {
    id: "status",
    title: "资源状态",
    dataIndex: "status",
    isTagCell: true,
    filter: { type: "enum", options: statusDictOptions },
    render: (_, row) => (
      <OmniStatusTag
        tone={row.status === "active" ? "green" : row.status === "warning" ? "amber" : "grey"}
        dot
        text={row.statusLabel}
      />
    ),
  },
  {
    id: "annualAmount",
    title: "年度成交额 (元)",
    dataIndex: "annualAmount",
    align: "right",
    sortable: true,
    filter: { type: "number" },
    render: (v) => Number(v).toLocaleString("zh-CN", { minimumFractionDigits: 2 }),
  },
];

const rowActions: OmniRowAction<CustomerRow>[] = [
  { key: "edit", label: "编辑", onClick: (row) => openEdit(row) },
  { key: "transfer", label: "客户移交", onClick: (row) => openTransfer(row) },
  { key: "delete", label: "删除", danger: true, onClick: (row) => confirmDelete(row) },
];

<OmniDataTable
  listKey="crm.customers"
  rowKey="id"
  columns={columns}
  dataSource={rows}
  density="normal"
  segmentTabs={segmentTabs}
  activeSegmentKey={activeSegment}
  onSegmentChange={setActiveSegment}
  searchable
  searchPlaceholder="搜索客户编码 / 名称 / 电话"
  searchValue={keyword}
  onSearchChange={setKeyword}
  specificFilters={
    // 严格遵守去重红线：仅放全局作用域或表头无对应列的专属快捷项
    <OmniSelect
      label="销货组织"
      size="sm"
      value={salesOrgId}
      onChange={setSalesOrgId}
      options={salesOrgOptions}
      getPopupContainer={getTabContainer}
    />
  }
  advancedFilterEnabled
  actions={
    <>
      <button type="button" className="oui-btn-tool" onClick={handleExport}>导出</button>
      <button type="button" className="oui-btn-tool is-primary" onClick={handleCreate}>新建客户</button>
    </>
  }
  onRefresh={refetch}
  refreshLoading={isFetching}
  selectable
  selectedRowKeys={selectedKeys}
  onSelectionChange={setSelectedKeys}
  batchActions={[
    { key: "assign", label: "批量分配", onClick: handleBatchAssign },
    { key: "archive", label: "批量移入公海", danger: true, onClick: handleBatchRelease },
  ]}
  rowActions={rowActions}
  visibleRowActionCount={1}
  sorts={sorts}
  onSortsChange={setSorts}
  filters={filters}
  onFiltersChange={setFilters}
  serverPagination={{
    total,
    page,
    pageSize,
    pageSizeOptions: [20, 50, 100],
    onChange: handlePageChange,
  }}
  loading={isLoading}
  error={errorMessage}
  onRetry={refetch}
  renderStateArtwork={(variant) => <BrandMascot variant={variant} />}
  getPopupContainer={getTabContainer}
/>;
```

---

## 13. 列表交付验收门禁清单

每次新增或重构企业级数据列表后，交付前须逐项核验并通过以下门禁：

- [ ] **契约单测全绿**：运行 `vitest run <target-dir>/tests/oui-table.contract.test.tsx` 与 `oui-shield.contract.test.tsx`，双锁隔离与交互契约 100% 通过；
- [ ] **无冗余纯标题页头 & 20px 呼吸顶距**：多页签列表顶部无重复大标题卡片，由内容滚动区承担 `20px` 顶部留白；
- [ ] **工具栏四段对齐与零重复筛选**：左侧无表头已带漏斗的常规列重复下拉，右侧业务按钮为 `2px` 商务微圆角，最右端以 `1px × 16px` 竖线分隔 `#f5f7fb` 刷新/列设置双联组；
- [ ] **六件套与三档漏斗就位**：服务端分页下枚举选项不依赖当前页行反推，人员/部门列复用 `OmniOrgMemberPicker` 双栏选人，多列排序带序号徽标且生效条件汇聚为可单删 Chips；
- [ ] **2px 紧密排序箭头零漂移**：检查 `.oui-sort-carets` 实测总高 `12px`、上下箭头各 `8×5px`、`gap: 2px`，无 `line-height` 撑开；
- [ ] **芯片内敛零孤儿省略号**：手动将带 `OmniStatusTag` 的列拖窄至小于文字宽，确认省略号严格留在芯片内部且 `title` 可查看全文，Tag 框外绝无孤儿 `...`；
- [ ] **方案 A 操作列与宽屏防拉伸**：主操作 + `1px × 12px` 竖线 + 「更多 ⌄」（危险项置底红字分隔），拉宽窗口时多余宽度仅分配给数据列，操作列宽度不变；
- [ ] **416px 抽屉与大表跳页正常**：抽屉内拖拽排序、双击列宽改像素/恢复自适应、恢复默认可撤销均生效；总页数 `≥100` / `≥1000` 时中间页码输入框自动扩宽至 `48px` / `62px`，回车与失焦校验跳转准确；
- [ ] **五态与页签内边界闭环**：有数据、骨架屏、空列表、筛选无结果、失败重试五态完整且支持品牌插画插槽；全部浮层与抽屉严格落于当前工作区页签内无越界。
