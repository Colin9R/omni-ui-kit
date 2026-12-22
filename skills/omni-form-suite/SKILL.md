---
name: omni-form-suite
description: 在企业级中后台落地双承载抗污染标准表单与统一上传体系（OmniFormPage、OmniDrawerForm、OmniFormFloatingStack、OmniFormDraftBanner、OmniFormErrorBanner、OmniUnsavedGuardModal、OmniLookupInput、OmniRepeatableCardGroup、OmniFileUpload、OmniCategorizedUpload、OmniImageUpload、OmniImageWallUpload），统一全页默认正常全宽去套框左轴通栏（md 32px，严禁 1140px 居中缩窄）、含宽表明细的混合左轴破栏通栏与专注明细模式（wideDetail/fullBleed/focusDetail）、560px 页签内快捷抽屉（lg 34px）、白底居中细竖线默认态、主体检索回填与等宽详情浮层、多行明细分组卡与地址智能识别、统一五形态抗污染上传控件（含方案 3 分类直传窄槽）、负责人 100% 复用 OmniOrgMemberPicker、右侧目录+规范贴士整体粘性固定、吸顶草稿与报错芯片跳转定位及脏状态关闭守卫。
---

# Omni UI Kit 双承载企业表单套件规范 (`omni-form-suite`)

本 Skill 沉淀 `omni-ui-kit` 的**企业级双承载抗污染标准表单体系（`OmniFormPage` + `OmniDrawerForm` + 12 条全局表单硬规范）**，用于指导前端工程师与 AI 编码代理在任意 React 19 + Semi Design 中后台（CRM / ERP / SCM / 运营管理台）中统一落地高密度全页建档表单与 `560px` 页签内快捷抽屉，彻底消除“全页套多层圆角卡片、标签字号割裂、抽屉穿透顶部页签栏、长表单报错定位困难、目录与贴士滚动重叠、负责人退回扁平下拉、误点遮罩丢失已填内容”等高频中后台表单顽疾。

