---
name: omni-pickers-suite
description: 在企业级高密度表单、顶部筛选工具栏与窄抽屉中落地 omni-ui-kit 统一表单外壳与五大选择器（OmniFieldShell、OmniInputs、OmniSelect、OmniMultiSelect、OmniTreeSelect、OmniOrgMemberPicker、OmniCascader），统一 100% Semi 官方图标、正圆细环微头像、贴底自适应面板与双栏部门+员工选人交互。
---

# Omni UI Kit 高密度表单与五大选择器套件 (`omni-pickers-suite`)

本 Skill 聚焦 `omni-ui-kit` 中最核心的交互组件层：**统一表单外壳 (`OmniFieldShell`) + 基础输入套件 (`OmniInputs`) + 五大高密度选择器 (`OmniSelect` / `OmniMultiSelect` / `OmniTreeSelect` / `OmniOrgMemberPicker` / `OmniCascader`)**。用于指导前端工程师与 AI 编码代理按业务场景正确选型、传参、保持官方图标与微头像视觉一致性。

配套资产：
- [选择器源码](../../demos/pickers.tsx) · [字段对照源码](../../demos/forms.tsx) · [离线下载与开发预览](../../README.md#离线示例)
- 权威类型定义：[types.ts](../../kit/components/types.ts)
- 选择器专属样式：[oui-pickers.css](../../kit/styles/oui-pickers.css)

---

## 1. 组件全景选型矩阵

| 组件名 | 核心职责 | 浮层 / 面板形态 | 典型中后台场景 | 配套数据类型 (`types.ts`) |
| :--- | :--- | :--- | :--- | :--- |
| **`OmniFieldShell`** | 框内前置标签统一外壳（状态、报错、帮助、前缀槽与高度） | 无（承载容器） | 封装任意自定义输入控件或复合控件 | `OmniFieldBaseProps` |
| **`OmniInputs`** | 融合式单行文本（`OmniInput`）、数字步进（`OmniInputNumber`）、日期/范围（`OmniDatePicker` / `OmniDateRangePicker`）、浅灰顶栏 `OmniTextArea`、短单选 `OmniSegmentedChoice` 与开关 `OmniSwitchField` | Semi 原生日期浮层 | 客户编码、报价金额、交货日期、开关/短选项、备注说明 | `OmniFieldBaseProps` |
| **`OmniSelect`** | 单选 / 可搜索下拉选择器（原生 Semi `Select` 驱动） | 后半段对齐，窄框回落整框（`32px` 行高） | 销货组织、客户等级、状态筛选、责任人单选 | `OmniSelectOption<V>` |
| **`OmniMultiSelect`** | 多选标签下拉（内置搜索、全选/清空、换行或单行 `+N` 折叠） | 贴底搜索 + 工具条 + 复选列表 | 行业标签、适用产品线、多状态组合筛选 | `OmniSelectOption<V>` |
| **`OmniTreeSelect`** | 层级树选择器（缩进引导竖线、三态复选框、高亮搜索） | 贴底搜索 + 引导线树列表 | 物料分类树、组织部门树、费用科目树 | `OmniTreeNode` |
| **`OmniOrgMemberPicker`** | 部门 + 员工双栏联动选人（同时支持选部门与选人） | 默认 `popover` 宽浮层（最小 `600px`）；可选 `modal` 居中弹窗 | 商机协作人、审批抄送范围、数据权限分配 | `OmniOrgDepartment` / `OmniOrgMember` / `OmniOrgSelectionValue` |
| **`OmniCascader`** | 多列等宽级联选择器（支持路径搜索） | 按层数保底，多列 `flex: 1 1 0` 均分 | 省市区三级地址、连接器大类/系列/型号级联 | `OmniCascaderNode` |

---

## 2. 共享外观基座 (`OmniFieldBaseProps`) 与三档高度

全部 `Omni*` 表单与选择器组件继承同一份 `OmniFieldBaseProps` 契约，保证跨组件视觉与交互 100% 对齐：

```ts
export interface OmniFieldBaseProps {
  label: ReactNode;                    // 框内前置标签（严格建议 2–5 汉字）
  required?: boolean;                  // 标签左侧语义红星 *
  size?: "sm" | "md" | "lg";           // 默认 "md" (32px)；"sm" 28px 工具栏；"lg" 34px 抽屉
  slotVariant?: "clean" | "tint";      // 默认 "clean"（纯白底 + 1px×14px 居中细竖线 #e2e8f0）
  labelAlign?: "auto" | "fixed";       // 默认 "auto"（按字贴合）；"fixed" 定宽 86px
  error?: string;                      // 非空即点亮红框/极浅红底 + 紧贴底部 11.5px 报错文案
  help?: string;                       // 底部辅助说明
  disabled?: boolean;                  // 禁用态（浅灰底不可交互）
  readOnly?: boolean;                  // 只读态（冷浅灰底）
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;               // 保障无障碍与 QA 定位稳定
  getPopupContainer?: () => HTMLElement; // 多页签工作区必传，锁定弹层在当前页签内
}
```

**三档高度使用铁律**：
- **`size="sm"`（`28px`）**：列表顶部工具栏筛选、经营看板筛选条（与分段 Tab / 搜索框完全齐平）。
- **`size="md"`（`32px`，默认）**：全页新建/编辑高密度表单、高级筛选浮层。
- **`size="lg"`（`34px`）**：右侧滑出详情/快速编辑抽屉（如 `560px` 抽屉）。

---

## 3. 五大选择器交互细则与硬约束

### 3.1 `OmniSelect`（单选 / 可搜索下拉）
- 直接封装 Semi 原生 `<Select>` + 框内前置标签 `prefix`，彻底杜绝浏览器原生 `<select>` 系统弹窗。
- **后部分等宽对齐与窄框兜底**：存在前置标签且后部分（`triggerWidth - prefixWidth`）`>= 180px` 时，按 `offsetWidth` 测量后半段宽度，用 Semi 的 `bottomRight` 将面板对齐分隔线与触发框右缘。其余情况回落整框。显式 `position` 或 `dropdownStyle` 宽度约束优先，关闭宽度匹配时不自动设宽。展开中调整容器或标签宽度须保留搜索词和焦点。
- 选项支持丰富但不臃肿的商务元信息（来自 `OmniSelectOption`）：
  - `dotColor`：左侧 `7×7px` 语义状态色圆点；
  - `sub`：右侧轻量副说明（`11px` 浅灰，如工号/编码/简称）；
  - `badge`：右侧胶囊徽标（如「默认」销货组织标识）；
  - `group`：分组标题。
- 下拉面板硬约束（方案 A 悬浮胶囊风）：`8px` 面板圆角 + 三层柔阴影 + `4px` 呼吸顶距；列表内缩 `5px` + `32px` 行高、`6px` 悬浮圆角行、`12px` 字号、悬停浅灰 `#f3f6fa`、选中态浅蓝底 `--oui-brand-soft` + 品牌蓝文字、禁用态明确置灰不可点；勾选图标 `IconTick` 统一置右且文字左侧零多余留白；**未选中项 `.semi-select-option-icon` 必须锁定 `color: transparent; visibility: hidden;`（严禁无条件覆盖 Semi 原生透明隐藏规则导致未选态全显蓝勾），仅 `.semi-select-option-selected` / `[aria-selected="true"]` 亮出品牌蓝勾**。

### 3.2 `OmniMultiSelect`（多选标签下拉）
- **面板结构**：采用方案 A 悬浮胶囊面板（`8px` 圆角、`5px` 列表内缩、`6px` 圆角行）与**后部分等宽对齐**（后部分 `>= minPanelWidth` 时左齐 `|` 竖线、右齐触发框右缘，极窄框回落整框保底 `minPanelWidth`）；顶部集成浅灰无重外发光内嵌搜索槽（带官方 `IconSearch`，杜绝与上方触发框双蓝光环打架）+ 快捷工具栏（全选 / 清空 / 仅看已选）+ 带复选框的选项列表（选中态使用柔和品牌浅雾底 `--oui-brand-soft-subtle` 与 Hover 解耦）+ 关键词命中黄色轻高亮 `.oui-hl`。
- **双展示策略**：
  - **表单模式（默认换行）**：触发壳加 `.is-multiline`，`height: auto; min-height: var(--oui-height)`，标签与 `1px × 14px` 细竖线锚定在首行居中位置，右侧 Tag 流式换行增高，避免隐藏重要选中项。
  - **工具栏模式（单行折叠）**：配合 `size="sm"` 与 `.is-nowrap`，保持单行 `28px` 不撑破工具栏，溢出项自动收敛为 `.oui-tag.tone-count`（如 `+3`）等宽数字计数胶囊。
- **Tag 删除按钮**：必须使用 `@douyinfe/semi-icons` 的 `IconClose`，悬停切危险红，严禁手写字符 `×`。

### 3.3 `OmniTreeSelect`（层级树选择器）
- **树层级可读性**：每个非根层级渲染 `1px` 纵向结构引导线（`.oui-tree-guide`），搭配平滑旋转 `90°` 的 `IconChevronRight` 展开/收起箭头（叶节点隐藏箭头保留对齐占位）。
- **三态勾选体系**：支持单选与多选；多选父子节点联动提供明确三态复选框（未选 / 半选官方 `IconMinus` / 全选官方 `IconTick`）。
- **树内搜索**：输入关键词实时过滤并自动展开命中的祖先路径，对命中片段施加 `.oui-hl` 高亮，空结果给出清晰的居中空态提示。

### 3.4 `OmniOrgMemberPicker`（部门 + 员工双栏联动选人）
专为企业组织架构、多部门协作与数据权限范围选择打造，内置**语义分色**（部门蓝 `.tone-dept` / 员工绿 `.tone-user`）与**双弹层模式**：

1. **双弹层模式与三种选择口径**：
   - **选择口径 (`selectionMode`)**：支持 `"single-user"`（单选员工，默认）、`"multi-user"`（多选员工）与 `"dept-and-user"`（部门 + 员工混合多选，支持 `tagLayout="wrap" | "collapse"` 与 `maxTagCount`）。
   - **`displayMode="popover"`（默认）**：贴底展开双栏宽浮层，后半段达到 `600px` 时对齐后半段，否则回落整框并保底 `600px`。
   - **`displayMode="modal"`（可选）**：居中选人弹窗，适用于数千人大型组织或深层多级子公司架构；在多页签工作区中配合 `getPopupContainer` 锁定于当前页签容器内。
2. **面板四区结构**：
   - **顶部搜索 + 部门面包屑**：跨部门全局检索姓名/岗位/工号；面包屑支持一键回跳任意上级部门。
   - **左侧部门树（`232px` 固定宽）**：带引导竖线的部门层级导航，可选勾选整个部门（写入 `departmentIds`）。
   - **右侧成员列表（`minmax(0, 1fr)`，`38px` 行高）**：展示所选部门下属成员，行内包含复选框 + **正圆微头像** + 姓名 + 岗位/工号副文案。
   - **底部已选汇总条 + 确定/取消操作栏**：实时预览已选部门（蓝胶囊）与已选员工（绿胶囊）并支持点击 `IconClose` 逐个移除，支持清空与确认提交。
3. **姓氏首字正圆微头像红线（`.oui-avatar`）**：
   - 必须为 **`50%` 正圆 + `1px` 同色系清晰细圆环 + 充足内部留白**（`display: inline-grid; place-items: center;`）；
   - 触发框内尺寸 **`22×22px`**（`sm` 档 **`20×20px`**），成员列表浮层内尺寸 **`26×26px`**；
   - 使用四套柔和商务色板 `OmniAvatarTone = "brand" | "green" | "amber" | "indigo"`，严禁高饱和刺眼纯色或方角硬块。

### 3.5 `OmniCascader`（多列等宽级联选择器）
- **后部分等宽 + 列均分铁律**：按数据最大深度计算最小面板宽度，每列 `148px`，最多计三列，再加两侧共 `2px` 边框。后半段空间充足时对齐后半段，否则回落整框并保底。三列内容至少 `444px`，各列用 `flex: 1 1 0` 均分，更深层级或视口不足时在列容器内横向滚动。父级浏览激活态（浅灰）与最终选中项（品牌浅底+蓝勾）明确分层。
- **已选联动与自动滚动定位铁律**：
  - 打开面板、清空搜索词切回多列视图或异步树加载就绪时，必须同步当前选中路径至 `activeTrail`，并仅通过各列自身 `col.scrollTop`（`.oui-cascader-col` 设 `position: relative`）将每列的 `[data-oui-entry]` 项（含已选末级）居中滚动到列内可视区（严禁调用会扯动外层页面的 `scrollIntoView`）；
  - 每列 React `key` 绑定父路径（`col-${level}-${prefix}`），切换上级节点时下级列自动复位回顶部 `scrollTop = 0`，当前操作列保持稳定不跳动。
- **交互能力**：支持完整路径展示（如 `广东省 / 深圳市 / 宝安区`）、支持任意级或仅末级选择、支持关键字按全路径搜索定位，每列右侧有子级时展示官方 `IconChevronRight`。

### 3.6 `OmniInputNumber` 与 `OmniTextArea` 视觉细节铁律
- **`OmniInputNumber` 单位与步进槽排布**：当启用常驻步进按钮且传入 `suffixUnit`（如「万元」「PCS」）时，后缀单位必须置入数值右侧、步进槽左侧（`[ 标签 | 1250.00  万元 | ▴/▾ ]`），禁止把步进按钮夹在数值与单位之间；步进槽贴紧外框最右内缘，锁定 `22px` 宽、浅灰微底 `#f8fafd` + 左侧与上下 `1px` 细分割线 `#e6ecf4` + `10px` 精致箭头，悬停半格微亮浅蓝底与品牌蓝，数字启用 `tabular-nums`。
- **`OmniTextArea` 单顶栏字数统计**：向底层 Semi `<TextArea>` 传递 `maxLength={maxCount}`（而非 `maxCount`）并锁定 `showCounter={false}`，确保仅在顶栏右上角展示唯一 `.oui-textarea-count`（`len / max`），杜绝右下角出现重复的 Semi 计数器。

### 3.7 `OmniSwitchField`（Semi 原生开关 · 杜绝双字换行变形）
- **原生复用与尺寸映射**：底层 100% 复用 `@douyinfe/semi-ui` 原生 `<Switch>` 与官方绿色成功态样式（`oui-shield.css` 精确锁定 `default 40×24px`、`small 26×16px`、`large 54×32px` 胶囊与正圆滑块几何，免疫宿主 `input`/`font-size` 样式污染）。`size="sm"` 工具栏默认匹配 Semi `small`（`26×16`），`size="md" | "lg"` 表单/抽屉默认匹配 Semi `default`（`40×24`）。
- **严禁双字中文塞入胶囊红线**：Semi 原生 Switch 内置文字槽宽度仅 `20px`（`default`）/ `26px`（`large`），向 `checkedText` / `uncheckedText` 传入「启用」「停用」等 ≥2 字中文必然导致竖排折行与边缘裁切。标准写法是将语义状态文案传给 `checkedLabel` / `uncheckedLabel` 显示在开关右侧（`.oui-switch-status`，支持点击联动切换）；同时组件内置自动防变形守卫——即便误传双字中文至 `checkedText/uncheckedText`，也会自动安全外置到右侧状态位，物理杜绝变形。

---

## 4. 100% 官方 Semi 图标与悬停原位清除铁律

1. **严禁手写符号与散落 SVG**：套件内所有交互图标 **100% 强制引用 `@douyinfe/semi-icons`**，对照清单如下：
   - 触发框展开箭头：`IconChevronDown`（打开态 `rotate(180deg)` 切 `--oui-brand`）
   - 触发框清除按钮：`IconClear`
   - 标签/胶囊移除：`IconClose`
   - 面板内搜索框：`IconSearch`
   - 选中勾选标记：`IconTick`
   - 树形半选态：`IconMinus`
   - 树展开 / 级联下级 / 面包屑分隔：`IconChevronRight`
2. **悬停原位替换清除（零抖动）**：
   - 触发框右侧固定 `28px` 槽位（`.oui-trigger-end`），单行与多行换行态均 `align-self: stretch` 保持垂直居中；
   - 默认展示 `IconChevronDown`；当控件有值且开启 `clearable`（默认 `true`）时，鼠标悬停整个触发壳，`.oui-clear-btn.is-visible`（`IconClear`）在**完全相同坐标原位替换** `.oui-chevron`，绝不额外挤占文字宽度或引发页面布局跳动。

---

## 5. 快速集成参考片段

```tsx
import {
  OmniSelect,
  OmniMultiSelect,
  OmniTreeSelect,
  OmniOrgMemberPicker,
  OmniCascader,
  OmniTextArea,
} from "@/omni-ui-kit/components";

// 工具栏筛选：sm 28px + 默认 clean 白底细竖线 + auto 按字贴合
<OmniSelect
  label="销货组织"
  size="sm"
  value={salesOrgId}
  onChange={setSalesOrgId}
  options={salesOrgs} // { value, label, badge: "默认" }
  getPopupContainer={getTabContainer}
/>

// 全页表单：md 32px + 部门员工双栏选人（默认 popover，超大组织可切 modal）
<OmniOrgMemberPicker
  label="协作团队"
  required
  size="md"
  selectionMode="dept-and-user"
  displayMode="popover"
  departments={orgTree}
  value={collabSelection}
  onChange={setCollabSelection}
  getPopupContainer={getTabContainer}
/>

// 多行备注：框内浅灰顶栏 + 字数统计（严禁左置标签）
<OmniTextArea
  label="特殊交付说明"
  maxCount={500}
  value={remark}
  onChange={setRemark}
/>
```

---

## 6. 选择器交付验收清单

- [ ] **默认外观正确**：未显式覆盖时呈现 `clean`（纯白底 + `1px × 14px` 居中细竖线）+ `auto`（按字贴合）+ `md`（`32px`）；
- [ ] **图标 100% 官方化**：DOM 中不存在手写 `×`、`✓`、`▾` 字符按钮，悬停有值触发框时 `IconClear` 原位替换 `IconChevronDown` 无抖动；
- [ ] **头像正圆清晰**：成员微头像实测 `border-radius: 50%`、宽 === 高（触发框 `22px`/`20px`，列表 `26px`）、具备清晰 `1px` 同色圆环；
- [ ] **浮层对齐、等宽与勾选准确**：`OmniSelect` 未选态零假勾、仅选中项亮蓝勾；`OmniCascader` 两级在 `320px` 窄框完整显示，三级在空间充足时面板至少 `446px`，已选值展开时各级自动居中滚入可视区；`OmniInputNumber` 单位在步进槽左侧且 `22px` 微格贴最右内缘；`OmniTextArea` 仅顶部单计数器；
- [ ] **Switch 原生无变形**：`OmniSwitchField` 使用 Semi 原生 `<Switch>`（`40×24` / `26×16`），多字中文状态文案统一位于右侧 `.oui-switch-status`，无胶囊内竖排折行裁切；
- [ ] **选人双模式与页签锁定**：`OmniOrgMemberPicker` 在 `popover` 模式下优先对齐后半段，最小宽度 `600px`，`modal` 模式下在多页签工作区完整落于当前页签容器内部。
