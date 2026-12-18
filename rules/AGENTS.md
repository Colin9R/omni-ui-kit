# Omni UI Kit 企业级高密度抗污染前端设计系统总纲

本规则集为 `omni-ui-kit` 套件的全局前置铁律。凡涉及 **企业级中后台高密度表单、工具栏筛选、五大选择器、高密度企业列表、Semi Design 缩放浮层、经营看板与 SVG 图表** 的架构设计、接入开发或质量验收任务，均须遵守以下跨项目硬标准，并按需调用对应 Skill：

## 1. 七条跨项目前端铁律

1. **双锁命名空间与四层 CSS 防污染装甲**：
   - 套件命名空间固定为 **`omni-ui-kit`**，CSS 类前缀固定为 **`oui-`**，设计令牌固定为 **`--oui-*`**，React 组件前缀固定为 **`Omni*`**。
   - 所有样式规则必须严格收敛在双锁作用域 **`.oui-root[data-oui="1"]`**（正文控件根）与 **`.oui-portal[data-oui-portal="1"]`**（弹出浮层根）内——既能稳压宿主全局样式（Tailwind / 旧样式）与晚加载的 Semi Foundation CSS，又**绝不反向污染宿主页面中未改造的原生 Semi 组件**。
   - 全部 `--oui-*` 令牌均自带硬编码默认值，确保迁入任意裸 React + Semi 项目零走样；**仅 `--oui-brand` 可选桥接宿主 `--brand-primary`（默认 `#0F5EA8`）**。
   - 接入或改造样式时必须保留并跑通抗污染自动化契约单测（`oui-shield.contract.test.tsx` 与 `oui-table.contract.test.tsx`）。

2. **已拍板的默认视觉偏好与三档高度体系**：
   - **标签槽默认**：`slotVariant="clean"` —— **纯白底 + 中间 `1px × 14px` 居中细竖线 `#e2e8f0`（无 label 背景色）**；`slotVariant="tint"`（浅灰槽 `#f6f8fb` + 满高右分隔线）作为可选变体。
   - **标签宽度默认**：`labelAlign="auto"`（按字贴合，最大化右侧输入空间）；`labelAlign="fixed"`（定宽 `86px` 齐平）作为可选变体。
   - **三档高度统一**：`sm`（`28px`，列表与看板顶部工具栏）、`md`（`32px`，全页高密度表单默认）、`lg`（`34px`，侧滑抽屉）。业务表单与筛选控件文字及下拉菜单选项统一为 `12px`。

3. **100% 官方 Semi 图标与正圆微头像红线**：
   - 严禁手写 Unicode 符号（如 `×`、`✕`、`✓`、`▾`、`▸`）或自绘散乱内联 SVG 替代系统图标；必须 **100% 使用 `@douyinfe/semi-icons` 官方图标**（`IconClear` 悬停原位替换 `IconChevronDown`、`IconClose`、`IconSearch`、`IconTick`、`IconMinus`、`IconChevronRight`）。
   - 成员姓氏微头像强制为 **`50%` 正圆 + `1px` 同色系清晰细圆环 + 充足内部留白**：触发框内 `22×22px`（`sm` 档 `20×20px`），成员列表浮层内 `26×26px`。

4. **原生贴底浮层、等宽多列与 `html { zoom }` 补丁铁律**：
   - 所有选择器必须基于 Semi 原生贴底浮层展开，**严禁使用浏览器原生 `<select>` 系统弹窗**。
   - `OmniCascader` 面板与外部触发框**严格等宽**，内部多列采用 `flex: 1 1 0` 均分；`OmniOrgMemberPicker` 默认 `displayMode="popover"`（贴底双栏宽浮层，宽度 `Math.max(triggerW, 600)`），超大组织架构可显式切换 `displayMode="modal"`（居中弹窗）。
   - 宿主若存在 `html { zoom }` 多档缩放，必须挂载内置补丁 `kit/patches/@douyinfe__semi-ui@2.102.0.patch`，防止下拉浮层宽度被 `zoom` 二次放大与右边界错位。

5. **10 类表单控件边界与豁免清单（禁止一刀切）**：
   - 单行输入、数字步进、日期/范围、单选下拉直接采用标准单行框内前置标签；
   - **`OmniTextArea` 强制采用框内浅灰顶栏**（严禁左置窄槽压窄写作区）；
   - **多选 Tag** 采用顶对齐自适应换行（`is-multiline`）或工具栏单行 `+N` 折叠；
   - **`OmniSwitchField` / Semi `<Switch>` 严禁塞入多字中文导致折行变形**：Semi 原生 `<Switch>` 在 `default(40×24)` / `large(54×32)` 下内置文字槽仅宽 `20px / 26px`，传入「启用」「停用」等 ≥2 字中文会竖排换行并被胶囊裁切；必须统一复用 Semi 原生 `<Switch>`（纯净胶囊，锁定 `40×24 / 26×16 / 54×32` 几何护盾）并将「已启用 / 已停用」等状态文案外置在开关右侧（`.oui-switch-status`），胶囊内部仅允许单字或单个官方图标（`small` 尺寸禁止内置文字）；
   - 前置标签严格精简在 **2–5 个汉字**，不可精简的超长标签须占整行或回落外置顶标签；
   - **内嵌明细子表、多文件上传、权限树、长说明协议区明确豁免**，保持原有区块结构，严禁硬套单行框内前置样式。