配套资产：
- [全页与抽屉表单源码](../../demos/form.tsx) · [字段对照源码](../../demos/forms.tsx) · [离线下载与开发预览](../../README.md#离线示例)
- 权威类型与 Props 契约：[OmniForm.types.ts](../../kit/components/OmniForm.types.ts)
- 全页表单与多行分组卡：[OmniFormPage.tsx](../../kit/components/OmniFormPage.tsx)
- 页签内 `560px` 抽屉与主体检索回填：[OmniDrawerForm.tsx](../../kit/components/OmniDrawerForm.tsx)
- 吸顶横幅与未保存守卫：[OmniFormBanners.tsx](../../kit/components/OmniFormBanners.tsx)
- 统一抗污染上传家族：[OmniUpload.tsx](../../kit/components/OmniUpload.tsx)
- 表单与上传专属防污染样式：[oui-form.css](../../kit/styles/oui-form.css)
- 表单抗污染与交互契约单测：[oui-form.contract.test.tsx](../../kit/tests/oui-form.contract.test.tsx)
- 关联前置技能：[omni-ui-kit-core](../omni-ui-kit-core/SKILL.md) · [omni-pickers-suite](../omni-pickers-suite/SKILL.md)

---

## 1. 12 条跨项目全局表单铁律

凡新建或重构企业级中后台业务表单（主档建档、单据编辑、快捷跟进、轻量配置），须逐条遵守以下 12 条硬规范：

1. **双承载形态决策树与全站抽屉统一表单规格（全页 `md 32px` vs 标准抽屉 `560px / lg 34px` vs 宽抽屉 `720–960px / md 32px`）**：
   - 多区块主档建档/复杂编辑（字段 `> 8` 个、含复杂多区联调或需锚点目录导览）固定落全页页签 **`OmniFormPage`**（控件统一 **`size="md"` / `32px`**）；
   - **所有新建、编辑、配置与快捷业务抽屉**统一落页签内右滑抽屉 **`OmniDrawerForm`**：常规单据/主档配置（`≤ 8` 字段、1–2 分区）固定 **`560px`** 宽 + **`size="lg"`（`34px`）**；仅含明细子表/多行价格/批量勾选的宽表单抽屉可用 **`720px–960px`** + **`size="md"`（`32px`）**。抽屉内严禁退回旧式「外置 `<label>` 堆在原生 `<Input>` / `<Select>` 上方」布局，必须 100% 沿用 `OmniDrawerSection` 编号分区 + `Omni*` 框内前置标签（`clean` 白底细竖线、`12px` 字号）+ 顶栏 `description` 副标题（替代正文散乱说明）+ 吸底状态圆点与 `2px` 微圆角按钮，且严禁越界遮挡顶部工作区页签栏或左侧主导航。
2. **全页默认正常全宽去套框左轴骨架与宽表明细破栏模式（`wideDetail` / `focusDetail`）**：
   - **默认正常全宽铁律**：`OmniFormPage` 必须默认 **100% 铺满宿主工作区容器正常宽度**（`width: 100%; max-width: none; margin: 0; padding: 18px 24px 0;`），主体两栏采用弹性 **`minmax(0, 1fr) 204px`**（左主列弹性铺满剩余全宽 + 右辅轨 `204px`，吸底栏 `padding: 10px 24px; margin: auto -24px 0` 全宽贴底），**严禁再人为硬设 `max-width: 1140px` / 左主列 `860px` 居中缩窄**造成桌面大屏两侧大片无效留白与三栏/宽表挤压；每个常规分区（`.oui-axis-row`）使用 **`140px` 左侧编号标题轴**（等宽序号 `01`/`02` + 分区标题 + 一句话说明）+ 右侧 2/3 列自适应表单网格 + **`1px solid #eef1f6` 底部分隔线**，零嵌套圆角卡片套娃。
   - **混合左轴 + 破栏通栏明细表 + 专注明细模式（`wideDetail`）**：凡含多列产品/物料 Excel 网格、价格矩阵或全宽实时评估区的全页业务表单（如销售方案、报价、非标项目、采购/生产单据等），在全宽容器上开启 `OmniFormPage` 的 **`wideDetail`**：
     - 上半区表头/基础/评审分区包裹在 `.oui-wide-upper` 内，采用 `126px` 紧凑左轴 + `columns={3}` 三栏紧凑字段（容器 `≤ 960px` / 视口 `≤ 1200px` 自动降 2 列）与融合顶栏 Dropzone 附件区（支持上传前默认分类选择），右侧 `204px` `.oui-rail-wrap` 锁定于 `grid-row: 1 / 3`（`position: static`）随上半区自然滚动收起，绝不遮挡下方宽表右侧；
     - 下方宽表明细与全宽结果分区作为 `.oui-wide-upper` 的同级兄弟节点，声明 `<OmniFormSection fullBleed ...>` 横跨 **`grid-column: 1 / -1`**（取消左侧标题轴改为顶部单行分区头），100% 释放视口全宽；明细网格优先提供「精简核心列（1440px 下零横向滚动）/ 全部列」分段切换（`.oui-grid-col-preset` / `.oui-grid-preset-btn`）；
     - 同步支持一键**「专注明细 / 退出专注」**（`focusDetail` + `focusTarget`）：以纯 CSS 隐藏页头、上半区、右轨与非目标破栏分区（**严禁卸载 DOM，100% 保留草稿与撤销栈**），顶部吸顶单行上下文摘要条（`.oui-focus-detail-banner` 展示标题/主体/有效行数/金额汇总与「退出专注」），点击提交若上半区校验失败时自动退出专注并聚焦首个缺项字段。
3. **白底居中细竖线默认态与 `12px` 字号统一**：
   - 全站表单默认采用 **`slotVariant="clean"`**（纯白底 + 中间 `1px × 14px` `#e2e8f0` 居中细竖线，无灰底标签槽）与 **`labelAlign="auto"`**（按字贴合，最大化输入空间）；仅在业务明确要求对齐基线时可选切换 `slotVariant="tint"`（浅灰槽 `#f6f8fb`）与 `labelAlign="fixed"`（定宽 `86px`）。
   - 前置标签、输入文本与贴底下拉选项字号统一收敛为 **`12px`**，杜绝外置标签 `12px` 与框内文字 `14px` 的割裂感。
4. **框内前置标签 2–5 字精简红线**：
   - 框内前置标签严格精简在 **2–5 个汉字**，必填红星 `*` 固定置左（`.oui-req`）；`placeholder` 仅用于提示格式或操作指引，填入值后字段名依然常驻可见。
   - 业务不可精简的 `≥ 6` 字超长标签必须独占整行（`.is-span-2`）或回落外置顶标签，严禁将右侧输入区挤压至 `< 120px`。
5. **主体检索回填与等宽详情复合范式（`OmniLookupInput`）**：
   - 客户/企业主体名称统一采用融合右侧内联后缀动作按钮（如「检索工商」`.oui-suffix-action`）+ **1:1 与输入框严格等宽的贴底候选浮层**（展示企业名称、统一社会信用代码、法人、成立日期、注册资本与经营状态；已注销/异常主体自动置灰禁选）+ 紧贴输入框下方的**单行核验摘要条**（`.oui-reg-bar`）+ **等宽多字段企业登记详情 Popover**（如 19 字段网格视图）。
   - 选中主体后自动回填统一社会信用代码与所在地区（省市区级联），并对被联动更新的字段施加品牌色脉冲反馈（`.is-synced`）。
6. **多行明细分组卡与地址智能识别（`OmniRepeatableCardGroup`）**：
   - 联系人、收货地址、报价/订单附加项等多行明细区块采用紧凑分组卡（`.oui-contact-card` / `OmniRepeatableCardGroup`），卡片顶栏展示序号标题、组合校验规则提示与行级「清空 / 移除」动作，内部沿用 `32px` 框内前置控件，底部提供「+ 添加」行。
   - 详细地址输入右侧可融合「识别地址」后缀动作，支持将整段粘贴文本一键拆解回填姓名、手机号、省市区级联与详细门牌，并触发同步高亮。
7. **`OmniTextArea` 融合浅灰顶栏与 `OmniSwitchField` 纯净开关**：
   - 多行文本强制使用 `OmniTextArea` 的融合浅灰顶栏（左显标签与短提示、右显等宽 `tabular-nums` 字数统计 `cur / max`，严禁使用左侧窄标签压窄写作区）；
   - 布尔开关统一复用 **`OmniSwitchField`**（底层 100% 复用 Semi 原生纯净 `<Switch>`，`40×24` / `26×16`，状态文案外置在右侧，严禁向胶囊内塞入「启用/停用」等多字中文导致竖排折行裁切，且不渲染多余下拉箭头）。
8. **全贴底浮层、滚动实时跟随与负责人 `100%` 复用 `OmniOrgMemberPicker`**：
   - 严禁使用浏览器原生 `<select>` 系统弹窗；单选下拉、多列等宽级联（`flex: 1 1 0`）、关联客户搜索与日期面板均走 `.oui-portal[data-oui-portal="1"]` 贴底展开，并在页面或抽屉容器滚动时实时同步跟随定位（超出可见区自动隐藏）。
   - **所有负责人、审批人、协作人/抄送人字段必须 `100%` 复用 `OmniOrgMemberPicker`**（部门面包屑 + `232px` 引导竖线多级部门树 + `38px` 正圆微头像成员行 + 跨部门检索 + 多选汇总底栏），严禁退回长列表扁平下拉框选人。
9. **右侧锚点目录与规范贴士整体粘性固定（`.oui-rail-wrap`）及「单目录反冗余铁律」**：
   - 全页表单右侧 `204px` 辅助轨将「本页目录（`.oui-rail-toc`）」与「建档规范贴士（`.oui-rail-tips`）」共同包裹在同一个粘性容器 **`.oui-rail-wrap`**（`position: sticky; top: 14px;`）内整体固定，确保长页面滚动时目录随滚高亮当前分区、校验含错分区亮红点（`.oui-toc-err-dot`），且目录与贴士**永不互相遮挡覆盖**；视口 `≤ 1080px` 自动隐藏右轨避免挤压表单。
   - **单目录反冗余红线**：只要全页表单已提供右侧 `.oui-rail-wrap`「本页目录」，**严禁在顶部标题栏下方再重复平铺一套水平分区 Tab / 锚点导航条**；提交/返回按钮统一收束至吸底操作栏 `.oui-form-footer`，顶栏仅留标题、单号胶囊与一句话说明，杜绝双导航挤压首屏内容区。
10. **左主列吸顶草稿与报错芯片精准定位（`OmniFormFloatingStack`）**：
    - `OmniFormFloatingStack` 放置于左主列顶部（`position: sticky; top: 10px;`），**宽度严格收束在左主列内，绝不跨栏遮挡右侧目录**；内部为空时自动隐藏不占高度。
    - 统一承载双态吸顶条：**`OmniFormDraftBanner`**（琥珀色本地草稿提示，带 `tabular-nums` 保存时间、「恢复草稿」与「丢弃草稿」动作）与 **`OmniFormErrorBanner`**（红色保存失败汇总条，列出可点击的 `.oui-err-chip` 错误芯片；点击芯片自动扣除吸顶条高度平滑滚动定位到对应字段，触发红色脉冲动效并聚焦输入框）。
11. **吸底操作栏与脏状态关闭守卫（`OmniUnsavedGuardModal`）**：
    - 全页与 `560px` 抽屉底部均锁定吸底操作栏（`.oui-form-footer` / `.oui-drawer-foot`），左侧绿/琥珀色状态圆点实时反馈同步或未保存脏状态，右侧统一放置 `2px` 商务微圆角操作按钮（取消 / 暂存草稿 / 主保存按钮）。
    - 当 `dirty === true` 时：点击取消、关闭工作区页签、点击抽屉关闭按钮或按 `Esc` 均触发页签内居中的 **`OmniUnsavedGuardModal`**（「继续编辑」/ 红色「放弃修改」）；抽屉在 `dirty === true` 时**自动锁定遮罩防误点关闭**（无改动时点击遮罩可直接关闭）。
12. **100% 官方 Semi 图标、统一五形态上传控件与四层 CSS 防污染装甲**：
    - 清除（`IconClear`）、搜索（`IconSearch`）、关闭（`IconClose`）、校验告警（`IconAlertCircle` / `IconAlertTriangle`）、新增（`IconPlus`）、勾选（`IconTick`）、上传（`IconUpload` / `IconFile` / `IconImage` / `IconVideo` / `IconDeleteStroked` / `IconRefresh` / `IconEdit`）等全部图标 **100% 使用 `@douyinfe/semi-icons`**，杜绝手写符号或散落内联 SVG。
    - **严禁在任何表单、抽屉或详情页裸露浏览器原生 `<input type="file">`（`[选择文件] 未选择任何文件`）**：统一使用 `OmniUpload.tsx` 提供的五形态抗污染上传组件（`OmniFileUpload variant="dropzone"` 融合顶栏附件上传卡、`OmniFileUpload variant="row"` 紧凑文档清单行、**`OmniCategorizedUpload` 方案 3 分类直传窄槽**、`OmniImageUpload` 单图瓦片、`OmniImageWallUpload` 多图主图画廊），视觉隐藏原生文件输入但保留 `aria-label` 无障碍契约；**凡含固定业务分类的多附件区（如需求/方案/评审、图纸/规格书、非标分类附件），严禁使用「上传前切换默认分类下拉 + 通栏过宽虚线框 + 下方割裂双输入框行」反模式，必须统一使用 `OmniCategorizedUpload` 按分类等宽窄槽直传（支持跨栏拖拽换类、贴底「换类」浮层、行内就地改名与预览）**；上传进度仅绑定真实字节进度并平滑过渡（无真实进度回调时只展示不确定态微光轨，**严禁定时器编造假百分比**）；所有上传预览图在 `onLoad` 完成后执行 `filter: blur(14px)` → 清晰（`700ms`）渐进入场。
    - `oui-form.css` 全部规则严格锁死在 **`.oui-root[data-oui="1"]`** 与 **`.oui-portal[data-oui-portal="1"]`** 双锁作用域，既免疫宿主恶意全局 CSS（如 `input`/`textarea`/`button` 全局重置），也绝不反向污染宿主未改造页面。

---

## 2. 双承载形态选型矩阵

| 决策维度 | 全页标准表单 (`OmniFormPage`) | 页签内快捷抽屉 (`OmniDrawerForm`) |
| :--- | :--- | :--- |
| **适用场景** | 客户/供应商建档、合同/报价/订单全量录入、多区块主档编辑 | 快速写跟进、品牌/分类/规格/用户/模板等编辑配置、单据改派/开票/上传凭证、含明细表的宽表单抽屉（发货/专属价） |
| **字段规模** | `> 8` 字段、含 `≥ 2` 个业务分区，或含多行明细/复杂联动 | 标准 `560px`：`≤ 8` 字段、1–2 个轻量分区；宽抽屉 `720–960px`：含明细子表/多行价格表 |
| **默认高度档位** | `size="md"`（**`32px`** 控件，`12px` 字号） | 标准 `560px`：`size="lg"`（**`34px`** 控件，按钮 `34px`）；宽抽屉 `720–960px`：`size="md"`（**`32px`** 控件） |
| **容器宽度与骨架** | **默认正常全宽**（`width: 100%; max-width: none; padding: 18px 24px 0`，严禁 `1140px`/`860px` 居中缩窄）；常规页左主列弹性 `minmax(0, 1fr)` + `140px` 左轴 + 右轨 `204px`；含宽表明细页开启 `wideDetail`（上半区 `.oui-wide-upper` 三栏紧凑 + 右轨随滚让位 + 下方 `fullBleed` 100% 破栏通栏网格与 `focusDetail` 专注态；严禁顶部再加重复水平分区 Tab） | 默认 **`560px`**（宽抽屉 `720–960px`，`max-width: 100%`）；顶部 `#f3f5f8` 标题栏（含 `subtitleBadge` + 可选 `description` 副标题）+ `OmniDrawerSection` 编号分区与 `Omni*` 框内前置字段 |
| **右侧锚点目录与贴士** | 支持（`.oui-rail-wrap` 整体粘性固定，目录与贴士永不互盖） | 不展示右轨，保持 `560px` 内双列最大输入宽度 |
| **吸顶横幅（`OmniFormFloatingStack`）** | 完整支持草稿条 + 报错跳转芯片条（收束于左主列内） | 按需在抽屉滚动体顶部吸顶渲染报错汇总条 |
| **遮罩与脏状态守卫** | 页签关闭 / 取消按钮在 `dirty` 时弹出页签内居中 `OmniUnsavedGuardModal` | 无改动点遮罩直关；`dirty` 时遮罩自动锁定，点关闭/取消/ESC 弹出页签内居中 `OmniUnsavedGuardModal` |
| **挂载边界约束** | 内容滚动区承接 `20px` 呼吸顶距；所有浮层 `getPopupContainer` 指向当前页签容器 | 抽屉本体、遮罩与守卫弹窗全部 `position: absolute` 收束于当前激活页签容器内，严禁遮挡顶部页签栏；右贴边抽屉强制 `border-radius: 0`（严禁右侧圆角），且遮罩层 `z-index` 须高于列表粘性表头与冻结列 |

---

## 3. 核心组件与样式 API 速查

### 3.1 样式导入顺序（严格按序）

`oui-form.css` 依赖令牌、护盾与选择器基础样式，接入时必须按顺序导入：

```ts
import "@/omni-ui-kit/styles/oui-tokens.css";
import "@/omni-ui-kit/styles/oui-shield.css";
import "@/omni-ui-kit/styles/oui-pickers.css";
import "@/omni-ui-kit/styles/oui-table.css"; // 若同时使用列表套件
import "@/omni-ui-kit/styles/oui-form.css";
```

### 3.2 模块与核心组件清单

| 文件路径 | 导出组件 / 类型 | 核心职责与关键 Props |
| :--- | :--- | :--- |
| **`kit/components/OmniForm.types.ts`** | `OmniFormSectionDef`、`OmniFormErrorItem`、`OmniFormDraftBannerProps`、`OmniFormErrorBannerProps`、`OmniLookupCandidate`、`OmniLookupDetailField`、`OmniLookupVerifiedSummary`、`OmniFormPageProps`、`OmniDrawerFormProps` | 统一声明全页/抽屉表单的分区目录项、错误跳转芯片项、草稿与报错横幅、主体检索候选项、已核验摘要条与多字段详情契约。 |
| **`kit/components/OmniFormPage.tsx`** | `OmniFormPage`、`OmniFormSection`、`OmniRepeatableCardGroup` | 1) **`OmniFormPage`**：全页默认正常全宽去套框左轴外壳（`max-width: none`，弹性 `minmax(0, 1fr) 204px`），提供 `title`、`codeBadge`、`headerExtra`、`sections`（驱动右侧 `.oui-rail-wrap` 联动目录）、`errorSectionIds`、`tipsTitle`、`tips`、`railExtra`、`draftBanner`、`errorBanner`、`floatingExtra`、`wideDetail`（混合左轴+破栏宽表模式）、`focusDetail` / `focusBadge` / `focusSummary` / `exitFocusLabel` / `onExitFocusDetail`（纯 CSS 专注明细模式与吸顶上下文摘要条）、`dirty`、`dirtyText`、`cleanText`、`onCancel`、`onSaveDraft`、`onSubmit`、`submitting`、`submitLabel`、`guardOnCancel`、`slotVariant`（默认 `"clean"`）、`labelAlign`（默认 `"auto"`）、`size`（默认 `"md"`）。<br>2) **`OmniFormSection`**：左轴编号分区（`id`、`index`、`title`、`description`、`badge`、`columns?: 1 \| 2 \| 3`、`fullBleed?: boolean` 破栏全宽、`focusTarget?: boolean` 专注目标区）。<br>3) **`OmniRepeatableCardGroup`**：多行明细分组卡容器，支持 `items`、`getItemKey`、`renderCardHeader`、`renderItem`、`isItemError`、`getItemId`、`onAdd`、`addLabel`、`hint`、`cardColumns`、`readOnly`、`disabled`。 |
| **`kit/components/OmniDrawerForm.tsx`** | `OmniDrawerForm`、`OmniDrawerSection`、`OmniLookupInput` | 1) **`OmniDrawerForm`**：页签内 `560px` 右滑快捷表单抽屉（默认锁定 `width={560}`、`size="lg"` / `34px`），提供 `open`、`title`、`subtitleBadge`、`dirty`、`dirtyText`、`cleanText`、`floatingBanner`、`onClose`、`onSubmit`、`submitting`、`submitLabel`、`cancelLabel`、`guardOnClose`、`onMaskBlocked`、`slotVariant`、`labelAlign`；须置于当前激活页签舞台容器（`position: relative; overflow: hidden;`）内部。<br>2) **`OmniDrawerSection`**：抽屉内编号分区（`index`、`title`、`extra`、`columns?: 1 \| 2`）。<br>3) **`OmniLookupInput`**：主体检索回填复合输入，支持 `label`、`required`、`value`、`onChange`、`actionLabel`（如「检索工商」）、`loading`、`onSearch`、`candidates`（等宽贴底候选浮层，支持 `disabled` 禁选已注销主体）、`selectedCandidateId`、`onSelectCandidate`、`verifiedSummary`（含 `badgeText`/`statusText`/`codeText`/`factsText`/`detailFields`/`onRefreshDetail`/`onClearVerification`）、`unverifiedHint`、`error`、`getPopupContainer`。 |
| **`kit/components/OmniFormBanners.tsx`** | `OmniFormFloatingStack`、`OmniFormDraftBanner`、`OmniFormErrorBanner`、`OmniUnsavedGuardModal`、`OmniFormConfigContext`、`useOmniFormConfig` | 1) **`OmniFormFloatingStack`**：左主列顶部吸顶容器（空态零占位）。<br>2) **`OmniFormDraftBanner`**：本地草稿横幅（`savedAt`、`title`、`description`、`baseChangedWarning`、`onRestore`、`onDiscard`）。<br>3) **`OmniFormErrorBanner`**：保存失败汇总横幅（`title`、`errors: OmniFormErrorItem[]`、`message`、`onJumpToField(item)`、`onClose`）。<br>4) **`OmniUnsavedGuardModal`**：页签内居中脏状态关闭守卫（`open`、`title`、`description`、`stayLabel`、`discardLabel`、`onStay`、`onDiscard`）。 |
| **`kit/components/OmniUpload.tsx`** | `OmniFileUpload`、`OmniCategorizedUpload`、`OmniImageUpload`、`OmniImageWallUpload`、`OmniProgressiveImage`、`formatOmniUploadSize` | 1) **`OmniFileUpload`**：支持 `variant="dropzone"`（默认，融合浅灰顶栏 + 点击/拖拽虚线上传区 + 已传文件紧凑条含替换/清除）与 `variant="row"`（紧凑单行文档清单，支持 `previewMedia` 与链接胶囊），内置真实平滑进度条（`progress` 为空时不确定态微光轨，严禁假进度）与内联错误告警。<br>2) **`OmniCategorizedUpload`（方案 3 标准形态）**：按业务固定分类渲染并排等宽窄槽（默认自动匹配 2/3/4 列，≥5 类按 3 列自动折行，与全页 3 列字段栅格 0px 对齐），彻底消除「上传前选分类」与「上传框横拉过宽」痛点；每槽独立点击/拖拽直传，支持跨栏拖拽换类、Semi 贴底「换类」浮层、行内就地改名、`renderItemExtra` 扩展与槽位级真实进度条。<br>3) **`OmniImageUpload`**：单图/Logo 瓦片（默认 `96×96`、`4px` 商务圆角），支持点击与拖拽换图，内置 `OmniProgressiveImage`（`14px → 0 / 700ms` 模糊转清晰入场）。<br>4) **`OmniImageWallUpload`**：多图画廊/主图墙，首张自动标品牌色「主图」徽标，底部纯文字操作条（前移/后移/删除）+ 末尾虚线添加格 + 计数。 |

