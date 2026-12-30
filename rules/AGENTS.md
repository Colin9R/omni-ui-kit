# Omni UI Kit 企业级高密度抗污染前端设计系统总纲

本规则集为 `omni-ui-kit` 套件的全局前置铁律。凡涉及 **企业级中后台高密度表单、双承载标准表单（全页左轴与 560px 页签内抽屉）、高密度平面详情页、工具栏筛选、五大选择器、高密度企业列表、Semi Design 缩放浮层、经营看板与 SVG 图表** 的架构设计、接入开发或质量验收任务，均须遵守以下跨项目硬标准，并按需调用对应 Skill：

## 1. 九条跨项目前端铁律

1. **双锁命名空间与四层 CSS 防污染装甲**：
   - 套件命名空间固定为 **`omni-ui-kit`**，CSS 类前缀固定为 **`oui-`**，设计令牌固定为 **`--oui-*`**，React 组件前缀固定为 **`Omni*`**。
   - 所有样式规则必须严格收敛在双锁作用域 **`.oui-root[data-oui="1"]`**（正文控件根）与 **`.oui-portal[data-oui-portal="1"]`**（弹出浮层根）内——既能稳压宿主全局样式（Tailwind / 旧样式）与晚加载的 Semi Foundation CSS，又**绝不反向污染宿主页面中未改造的原生 Semi 组件**。
   - 全部 `--oui-*` 令牌均自带硬编码默认值，确保迁入任意裸 React + Semi 项目零走样；**仅 `--oui-brand` 可选桥接宿主 `--brand-primary`（默认 `#0F5EA8`）**。
   - 接入或改造样式时必须保留并跑通抗污染自动化契约单测（`oui-shield.contract.test.tsx`、`oui-table.contract.test.tsx`、`oui-form.contract.test.tsx` 与 `oui-detail.contract.test.tsx`）。

2. **已拍板的默认视觉偏好与三档高度体系**：
   - **标签槽默认**：`slotVariant="clean"` —— **纯白底 + 中间 `1px × 14px` 居中细竖线 `#e2e8f0`（无 label 背景色）**；`slotVariant="tint"`（浅灰槽 `#f6f8fb` + 满高右分隔线）作为可选变体。
   - **标签宽度默认**：`labelAlign="auto"`（按字贴合，最大化右侧输入空间）；`labelAlign="fixed"`（定宽 `86px` 齐平）作为可选变体。
   - **三档高度统一**：`sm`（`28px`，列表与看板顶部工具栏）、`md`（`32px`，全页高密度表单默认）、`lg`（`34px`，侧滑抽屉）。业务表单与筛选控件文字及下拉菜单选项统一为 `12px`。

3. **100% 官方 Semi 图标与正圆微头像红线**：
   - 严禁手写 Unicode 符号（如 `×`、`✕`、`✓`、`▾`、`▸`）或自绘散乱内联 SVG 替代系统图标；必须 **100% 使用 `@douyinfe/semi-icons` 官方图标**（`IconClear` 悬停原位替换 `IconChevronDown`、`IconClose`、`IconSearch`、`IconTick`、`IconMinus`、`IconChevronRight`）。
   - 成员姓氏微头像强制为 **`50%` 正圆 + `1px` 同色系清晰细圆环 + 充足内部留白**：触发框内 `22×22px`（`sm` 档 `20×20px`），成员列表浮层内 `26×26px`。

4. **原生贴底浮层、后部分对齐（方案 A 悬浮胶囊风）与 `html { zoom }` 补丁铁律**：
   - 所有选择器必须基于 Semi 原生贴底浮层展开，**严禁使用浏览器原生 `<select>` 系统弹窗**。
   - **后部分等宽对齐 + 方案 A 悬浮胶囊质感**：带前置标签的下拉组件（`OmniSelect` / `OmniMultiSelect` / `OmniTreeSelect`，以及宽屏 `OmniCascader` / `OmniOrgMemberPicker`）当后部分（`triggerWidth - prefixWidth`）满足最小可读宽度时，浮层自动**左齐 `|` 细竖线、右齐触发框右边框**（用 `offsetWidth` 测量，采用 Semi 右锚点，标签下方不留透明占位）。极窄框回落整框对齐，并保留各选择器的最小可读宽度。全站下拉浮层统一采用 `8px` 圆角、三层柔阴影、`4px` 顶距、内缩 `5px` + `6px` 悬浮圆角选项行与浅灰无外发光内嵌搜索槽。
   - `OmniCascader` 内部多列采用 `flex: 1 1 0` 均分（父级浏览灰底 vs 末级品牌蓝底+勾）；`OmniOrgMemberPicker` 默认 `displayMode="popover"`（双栏宽浮层，最小宽 `600px`），超大组织架构可显式切换 `displayMode="modal"`（居中弹窗）。
   - v1.3.4 适配 React 19 及 `@douyinfe/semi-ui`、`@douyinfe/semi-icons` 2.105.2。宿主若存在 `html { zoom }` 多档缩放，必须挂载内置补丁 `kit/patches/@douyinfe__semi-ui@2.105.2.patch`，防止下拉浮层宽度被 `zoom` 二次放大与右边界错位。从 v1.1.0 升级时须覆盖旧同名补丁并重新执行 `pnpm install`。

