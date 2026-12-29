---
name: omni-ui-kit-core
description: 将 omni-ui-kit 接入 React 19 + Semi Design 2.105.2 中后台项目，建立四层 CSS 防污染装甲（.oui-root[data-oui="1"] / .oui-portal[data-oui-portal="1"]）、--oui-* 独立自兜底令牌与主色桥接、10 类表单控件边界、Semi html{zoom} 缩放补丁与抗污染契约单测。
---

# Omni UI Kit 核心底座与防污染接入规范 (`omni-ui-kit-core`)

本 Skill 用于指导将 `omni-ui-kit` 安全、零冲突地接入 React 19 + Semi Design 2.105.2 中后台仓库，确保组件在不同宿主 CSS 环境（Tailwind CSS、历史全局样式、晚加载的 Semi Foundation CSS、多档 `html { zoom }` 缩放）下**既不被宿主污染，也绝不反向污染宿主既有页面**。

配套资产：
- 一键接入脚本：[install-into-project.mjs](../../scripts/install-into-project.mjs)
- [字段对照源码](../../demos/forms.tsx) · [离线下载与开发预览](../../README.md#离线示例)
- 独立令牌与护盾样式：[oui-tokens.css](../../kit/styles/oui-tokens.css) · [oui-shield.css](../../kit/styles/oui-shield.css)
- Semi `html { zoom }` 补丁：[@douyinfe__semi-ui@2.105.2.patch](../../kit/patches/@douyinfe__semi-ui@2.105.2.patch)
- 抗污染契约单测：[oui-shield.contract.test.tsx](../../kit/tests/oui-shield.contract.test.tsx)

---

## 1. 四层 CSS 防污染装甲架构

企业级老项目引入新组件库最常见的故障有三类：宿主全局 reset/Tailwind 篡改组件排版、按需打包导致组件库 CSS 晚于业务样式加载而失效、新样式无意覆盖宿主既有页面的原生 Semi 控件。`omni-ui-kit` 通过**四层装甲**彻底消除上述风险：

| 层级 | 文件 / 机制 | 职责与核心规则 |
| :---: | :--- | :--- |
| **Layer 1** | `oui-shield.css` · **双锁作用域 + 继承属性防火墙** | 全部规则严格锁死在 **`.oui-root[data-oui="1"]`**（正文根容器）与 **`.oui-portal[data-oui-portal="1"]`**（弹层 Portal 根容器），重设 `box-sizing`、`font-family`、`font-size: var(--oui-font-size)`、`line-height: 1.5`、`letter-spacing: 0`、`text-transform: none`、`text-align: left`、`color: var(--oui-text)`，阻断外部继承污染；同时因无任何裸 `.semi-*` 全局选择器，绝不波及宿主未改造页面。 |
| **Layer 2** | `oui-tokens.css` · **全自兜底 `--oui-*` 独立令牌** | 所有颜色、尺寸、圆角、阴影、字体栈均定义为 `--oui-*` 且自带硬编码具体值，迁入裸 React + Semi 项目无需额外主题文件即可零走样；**仅 `--oui-brand` 留出唯一可选桥接：`var(--brand-primary, #0F5EA8)`**。 |
| **Layer 3** | `oui-shield.css` + `oui-pickers.css` · **内嵌 Semi 控件精准护盾** | 精准稳压 `.oui-root[data-oui="1"]` 内部嵌入的 `Select` / `Input` / `InputNumber` / `DatePicker` / `TextArea` 及 Portal 选项列表：<br>1) 外框覆写严格排除 `.semi-select-input`（`:not(.semi-select-input)`），杜绝可搜索下拉内部出现左竖线或双层框；<br>2) 外层 `inline-flex; align-items: center;` 联动内层 `.semi-input` 满高 `height: 100%; line-height: normal;` 垂直居中；<br>3) `InputNumber` 步进按钮 `.semi-input-number-suffix-btns` 一体化融入外框内部右侧（仅左侧 `1px` 分隔线）；<br>4) 下拉选项 `.semi-select-option` 统一 `34px` 行高、`12px` 字号，勾选图标 `.semi-select-option-icon` `order: 1; margin-left: auto;` 统一置右、文字左侧零多余留白。 |
| **Layer 4** | `oui-shield.contract.test.tsx` · **抗污染自动化契约单测** | 在 CI / 本地测试中自动校验 CSS 双锁前缀完整性（杜绝逃逸出 `.oui-root[data-oui="1"]` / `.oui-portal[data-oui-portal="1"]` 的裸规则）、核心组件渲染属性锁（`data-oui="1"`）、官方 Semi 图标契约与宿主原生组件零串味。 |