### 3.3 上传控件五形态选型矩阵

| 上传形态 | 组件与配置 | 典型业务场景 | 关键视觉与交互红线 |
| :--- | :--- | :--- | :--- |
| **分类直传窄槽（方案 3）** | `OmniCategorizedUpload` | 销售方案（需求/方案/评审 3 栏）、找料协同（图纸/规格书 2 栏）、非标项目（2D/3D/规格书/邮件/其他 3 列折行）等所有带固定资料分类的表单附件 | 严禁在顶栏放置「默认分类」前置下拉或横拉 900px 宽空框；每分类各占 1 列等宽窄槽直接拖入/点选，已传卡片支持跨栏拖拽换类、贴底「换类」浮层与行内就地改名 |
| **融合顶栏附件上传卡** | `OmniFileUpload`（默认 `variant="dropzone"`） | 560px 抽屉与单类附件场景中的付款凭证、认证申请表、营业执照、账期附件、发票附件、Excel 导入文件 | 对齐 `OmniTextArea` `#f8fafd` 浅灰顶栏 + 下方虚线拖拽区；单文件上传后收口为紧凑文件条（图标 + 链接 + `tabular-nums` 体积 + 「替换 / 清除」），彻底消灭原生 `[选择文件]` |
| **紧凑单行文档清单** | `OmniFileUpload`（`variant="row"`） | 商品视频、产品图档、产品详情文件、2D 预览文件；审批详情内「替换附件」 | 去套框单行布局（左类型微徽标 + 标题与格式限制 + 右文件链接胶囊 + `28px`/`2px` 微圆角「上传/替换」按钮与「移除」），视频可挂 `previewMedia` |
| **单图 / Logo 瓦片** | `OmniImageUpload` | 品牌 Logo、分类图标、Banner、文章封面、SKU 单图 | `96×96`（可配 `size`）`4px` 虚线方格，`IconPlus` + `12px` 文案；图片 `onLoad` 触发 `14px → 0 (700ms)` 模糊转清晰入场 |
| **多图画廊 / 主图墙** | `OmniImageWallUpload` | 商品主图多图上传（最多 N 张、支持排序与主图标记） | 等宽方格 + 首张左上角品牌色「主图」徽标 + 底部无底色纯文字「前移 \| 后移 \| 删除」+ 末尾同尺寸虚线添加格与计数 |

