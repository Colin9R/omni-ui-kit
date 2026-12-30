import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  OmniDetailActionStrip,
  OmniDetailCheckGrid,
  OmniDetailErrorBanner,
  OmniDetailFactsGrid,
  OmniDetailHeader,
  OmniDetailKpiHoverSlot,
  OmniDetailKpiStrip,
  OmniDetailMediaStrip,
  OmniDetailMiniTable,
  OmniDetailOverview,
  OmniDetailPage,
  OmniDetailSection,
  OmniDetailSplitCanvas,
  OmniDetailSubTabs,
  OmniDetailTabBar,
  OmniInput,
  OmniInputNumber,
  type OmniDetailCheckItem,
  type OmniDetailErrorItem,
  type OmniDetailFactGroup,
  type OmniDetailMediaItem,
  type OmniDetailMiniColumn,
  type OmniDetailSubTabItem,
  type OmniDetailTabItem,
} from "../components";

const STYLE_FILES = [
  "../styles/oui-tokens.css",
  "../styles/oui-shield.css",
  "../styles/oui-detail.css",
] as const;

const HOSTILE_HOST_CSS = `
body { font-size: 20px; letter-spacing: 3px; font-style: italic; color: #7e22ce; }
h1, h2, h3 { font-size: 32px; letter-spacing: 4px; color: #dc2626; margin: 18px 0; }
button {
  padding: 14px 20px;
  border-top-width: 3px;
  border-style: solid;
  border-color: #dc2626;
  border-radius: 22px;
  background: #fde047;
  font-size: 18px;
  text-transform: uppercase;
}
table { border-collapse: separate; margin: 24px; background: #fef08a; }
th, td { padding: 22px; font-size: 19px; background: #fde68a; border: 3px dashed #dc2626; }
dl, dt, dd { margin: 16px; padding: 18px; }
`;

function resolveSemiFoundationCss(
  component: "input" | "select" | "popover" | "switch",
): string {
  let semiEntry: string;
  try {
    semiEntry = fileURLToPath(
      import.meta.resolve("@douyinfe/semi-ui/lib/es/input"),
    );
  } catch {
    const cwdRequire = createRequire(resolve(process.cwd(), "package.json"));
    semiEntry = cwdRequire.resolve("@douyinfe/semi-ui/lib/es/input");
  }
  const requireSemi = createRequire(semiEntry);
  return requireSemi.resolve(
    `@douyinfe/semi-foundation/lib/es/${component}/${component}.css`,
  );
}

function resolveCssValue(element: Element, property: string): string {
  const raw = getComputedStyle(element).getPropertyValue(property).trim();
  const resolveVar = (val: string, depth: number): string => {
    if (depth > 8) return val;
    const match = val.match(/^var\((--[\w-]+)(?:,\s*(.+))?\)$/);
    if (!match) return val;
    const varName = match[1];
    const fallback = match[2]?.trim() ?? "";
    let cur: Element | null = element;
    while (cur) {
      const tokenVal = getComputedStyle(cur).getPropertyValue(varName).trim();
      if (tokenVal) return resolveVar(tokenVal, depth + 1);
      cur = cur.parentElement;
    }
    return fallback ? resolveVar(fallback, depth + 1) : val;
  };
  return resolveVar(raw, 0);
}

/**
 * 括号感知的逗号分隔器，避免误切 :not(...) / :is(...) 内部逗号。
 */
function splitSelectorList(prelude: string): string[] {
  const parts: string[] = [];
  let parenDepth = 0;
  let bracketDepth = 0;
  let start = 0;
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i];
    if (ch === "(") parenDepth++;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === "[") bracketDepth++;
    else if (ch === "]") bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === "," && parenDepth === 0 && bracketDepth === 0) {
      const segment = prelude.slice(start, i).trim();
      if (segment) parts.push(segment);
      start = i + 1;
    }
  }
  const tail = prelude.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/**
 * 提取 CSS 文件中的全部选择器：
 * - 自动剥离注释；
 * - 跳过 @keyframes 动画帧；
 * - 递归展开 @media / @container / @supports / @layer 外壳并校验内部规则。
 */
function extractCssSelectors(cssText: string): {
  selectors: string[];
  containerRuleCount: number;
} {
  const noComments = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors: string[] = [];
  let containerRuleCount = 0;

  const collectFromBlock = (source: string, insideContainer: boolean) => {
    let i = 0;
    const len = source.length;
    while (i < len) {
      while (i < len && /\s/.test(source[i])) i++;
      if (i >= len) break;

      const braceStart = source.indexOf("{", i);
      if (braceStart === -1) break;
      const prelude = source.slice(i, braceStart).trim();

      let depth = 1;
      let cursor = braceStart + 1;
      while (cursor < len && depth > 0) {
        if (source[cursor] === "{") depth++;
        else if (source[cursor] === "}") depth--;
        cursor++;
      }
      const inner = source.slice(braceStart + 1, cursor - 1);

      if (prelude.startsWith("@keyframes") || prelude.startsWith("@-webkit-keyframes")) {
        // 跳过动画关键帧
      } else if (prelude.startsWith("@container")) {
        collectFromBlock(inner, true);
      } else if (
        prelude.startsWith("@media") ||
        prelude.startsWith("@supports") ||
        prelude.startsWith("@layer")
      ) {
        collectFromBlock(inner, insideContainer);
      } else if (prelude && !prelude.startsWith("@")) {
        for (const trimmed of splitSelectorList(prelude)) {
          selectors.push(trimmed);
          if (insideContainer) containerRuleCount++;
        }
      }
      i = cursor;
    }
  };

  collectFromBlock(noComments, false);
  return { selectors, containerRuleCount };
}

/**
 * 检测选择器字符串中是否存在嵌套 `:has(...)`（CSS Selectors Level 4 禁止嵌套）。
 */
function hasNestedHasPseudo(selector: string): boolean {
  const lower = selector.toLowerCase();
  let searchFrom = 0;
  while (true) {
    const idx = lower.indexOf(":has(", searchFrom);
    if (idx === -1) return false;
    let depth = 1;
    let cursor = idx + 5;
    while (cursor < lower.length && depth > 0) {
      if (lower.startsWith(":has(", cursor)) {
        return true;
      }
      if (lower[cursor] === "(") depth++;
      else if (lower[cursor] === ")") depth--;
      cursor++;
    }
    searchFrom = idx + 5;
  }
}