---

## 2. 已拍板的默认视觉偏好与令牌桥接

### 2.1 三项默认视觉拍板（全站统一基线）

| 维度 | 默认值（开箱即用） | 可选变体 | DOM 数据属性 |
| :--- | :--- | :--- | :--- |
| **标签槽风格** | `slotVariant="clean"`：**纯白底 + 中间 `1px × 14px` 居中细竖线 `#e2e8f0`（无 label 背景色）** | `slotVariant="tint"`：浅灰标签槽 `#f6f8fb` + 满高 `1px solid #e6ecf4` 右分隔线 | `data-oui-slot="clean" \| "tint"` |
| **标签宽度** | `labelAlign="auto"`：**按字贴合**（最大化右侧输入/展示区宽度） | `labelAlign="fixed"`：定宽 `86px`（同列分隔线严格齐平） | `data-oui-align="auto" \| "fixed"` |
| **控件高度档位** | `size="md"`：**`32px`**（全页高密度表单默认） | `size="sm"`（`28px`，列表/看板顶部工具栏） / `size="lg"`（`34px`，侧滑抽屉） | `data-oui-size="sm" \| "md" \| "lg"` |

### 2.2 `--oui-*` 核心令牌与宿主主色桥接

默认情况下，若宿主已在 `:root` 中定义 `--brand-primary`，`--oui-brand` 会自动继承并经由 `color-mix()` 同步派生悬停色、浅底色与聚焦光环：

```css
/* 默认已在 oui-tokens.css 内置： */
.oui-root[data-oui="1"],
.oui-portal[data-oui-portal="1"] {
  --oui-brand: var(--brand-primary, #0F5EA8);
  --oui-brand-hover: color-mix(in srgb, var(--oui-brand) 86%, #000000);
  --oui-brand-soft: color-mix(in srgb, var(--oui-brand) 9%, #ffffff);
  --oui-brand-ring: color-mix(in srgb, var(--oui-brand) 15%, transparent);
}
```

如果宿主品牌色变量名不是 `--brand-primary`，只需在宿主样式末尾做一次最小桥接（禁止直接修改 `oui-tokens.css` 源码以便后续平滑升级）：

```css
.oui-root[data-oui="1"],
.oui-portal[data-oui-portal="1"] {
  --oui-brand: var(--host-primary-color, #0F5EA8);
}
```

---

## 3. 10 类表单控件框内前置标签适配红线

严禁把所有表单元素“一刀切”硬塞进单行框内前置标签。落地表单时必须严格对照下表分流：