---

## 4. 标准落地 TSX 示例

### 4.1 全页企业建档表单 (`OmniFormPage` · `md 32px`)

```tsx
import { useState } from "react";
import {
  OmniCascader,
  OmniFormPage,
  OmniFormSection,
  OmniInput,
  OmniInputNumber,
  OmniLookupInput,
  OmniOrgMemberPicker,
  OmniRepeatableCardGroup,
  OmniSelect,
  OmniTextArea,
  type OmniFormErrorItem,
  type OmniFormSectionDef,
} from "@/omni-ui-kit/components";

export function CustomerCreatePage({ getTabContainer }: { getTabContainer: () => HTMLElement }) {
  const [dirty, setDirty] = useState(false);
  const [draftVisible, setDraftVisible] = useState(true);
  const [errors, setErrors] = useState<OmniFormErrorItem[]>([]);
  const [ownerId, setOwnerId] = useState<string>("u-chen");

  const sections: OmniFormSectionDef[] = [
    { id: "sec-identity", index: "01", title: "主体与工商信息" },
    { id: "sec-contacts", index: "02", title: "联系人" },
    { id: "sec-business", index: "03", title: "经营资料" },
    { id: "sec-ownership", index: "04", title: "分类与归属" },
    { id: "sec-note", index: "05", title: "备注" },
  ];

  return (
    <OmniFormPage
      title="新建客户"
      codeBadge={<span className="oui-code-pill">KH-20261218-0026 <em>保存后自动发号</em></span>}
      sections={sections}
      tipsTitle="客户建档规范"
      tips={[
        "填写企业名称后可一键检索企业主体，自动带出统一社会信用代码与所在地区，避免重复建档。",
        "联系人若填写信息，手机号、邮箱、微信至少保留一种，粘贴整段地址可一键智能识别。",
        "本页目录与规范提示整体粘性跟随，滚动过程互不遮挡。",
      ]}
      errorBanner={
        errors.length > 0
          ? { errors, onClose: () => setErrors([]) }
          : null
      }
      draftBanner={
        draftVisible
          ? {
              savedAt: "12:18",
              description: "上次编辑的「年销售额 9,200 万元 / 发展阶段：行业龙头 / 备注说明」尚未提交，可一键恢复或丢弃。",
              onRestore: () => {
                setDraftVisible(false);
                setDirty(true);
              },
              onDiscard: () => setDraftVisible(false),
            }
          : null
      }
      dirty={dirty}
      submitLabel="保存客户"
      guardOnCancel
      onCancel={navigateBack}
      onSaveDraft={handleSaveDraft}
      onSubmit={handleSubmit}
    >
      <OmniFormSection id="sec-identity" index="01" title="主体与工商信息" description="企业主体检索、统一社会信用代码与所在地区">
        <div id="field-customer-name" className="is-span-2">
          <OmniLookupInput
            label="客户名称"
            required
            value={companyName}
            actionLabel="检索工商"
            placeholder="输入企业名称，自动检索企业主体"
            candidates={registryCandidates}
            selectedCandidateId={selectedRegistry?.id ?? null}
            verifiedSummary={
              selectedRegistry
                ? {
                    badgeText: "已选择工商主体",
                    statusText: selectedRegistry.status,
                    codeText: selectedRegistry.creditCode,
                    factsText: `法人：${selectedRegistry.legalRep} · 注册资本：${selectedRegistry.capital}`,
                    detailTitle: "企业登记信息",
                    detailFields: registryDetailFields,
                    onRefreshDetail: handleRefreshRegistry,
                    onClearVerification: handleClearRegistry,
                  }
                : null
            }
            onChange={(v) => {
              setCompanyName(v);
              setDirty(true);
            }}
            onSearch={handleSearchRegistry}
            onSelectCandidate={handleSelectRegistry}
            getPopupContainer={getTabContainer}
          />
        </div>
        <div id="field-region" className="is-span-2">
          <OmniCascader
            label="地区"
            value={regionPath}
            options={regionTree}
            placeholder="省 / 市 / 区（选择企业主体自动识别回填）"
            onChange={(v) => {
              setRegionPath(v);
              setDirty(true);
            }}
            getPopupContainer={getTabContainer}
          />
        </div>
      </OmniFormSection>

      <OmniFormSection id="sec-contacts" index="02" title="联系人" badge="多行明细" description="维护客户侧关键业务联系人及通讯方式，支持地址智能识别">
        <OmniRepeatableCardGroup
          items={contacts}
          getItemKey={(row) => row.id}
          addLabel="添加联系人"
          hint="手机号、邮箱、微信至少填写一种"
          onAdd={handleAddContact}
          renderCardHeader={(_row, idx) => (
            <div className="oui-contact-head">
              <div className="oui-contact-head-left">
                <strong>联系人 {idx + 1}</strong>
                <span className="oui-contact-hint">手机号、邮箱、微信至少填写一种</span>
              </div>
              {contacts.length > 1 && (
                <button type="button" className="oui-reg-link is-muted" onClick={() => handleRemoveContact(idx)}>
                  移除
                </button>
              )}
            </div>
          )}
          renderItem={(row, idx) => (
            <>
              <OmniInput label="姓名" value={row.name} onChange={(v) => updateContact(idx, "name", v)} />
              <OmniInput label="手机号" value={row.mobile} onChange={(v) => updateContact(idx, "mobile", v)} />
              <OmniInput label="邮箱" value={row.email} onChange={(v) => updateContact(idx, "email", v)} />
              <OmniInput label="微信" value={row.wechat} onChange={(v) => updateContact(idx, "wechat", v)} />
              <div className="is-span-2">
                <OmniCascader label="地区" value={row.region} options={regionTree} onChange={(v) => updateContact(idx, "region", v)} getPopupContainer={getTabContainer} />
              </div>
              <div className="is-span-2">
                <OmniInput label="详细地址" value={row.address} placeholder="选填，可粘贴整段地址一键识别" onChange={(v) => updateContact(idx, "address", v)} />
              </div>
            </>
          )}
        />
      </OmniFormSection>

      <OmniFormSection id="sec-business" index="03" title="经营资料" description="企业性质、发展阶段与年销售额规模" columns={3}>
        <OmniSelect label="企业性质" value={econType} options={econOptions} onChange={setEconType} getPopupContainer={getTabContainer} />
        <OmniSelect label="发展阶段" value={devStage} options={stageOptions} onChange={setStage} getPopupContainer={getTabContainer} />
        <OmniInputNumber label="年销售额" value={annualSales} suffixUnit="万元" step={500} onChange={setAnnualSales} />
      </OmniFormSection>

      <OmniFormSection id="sec-ownership" index="04" title="分类与归属" description="客户来源、客户分类、负责人及转介绍归属">
        <OmniSelect label="客户来源" value={source} options={sourceOptions} onChange={setSource} getPopupContainer={getTabContainer} />
        <OmniSelect label="客户分类" value={classification} options={classOptions} onChange={setClassification} getPopupContainer={getTabContainer} />
        {/* 负责人 100% 复用 OmniOrgMemberPicker，严禁退回扁平下拉 */}
        <OmniOrgMemberPicker
          label="负责人"
          selectionMode="single-user"
          departments={orgDepartments}
          value={{ departmentIds: [], memberIds: ownerId ? [ownerId] : [] }}
          onChange={(next) => {
            setOwnerId(next.memberIds[0] ?? "");
            setDirty(true);
          }}
          getPopupContainer={getTabContainer}
        />
        <OmniSelect label="介绍客户" searchable value={referrerCode} options={referrerOptions} onChange={setReferrerCode} getPopupContainer={getTabContainer} />
      </OmniFormSection>

      <OmniFormSection id="sec-note" index="05" title="备注" description="内部跟进与协作备忘说明" columns={1}>
        <OmniTextArea
          label="备注"
          help="内部跟进与协作备忘说明"
          maxCount={1024}
          rows={4}
          value={note}
          onChange={setNote}
        />
      </OmniFormSection>
    </OmniFormPage>
  );
}
```