5. **10 类表单控件边界与豁免清单（禁止一刀切）**：
   - 单行输入、数字步进、日期/范围、单选下拉直接采用标准单行框内前置标签；
   - **`OmniTextArea` 强制采用框内浅灰顶栏**（严禁左置窄槽压窄写作区）；
   - **多选 Tag** 采用顶对齐自适应换行（`is-multiline`）或工具栏单行 `+N` 折叠；
   - **`OmniSwitchField` / Semi `<Switch>` 严禁塞入多字中文导致折行变形**：Semi 原生 `<Switch>` 在 `default(40×24)` / `large(54×32)` 下内置文字槽仅宽 `20px / 26px`，传入「启用」「停用」等 ≥2 字中文会竖排换行并被胶囊裁切；必须统一复用 Semi 原生 `<Switch>`（纯净胶囊，锁定 `40×24 / 26×16 / 54×32` 几何护盾）并将「已启用 / 已停用」等状态文案外置在开关右侧（`.oui-switch-status`），胶囊内部仅允许单字或单个官方图标（`small` 尺寸禁止内置文字）；
   - 前置标签严格精简在 **2–5 个汉字**，不可精简的超长标签须占整行或回落外置顶标签；
   - **上传控件统一归口 `OmniUpload` 家族（严禁裸露原生 `<input type="file">` 与上传前选分类反模式）**：所有上传控件不得硬套单行框内前置外壳，亦**严禁直接暴露浏览器原生 `[选择文件] 未选择任何文件` 控件**；统一按场景分流为 `OmniCategorizedUpload`（方案 3 分类直传窄槽：按固定资料分类并排渲染 2/3/4 列窄槽，彻底消除上传前切默认分类与通栏上传框过宽，支持跨栏拖拽换类、贴底换类浮层与行内改名）、`OmniFileUpload`（`variant="dropzone"` 融合浅灰顶栏拖拽附件卡 / `variant="row"` 紧凑单行文档清单）、`OmniImageUpload`（单图瓦片）与 `OmniImageWallUpload`（多图主图画廊），视觉隐藏原生 `<input type="file">`（保持 SR `aria-label` 可访问），100% 使用 `@douyinfe/semi-icons`，上传进度仅绑定真实字节进度并平滑过渡（无真实来源时仅渲染不确定微光轨，严禁定时器编造假百分比），所有上传预览图在 `onLoad` 后执行 `filter: blur(14px)` → 清晰（`700ms`）渐进入场；
   - **内嵌明细子表、权限树、长说明协议区明确豁免**，保持原有区块结构，严禁硬套单行框内前置样式。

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

