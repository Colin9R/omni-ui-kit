# Omni UI Kit

基于 React 19 和 Semi Design 的中后台组件库，用于搭建高密度表单、筛选工具栏、数据列表与平面详情页。

[快速接入](#快速接入新项目) · [组件](#组件与样式) · [离线示例](#离线示例) · [缩放](#缩放补丁与升级) · [键盘](#键盘操作) · [Skills](#agent-skills)

[<img src="./docs/online-demo.svg" alt="在线体验 Omni UI Kit" align="absmiddle">](https://colin9r.github.io/omni-ui-kit/)　[选择器](https://colin9r.github.io/omni-ui-kit/omni-pickers-showcase-demo.html) · [字段对照](https://colin9r.github.io/omni-ui-kit/omni-forms-showcase-demo.html) · [客户表单](https://colin9r.github.io/omni-ui-kit/omni-form-showcase-demo.html) · [客户列表](https://colin9r.github.io/omni-ui-kit/omni-table-showcase-demo.html) · [客户详情](https://colin9r.github.io/omni-ui-kit/omni-detail-showcase-demo.html)

[![Omni UI Kit 选择器演示预览，点击在线体验](./docs/omni-ui-kit-preview.png)](https://colin9r.github.io/omni-ui-kit/)

## 快速接入新项目

项目需使用 **React 和 React DOM 19.x**，并能编译依赖中的 TS/TSX 源码。Semi UI 和 Semi Icons 均固定为 **2.105.2**。

套件尚未发布到 npm。请在项目根目录用 pnpm 10 安装 Git 标签 [v1.3.4](https://github.com/Colin9R/omni-ui-kit/tree/v1.3.4)，升级前查看[变更记录](./CHANGELOG.md)。

```bash
pnpm add -E \
  @douyinfe/semi-ui@2.105.2 \
  @douyinfe/semi-icons@2.105.2

pnpm add '@colin9r/omni-ui-kit@github:Colin9R/omni-ui-kit#v1.3.4'
```

将以下代码放入 `src/App.tsx`，即可按城市名称搜索和选择。全局样式只需引入一次。

```tsx
import { OmniSelect } from "@colin9r/omni-ui-kit";
import "@colin9r/omni-ui-kit/styles/all.css";

export default function App() {
  return (
    <OmniSelect label="城市" searchable options={[
      { value: "gz", label: "广州" },
      { value: "sz", label: "深圳" },
    ]} />
  );
}
```

将 `package.json` 和 `pnpm-lock.yaml` 一起提交。使用 `html { zoom }` 的项目还需[在宿主登记补丁](#缩放补丁与升级)。

<details>
<summary>按需拷贝源码到项目，代替 Git 依赖</summary>

保留上述 React 和 Semi 依赖。以下命令在宿主根目录运行，先用[安装脚本](./scripts/install-into-project.mjs)预览，再去掉 `--dry-run` 执行复制。已有 v1.3.4 源码时，直接将 `kit` 指向仓库根目录，跳过克隆。

```bash
kit="$HOME/.local/share/omni-ui-kit"
git clone --depth 1 --branch v1.3.4 \
  https://github.com/Colin9R/omni-ui-kit.git \
  "$kit"

node "$kit/scripts/install-into-project.mjs" \
  --with-tests --with-patch ./patches \
  --dry-run ./src/omni
```

只需组件和样式时，省略 `--with-tests` 和 `--with-patch ./patches`。脚本默认拒绝覆盖非空目录和已有补丁，确认不会丢失本地改动后才使用 `--force`。

将上例的两条导入语句换成相对路径。

```tsx
import { OmniSelect } from "./omni/components";
import "./omni/styles/all.css";
```

若复制了测试，宿主需启用 `react-jsx`，安装 Vitest 4、jsdom 29、Testing Library React 16 和 DOM 10。

```bash
suite=./src/omni/tests
pnpm exec vitest run \
  --config "$suite/vitest.config.ts" "$suite"
```

</details>

## 组件与样式

- **录入与筛选**　[基础输入与日期](./kit/components/OmniInputs.tsx) · [单选](./kit/components/OmniSelect.tsx) · [多选](./kit/components/OmniMultiSelect.tsx) · [树选](./kit/components/OmniTreeSelect.tsx) · [级联](./kit/components/OmniCascader.tsx) · [部门选人](./kit/components/OmniOrgMemberPicker.tsx)
- **编辑与上传**　[全页表单](./kit/components/OmniFormPage.tsx) · [抽屉表单](./kit/components/OmniDrawerForm.tsx) · [草稿与报错](./kit/components/OmniFormBanners.tsx) · [文件与图片上传](./kit/components/OmniUpload.tsx)。上传请求与进度由宿主提供。
- **数据列表**　[OmniDataTable](./kit/components/OmniDataTable.tsx) 支持筛选、排序、列设置和分页。
- **平面详情**　[详情页壳与按需右栏](./kit/components/OmniDetailPage.tsx) · [三层平面概览、档案/规则评分矩阵、图纸图集带与穿透子表](./kit/components/OmniDetailOverview.tsx)。概览与流程办理工作台默认释放全宽无右栏，以 KPI 一体带、浅蓝焦点行动横带、通栏二级阶段导航带与贯穿中轴十字双域替代套娃卡片与散文流堆砌。
- **绘制看板**　[OmniResponsiveSvg](./kit/components/OmniResponsiveSvg.tsx) 提供响应式画布，`toLayoutPoint` 将指针坐标转为布局坐标。图形与坐标轴由业务方绘制。

[组件导出](./kit/components/index.ts) · [字段类型](./kit/components/types.ts) · [样式目录](./kit/styles/) · [设计令牌](./kit/styles/oui-tokens.css)

组件和浮层分别在 `.oui-root` 和 `.oui-portal` 下应用样式。主色 `--oui-brand` 默认值为 `#0F5EA8`，在宿主 `:root` 定义 `--brand-primary` 即可同步品牌色。

<details>
<summary>字段尺寸与标签样式</summary>

[OmniFieldShell](./kit/components/OmniFieldShell.tsx) 默认使用 `md`、`clean` 和 `auto`。

- `size`　`sm` 28px · `md` 32px · `lg` 34px
- `slotVariant`　`clean` 白底细分隔线 · `tint` 浅灰底
- `labelAlign`　`auto` 随文字宽度 · `fixed` 固定 86px

</details>

## 离线示例

**[下载最新正式版](https://github.com/Colin9R/omni-ui-kit/releases/latest)**　[选择器](https://github.com/Colin9R/omni-ui-kit/releases/latest/download/omni-pickers-showcase-demo.html) · [字段对照](https://github.com/Colin9R/omni-ui-kit/releases/latest/download/omni-forms-showcase-demo.html) · [全页与抽屉表单](https://github.com/Colin9R/omni-ui-kit/releases/latest/download/omni-form-showcase-demo.html) · [数据列表](https://github.com/Colin9R/omni-ui-kit/releases/latest/download/omni-table-showcase-demo.html) · [平面详情](https://github.com/Colin9R/omni-ui-kit/releases/latest/download/omni-detail-showcase-demo.html)

每个示例都是独立的 HTML 文件，下载后双击即可离线体验。五个示例直接复用套件的 React 组件和[共享样式](./kit/styles/all.css)。

**发布正式版**　在仓库根目录使用 Node.js 22 和 pnpm 10。先将改动提交到干净的 `main`，确保当前版本标签在本地历史中，且本地包含 `origin/main` 的全部提交。发布需要推送权限，优先使用 Git 已配置的 GitHub noreply 邮箱，否则需先用 `gh auth login` 登录。脚本只为本次发布设置身份。

- **本地预览**　给任一发布命令加 `--dry-run`，例如 `pnpm release --dry-run` 或 `pnpm release minor --dry-run`。只在本地预览版本、变更记录和推送目标，不写入文件或访问远端。
- **正式发布**　`pnpm release` 默认升补丁版本，等同于 `pnpm release patch`。升次版本用 `pnpm release minor`，升主版本用 `pnpm release major`。

脚本按当前标签至 HEAD 的非合并提交标题生成[变更记录](./CHANGELOG.md)，同步包、插件、接入示例和协作规则的版本，通过隐私检查后创建提交和附注标签，原子推送 `main`（含本地未推送的提交）及新标签。若推送失败，核对远端状态，按终端提示重推原提交和标签，勿再次升版。

新建的 `vX.Y.Z` 正式标签会触发 GitHub Actions，使用对应的变更说明和五个 HTML 附件创建 GitHub Release。在线演示（Pages）和下载链接随最新正式版更新，补发旧版不会覆盖它们。

失败后可在 [Actions](https://github.com/Colin9R/omni-ui-kit/actions/workflows/pages.yml) 重跑原任务。若正式版已存在，工作流会保留正文，核对同名附件的 SHA-256，只补传缺失文件。手动发布 `v*` 正式版也会触发此检查。手动运行工作流可为最新正式版补传示例并重新部署在线演示。

- **开发预览**　在仓库根目录运行 `pnpm install --frozen-lockfile` 和 `pnpm demo`，打开终端显示的地址，默认进入选择器页，顶部导航可切换至字段对照、客户表单、客户列表与客户详情。
- **离线构建**　在仓库根目录运行 `pnpm install --frozen-lockfile` 和 `pnpm build:demos`，在 `dist/demos/` 获取五份单文件 HTML（含 `omni-detail-showcase-demo.html`）。构建产物不提交到 Git。[源码目录](./demos/) 中的同名 HTML 仅用于开发，不能单独下载运行。

## 缩放补丁与升级

使用 `html { zoom }` 时，**宿主必须自行登记补丁**。Git 依赖不会传递 pnpm 的补丁配置。

**从 v1.1.0 升级**　Semi 仍为 2.105.2，补丁路径不变。请用 v1.2.0 的补丁覆盖旧同名文件，保留现有映射并重新运行 `pnpm install`。新版修复了父容器尚未挂载时读取 `currentCSSZoom` 可能导致页面白屏的问题。

**复制补丁**　在宿主的 pnpm 根目录执行。若已通过 `--with-patch ./patches` 复制了 v1.2.0 的补丁，可跳过这一步。

```bash
pkg=node_modules/@colin9r/omni-ui-kit
file=@douyinfe__semi-ui@2.105.2.patch
mkdir -p patches
cp "$pkg/kit/patches/$file" patches/
```

**登记并安装**　将以下配置合并到宿主根目录的 `package.json`，执行 `pnpm install`，将配置、补丁和锁文件一起提交。

```json
{
  "pnpm": {
    "patchedDependencies": {
      "@douyinfe/semi-ui@2.105.2":
        "patches/@douyinfe__semi-ui@2.105.2.patch"
    }
  }
}
```

[补丁](./kit/patches/@douyinfe__semi-ui@2.105.2.patch)修正 Semi 2.105.2 的下拉宽度换算，同时影响 ES 和 CJS 入口的原生 Select、AutoComplete、Cascader 和 TreeSelect。Select 保留 `dropdownStyle` 指定的宽度限制。更换 Semi 版本时，先核对[依赖版本](./package.json)、内部路径和样式，再移除旧版 Semi 的映射和补丁文件。

## 键盘操作

多选、树选、级联和选人都可按 `Enter`、空格或上下键打开。从搜索框按 `↓` 进入列表，用上下键移动，`Home` 和 `End` 跳到首尾，`Enter` 或空格选择，`Esc` 收起。

- **树选与级联**　树选用 `→` 展开或进入子节点，`←` 收起或返回父节点。级联用左右键切换层级。
- **部门选人**　在部门上按 `Enter` 进入成员列表，按 `←` 返回部门。多选后按「确定」提交。
- **日期**　`Alt + ↓` 打开日历，`Esc` 收起并返回输入框。`Tab` 切换起止日期，焦点离开控件时日历收起。
- **表单抽屉**　`Tab` 和 `Shift + Tab` 在当前层循环。`Esc` 先收起选择器，再按一次请求关闭抽屉。未保存时默认聚焦「继续编辑」，`Esc` 返回原控件。关闭抽屉后焦点回到触发按钮。
- **数据列表**　表头筛选枚举或成员时，用方向键移动，按 `Enter` 选择，再按「确定」应用。在「字段设置」的列宽按钮上按 `Enter` 或空格编辑数值，按 `Esc` 逐层退出。

## 本地验证

在套件仓库根目录运行[组件与交互测试](./kit/tests/)。本仓使用 Node.js 22.23.4 和 pnpm 10.29.3。

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test kit/tests --maxWorkers=1
```

维护发布脚本时，运行 `node --test .github/tests/release.mjs` 在临时 Git 仓库中验证发布流程。

在 React 页面上验证键盘操作和下拉布局。

1. 将根节点 `zoom` 分别设为 `1`、`1.1`、`1.28`，每次展开默认配置的 `OmniSelect`。前置标签后方宽度达到 180px 时，面板左齐分隔线、右齐触发框，否则与整框等宽。空间充足时两边误差各不超过 1 CSS 像素。展开中调整容器宽度，确认位置随之更新，搜索词和焦点保留。
2. 确认长选项末尾显示省略号，勾选图标完整可见。再检查右边界对齐、自定义宽度和页签内挂载。

## Agent Skills

[接入与样式](./skills/omni-ui-kit-core/SKILL.md) · [选择器](./skills/omni-pickers-suite/SKILL.md) · [表单](./skills/omni-form-suite/SKILL.md) · [列表](./skills/omni-table-suite/SKILL.md) · [详情](./skills/omni-detail-suite/SKILL.md) · [看板](./skills/omni-dashboard-charts/SKILL.md)

- **项目安装**　将仓库中 [skills](./skills/) 下所需的目录复制到项目的 `.agents/skills/`，按需将[协作规则](./rules/AGENTS.md)合并到项目根目录的 `AGENTS.md`。
- **Gemini 全局安装**　将包含 [plugin.json](./plugin.json) 的整个仓库复制或软链接到 `~/.gemini/config/plugins/omni-ui-kit/`。

## 许可

本项目采用自定义许可 [MIT + NO CLAUDE（MITNC-1.0）](./LICENSE)。使用和分发前请阅读第 1 节的声明保留要求与第 2 节的排除条款。