### 4.2 `560px` 页签内快捷跟进抽屉 (`OmniDrawerForm` · `lg 34px`)

```tsx
import {
  OmniDatePicker,
  OmniDrawerForm,
  OmniDrawerSection,
  OmniFormErrorBanner,
  OmniOrgMemberPicker,
  OmniSegmentedChoice,
  OmniSelect,
  OmniSwitchField,
  OmniTextArea,
} from "@/omni-ui-kit/components";

export function QuickFollowUpDrawer({
  open,
  onClose,
  getTabContainer,
}: {
  open: boolean;
  onClose: () => void;
  getTabContainer: () => HTMLElement;
}) {
  return (
    /* 须直接渲染于当前激活页签舞台容器（position: relative; overflow: hidden）内 */
    <OmniDrawerForm
      open={open}
      title="快速写跟进"
      subtitleBadge={<span className="oui-code-pill">560px 页签内抽屉 <em>lg 34px</em></span>}
      width={560}
      dirty={drawerDirty}
      floatingBanner={drawerErrors.length > 0 ? <OmniFormErrorBanner errors={drawerErrors} /> : null}
      submitLabel="保存跟进"
      guardOnClose
      onClose={onClose}
      onSubmit={handleSaveFollowUp}
    >
      <OmniDrawerSection index="01" title="跟进记录">
        <OmniSelect size="lg" label="跟进方式" required value={type} options={followTypes} onChange={setType} getPopupContainer={getTabContainer} />
        <OmniDatePicker size="lg" label="跟进日期" required value={date} onChange={setDate} getPopupContainer={getTabContainer} />
        <OmniSelect size="lg" label="商机阶段" value={stage} options={stageOpts} onChange={setStage} getPopupContainer={getTabContainer} />
        <OmniSwitchField size="lg" label="下次提醒" checked={remind} checkedLabel="已开启" uncheckedLabel="不提醒" onChange={setRemind} />
        <div className="is-span-2">
          <OmniTextArea size="lg" label="跟进纪要" required maxCount={300} rows={4} value={content} onChange={setContent} />
        </div>
      </OmniDrawerSection>

      <OmniDrawerSection index="02" title="关联协作与下次动作">
        <div className="is-span-2">
          <OmniOrgMemberPicker
            size="lg"
            label="抄送协作人"
            selectionMode="dept-and-user"
            departments={orgDepartments}
            value={ccSelection}
            onChange={setCcSelection}
            getPopupContainer={getTabContainer}
          />
        </div>
        <OmniDatePicker size="lg" label="下次回访" value={nextDate} onChange={setNextDate} getPopupContainer={getTabContainer} />
        <OmniSegmentedChoice
          size="lg"
          label="紧急程度"
          value={priority}
          options={[
            { value: "normal", label: "常规" },
            { value: "high", label: "优先" },
            { value: "urgent", label: "紧急" },
          ]}
          onChange={setPriority}
        />
      </OmniDrawerSection>
    </OmniDrawerForm>
  );
}
```