| 序号 | 控件类型 | 适配分级 | 标准工程落地方案 |
| :---: | :--- | :---: | :--- |
| **1** | 单行文本 `Input` | 直接采用 | `OmniInput`：标准 `[ * 标签 \| 输入区 ]`，支持后缀单位 `.oui-suffix-unit` 与后缀操作槽 `.oui-suffix-slot` |
| **2** | 数字输入 `InputNumber` | 直接采用 | `OmniInputNumber`：步进按钮一体化内嵌外框右侧，等高齐平无外凸 |
| **3** | 单选 / 可搜索下拉 `Select` | 直接采用 | `OmniSelect`：原生 Semi `<Select>` 贴底浮层 + 前置标签槽，排除 `.semi-select-input` 防左竖线 |
| **4** | 日期 / 日期范围 `DatePicker` | 直接采用 | `OmniDatePicker` / `OmniDateRangePicker`：单行融入 `.oui-shell`，保持 `12px` 字号与垂直居中 |
| **5** | 只读 / 禁用 / 自动编码字段 | 直接采用 | `readOnly`（浅冷灰底 `#f8fafd`）或 `disabled`（`#f5f7fa`），右侧可配状态胶囊 `.oui-badge`（如「自动生成」「已核验」） |
| **6** | **多行文本 `TextArea`** | 约定特化 | `OmniTextArea`：**严禁左置窄槽**，改用 `.is-textarea-top` **框内浅灰顶栏**（顶栏左显标签、右显 `font-variant-numeric: tabular-nums` 字数计数，下方满宽写作区） |
| **7** | **多选下拉 `MultiSelect`** | 约定特化 | `OmniMultiSelect`：表单采用 `.is-multiline` 顶对齐自适应换行（标签与细竖线锚定首行居中）；工具栏采用 `.is-nowrap` 单行 `+N` 折叠 |
| **8** | **层级树选 / 组织选人 / 级联** | 约定特化 | `OmniTreeSelect` / `OmniOrgMemberPicker` / `OmniCascader`：统一前缀外壳 + 对应专属贴底浮层（详见 `omni-pickers-suite`） |
| **9** | **布尔 `Switch` / 短 `Radio`（≤ 3 项）** | 约定特化 | `OmniSwitchField`（复用 Semi 原生 `<Switch>`，`sm` 档 `26×16`、`md/lg` 档 `40×24`，**严禁向胶囊内 `checkedText/uncheckedText` 塞入 ≥2 字中文如「启用/停用」导致竖排折行裁切**，状态文案统一外置在右侧 `.oui-switch-status`，组件内置防变形自动外置守卫与 `.semi-switch` 几何护盾） / `OmniSegmentedChoice`（≤ 3 项短单选；选项 `≥ 4` 项改用 `OmniSelect`） |
| **10** | **文件与图片上传控件** | 约定特化 | **严禁裸露原生 `<input type="file">`，亦不硬套单行前置标签框**；统一采用 `OmniFileUpload`（`dropzone` 融合顶栏拖拽附件卡 / `row` 紧凑文档行）、`OmniImageUpload`（单图瓦片）与 `OmniImageWallUpload`（多图主图墙），视觉隐藏原生 file input（保留 `aria-label` 无障碍契约），真实进度平滑过渡、图片 `14px → 0 / 700ms` 模糊转清晰入场（详见 `omni-form-suite`） |
| **11** | **内嵌明细子表、权限树、长说明协议区** | **明确豁免** | 保持原有独立分区标题 + 表格/树结构，**严禁硬套单行框内前置外框** |

> **标签字数铁律**：框内前置标签严格精简在 **2–5 个汉字**（例如「统一社会信用代码」精简为「信用代码」，「计划交付日期」精简为「交付日期」）。遇到超过 6 字且业务不可精简的标签，必须让字段独占整行（`grid-column: 1 / -1`）或回落外置顶标签，**严禁把右侧输入区挤压至 `< 120px`**。

---

## 4. 一键零依赖项目接入流程

使用套件内置的 `scripts/install-into-project.mjs`（零第三方依赖，纯 Node.js ESM）将源码直接复制进业务仓库：

```bash
# 第一步：dry-run 预览即将复制的文件清单与目标路径
node /path/to/omni-ui-kit/scripts/install-into-project.mjs ./web/src/omni-ui-kit \
  --with-tests \
  --with-patch ./patches \
  --dry-run

# 第二步：正式复制（若目标目录已存在且确认覆盖，追加 --force）
node /path/to/omni-ui-kit/scripts/install-into-project.mjs ./web/src/omni-ui-kit \
  --with-tests \
  --with-patch ./patches
```

脚本内置安全保护：
- 目标目录已存在且非空、或目标补丁文件已存在时，未传 `--force` 默认**拒绝覆盖并报错退出**；
- 自动校验目标路径不与套件源目录互为包含，杜绝误写源仓；
- 执行完成后自动在终端打印 **3 步接入指南**（样式与组件导入、主色桥接与补丁映射、契约单测命令）。

### 样式导入顺序（严格按序）