8. **双承载标准企业表单、默认正常全宽、破栏明细宽表、单目录反冗余与全站抽屉统一规格铁律**：
   - **全页正常全宽铺满容器铁律**：多区块主档建档/复杂编辑固定采用全页表单 **`OmniFormPage`**（`md 32px` 控件，**默认 100% 铺满宿主容器正常宽度：`max-width: none; padding: 18px 24px 0;`、弹性两栏 `minmax(0, 1fr) 204px`、吸底栏满宽贴底，严禁以 `max-width: 1140px` 或 `860px` 人为居中缩窄浪费大屏空间**；去套框左轴编号标题 + `1px` 分区细线，严禁多层圆角卡片套娃）；含多列明细子表/Excel 网格的宽单据表单统一启用 `wideDetail`（上半区 `.oui-wide-upper` 三栏紧凑 + 右轨 `grid-row: 1 / 3` 自然让位，下方 `OmniFormSection fullBleed` 破栏 100% 满屏 + `精简核心列 / 全部列` 切换 + `focusDetail` 纯 CSS 专注明细模式且不卸载草稿）；**单目录反冗余红线**：凡全页表单启用右侧 `.oui-rail-wrap`「本页目录」时，**严禁在顶部标题栏下方重复平铺水平分区 Tab / 锚点导航条**，操作按钮统一收束至吸底操作栏 `.oui-form-footer`。
   - **全站表单抽屉规格统一红线**：凡新建、编辑、审批或业务操作型侧滑抽屉，必须统一按 `OmniDrawerForm` 表单样式规格落地（标准快捷表单抽屉 `560px` / `lg 34px`；仅含明细子表、多行定价或批量勾选的宽表单抽屉可使用 `720px–960px` / `md 32px`）——统一 `#f3f5f8` 顶栏（`16px/600` 标题 + 编码胶囊 `subtitleBadge` + 可选一句话 `description` 副标题）+ `OmniDrawerSection`（`01`/`02` 编号与 `1px` 底线）+ 100% `Omni*` 框内前置标签控件（`clean` 白底居中细竖线 + `12px` 字号，禁止旧式外置 `<label>` 堆原生输入框/下拉框）+ 页签内挂载绝不遮挡顶部页签栏与侧边导航 + 吸底状态圆点与 `2px` 商务微圆角按钮。
   - 企业/客户主体名称统一采用 **`OmniLookupInput`**（融合右侧检索按钮 + 1:1 等宽贴底候选浮层 + 单行核验摘要条 + 等宽企业登记详情 Popover，选中后自动回填关联字段并脉冲提示）；联系人等多行明细采用 **`OmniRepeatableCardGroup`** 紧凑分组卡并支持地址智能识别；所有负责人与协作人字段必须 **`100%` 复用 `OmniOrgMemberPicker`**，严禁退回扁平下拉框选人。
   - 全页表单右侧 `204px` 锚点目录与填写规范贴士必须共同包裹在 `.oui-rail-wrap` 整体粘性固定，绝不互相遮挡；`OmniFormFloatingStack`（`OmniFormDraftBanner` 本地草稿条 + `OmniFormErrorBanner` 报错芯片条）严格收束于左主列内吸顶，点击报错芯片自动扣除吸顶条高度平滑滚动定位并脉冲聚焦目标字段。
   - 全页与抽屉底栏左显同步/脏状态圆点、右置 `2px` 商务微圆角操作按钮；有未保存修改时点取消、关闭页签或抽屉退出均拦截防误丢（可编辑抽屉支持 `maskClosable={false}` 及脏态自动锁遮罩），统一弹出限定于当前页签内的居中 **`OmniUnsavedGuardModal`**。

9. **高密度平面详情页、流程办理工作台、反卡片套娃十字双域、全宽无右栏与内嵌穿透表铁律**：
   - 业务实体详情固定由独立工作区页签承载（同一业务模块全站唯一 `OmniDetailPage` 统一详情视图，按来源入口自动落点一级 Tab 与二级阶段，严禁拆裂多套窄详情页或保留旧壳双轨并存）；顶栏最左侧按需通过 `OmniDetailHeader` 搭载 `28×28px` **无外边框返回箭头**（`<IconArrowLeft />`、`border: 0`、向下弹出 `<Tooltip position="bottomLeft">` + `1×16px` 细竖线）；外层清零负外边距并按 `--oui-detail-pad`（`22px / 18px / 14px`）全页对齐、严禁外层横向滚动；**去重复操作红线**：右上角顶栏已有的高频动作（如编辑、年度目标、移交）严禁在概览正文重复堆放。
   - **概览与流程工作台全宽无右栏 vs 子页签按需可收折右栏**：`OmniDetailPage` 默认对 `overview` / `workbench` / `handling` 隐藏右侧审批与跟进栏（释放 100% 全宽平面视图，严禁传 `hideRightRailTabs={[]}` 全页签强挂右栏或主画布与右栏重复渲染审批记录），其余明细/档案子页签按需挂载 `OmniDetailRightRail`（双槽并存时审批区限高 `40%`，双空零占位）；一级 `OmniDetailTabBar` 恒高 `42px` 且溢出时自动现左右翻页箭头，单表少字段实体保持「1 个主概览 Tab + 1 个日志 Tab」禁拆多 Tab，全幅画布 `fullBleed` 自动退让外层 TabPane 留白，严禁编写嵌套 `:has()`。
   - **反卡片套娃、反散文回帖流、反单列竖排**：概览正文采用 `OmniDetailOverview` 三层无卡片平面骨架——Layer 1 全宽 KPI 一体指标带（`OmniDetailKpiStrip` + `OmniDetailKpiHoverSlot` 次级诊断浮卡）→ Layer 2 全宽浅蓝焦点行动横带（`OmniDetailActionStrip`）→ Layer 3（多阶段流程工作台直挂通栏 `OmniDetailSubTabs bleed` 阶段切换条，禁止外包 `OmniDetailSection` 套娃标题）+ 贯穿中轴十字双域（`OmniDetailSplitCanvas`：左纯白动态推进域 `1.18fr` vs 右极淡冷灰 `#f8fafd` 静态主档风险域 `0.82fr`，容器 `<960px` 自动折单列），平面分区统一用 `OmniDetailSection`（`3px` 语义左竖标 + `1px` 通栏横线），严禁跨模块混入非双锁私有 `<table>`、裸 `<dl>` 或无左竖标的 `<section><h3>`。
   - 档案、授信、工商等只读字段统一采用 **`OmniDetailFactsGrid`**（完整 `1px` 细网格矩阵 + `#f4f7fb` 子分组条 + 默认收起扩展组 + 浅底尾条）；准入门槛核验与多维加权评分统一采用 **`OmniDetailCheckGrid`**（`1px` 平面核验网格 + 汇总头尾条）；产品图纸与样品图集统一采用 **`OmniDetailMediaStrip`**；概览与流程阶段内的工作包、批次、变更、遗留等多记录集合统一采用 **`OmniDetailMiniTable`**（完整 `1px` 横竖网格线 + 整行/名称按钮点击穿透 + 划词复制防误跳，严禁用 `<article>/<ul>` 散文流堆砌，所有多字段办理动作一律触发右侧 `560px OmniDrawerForm` 抽屉而非正文内联表单）；非负数值快捷编辑开启 `OmniInput` / `OmniInputNumber` 的 **`disallowNegative`** 实时按键与变更拦截负号；同页多请求失败必须汇总为单条 **`OmniDetailErrorBanner`** + 单一重试入口；操作日志 100% 中文映射并过滤技术字段。