---

## 5. 反模式红线（严禁触碰）

- **严禁全页表单人为居中缩窄限宽**：`OmniFormPage` 必须按宿主容器正常宽度 100% 铺满（`max-width: none`、主栏 `minmax(0, 1fr)`、吸底栏满宽贴底），**严禁重新施加 `max-width: 1140px` 或左主列 `860px` 固定上限**导致大屏两侧空置、三栏拥挤或宽表被迫横拖；含多列明细表的表单须启用 `wideDetail` + `fullBleed` 让右侧目录随上半区自然让位，专注模式须用纯 CSS（`.is-focus-detail`）严禁卸载表单节点导致草稿与撤销栈丢失。
- **严禁全页表单“双目录冗余”**：启用右侧 `.oui-rail-wrap`「本页目录」的全页表单，严禁在顶部标题栏下方重复平铺水平分区 Tab / 锚点导航条；保存/返回动作统一归位吸底 `.oui-form-footer`。
- **严禁抽屉表单偏离表单样式规格**：任何业务编辑/配置抽屉严禁退回原生 Semi `<SideSheet>` 挂载 `document.body` 盖住顶栏，亦严禁在抽屉内混用外置 `<label>` + 裸 `<Input>`/`<Select>`/`<input>`，必须统一 `OmniDrawerForm` + `OmniDrawerSection` + `Omni*` 框内前置控件与 `description` 头部副标题。
- **严禁全页表单“卡片套娃”**：禁止在 `OmniFormPage` 中把每个分区套进带圆角阴影的 `<Card>` 盒子中，必须保持纯白通栏 + `140px` 左轴标题 + `1px` 分区底线。
- **严禁把右侧目录与规范贴士拆成两个独立 sticky**：必须同包在 `.oui-rail-wrap` 内整体粘性定位，否则滚动时目录会滑压或遮挡贴士卡片。
- **严禁让吸顶草稿/报错条跨越右轨**：`OmniFormFloatingStack` 必须留在左主列 `.oui-form-main` 内部，严禁盖住右侧目录。
- **严禁 `OmniDrawerForm` 穿透顶部页签栏或被页面表格 Dropdown 反向覆盖**：多页签工作区中 `OmniDrawerForm` 必须挂载在当前激活页签舞台 DOM（`position: relative; overflow: hidden;`）内，并遵循**页签内四阶层级规范**：页面内容与列表下拉（`≤1050`）< 页签内 `560px` 抽屉（`1200`）< 抽屉内专用浮层宿主 / `.oui-portal`（`1250`）< 页签内未保存守卫弹窗（`1350`），严禁挂载到 `document.body` 盖死顶栏，也严禁让页面表格「更多」菜单浮在抽屉之上。
- **严禁在多页签工作区使用全局 `document.getElementById` 做锚点与报错聚焦**：多页签保活 DOM 中可能同时存在多个隐藏页签的同 ID 表单，目录滚算与报错芯片跳转必须优先在当前表单根容器内局部查找，聚焦目标须优先命中真实 `input` / `textarea`（避免被 Semi `Popover` 外层 `tabindex="0"` 拦截），并按 `html { zoom }` 逆算滚动距离。
- **严禁异步默认回填误触发脏状态**：新建表单中通过 `OmniOrgMemberPicker` 等异步接口自动回填默认值（如默认负责人）时，须与用户主动修改解耦并同步初始基线，确保未编辑时底部保持绿点干净态。
- **严禁负责人 / 协作人字段退回扁平下拉**：无论全页还是抽屉，选人/选部门必须 100% 复用 `OmniOrgMemberPicker`。
- **严禁破坏控件边界或裸露原生 `<input type="file">`** ：严禁给 `OmniTextArea` 加左侧窄前置槽、严禁往 Semi `<Switch>` 胶囊内塞入 ≥ 2 字中文、严禁使用原生 `<select>` 系统弹窗，严禁在任何页面裸露浏览器原生 `<input type="file">` 控件或用定时器编造上传假百分比进度。
- **严禁脏态静默丢稿**：`dirty === true` 时严禁允许点击抽屉遮罩、取消按钮或页签关闭图标直接清空用户输入，必须拦截并弹出 `OmniUnsavedGuardModal`。