interface DemoDealRow extends Record<string, unknown> {
  id: string;
  code: string;
  title: string;
  stage: string;
  amount: string;
}

const DEMO_DEALS: DemoDealRow[] = [
  {
    id: "deal-1",
    code: "SJ-20261222-0001",
    title: "华东产线高压连接器年度框架",
    stage: "方案报价",
    amount: "¥1,280,000",
  },
  {
    id: "deal-2",
    code: "SJ-20261222-0002",
    title: "储能模组线束二期扩产",
    stage: "商务谈判",
    amount: "¥640,000",
  },
];

describe("omni-detail-suite 四层防污染装甲与交互契约测试", () => {
  const injectedStyles: HTMLStyleElement[] = [];

  function injectCss(cssText: string): void {
    const el = document.createElement("style");
    el.textContent = cssText;
    document.head.appendChild(el);
    injectedStyles.push(el);
  }

  beforeAll(() => {
    for (const relPath of STYLE_FILES) {
      const absPath = fileURLToPath(new URL(relPath, import.meta.url));
      injectCss(readFileSync(absPath, "utf8"));
    }
    for (const component of ["input", "select", "popover", "switch"] as const) {
      injectCss(readFileSync(resolveSemiFoundationCss(component), "utf8"));
    }
    injectCss(HOSTILE_HOST_CSS);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  afterAll(() => {
    for (const el of injectedStyles) {
      el.remove();
    }
    injectedStyles.length = 0;
  });

  it("1. 静态契约：oui-detail.css 全部选择器（含 @container 内部）严格双锁且禁止嵌套 :has(", () => {
    const detailCssPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "../styles/oui-detail.css",
    );
    const detailCss = readFileSync(detailCssPath, "utf8");
    const { selectors, containerRuleCount } = extractCssSelectors(detailCss);

    expect(selectors.length).toBeGreaterThan(80);
    expect(containerRuleCount).toBeGreaterThan(5);

    const unlocked = selectors.filter(
      (sel) =>
        !sel.startsWith('.oui-root[data-oui="1"]') &&
        !sel.startsWith('.oui-portal[data-oui-portal="1"]'),
    );
    expect(unlocked).toEqual([]);

    const nestedHas = selectors.filter((sel) => hasNestedHasPseudo(sel));
    expect(nestedHas).toEqual([]);
  });

  it("2. 抗宿主恶意 CSS 污染 + 零反向污染：返回按钮无边框透明背景且宿主原生按钮/表格不受影响", () => {
    const columns: OmniDetailMiniColumn<DemoDealRow>[] = [
      { key: "code", title: "商机编号", dataIndex: "code" },
      { key: "amount", title: "预估金额", dataIndex: "amount", align: "right" },
    ];

    const { container } = render(
      <div>
        <button type="button" className="host-native-btn">
          宿主原生按钮
        </button>
        <table className="host-native-table">
          <thead>
            <tr>
              <th>宿主列</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>宿主单元格</td>
            </tr>
          </tbody>
        </table>

        <OmniDetailPage
          header={{
            title: "星澜精密制造有限公司",
            avatar: "星",
            summary: "KH-20261222-0001 · A 级重点客户 · 负责人：张明远",
            onBack: vi.fn(),
            backTooltip: "返回客户列表",
          }}
        >
          <OmniDetailMiniTable
            columns={columns}
            dataSource={DEMO_DEALS}
            rowKey="id"
          />
        </OmniDetailPage>
      </div>,
    );

    const pageRoot = container.querySelector(".oui-detail-page");
    expect(pageRoot).not.toBeNull();
    expect(pageRoot!.classList.contains("oui-root")).toBe(true);
    expect(pageRoot!.getAttribute("data-oui")).toBe("1");
    expect(pageRoot!.getAttribute("data-oui-detail")).toBe("1");

    const pageStyle = getComputedStyle(pageRoot!);
    expect(pageStyle.display).toBe("flex");
    expect(pageStyle.flexDirection).toBe("column");
    expect(pageStyle.fontStyle).toBe("normal");
    expect(["0", "0px"]).toContain(pageStyle.letterSpacing);
    expect(resolveCssValue(pageRoot!, "font-size")).toBe("12px");

    const backBtn = pageRoot!.querySelector(".oui-detail-back-btn");
    expect(backBtn).not.toBeNull();
    const backBtnStyle = getComputedStyle(backBtn!);
    expect(backBtnStyle.borderTopWidth).toBe("0px");
    expect(["transparent", "rgba(0, 0, 0, 0)"]).toContain(
      backBtnStyle.backgroundColor,
    );
    expect(backBtnStyle.width).toBe("28px");
    expect(backBtnStyle.height).toBe("28px");
    expect(backBtnStyle.paddingTop).toBe("0px");
    expect(backBtnStyle.textTransform).toBe("none");

    // 确认返回按钮在样式表中以 !important 锁定无外边框与透明底
    const detailCss = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../styles/oui-detail.css"),
      "utf8",
    );
    expect(detailCss).toMatch(
      /\.oui-root\[data-oui="1"\]\s+\.oui-detail-back-btn\s*\{[\s\S]*?border:\s*0\s*!important;[\s\S]*?background:\s*transparent\s*!important;/,
    );

    const titleEl = pageRoot!.querySelector(".oui-detail-title");
    expect(titleEl).not.toBeNull();
    expect(getComputedStyle(titleEl!).fontSize).toBe("15px");
    expect(getComputedStyle(titleEl!).marginTop).toBe("0px");

    const miniTable = pageRoot!.querySelector(".oui-detail-mini-table");
    expect(miniTable).not.toBeNull();
    expect(getComputedStyle(miniTable!).borderCollapse).toBe("collapse");
    expect(getComputedStyle(miniTable!).fontSize).toBe("12px");

    // 对照组：同页宿主原生按钮与原生表格保留宿主样式，零反向污染
    const hostBtn = container.querySelector(".host-native-btn")!;
    const hostBtnStyle = getComputedStyle(hostBtn);
    expect(hostBtnStyle.borderRadius).toBe("22px");
    expect(hostBtnStyle.borderTopWidth).toBe("3px");
    expect(hostBtnStyle.paddingTop).toBe("14px");
    expect(hostBtnStyle.fontSize).toBe("18px");

    const hostTable = container.querySelector(".host-native-table")!;
    const hostTableStyle = getComputedStyle(hostTable);
    expect(hostTableStyle.borderCollapse).toBe("separate");
    expect(hostTableStyle.marginTop).toBe("24px");

    const hostTd = hostTable.querySelector("td")!;
    const hostTdStyle = getComputedStyle(hostTd);
    expect(hostTdStyle.paddingTop).toBe("22px");
    expect(hostTdStyle.fontSize).toBe("19px");
  });

  it("3. 顶栏无边框返回箭头与 onBack 回调：有 onBack 渲染箭头与竖线并触发回调，无 onBack 不渲染返回区", () => {
    const onBack = vi.fn();
    const { container, rerender } = render(
      <div className="oui-root" data-oui="1">
        <OmniDetailHeader
          title="星澜精密制造有限公司"
          onBack={onBack}
          backTooltip="返回客户列表"
        />
      </div>,
    );

    const backBtn = container.querySelector<HTMLButtonElement>(".oui-detail-back-btn");
    const backDivider = container.querySelector(".oui-detail-back-divider");
    expect(backBtn).not.toBeNull();
    expect(backDivider).not.toBeNull();
    expect(backBtn!.getAttribute("aria-label")).toBe("返回客户列表");

    fireEvent.click(backBtn!);
    expect(onBack).toHaveBeenCalledTimes(1);

    // 省略 backTooltip 时使用默认无障碍名称
    rerender(
      <div className="oui-root" data-oui="1">
        <OmniDetailHeader title="星澜精密制造有限公司" onBack={onBack} />
      </div>,
    );
    expect(
      container.querySelector(".oui-detail-back-btn")?.getAttribute("aria-label"),
    ).toBe("返回列表");

    // 不提供 onBack 时完全不渲染返回区
    rerender(
      <div className="oui-root" data-oui="1">
        <OmniDetailHeader title="星澜精密制造有限公司" />
      </div>,
    );
    expect(container.querySelector(".oui-detail-back-wrap")).toBeNull();
    expect(container.querySelector(".oui-detail-back-btn")).toBeNull();
    expect(container.querySelector(".oui-detail-back-divider")).toBeNull();
  });

  it("4. 概览全宽无右栏 vs 非概览按需可收折右栏（含审批槽限高与空右栏不挂载）", () => {
    const onTabChange = vi.fn();
    const onCollapsedChange = vi.fn();

    const tabs: OmniDetailTabItem[] = [
      {
        key: "overview",
        label: "概览",
        fullBleed: true,
        content: <div data-testid="overview-content">概览三层平面画布</div>,
      },
      {
        key: "visits",
        label: "拜访记录",
        count: 6,
        content: <div data-testid="visits-content">外勤拜访明细列表</div>,
      },
    ];

    const { container, rerender } = render(
      <OmniDetailPage
        header={{ title: "华东自动化科技有限公司" }}
        tabs={tabs}
        defaultActiveTabKey="overview"
        onTabChange={onTabChange}
        rightRail={{
          approval: <div>待审批单据：等级评定</div>,
          followup: <div>最近跟进：预约下周样品测试</div>,
          onCollapsedChange,
        }}
      />,
    );

    const workspace = container.querySelector(".oui-detail-workspace")!;
    const initialPane = container.querySelector(".oui-detail-pane")!;

    // 初始激活 overview：全宽无右栏，TabPane 全幅零留白
    expect(workspace.classList.contains("is-full-width")).toBe(true);
    expect(workspace.classList.contains("has-right-rail")).toBe(false);
    expect(initialPane.classList.contains("is-full-bleed")).toBe(true);
    expect(initialPane.getAttribute("data-tab-key")).toBe("overview");
    expect(container.querySelector(".oui-detail-right-rail")).toBeNull();

    // 切换至 visits：展示右栏，TabPane 恢复标准留白，审批槽限高 40%
    fireEvent.click(screen.getByRole("tab", { name: /拜访记录/ }));
    expect(onTabChange).toHaveBeenCalledWith("visits");

    const visitsPane = container.querySelector(".oui-detail-pane")!;
    expect(workspace.classList.contains("has-right-rail")).toBe(true);
    expect(workspace.classList.contains("is-full-width")).toBe(false);
    expect(visitsPane.classList.contains("is-full-bleed")).toBe(false);
    expect(visitsPane.getAttribute("data-tab-key")).toBe("visits");

    const rail = container.querySelector(".oui-detail-right-rail")!;
    expect(rail).not.toBeNull();
    expect(rail.getAttribute("data-collapsed")).toBe("false");

    const approvalSlot = rail.querySelector('[data-rail-slot="approval"]')!;
    const followupSlot = rail.querySelector('[data-rail-slot="followup"]')!;
    expect(approvalSlot.classList.contains("is-approval-capped")).toBe(true);
    expect(followupSlot).not.toBeNull();

    // 点击折叠手柄：data-collapsed="true" 且 .oui-detail-rail-body 隐藏
    const toggleBtn = rail.querySelector<HTMLButtonElement>(".oui-detail-rail-toggle")!;
    const railBody = rail.querySelector<HTMLElement>(".oui-detail-rail-body")!;
    expect(railBody.hidden).toBe(false);
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(toggleBtn);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(rail.getAttribute("data-collapsed")).toBe("true");
    expect(workspace.classList.contains("is-rail-collapsed")).toBe(true);
    expect(railBody.hidden).toBe(true);
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("false");

    // 再次点击恢复展开
    fireEvent.click(toggleBtn);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(rail.getAttribute("data-collapsed")).toBe("false");
    expect(workspace.classList.contains("is-rail-collapsed")).toBe(false);
    expect(railBody.hidden).toBe(false);
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("true");

    // 仅存在 approval 单槽时，不启用 40% 限高
    rerender(
      <OmniDetailPage
        header={{ title: "华东自动化科技有限公司" }}
        tabs={tabs}
        activeTabKey="visits"
        rightRail={{
          approval: <div>待审批单据：等级评定</div>,
        }}
      />,
    );
    const singleApprovalSlot = container.querySelector('[data-rail-slot="approval"]')!;
    expect(singleApprovalSlot).not.toBeNull();
    expect(singleApprovalSlot.classList.contains("is-approval-capped")).toBe(false);

    // 若 rightRail 的 approval 与 followup 均为空，即使非概览页也不渲染 .oui-detail-right-rail
    rerender(
      <OmniDetailPage
        header={{ title: "华东自动化科技有限公司" }}
        tabs={tabs}
        activeTabKey="visits"
        rightRail={{
          approval: null,
          followup: false,
        }}
      />,
    );
    expect(workspace.classList.contains("is-full-width")).toBe(true);
    expect(workspace.classList.contains("has-right-rail")).toBe(false);
    expect(container.querySelector(".oui-detail-right-rail")).toBeNull();
  });

  it("5. 三层平面骨架（KPI 一体带 + 浅蓝焦点行动横带 + 贯穿中轴十字双域）与档案矩阵折叠", () => {
    const primaryGroups: OmniDetailFactGroup[] = [
      {
        key: "base",
        title: "主体工商档案",
        tone: "brand",
        items: [
          { key: "code", label: "客户编码", value: "KH-20261222-0001", mono: true },
          { key: "credit", label: "授信额度", value: "¥1,500,000", emphasized: true },
          { key: "phone", label: "对接电话", value: "13800000018", mono: true },
          {
            key: "address",
            label: "注册地址",
            value: "江苏省苏州市工业园区示范大道 88 号",
            span: "full",
          },
        ],
      },
    ];

    const extraGroups: OmniDetailFactGroup[] = [
      {
        key: "ext",
        title: "外部标识与开票信息",
        tone: "slate",
        items: [
          {
            key: "uscc",
            label: "统一社会信用代码",
            value: "91000000TEST00018K",
            mono: true,
            span: 2,
          },
          {
            key: "email",
            label: "对账邮箱",
            value: "finance@example.com",
            mono: true,
          },
        ],
      },
    ];

    function OverviewFixture() {
      const [expanded, setExpanded] = useState(false);
      return (
        <div className="oui-root oui-detail-page" data-oui="1">
          <OmniDetailOverview>
            <OmniDetailKpiStrip
              items={[
                {
                  key: "amount",
                  label: "近 12 个月成交额",
                  value: "286.4",
                  unit: "万元",
                  sub: "同比 +18.2%",
                  primary: true,
                },
                {
                  key: "orders",
                  label: "在途订单",
                  value: "6",
                  unit: "笔",
                  sub: "交付准时率 98%",
                },
                {
                  key: "health",
                  render: () => (
                    <OmniDetailKpiHoverSlot
                      trigger={<span>客户健康度 92 分</span>}
                      cardTitle="健康度诊断明细"
                      cardContent={<div>履约稳定，回款周期正常</div>}
                    />
                  ),
                },
              ]}
            />

            <OmniDetailActionStrip
              title="近期行动"
              slots={[
                {
                  key: "last",
                  label: "最近一次联络",
                  content: "2026-12-20 · 现场技术交流",
                  title: "2026-12-20 · 现场技术交流",
                },
                {
                  key: "next",
                  label: "下一步计划",
                  content: "2026-12-26 · 送样复核",
                },
                {
                  key: "owner",
                  label: "协同待办",
                  content: "暂无逾期事项",
                  muted: true,
                },
              ]}
              action={
                <button type="button" className="oui-detail-btn is-primary">
                  登记联络
                </button>
              }
            />

            <OmniDetailSplitCanvas
              left={
                <OmniDetailSection title="商机与报价推进" tone="brand" badge={<span>2 项进行中</span>}>
                  <div>活跃商机推进内容</div>
                </OmniDetailSection>
              }
              right={
                <OmniDetailSection
                  title="主档与工商资料"
                  tone="slate"
                  actions={
                    <button
                      type="button"
                      className="oui-detail-link-btn"
                      aria-expanded={expanded}
                      aria-controls="facts-extra-panel"
                      onClick={() => setExpanded((prev) => !prev)}
                    >
                      {expanded ? "收起扩展字段" : "展开全部字段"}
                    </button>
                  }
                >
                  <OmniDetailFactsGrid
                    groups={primaryGroups}
                    extraGroups={extraGroups}
                    expanded={expanded}
                    extraId="facts-extra-panel"
                    footer={<span>ERP 主数据已同步</span>}
                  />
                </OmniDetailSection>
              }
            />
          </OmniDetailOverview>
        </div>
      );
    }

    const { container } = render(<OverviewFixture />);

    // Layer 1：KPI 一体带首格 .is-primary 与自定义格 .is-flush
    const kpiStrip = container.querySelector(".oui-detail-kpi-strip")!;
    expect(kpiStrip.classList.contains("is-first-emphasized")).toBe(true);
    const kpiCells = kpiStrip.querySelectorAll(".oui-detail-kpi-cell");
    expect(kpiCells.length).toBe(3);
    expect(kpiCells[0].classList.contains("is-primary")).toBe(true);
    expect(kpiCells[1].classList.contains("is-primary")).toBe(false);
    expect(kpiCells[2].classList.contains("is-flush")).toBe(true);
    expect(kpiCells[2].querySelector(".oui-detail-hover-trigger")).not.toBeNull();

    // Layer 2：浅蓝焦点行动横带与槽间 .oui-detail-action-sep（3 槽 -> 2 竖线）
    const actionStrip = container.querySelector(".oui-detail-action-strip")!;
    expect(actionStrip).not.toBeNull();
    expect(actionStrip.querySelectorAll(".oui-detail-action-slot").length).toBe(3);
    expect(actionStrip.querySelectorAll(".oui-detail-action-sep").length).toBe(2);
    expect(actionStrip.querySelector(".oui-detail-action-slot-value.is-muted")?.textContent).toBe(
      "暂无逾期事项",
    );
    expect(actionStrip.querySelector(".oui-detail-action-cta")).not.toBeNull();

    // Layer 3：贯穿中轴十字双域 + 语义左竖标 .oui-detail-zone-bar.is-slate
    const splitCanvas = container.querySelector(".oui-detail-cross")!;
    expect(splitCanvas.querySelector(".oui-detail-left-domain")).not.toBeNull();
    const rightDomain = splitCanvas.querySelector(".oui-detail-right-domain")!;
    expect(rightDomain).not.toBeNull();
    expect(rightDomain.querySelector(".oui-detail-zone-bar.is-slate")).not.toBeNull();

    // 档案矩阵：默认渲染主分组与尾条，隐藏 extraGroups
    expect(rightDomain.querySelector(".oui-detail-facts-group-row.is-brand")?.textContent).toBe(
      "主体工商档案",
    );
    expect(rightDomain.querySelector(".oui-detail-fact-cell.is-emph")).not.toBeNull();
    expect(rightDomain.querySelector(".oui-detail-fact-cell.is-full")).not.toBeNull();
    expect(rightDomain.querySelector(".oui-detail-facts-footer")?.textContent).toBe(
      "ERP 主数据已同步",
    );

    const extraPanel = container.querySelector<HTMLElement>("#facts-extra-panel")!;
    expect(extraPanel.hidden).toBe(true);
    expect(container.querySelector(".oui-detail-facts-grid.is-continuation")).toBeNull();
    expect(screen.queryByText("91000000TEST00018K")).toBeNull();

    // 切换 expanded={true} 后渲染续接网格 .is-continuation 及扩展字段
    fireEvent.click(screen.getByRole("button", { name: "展开全部字段" }));
    expect(extraPanel.hidden).toBe(false);
    const continuationGrid = extraPanel.querySelector(".oui-detail-facts-grid.is-continuation");
    expect(continuationGrid).not.toBeNull();
    expect(
      continuationGrid!.querySelector(".oui-detail-facts-group-row.is-slate")?.textContent,
    ).toBe("外部标识与开票信息");
    expect(continuationGrid!.querySelector(".oui-detail-fact-cell.is-span-2")).not.toBeNull();
    expect(screen.getByText("91000000TEST00018K")).not.toBeNull();
    expect(screen.getByText("finance@example.com")).not.toBeNull();
  });

  it("6. 内嵌子表完整 1px 横竖网格线、点击穿透、stopPropagation 去重、划词保护与空态", () => {
    const onRowClick = vi.fn();
    const onLinkClick = vi.fn();

    const columns: OmniDetailMiniColumn<DemoDealRow>[] = [
      {
        key: "title",
        title: "商机名称",
        dataIndex: "title",
        render: (_, row) => (
          <button
            type="button"
            className="oui-detail-mini-link"
            onClick={(e) => {
              e.stopPropagation();
              onLinkClick(row);
            }}
          >
            {row.title}
          </button>
        ),
      },
      { key: "stage", title: "阶段", dataIndex: "stage", align: "center" },
      { key: "amount", title: "金额", dataIndex: "amount", align: "right" },
    ];

    const { container, rerender } = render(
      <div className="oui-root oui-detail-page" data-oui="1">
        <OmniDetailMiniTable
          columns={columns}
          dataSource={DEMO_DEALS}
          rowKey="id"
          onRowClick={onRowClick}
          ariaLabel="关联商机列表"
        />
      </div>,
    );

    const table = container.querySelector(".oui-detail-mini-table")!;
    expect(table).not.toBeNull();
    expect(getComputedStyle(table).borderCollapse).toBe("collapse");

    const headers = table.querySelectorAll("thead th");
    expect(headers[1].classList.contains("is-align-center")).toBe(true);
    expect(headers[2].classList.contains("is-align-right")).toBe(true);
    expect(getComputedStyle(headers[2]).textAlign).toBe("right");

    const firstRow = table.querySelectorAll("tbody tr")[0];
    expect(firstRow.classList.contains("oui-detail-mini-row")).toBe(true);
    expect(firstRow.classList.contains("is-clickable")).toBe(true);

    const firstRowCells = firstRow.querySelectorAll("td");
    expect(firstRowCells[1].classList.contains("is-align-center")).toBe(true);
    expect(firstRowCells[2].classList.contains("is-align-right")).toBe(true);
    expect(getComputedStyle(firstRowCells[2]).textAlign).toBe("right");

    // 校验单元格几何防污染 + 完整 1px 横竖网格线契约
    expect(getComputedStyle(headers[0]).paddingTop).toBe("6px");
    expect(getComputedStyle(headers[0]).paddingLeft).toBe("10px");
    expect(getComputedStyle(headers[0]).height).toBe("30px");
    expect(getComputedStyle(firstRowCells[0]).paddingTop).toBe("6px");
    expect(getComputedStyle(firstRowCells[0]).paddingLeft).toBe("10px");
    expect(getComputedStyle(firstRowCells[0]).height).toBe("35px");
    expect(getComputedStyle(firstRow).cursor).toBe("pointer");

    // jsdom 的 cssstyle 不展开含 var() 的 border shorthand，直接核验样式规则声明四边 1px 完整网格线
    const detailCss = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../styles/oui-detail.css"),
      "utf8",
    );
    expect(detailCss).toMatch(
      /\.oui-root\[data-oui="1"\]\s+\.oui-detail-mini-table\s*\{[\s\S]*?border-collapse:\s*collapse\s*!important;[\s\S]*?border:\s*1px solid var\(--oui-detail-line\)\s*!important;/,
    );
    expect(detailCss).toMatch(
      /\.oui-root\[data-oui="1"\]\s+\.oui-detail-mini-table\s+th,\s*\.oui-root\[data-oui="1"\]\s+\.oui-detail-mini-table\s+td\s*\{[\s\S]*?border:\s*1px solid var\(--oui-detail-line\)\s*!important;/,
    );

    // 点击数据行（普通单元格）触发 onRowClick
    fireEvent.click(firstRowCells[1]);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(DEMO_DEALS[0], 0);

    // 点击单元格内 .oui-detail-mini-link 并 stopPropagation() 仅触发一次，不穿透到 onRowClick
    onRowClick.mockClear();
    onLinkClick.mockClear();
    const linkBtn = firstRow.querySelector<HTMLButtonElement>(".oui-detail-mini-link")!;
    fireEvent.click(linkBtn);
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onLinkClick).toHaveBeenCalledWith(DEMO_DEALS[0]);
    expect(onRowClick).not.toHaveBeenCalled();

    // 模拟用户划词复制（window.getSelection() 返回非空文本），点击行不误触 onRowClick
    const selectionSpy = vi
      .spyOn(window, "getSelection")
      .mockReturnValue({ toString: () => "SJ-20261222-0001" } as unknown as Selection);
    fireEvent.click(firstRowCells[1]);
    expect(onRowClick).not.toHaveBeenCalled();

    // 选区清空后恢复点击穿透
    selectionSpy.mockReturnValue({ toString: () => "" } as unknown as Selection);
    fireEvent.click(firstRowCells[1]);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    selectionSpy.mockRestore();

    // 空数据时渲染 .oui-detail-mini-empty
    rerender(
      <div className="oui-root oui-detail-page" data-oui="1">
        <OmniDetailMiniTable
          columns={columns}
          dataSource={[]}
          rowKey="id"
          emptyText="暂无进行中商机"
        />
      </div>,
    );
    expect(container.querySelector(".oui-detail-mini-table")).toBeNull();
    const emptyEl = container.querySelector(".oui-detail-mini-empty");
    expect(emptyEl).not.toBeNull();
    expect(emptyEl!.textContent).toBe("暂无进行中商机");
  });

  it("7. 一级 TabBar 与二级 SubTabs 键盘导航（ArrowRight/ArrowLeft/Home/End）与聚合错误条 OmniDetailErrorBanner", () => {
    const onTabChange = vi.fn();
    const onSubTabChange = vi.fn();
    const onRetry = vi.fn();

    const primaryTabs: ReadonlyArray<Pick<OmniDetailTabItem, "key" | "label" | "count" | "disabled">> = [
      { key: "overview", label: "概览" },
      { key: "disabled-tab", label: "已禁用页签", disabled: true },
      { key: "contacts", label: "联系人", count: 4 },
      { key: "orders", label: "历史订单", count: 12 },
    ];

    const subTabItems: OmniDetailSubTabItem[] = [
      { key: "field", label: "外勤拜访", count: 3 },
      { key: "disabled-sub", label: "停用渠道", disabled: true },
      { key: "visit", label: "客户来访", count: 2 },
      { key: "call", label: "线上联络", count: 8 },
    ];

    const multiErrors: OmniDetailErrorItem[] = [
      { label: "客户概览", message: "服务响应超时" },
      { label: "信用档案", message: "无权限查看额度明细" },
      { label: "近期商机", message: "下游接口暂不可用" },
    ];

    function NavigationAndBannerFixture({
      errors,
      retrying = false,
    }: {
      errors: OmniDetailErrorItem[];
      retrying?: boolean;
    }) {
      const [activeTab, setActiveTab] = useState("overview");
      const [activeSub, setActiveSub] = useState("field");
      return (
        <div className="oui-root oui-detail-page" data-oui="1">
          <OmniDetailErrorBanner errors={errors} onRetry={onRetry} retrying={retrying} />
          <OmniDetailTabBar
            tabs={primaryTabs}
            activeKey={activeTab}
            onChange={(next) => {
              setActiveTab(next);
              onTabChange(next);
            }}
          />
          <OmniDetailSubTabs
            items={subTabItems}
            activeKey={activeSub}
            onChange={(next) => {
              setActiveSub(next);
              onSubTabChange(next);
            }}
          />
        </div>
      );
    }

    const { container, rerender } = render(
      <NavigationAndBannerFixture errors={multiErrors} />,
    );

    // 一级 TabBar 键盘导航：ArrowRight（跳过 disabled）-> End -> Home -> ArrowLeft（循环至末尾）
    const overviewTab = screen.getByRole("tab", { name: "概览" });
    const contactsTab = screen.getByRole("tab", { name: /联系人/ });
    const ordersTab = screen.getByRole("tab", { name: /历史订单/ });

    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: "ArrowRight" });
    expect(onTabChange).toHaveBeenLastCalledWith("contacts");
    expect(document.activeElement).toBe(contactsTab);
    expect(contactsTab.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(contactsTab, { key: "End" });
    expect(onTabChange).toHaveBeenLastCalledWith("orders");
    expect(document.activeElement).toBe(ordersTab);

    fireEvent.keyDown(ordersTab, { key: "Home" });
    expect(onTabChange).toHaveBeenLastCalledWith("overview");
    expect(document.activeElement).toBe(overviewTab);

    fireEvent.keyDown(overviewTab, { key: "ArrowLeft" });
    expect(onTabChange).toHaveBeenLastCalledWith("orders");
    expect(document.activeElement).toBe(ordersTab);

    // 二级 SubTabs 键盘导航：ArrowRight（跳过 disabled）-> End -> Home -> ArrowLeft（循环至末尾）
    const fieldSub = screen.getByRole("tab", { name: /外勤拜访/ });
    const visitSub = screen.getByRole("tab", { name: /客户来访/ });
    const callSub = screen.getByRole("tab", { name: /线上联络/ });

    fieldSub.focus();
    fireEvent.keyDown(fieldSub, { key: "ArrowRight" });
    expect(onSubTabChange).toHaveBeenLastCalledWith("visit");
    expect(document.activeElement).toBe(visitSub);
    expect(visitSub.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(visitSub, { key: "End" });
    expect(onSubTabChange).toHaveBeenLastCalledWith("call");
    expect(document.activeElement).toBe(callSub);

    fireEvent.keyDown(callSub, { key: "Home" });
    expect(onSubTabChange).toHaveBeenLastCalledWith("field");
    expect(document.activeElement).toBe(fieldSub);

    fireEvent.keyDown(fieldSub, { key: "ArrowLeft" });
    expect(onSubTabChange).toHaveBeenLastCalledWith("call");
    expect(document.activeElement).toBe(callSub);

    // 聚合错误条：3 条失败合并为单条 alert，点击重试触发一次 onRetry
    const alerts = screen.getAllByRole("alert");
    expect(alerts.length).toBe(1);
    expect(alerts[0].textContent).toContain("3 项数据加载失败");
    expect(alerts[0].querySelectorAll(".oui-detail-error-list li").length).toBe(3);

    const retryBtn = screen.getByRole("button", { name: "重试失败项" });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    // 重试中禁用态不再重复触发
    rerender(<NavigationAndBannerFixture errors={multiErrors} retrying />);
    const retryingBtn = screen.getByRole("button", { name: "重试中…" });
    expect((retryingBtn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(retryingBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    // 单条失败时直接展示原因文本，不渲染无序列表
    rerender(
      <NavigationAndBannerFixture
        errors={[{ label: "客户概览", message: "服务响应超时" }]}
      />,
    );
    const singleAlert = screen.getByRole("alert");
    expect(singleAlert.textContent).toContain("客户概览加载失败");
    expect(singleAlert.textContent).toContain("服务响应超时");
    expect(singleAlert.querySelector(".oui-detail-error-list")).toBeNull();

    // 错误清空后不渲染 alert
    rerender(<NavigationAndBannerFixture errors={[]} />);
    expect(container.querySelector(".oui-detail-error-banner")).toBeNull();
  });

  it("8. OmniInput 与 OmniInputNumber 的 disallowNegative 实时防负数守卫", () => {
    const onTextChange = vi.fn();
    const onTextNegative = vi.fn();
    const onNumberChange = vi.fn();
    const onNumberNegative = vi.fn();

    render(
      <div className="oui-root" data-oui="1">
        <OmniInput
          label="注册资本"
          value=""
          disallowNegative
          onChange={onTextChange}
          onNegativeAttempt={onTextNegative}
        />
        <OmniInputNumber
          label="年采购额"
          disallowNegative
          onChange={onNumberChange}
          onNegativeAttempt={onNumberNegative}
        />
      </div>,
    );

    const textInput = screen.getByLabelText("注册资本") as HTMLInputElement;
    const numberInput = screen.getByLabelText("年采购额") as HTMLInputElement;

    // 1. 键入 ASCII 减号 '-'、Unicode 负号 '−'、全角负号 '－' 均阻止默认行为并回调 onNegativeAttempt
    const negativeKeys = ["-", "\u2212", "\uFF0D"] as const;
    for (const key of negativeKeys) {
      const textEvent = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      fireEvent(textInput, textEvent);
      expect(textEvent.defaultPrevented).toBe(true);

      const numEvent = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      fireEvent(numberInput, numEvent);
      expect(numEvent.defaultPrevented).toBe(true);
    }
    expect(onTextNegative).toHaveBeenCalledTimes(3);
    expect(onNumberNegative).toHaveBeenCalledTimes(3);

    // 正常数字键不被拦截
    const normalTextKey = new KeyboardEvent("keydown", {
      key: "5",
      bubbles: true,
      cancelable: true,
    });
    fireEvent(textInput, normalTextKey);
    expect(normalTextKey.defaultPrevented).toBe(false);

    const normalNumKey = new KeyboardEvent("keydown", {
      key: "5",
      bubbles: true,
      cancelable: true,
    });
    fireEvent(numberInput, normalNumKey);
    expect(normalNumKey.defaultPrevented).toBe(false);

    // 2. 变更 / 粘贴含负号字符串（如 "-1200.5"）自动剥离负号输出 "1200.5" 并回调 onNegativeAttempt
    onTextNegative.mockClear();
    onTextChange.mockClear();
    fireEvent.change(textInput, { target: { value: "-1200.5" } });
    expect(onTextNegative).toHaveBeenCalledTimes(1);
    expect(onTextChange).toHaveBeenCalledTimes(1);
    expect(onTextChange.mock.calls[0][0]).toBe("1200.5");

    // 全角与 Unicode 负号粘贴同样自动剥离
    fireEvent.change(textInput, { target: { value: "\u221288.25" } });
    expect(onTextNegative).toHaveBeenCalledTimes(2);
    expect(onTextChange.mock.calls[1][0]).toBe("88.25");

    fireEvent.change(textInput, { target: { value: "\uFF0D300" } });
    expect(onTextNegative).toHaveBeenCalledTimes(3);
    expect(onTextChange.mock.calls[2][0]).toBe("300");

    // OmniInputNumber 变更 / 粘贴 "-1200.5" 自动剥离负号并回调 onNegativeAttempt
    onNumberNegative.mockClear();
    onNumberChange.mockClear();
    fireEvent.change(numberInput, { target: { value: "-1200.5" } });
    expect(onNumberNegative).toHaveBeenCalledTimes(1);
    expect(onNumberChange).toHaveBeenCalledTimes(1);
    expect(String(onNumberChange.mock.calls[0][0])).toBe("1200.5");

    // 默认未开启 disallowNegative 时不拦截负号（对照组）
    const onDefaultTextChange = vi.fn();
    const onDefaultNumberChange = vi.fn();
    render(
      <div className="oui-root" data-oui="1">
        <OmniInput label="调整备注" value="" onChange={onDefaultTextChange} />
        <OmniInputNumber label="差额" onChange={onDefaultNumberChange} />
      </div>,
    );
    const allowNegText = screen.getByLabelText("调整备注") as HTMLInputElement;
    const allowNegKey = new KeyboardEvent("keydown", {
      key: "-",
      bubbles: true,
      cancelable: true,
    });
    fireEvent(allowNegText, allowNegKey);
    expect(allowNegKey.defaultPrevented).toBe(false);
    fireEvent.change(allowNegText, { target: { value: "-50" } });
    expect(onDefaultTextChange.mock.calls[0][0]).toBe("-50");

    const allowNegNum = screen.getByLabelText("差额") as HTMLInputElement;
    const allowNegNumKey = new KeyboardEvent("keydown", {
      key: "-",
      bubbles: true,
      cancelable: true,
    });
    fireEvent(allowNegNum, allowNegNumKey);
    expect(allowNegNumKey.defaultPrevented).toBe(false);
  });

  it("9. 流程办理工作台（workbench/handling）默认全宽隐藏右栏、通栏 SubTabs（bleed + extra）、平面规则核验矩阵 CheckGrid 与图纸图片预览带 MediaStrip", () => {
    const onPreview = vi.fn();
    const onStageChange = vi.fn();

    const checkItems: OmniDetailCheckItem[] = [
      {
        key: "gate-1",
        label: "预计年销售额",
        rule: "≥ 20 万元",
        value: "168.0 万元",
        tone: "pass",
        badge: <span>达标</span>,
      },
      {
        key: "gate-2",
        label: "项目规模分",
        rule: "评审时核定",
        value: "待补填 / 14",
        tone: "pending",
      },
      {
        key: "gate-3",
        label: "综合备注",
        value: "全部硬门槛已通过核验",
        span: "full",
      },
    ];

    const mediaItems: OmniDetailMediaItem[] = [
      {
        key: "m-1",
        title: "高压连接器总成图 V2.1",
        meta: "PDF · 2.4 MB",
        badge: <span>V2.1</span>,
      },
      {
        key: "m-2",
        title: "端子包胶首样实拍",
        src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
        alt: "端子首样缩略图",
        meta: "PNG · 680 KB",
      },
    ];

    function WorkbenchFixture() {
      const [tab, setTab] = useState("handling");
      const [stage, setStage] = useState("plan");
      return (
        <OmniDetailPage
          activeTabKey={tab}
          onTabChange={setTab}
          header={{ title: "二期高压连接器定制项目" }}
          rightRail={{
            approval: <div>右侧审批记录</div>,
            followup: <div>右侧跟进时间轴</div>,
          }}
          tabs={[
            {
              key: "handling",
              label: "项目办理",
              fullBleed: true,
              content: (
                <OmniDetailOverview ariaLabel="项目办理工作台">
                  <OmniDetailSubTabs
                    bleed
                    ariaLabel="办理阶段切换"
                    activeKey={stage}
                    onChange={(next) => {
                      setStage(next);
                      onStageChange(next);
                    }}
                    items={[
                      { key: "plan", label: "计划与任务", count: 3 },
                      { key: "trials", label: "样品与试产", count: 2 },
                    ]}
                    extra={<span>当前阶段：样品验证</span>}
                  />
                  <OmniDetailSection title="准入核验与图集">
                    <OmniDetailCheckGrid
                      ariaLabel="准入门槛矩阵"
                      columns={2}
                      header={<span>规则版本 V2</span>}
                      items={checkItems}
                      footer={<span>核验通过</span>}
                    />
                    <OmniDetailMediaStrip
                      ariaLabel="产品图纸与图片"
                      items={mediaItems}
                      onPreview={onPreview}
                    />
                  </OmniDetailSection>
                </OmniDetailOverview>
              ),
            },
            {
              key: "workbench",
              label: "工单工作台",
              fullBleed: true,
              content: <div>工单工作台画布</div>,
            },
            {
              key: "basic",
              label: "基础信息",
              content: <div>基础档案区</div>,
            },
          ]}
        />
      );
    }

    const { container, rerender } = render(<WorkbenchFixture />);

    // 1) handling 与 workbench 页签默认隐藏右侧栏（释放 100% 全宽），切换到 basic 页签自动挂载右侧栏
    const workspace = container.querySelector(".oui-detail-workspace")!;
    expect(workspace.classList.contains("is-full-width")).toBe(true);
    expect(container.querySelector(".oui-detail-right-rail")).toBeNull();

    // 2) 通栏 SubTabs（bleed + extra）：保持 role="tablist" 仅包裹 tab 按钮，extra 独立渲染，且不被宿主恶意按钮样式污染
    const subtabsRoot = container.querySelector(".oui-detail-subtabs")!;
    expect(subtabsRoot.classList.contains("is-bleed")).toBe(true);
    expect(subtabsRoot.classList.contains("has-extra")).toBe(true);
    expect(subtabsRoot.querySelector(".oui-detail-subtabs-extra")?.textContent).toBe(
      "当前阶段：样品验证",
    );
    const stageTablist = screen.getByRole("tablist", { name: "办理阶段切换" });
    expect(stageTablist.querySelectorAll('[role="tab"]').length).toBe(2);
    expect(getComputedStyle(subtabsRoot).marginBottom).toBe("0px");

    const trialsSubTab = screen.getByRole("tab", { name: /样品与试产/ });
    expect(getComputedStyle(trialsSubTab).height).toBe("38px");
    fireEvent.click(trialsSubTab);
    expect(onStageChange).toHaveBeenCalledWith("trials");

    // 3) OmniDetailCheckGrid：1px 平面网格、汇总头/尾条、tone 与 span 修饰类完整生效
    const checkHeader = container.querySelector(".oui-detail-check-header")!;
    expect(checkHeader.textContent).toBe("规则版本 V2");
    const checkGrid = container.querySelector(".oui-detail-check-grid")!;
    expect(checkGrid.classList.contains("has-header")).toBe(true);
    const checkCells = checkGrid.querySelectorAll(".oui-detail-check-cell");
    expect(checkCells.length).toBe(3);
    expect(checkCells[0].classList.contains("is-pass")).toBe(true);
    expect(checkCells[1].classList.contains("is-pending")).toBe(true);
    expect(checkCells[2].classList.contains("is-full")).toBe(true);
    expect(container.querySelector(".oui-detail-check-footer")?.textContent).toBe("核验通过");

    // 4) OmniDetailMediaStrip：无图自动回退官方图标占位，有图正常渲染 img，点击卡片回调 onPreview 且免疫宿主 22px 圆角/黄底按钮污染
    const mediaCards = container.querySelectorAll<HTMLButtonElement>(
      ".oui-detail-media-card.is-interactive",
    );
    expect(mediaCards.length).toBe(2);
    expect(mediaCards[0].querySelector(".oui-detail-media-placeholder")).not.toBeNull();
    expect(mediaCards[1].querySelector("img.oui-detail-media-img")?.getAttribute("alt")).toBe(
      "端子首样缩略图",
    );
    expect(getComputedStyle(mediaCards[0]).borderRadius).toBe("2px");
    expect(getComputedStyle(mediaCards[0]).paddingTop).toBe("0px");
    expect(getComputedStyle(mediaCards[0]).textTransform).toBe("none");

    const detailCss = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../styles/oui-detail.css"),
      "utf8",
    );
    expect(detailCss).toMatch(
      /\.oui-root\[data-oui="1"\]\s+\.oui-detail-media-card\s*\{[\s\S]*?border:\s*1px solid var\(--oui-detail-line\)\s*!important;[\s\S]*?background:\s*var\(--oui-surface\)\s*!important;/,
    );
    expect(detailCss).toMatch(
      /\.oui-root\[data-oui="1"\]\s+\.oui-detail-check-cell\s*\{[\s\S]*?border-right:\s*1px solid var\(--oui-detail-line\)\s*!important;[\s\S]*?border-bottom:\s*1px solid var\(--oui-detail-line\)\s*!important;/,
    );

    fireEvent.click(mediaCards[1]);
    expect(onPreview).toHaveBeenCalledTimes(1);
    expect(onPreview).toHaveBeenCalledWith(mediaItems[1], 1);

    // 切换至 workbench 仍隐藏右栏；切换至 basic 挂载右栏
    fireEvent.click(screen.getByRole("tab", { name: "工单工作台" }));
    expect(container.querySelector(".oui-detail-right-rail")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "基础信息" }));
    expect(container.querySelector(".oui-detail-right-rail")).not.toBeNull();

    // 空图集回退标准空态
    rerender(
      <div className="oui-root oui-detail-page" data-oui="1">
        <OmniDetailMediaStrip items={[]} emptyText="暂无产品图片" />
      </div>,
    );
    expect(container.querySelector(".oui-detail-mini-empty")?.textContent).toBe("暂无产品图片");
  });
});