```ts
// 应用入口或 omni-ui-kit 聚合入口中按顺序引入：
import "./omni-ui-kit/styles/oui-tokens.css";
import "./omni-ui-kit/styles/oui-shield.css";
import "./omni-ui-kit/styles/oui-pickers.css";
```

---

## 5. Semi `html { zoom }` 浮层缩放补丁原理与启用

当宿主应用为了适配不同屏幕密度在根节点设置了 `html { zoom: 1.1 }` 或 `1.28` 时，原版 `@douyinfe/semi-ui` 在计算 `Select` / `AutoComplete` / `Cascader` / `TreeSelect` 浮层最小宽度时直接读取 `trigger.getBoundingClientRect().width`（已乘过 `zoom` 系数），随后再赋予受 `zoom` 影响的浮层 `style.minWidth`，造成**宽度被二次放大、右边界翻转错位**。

套件内置补丁 `kit/patches/@douyinfe__semi-ui@2.105.2.patch` 新增内部工具 `getPopupTriggerWidth(trigger, getPopupContainer)`，将触发器的视口宽度除以挂载容器的 `currentCSSZoom`，还原 CSS 布局宽度。浏览器未提供该属性时，按根元素的计算样式读取 `zoom`。定位仍由 Semi 自身处理。

**pnpm 项目挂载步骤**：
1. 接入时附加 `--with-patch ./patches` 复制 `@douyinfe__semi-ui@2.105.2.patch`；
2. 在仓库根目录 `package.json` 中登记：
   ```json
   {
     "pnpm": {
       "patchedDependencies": {
         "@douyinfe/semi-ui@2.105.2": "patches/@douyinfe__semi-ui@2.105.2.patch"
       }
     }
   }
   ```
3. 将 `@douyinfe/semi-ui` 和 `@douyinfe/semi-icons` 固定在 `2.105.2`，用 pnpm 10 执行 `pnpm install`。从 v1.1.0 升级到 v1.2.0 时，保留 2.105.2 的映射，覆盖旧同名补丁后重新安装。Git 依赖不会将补丁映射传给宿主，详见[升级步骤](../../README.md#缩放补丁与升级)。其他版本需核对 ES 和 CJS 两条路径，迁移补丁并复测。

---

## 6. 接入验收与抗污染门禁清单

每次首次接入、升级套件或调整样式后，必须逐项通过以下门禁：

- [ ] **自动化契约测试全绿**：运行 `pnpm exec vitest run --config <target-dir>/tests/vitest.config.ts <target-dir>/tests`，确认无逃逸出 `.oui-root[data-oui="1"]` / `.oui-portal[data-oui-portal="1"]` 的裸选择器；
- [ ] **宿主反向零污染**：抽查宿主既有未改造页面中的原生 Semi `Input` / `Select` / `Modal` / `Drawer`，高度、字号、边框与圆角零变化；
- [ ] **控件几何齐平**：同一行 `OmniInput` / `OmniSelect` / `OmniMultiSelect` / `OmniCascader` 计算高度严格一致（`sm=28px / md=32px / lg=34px`），框内标签与已选值及下拉选项字号同为 `12px`；
- [ ] **搜索下拉无左竖线**：打开带 `filter` 搜索的 `OmniSelect`，确认内部搜索输入框无多余左竖线或双层边框；
- [ ] **Semi Switch 零折行变形**：排查所有 `OmniSwitchField` 与原生 `<Switch>`，确认复用 Semi 原生尺寸（`40×24` / `26×16`）且无双字中文塞入胶囊引发 `启/用` 竖排截断，状态文案统一外置在开关右侧；
- [ ] **多档缩放无漂移**：若宿主存在 `html { zoom }`，切换不同缩放档位，验证选择器默认浮层对齐标签后半段，宽度不足时回落整框并满足各组件最小宽度，空间充足时对齐误差 `<= 1px`；
- [ ] **无原生 `<select>`、裸露 `<input type="file">` 与手写图标**：全页面排查不存在浏览器原生 `<select>` 气泡、不存在未封装的原生 `[选择文件] 未选择任何文件` 控件，亦无手写字符 `×` 替代 `@douyinfe/semi-icons`。