---

## 6. 上线前验收门禁清单

每次新增或重构企业级表单页或 `560px` 快捷抽屉后，交付前须逐项核验并通过以下门禁：

- [ ] **契约单测全绿**：运行 `pnpm exec vitest run --config <target-dir>/tests/vitest.config.ts <target-dir>/tests`，双锁隔离与表单交互契约 100% 通过；
- [ ] **双承载形态、正常全宽、单目录与抽屉表单规格准确**：全页建档走 `OmniFormPage`（`md 32px`、**默认正常全宽 `max-width: none` 与弹性 `minmax(0, 1fr) 204px`，严禁 `1140px`/`860px` 人为缩窄**、去套框左轴、有右轨「本页目录」时顶部零重复分区 Tab；含多列明细子表/Excel 网格页启用 `wideDetail` + `fullBleed` 破栏通栏与 `focusDetail` 纯 CSS 专注态且无右轨遮挡）；所有业务编辑抽屉统一走 `OmniDrawerForm`（标准 `560px / lg 34px` 或宽抽屉 `720–960px / md 32px`，正文 100% `OmniDrawerSection` + `Omni*` 框内前置字段、顶栏 `description` 副标题），且抽屉与守卫严格落于当前激活页签容器内无越界；
- [ ] **默认视觉基线正确**：默认 `slotVariant="clean"`（纯白底 + `1×14px` `#e2e8f0` 细竖线）与 `labelAlign="auto"`，全表单输入与选项均为 `12px` 字号，前置标签精简在 2–5 字；
- [ ] **复合能力闭环**：主体检索候选浮层与 19 字段企业登记详情 Popover 均 1:1 等宽贴底展示，选中后信用代码与地区联动回填并脉冲提示；多行联系人卡增删清空与地址智能识别正常；
- [ ] **选人与控件规范无违规**：负责人与协作人 `100%` 复用 `OmniOrgMemberPicker` 双栏组织树选人；`OmniTextArea` 为浅灰顶栏 + 字数统计；`OmniSwitchField` 开关无折行变形与多余箭头；全站零原生 `<select>`；
- [ ] **右轨粘性与左列吸顶零遮挡**：长表单滚动时 `.oui-rail-wrap` 目录与贴士整体固定不互盖、目录同步高亮且含错区亮红点；`OmniFormFloatingStack` 宽度仅限左主列，点击红色报错芯片扣除吸顶条高度平滑滚动定位并脉冲聚焦目标字段；
- [ ] **脏状态关闭守卫可靠**：未保存修改状态下点取消、关页签或关抽屉均弹出页签内 `OmniUnsavedGuardModal`，抽屉脏态点击遮罩自动锁定防误关；
- [ ] **上传控件统一合规**：全站零裸露原生 `<input type="file">`，单/多附件统一走 `OmniFileUpload`（`dropzone`/`row`），单图与主图墙统一走 `OmniImageUpload` / `OmniImageWallUpload`；进度条仅反映真实上传进度（无假进度定时器），预览图 `onLoad` 执行 `14px → 0 / 700ms` 清晰入场；
- [ ] **抗宿主污染零形变**：即使宿主注入全局 `input`/`textarea`/`button` 覆盖样式，`.oui-root[data-oui="1"]` 表单与 `.oui-portal[data-oui-portal="1"]` 浮层 0px 形变，且绝不反向污染宿主原有控件。