6. **SVG / 图表 1:1 抗形变与页签内浮层铁律**：
   - 严禁对任何含坐标轴文字、数据圆点或虚线的 SVG 图表设置 `preserveAspectRatio="none"`；必须统一使用 **`OmniResponsiveSvg`**（基于 `ResizeObserver` 且**优先读取 `el.clientWidth`** 免疫 `html { zoom }` 差异），确保任意视口与缩放档位下 `CTM.a === CTM.d`（形变比恒为 `1.000`）。
   - 悬停 Tooltip 坐标必须通过 **`toLayoutPoint`** 按 `rect.width / el.clientWidth` 逆算回 CSS 布局像素，杜绝缩放态鼠标漂移。
   - 多页签工作区中的弹窗与抽屉必须通过 `getPopupContainer` 挂载于当前页签容器内部，严禁穿出顶部页签栏或遮挡左侧导航。

7. **高密度企业列表、筛选去重与防孤儿省略号铁律**：
   - 列表页去纯标题大页头并保留 `20px` 呼吸顶距；状态切换统一采用 `.oui-segment-track` / `OmniSegmentTabs` + 等宽计数徽标，严禁混用 `RadioGroup`。
   - 四段式 `28px` 工具栏严守**筛选去重红线**：表头已具备漏斗筛选的常规列（客户等级、负责人、状态、行业等）严禁在顶部工具栏重复平铺；工具栏左侧仅留模糊搜索、特定专属快捷项（无表头列视角开关或全局作用域切换器）与高级筛选，右侧为 `2px` 商务微圆角按钮 + `1px×16px` 竖线 + `#f5f7fb` 刷新/列设置双联图标组。
   - 六件套列表的表头漏斗按量级自动三档升级（`≤8` 直选 / `9–50` 搜索+全选+仅看已选 / `>50` 远程防抖+懒加载），人员/部门高基数列直接复用 `OmniOrgMemberPicker`，层级分类列复用 `OmniTreeSelect`，服务端分页枚举源严禁从当前页行反推；排序双箭头锁死 `8×5px`、`2px` 竖向间距、`12px` 总高（`line-height: 0`）。
   - `自适应` 列按表头与本页内容在 `[minWidth, maxWidth]` 间撑全；状态芯片列必须设 `td.is-tag-cell { text-overflow: clip }` 并由 `.oui-status-tag` 在 `.oui-tag-text` 内敛省略 + `title` 看全文，杜绝芯片边框外冒出孤儿 `...`；行内二值开关复用 Semi 原生 `small (26×16)` 纯净 `<Switch>`。
   - 右冻结操作列采用方案 A 极简无底色文字 + `1px×12px` 竖线 + 「更多 ⌄」（危险项置底红字分隔）且宽屏严禁拉伸；字段设置采用页签内 `416px` 精密图例抽屉；分页器采用 `< [手输页码] / 总页数 >`（`≥100`/`≥1000` 页自动扩宽至 `48px`/`62px`）；完整覆盖五态并支持 `renderStateArtwork` 品牌空态插槽。

## 2. Skill 路由表

- 套件接入（`install-into-project.mjs`）、四层 CSS 防污染装甲、`--oui-*` 令牌桥接、10 类控件边界、Semi `html { zoom }` 补丁与抗污染契约单测 → 读取 **`omni-ui-kit-core`**
- 框内前置标签五大选择器（`OmniSelect` / `OmniMultiSelect` / `OmniTreeSelect` / `OmniOrgMemberPicker` / `OmniCascader`）、`OmniFieldShell` / `OmniInputs` 选型、官方图标交互与正圆微头像 → 读取 **`omni-pickers-suite`**
- 高密度经营看板五层架构、`OmniResponsiveSvg` 1:1 抗形变图表、`toLayoutPoint` 缩放逆算 Tooltip、窄屏刻度防碰撞与页签内浮层约束 → 读取 **`omni-dashboard-charts`**
- 高密度企业列表体系（`OmniDataTable`、四段式工具栏去重、六件套与三档量级表头漏斗、紧密 `2px` 排序双箭头、真自适应与芯片内敛防孤儿省略号、方案 A 操作列、`416px` 精密图例字段抽屉、大表中间手输跳页分页器与五态品牌插槽）→ 读取 **`omni-table-suite`**