## 2. Skill 路由表

- 套件接入（`install-into-project.mjs`）、四层 CSS 防污染装甲、`--oui-*` 令牌桥接、10 类控件边界、Semi `html { zoom }` 补丁与抗污染契约单测 → 读取 **`omni-ui-kit-core`**
- 框内前置标签五大选择器（`OmniSelect` / `OmniMultiSelect` / `OmniTreeSelect` / `OmniOrgMemberPicker` / `OmniCascader`）、`OmniFieldShell` / `OmniInputs` 选型、官方图标交互与正圆微头像 → 读取 **`omni-pickers-suite`**
- 高密度经营看板五层架构、`OmniResponsiveSvg` 响应式 SVG 容器、`toLayoutPoint` 缩放逆算 Tooltip、窄屏刻度防碰撞与页签内浮层约束 → 读取 **`omni-dashboard-charts`**
- 高密度企业列表体系（`OmniDataTable`、四段式工具栏去重、六件套与三档量级表头漏斗、紧密 `2px` 排序双箭头、真自适应与芯片内敛防孤儿省略号、方案 A 操作列、`416px` 精密图例字段抽屉、大表中间手输跳页分页器与五态品牌插槽）→ 读取 **`omni-table-suite`**
- 双承载企业表单体系（`OmniFormPage` 默认正常全宽去套框左轴通栏与 `wideDetail` 破栏宽表/`focusDetail` 专注模式、`560px` 页签内 `OmniDrawerForm` 抽屉、`OmniLookupInput` 主体检索回填与等宽详情浮层、`OmniRepeatableCardGroup` 多行明细卡、`OmniFileUpload`/`OmniImageUpload`/`OmniImageWallUpload` 统一上传控件家族、右轨整体粘性目录+贴士、`OmniFormFloatingStack` 草稿/报错芯片定位与 `OmniUnsavedGuardModal` 脏状态守卫）→ 读取 **`omni-form-suite`**
- 高密度平面详情页体系（`OmniDetailPage` 无边框返回顶栏与按需可收折右栏、概览与流程办理工作台全宽无右栏三层平面与贯穿中轴十字双域、`OmniDetailSubTabs bleed` 通栏阶段导航带、`OmniDetailKpiStrip` / `OmniDetailKpiHoverSlot`、`OmniDetailActionStrip`、`OmniDetailFactsGrid` 1px 细网格档案矩阵、`OmniDetailCheckGrid` 平面门槛评分矩阵、`OmniDetailMediaStrip` 图纸图片预览带、`OmniDetailMiniTable` 完整网格穿透子表、`OmniDetailErrorBanner` 聚合重试与非负输入实时守卫）→ 读取 **`omni-detail-suite`**
