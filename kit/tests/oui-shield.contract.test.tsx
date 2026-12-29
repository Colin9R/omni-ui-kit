import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  OmniCascader,
  OmniDetailKpiHoverSlot,
  OmniInput,
  OmniInputNumber,
  OmniMultiSelect,
  OmniOrgMemberPicker,
  OmniResponsiveSvg,
  OmniSelect,
  OmniSwitchField,
  OmniTextArea,
  OmniTreeSelect,
  toLayoutPoint,
  type OmniCascaderNode,
  type OmniOrgDepartment,
  type OmniSelectOption,
  type OmniTreeNode,
} from "../components";

const STYLE_FILES = [
  "../styles/oui-tokens.css",
  "../styles/oui-shield.css",
  "../styles/oui-pickers.css",
] as const;

const HOSTILE_HOST_CSS = `
body { font-size: 19px; letter-spacing: 2px; font-style: italic; }
button { padding: 14px 20px; border-radius: 22px; }
input { width: 100%; height: 42px; padding: 12px; }
.semi-select-selection { font-size: 16px; }
.semi-switch { width: 96px; height: 44px; border-radius: 2px; }
`;

function resolveSemiFoundationCss(
  component: "input" | "select" | "popover" | "switch" | "modal",
): string {
  let semiEntry: string;
  try {
    semiEntry = fileURLToPath(import.meta.resolve("@douyinfe/semi-ui/lib/es/input"));
  } catch {
    const cwdRequire = createRequire(resolve(process.cwd(), "package.json"));
    semiEntry = cwdRequire.resolve("@douyinfe/semi-ui/lib/es/input");
  }
  const requireSemi = createRequire(semiEntry);
  return requireSemi.resolve(`@douyinfe/semi-foundation/lib/es/${component}/${component}.css`);
}

/**
 * jsdom 不会自动展开 var(--token)，沿祖先链手工解析计算后的最终值。
 */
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

const SELECT_OPTIONS: OmniSelectOption[] = [
  { value: "gd", label: "广东星云精密制造有限公司", badge: "默认" },
  { value: "sz", label: "星云精密（苏州）分公司", sub: "华东区" },
  { value: "hk", label: "星云国际贸易（香港）有限公司", sub: "外贸主体" },
];

const MULTI_OPTIONS: OmniSelectOption[] = [
  { value: "m12-4p", label: "M12 航空防水连接器 4P", sub: "IP68 镀金" },
  { value: "m12-8p", label: "M12 航空防水连接器 8P", sub: "IP68 屏蔽" },
  { value: "ul1007", label: "UL1007 镀锡铜电子线", sub: "18AWG" },
  { value: "hv280", label: "新能源高压连接器 280A", sub: "储能/电控" },
];

const TREE_NODES: OmniTreeNode[] = [
  {
    id: "gd",
    label: "华南 · 广东省",
    children: [
      { id: "sz", label: "深圳市" },
      { id: "dg", label: "东莞市" },
    ],
  },
  {
    id: "js",
    label: "华东 · 江苏省",
    children: [
      { id: "suzhou", label: "苏州市" },
      { id: "wuxi", label: "无锡市" },
    ],
  },
];

const ORG_DEPARTMENTS: OmniOrgDepartment[] = [
  {
    id: "d-root",
    name: "星云精密集团",
    children: [
      {
        id: "d-south",
        name: "华南销售部",
        members: [
          { id: "u-chen", name: "王明辉", role: "华南大区经理", code: "OM0102", avatarTone: "brand" },
          { id: "u-he", name: "赵启航", role: "高级销售顾问", code: "OM0118", avatarTone: "green" },
        ],
      },
      {
        id: "d-east",
        name: "华东销售部",
        members: [
          { id: "u-lin", name: "李思远", role: "华东大区总监", code: "OM0201", avatarTone: "indigo" },
        ],
      },
    ],
  },
];

const CASCADER_OPTIONS: OmniCascaderNode[] = [
  {
    value: "gd",
    label: "广东省",
    children: [
      {
        value: "sz-gd",
        label: "深圳市",
        children: [
          { value: "ns", label: "南山区" },
          { value: "ba", label: "宝安区" },
        ],
      },
    ],
  },
  {
    value: "js",
    label: "江苏省",
    children: [
      {
        value: "sz-js",
        label: "苏州市",
        children: [
          { value: "sip", label: "工业园区" },
          { value: "ks", label: "昆山市" },
        ],
      },
    ],
  },
];

describe("omni-ui-kit 四层防污染装甲与交互契约测试", () => {
  const injectedStyles: HTMLStyleElement[] = [];

  function injectCss(cssText: string): void {
    const el = document.createElement("style");
    el.textContent = cssText;
    document.head.appendChild(el);
    injectedStyles.push(el);
  }

  beforeAll(() => {
    // 1. 先加载 omni-ui-kit 三份核心样式
    for (const relPath of STYLE_FILES) {
      const absPath = fileURLToPath(new URL(relPath, import.meta.url));
      injectCss(readFileSync(absPath, "utf8"));
    }

    // 2. 后加载真实 @douyinfe/semi-foundation CSS，模拟 Vite 按需晚注入覆盖场景
    for (const component of ["input", "select", "popover", "switch", "modal"] as const) {
      injectCss(readFileSync(resolveSemiFoundationCss(component), "utf8"));
    }

    // 3. 最末注入恶劣宿主污染 CSS，验证双锁作用域 + !important 稳压宿主污染
    injectCss(HOSTILE_HOST_CSS);
  });

  afterEach(() => {
    cleanup();
  });

  afterAll(() => {
    for (const el of injectedStyles) {
      el.remove();
    }
    injectedStyles.length = 0;
  });

  it("四层装甲在恶劣宿主污染与晚加载 Semi 样式下锁定 12px 字号/高度/白底细竖线，且绝不反向污染宿主原生控件", () => {
    const { container } = render(
      <div>
        <button type="button" className="host-btn">
          宿主未套装甲原生按钮
        </button>

        <OmniSelect
          label="销货组织"
          required
          defaultValue="gd"
          options={SELECT_OPTIONS}
        />
        <OmniMultiSelect
          label="产品线"
          defaultValue={["m12-4p"]}
          options={MULTI_OPTIONS}
        />
        <OmniTreeSelect
          label="负责区域"
          multiple
          defaultValue={["sz"]}
          nodes={TREE_NODES}
        />
        <OmniOrgMemberPicker
          label="负责人"
          selectionMode="single-user"
          defaultValue={{ departmentIds: [], memberIds: ["u-chen"] }}
          departments={ORG_DEPARTMENTS}
        />
        <OmniCascader
          label="所在地区"
          defaultValue={["gd", "sz-gd", "ns"]}
          options={CASCADER_OPTIONS}
        />
        <OmniInput label="客户编码" defaultValue="KH-20261218-0001" />
        <OmniTextArea label="交付说明" defaultValue="按标准防水等级封装" maxCount={200} />
      </div>,
    );

    const roots = Array.from(container.querySelectorAll(".oui-root"));
    expect(roots).toHaveLength(7);

    for (const root of roots) {
      expect(root.getAttribute("data-oui")).toBe("1");
      expect(root.getAttribute("data-oui-slot")).toBe("clean");
      expect(root.getAttribute("data-oui-size")).toBe("md");
      expect(root.getAttribute("data-oui-align")).toBe("auto");

      const rootStyle = getComputedStyle(root);
      expect(rootStyle.boxSizing).toBe("border-box");
      expect(rootStyle.fontStyle).toBe("normal");
      expect(["0", "0px"]).toContain(rootStyle.letterSpacing);
      expect(resolveCssValue(root, "font-size")).toBe("12px");
    }

    // 所有前缀标签恒为 12px 且默认 clean 模式无灰底与右实线
    const prefixes = Array.from(container.querySelectorAll(".oui-prefix"));
    expect(prefixes.length).toBeGreaterThanOrEqual(6);
    for (const prefix of prefixes) {
      const style = getComputedStyle(prefix);
      expect(style.fontSize).toBe("12px");
      expect(["transparent", "rgba(0, 0, 0, 0)"]).toContain(style.backgroundColor);
      expect(["0", "0px"]).toContain(style.borderRightWidth);
    }

    // 触发框文本值恒为 12px
    const valueTexts = Array.from(container.querySelectorAll(".oui-value-text"));
    expect(valueTexts.length).toBeGreaterThanOrEqual(2);
    for (const el of valueTexts) {
      expect(getComputedStyle(el).fontSize).toBe("12px");
    }

    // Semi Select 内部 .semi-select-selection 稳压宿主 16px 污染，锁定为 12px
    const selectSelection = container.querySelector(".oui-semi-select .semi-select-selection");
    expect(selectSelection).not.toBeNull();
    expect(getComputedStyle(selectSelection!).fontSize).toBe("12px");

    // Semi Input 内部 .semi-input 恒为 12px
    const semiInput = container.querySelector(".oui-shell-control .semi-input");
    expect(semiInput).not.toBeNull();
    expect(getComputedStyle(semiInput!).fontSize).toBe("12px");

    // TextArea 内部 .semi-input-textarea 恒为 12px
    const semiTextarea = container.querySelector(".is-textarea-top .semi-input-textarea");
    expect(semiTextarea).not.toBeNull();
    expect(getComputedStyle(semiTextarea!).fontSize).toBe("12px");

    // 壳层高度锁定为默认 md (32px)
    const shells = Array.from(container.querySelectorAll(".oui-shell"));
    expect(shells.length).toBeGreaterThanOrEqual(5);
    for (const shell of shells) {
      expect(resolveCssValue(shell, "min-height")).toBe("32px");
    }

    // 选人单选触发框内正圆微头像锁定 50% 正圆与 22px 宽高
    const avatar = container.querySelector(".oui-avatar");
    expect(avatar).not.toBeNull();
    const avatarStyle = getComputedStyle(avatar!);
    expect(avatarStyle.borderRadius).toBe("50%");
    expect(avatarStyle.width).toBe("22px");
    expect(avatarStyle.height).toBe("22px");

    // 全套组件及弹层按钮严禁出现纯文本字符 "×"
    const allButtons = Array.from(container.querySelectorAll(".oui-root button"));
    for (const btn of allButtons) {
      expect(btn.textContent).not.toContain("×");
    }

    // 对照组：原生未套装甲的宿主按钮绝不被反向污染，保留宿主样式
    const hostBtn = container.querySelector("button.host-btn");
    expect(hostBtn).not.toBeNull();
    const hostStyle = getComputedStyle(hostBtn!);
    expect(hostStyle.paddingTop).toBe("14px");
    expect(hostStyle.paddingLeft).toBe("20px");
    expect(hostStyle.borderRadius).toBe("22px");
    expect(hostStyle.fontStyle).toBe("italic");
  });

  it("OmniMultiSelect 交互闭环：点击展开 → 搜索过滤 → 点击「全选当前」触发 onChange", () => {
    const handleChange = vi.fn();
    render(
      <OmniMultiSelect
        label="意向产品线"
        aria-label="意向产品线"
        options={MULTI_OPTIONS}
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "意向产品线" });
    fireEvent.click(trigger);

    const searchInput = document.querySelector<HTMLInputElement>(".oui-search-input");
    expect(searchInput).not.toBeNull();
    fireEvent.change(searchInput!, { target: { value: "M12" } });

    const optionRows = document.querySelectorAll(".oui-option-row");
    expect(optionRows).toHaveLength(2);
    expect(document.querySelector(".oui-hl")?.textContent).toBe("M12");

    const selectAllBtn = screen.getByRole("button", { name: "全选当前" });
    fireEvent.click(selectAllBtn);

    expect(handleChange).toHaveBeenCalledTimes(1);
    const [nextValues, nextOptions] = handleChange.mock.calls[0] as [
      string[],
      OmniSelectOption[],
    ];
    expect(nextValues).toEqual(["m12-4p", "m12-8p"]);
    expect(nextOptions.map((o) => o.value)).toEqual(["m12-4p", "m12-8p"]);
  });

  it("OmniTreeSelect 交互闭环：多选父节点半选联动 & 搜索命中高亮", () => {
    const handleChange = vi.fn();
    render(
      <OmniTreeSelect
        label="负责区域"
        aria-label="负责区域"
        multiple
        defaultExpandAll
        nodes={TREE_NODES}
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "负责区域" });
    fireEvent.click(trigger);

    // 勾选「华南 · 广东省」下的单个子节点「深圳市」，父节点进入半选态
    const szNode = screen.getByText("深圳市");
    fireEvent.click(szNode);

    expect(handleChange).toHaveBeenLastCalledWith(
      ["sz"],
      expect.arrayContaining([expect.objectContaining({ id: "sz", label: "深圳市" })]),
    );

    const gdRow = screen.getByText("华南 · 广东省").closest(".oui-tree-row");
    expect(gdRow).not.toBeNull();
    const gdCheckbox = gdRow!.querySelector(".oui-checkbox");
    expect(gdCheckbox).not.toBeNull();
    expect(gdCheckbox!.classList.contains("is-indeterminate")).toBe(true);

    // 点击半选父节点，全选其全部叶子节点
    fireEvent.click(gdRow!);
    expect(handleChange).toHaveBeenLastCalledWith(
      ["sz", "dg"],
      expect.arrayContaining([
        expect.objectContaining({ id: "sz" }),
        expect.objectContaining({ id: "dg" }),
      ]),
    );
    expect(gdCheckbox!.classList.contains("is-checked")).toBe(true);

    // 搜索关键词命中并高亮 .oui-hl
    const searchInput = document.querySelector<HTMLInputElement>(".oui-search-input");
    expect(searchInput).not.toBeNull();
    fireEvent.change(searchInput!, { target: { value: "苏州" } });

    const highlight = document.querySelector(".oui-hl");
    expect(highlight).not.toBeNull();
    expect(highlight!.textContent).toBe("苏州");
  });

  it("OmniOrgMemberPicker 交互闭环：dept-and-user 勾选部门与员工点确定回传 { departmentIds, memberIds }，且支持 displayMode=modal", () => {
    const handleMixedChange = vi.fn();
    render(
      <OmniOrgMemberPicker
        label="可见范围"
        aria-label="可见范围"
        selectionMode="dept-and-user"
        displayMode="popover"
        departments={ORG_DEPARTMENTS}
        onChange={handleMixedChange}
      />,
    );

    const mixedTrigger = screen.getByRole("combobox", { name: "可见范围" });
    fireEvent.click(mixedTrigger);

    // 校验 popover 模式面板宽度 >= 600px 且带 portal 护盾标记
    const orgPortal = document.querySelector<HTMLElement>('.oui-portal[data-oui-portal="1"]');
    expect(orgPortal).not.toBeNull();
    expect(parseFloat(orgPortal!.style.width)).toBeGreaterThanOrEqual(600);
    const popoverPanel = orgPortal!.querySelector(".oui-panel")!;
    expect(resolveCssValue(popoverPanel, "border-radius")).toBe("8px");
    expect(resolveCssValue(popoverPanel, "box-shadow")).toContain("rgba");

    // 勾选「华南销售部」部门复选框
    const deptCheckbox = screen.getByRole("checkbox", { name: "选择部门 华南销售部" });
    fireEvent.click(deptCheckbox);

    // 跨部门搜索成员「李思远」并验证 .oui-hl 高亮，随后清空搜索并勾选「王明辉」
    const orgSearch = document.querySelector<HTMLInputElement>(".oui-search-input");
    expect(orgSearch).not.toBeNull();
    fireEvent.change(orgSearch!, { target: { value: "思远" } });
    expect(document.querySelector(".oui-hl")?.textContent).toBe("思远");
    fireEvent.change(orgSearch!, { target: { value: "" } });

    // 勾选右侧成员「王明辉」
    const memberRow = screen.getByText("王明辉").closest(".oui-member-row");
    expect(memberRow).not.toBeNull();
    fireEvent.click(memberRow!);

    // 点击「确定」提交草稿
    const okBtn = screen.getByRole("button", { name: "确定" });
    fireEvent.click(okBtn);

    expect(handleMixedChange).toHaveBeenCalledTimes(1);
    expect(handleMixedChange).toHaveBeenCalledWith({
      departmentIds: ["d-south"],
      memberIds: ["u-chen"],
    });

    // 验证 displayMode="modal" 打开居中弹窗
    cleanup();
    const handleModalChange = vi.fn();
    render(
      <OmniOrgMemberPicker
        label="审批人"
        aria-label="审批人"
        selectionMode="single-user"
        displayMode="modal"
        departments={ORG_DEPARTMENTS}
        onChange={handleModalChange}
      />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "审批人" }));
    const dialog = screen.getByRole("dialog");
    expect(getComputedStyle(dialog.closest(".semi-modal")!).width).toBe("680px");
    const content = getComputedStyle(dialog.closest(".semi-modal-content")!);
    expect(content.paddingLeft).toBe("0px");
    expect(content.paddingRight).toBe("0px");
    const panel = getComputedStyle(dialog.querySelector(".oui-panel")!);
    expect(panel.borderLeftWidth).toBe("0px");
    expect(panel.borderRightWidth).toBe("0px");
    expect(panel.borderRadius).toBe("0px");
    expect(panel.boxShadow).toBe("none");

    // 宿主的普通 Semi 弹窗仍使用后加载的默认内边距。
    const host = render(<div className="semi-modal-content" />);
    const hostContent = getComputedStyle(host.container.firstElementChild!);
    expect(hostContent.paddingLeft).toBe("24px");
    expect(hostContent.paddingRight).toBe("24px");
    expect(screen.getByText("审批人 · 组织与成员选择")).not.toBeNull();

    const modalMember = screen.getByText("赵启航").closest(".oui-member-row");
    expect(modalMember).not.toBeNull();
    fireEvent.click(modalMember!);

    expect(handleModalChange).toHaveBeenCalledWith({
      departmentIds: [],
      memberIds: ["u-he"],
    });
  });

  it("OmniCascader 交互闭环：逐级联动选择与关键词模糊直选回传完整路径", () => {
    const handleChange = vi.fn();
    render(
      <OmniCascader
        label="所在地区"
        aria-label="所在地区"
        options={CASCADER_OPTIONS}
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "所在地区" });
    Object.defineProperty(trigger, "offsetWidth", { value: 343 });
    fireEvent.click(trigger);

    // 三级至少留出三列各 148px 与左右边框
    const cascaderPortal = document.querySelector<HTMLElement>('.oui-portal[data-oui-portal="1"]');
    expect(cascaderPortal).not.toBeNull();
    expect(cascaderPortal!.style.width).toBe("446px");

    // 1. 逐级选择：江苏省 → 苏州市 → 工业园区
    fireEvent.click(screen.getByText("江苏省"));
    fireEvent.click(screen.getByText("苏州市"));
    fireEvent.click(screen.getByText("工业园区"));

    expect(handleChange).toHaveBeenLastCalledWith(["js", "sz-js", "sip"]);
    expect(trigger.textContent).toContain("江苏省 / 苏州市 / 工业园区");

    // 2. 关键词模糊直选：输入「南山」一键直选全路径
    fireEvent.click(trigger);
    const entries = document.querySelectorAll(".oui-cascader-item[data-oui-entry]");
    expect(Array.from(entries, row => row.classList.contains("is-selected"))).toEqual([false, false, true]);
    expect(document.querySelectorAll(".oui-cascader-item.is-active")).toHaveLength(2);
    const searchInput = document.querySelector<HTMLInputElement>(".oui-search-input");
    expect(searchInput).not.toBeNull();
    fireEvent.change(searchInput!, { target: { value: "南山" } });

    const hl = document.querySelector(".oui-hl");
    expect(hl).not.toBeNull();
    expect(hl!.textContent).toBe("南山");

    const hitRow = document.querySelector(".oui-option-row");
    expect(hitRow).not.toBeNull();
    fireEvent.click(hitRow!);

    expect(handleChange).toHaveBeenLastCalledWith(["gd", "sz-gd", "ns"]);
    expect(trigger.textContent).toContain("广东省 / 深圳市 / 南山区");
  });

  it("OmniResponsiveSvg 1:1 抗形变契约：严禁 preserveAspectRatio=none 且 viewBox 与 width/height 严格一致", () => {
    const { container } = render(
      <OmniResponsiveSvg defaultWidth={520} height={240} aria-label="季度趋势图">
        {({ width, height }) => (
          <rect data-testid="chart-bg" x={0} y={0} width={width} height={height} />
        )}
      </OmniResponsiveSvg>,
    );

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute("preserveAspectRatio")).not.toBe("none");
    expect(svg!.getAttribute("width")).toBe("520");
    expect(svg!.getAttribute("height")).toBe("240");
    expect(svg!.getAttribute("viewBox")).toBe("0 0 520 240");

    // 校验缩放态逆算工具 toLayoutPoint
    const stage = document.createElement("div");
    Object.defineProperty(stage, "clientWidth", { value: 500, configurable: true });
    Object.defineProperty(stage, "clientHeight", { value: 250, configurable: true });
    stage.getBoundingClientRect = () =>
      ({
        left: 100,
        top: 50,
        width: 400,
        height: 200,
        right: 500,
        bottom: 250,
        x: 100,
        y: 50,
        toJSON: () => ({}),
      }) as DOMRect;

    const pt = toLayoutPoint(stage, 180, 90);
    expect(pt.scaleX).toBeCloseTo(0.8);
    expect(pt.scaleY).toBeCloseTo(0.8);
    expect(pt.x).toBeCloseTo(100);
    expect(pt.y).toBeCloseTo(50);
  });

  it("OmniSwitchField 复用 Semi 原生 Switch 并锁定几何与多字中文外置防变形守卫", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <div>
        <OmniSwitchField
          label="状态"
          aria-label="状态"
          defaultChecked
          checkedText="启用"
          uncheckedText="停用"
          onChange={handleChange}
        />
        <OmniSwitchField
          label="免掉落保护"
          aria-label="免掉落保护"
          size="sm"
          defaultChecked={false}
          checkedLabel="已保护"
          uncheckedLabel="未开启"
        />
      </div>,
    );

    const switches = Array.from(container.querySelectorAll(".oui-root .semi-switch"));
    expect(switches).toHaveLength(2);

    // 1. 默认 md 表单采用 Semi 原生 default(40×24) 开关，稳压恶劣宿主 96×44 覆盖
    const defaultSwStyle = getComputedStyle(switches[0]);
    expect(defaultSwStyle.width).toBe("40px");
    expect(defaultSwStyle.height).toBe("24px");
    expect(defaultSwStyle.borderRadius).toBe("12px");

    // 2. sm 工具栏自动降档 Semi 原生 small(26×16) 开关
    const smallSwStyle = getComputedStyle(switches[1]);
    expect(smallSwStyle.width).toBe("26px");
    expect(smallSwStyle.height).toBe("16px");
    expect(smallSwStyle.borderRadius).toBe("8px");

    // 3. 误传双字中文 checkedText="启用" 绝不塞入 Semi 20px 内置槽，而是自动外置到 .oui-switch-status
    expect(switches[0].querySelector(".semi-switch-checked-text")).toBeNull();
    expect(switches[0].querySelector(".semi-switch-unchecked-text")).toBeNull();
    const statusLabels = Array.from(container.querySelectorAll(".oui-switch-status"));
    expect(statusLabels[0]?.textContent).toBe("启用");
    expect(statusLabels[1]?.textContent).toBe("未开启");

    // 4. 点击右侧状态文案或原生 checkbox 均可顺畅切换状态
    fireEvent.click(statusLabels[0]!);
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange.mock.calls[0][0]).toBe(false);
    expect(statusLabels[0]?.textContent).toBe("停用");
  });

  it("OmniSelect 在父容器 ref 就绪前可初始化，展开后选项挂载到该容器", () => {
    const stage = createRef<HTMLDivElement>();
    render(
      <div ref={stage}>
        <OmniSelect label="销货组织" options={SELECT_OPTIONS} getPopupContainer={() => stage.current!} />
      </div>,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "销货组织" }));
    expect(within(stage.current!).getAllByRole("option")).toHaveLength(SELECT_OPTIONS.length);
  });

  it("实战防回退契约：OmniSelect 未选隐藏蓝勾、OmniInputNumber 单位左置 22px 步进微格、OmniTextArea 单顶栏计数", () => {
    const { container } = render(
      <div>
        <OmniSelect
          label="企业性质"
          aria-label="企业性质"
          value={null}
          options={SELECT_OPTIONS}
        />
        <OmniInputNumber
          label="年销售额"
          aria-label="年销售额"
          defaultValue={1250}
          suffixUnit="万元"
        />
        <OmniTextArea
          label="备注"
          aria-label="备注"
          defaultValue="测试备注"
          maxCount={1024}
        />
      </div>,
    );

    // 1. OmniSelect 未选态：所有选项的 .semi-select-option-icon 必须隐形，严禁全亮蓝勾
    fireEvent.click(screen.getByRole("combobox", { name: "企业性质" }));
    const selectOpts = Array.from(
      document.querySelectorAll<HTMLElement>(".oui-select-portal .semi-select-option"),
    );
    expect(selectOpts.length).toBeGreaterThan(0);
    for (const opt of selectOpts) {
      const icon = opt.querySelector<HTMLElement>(".semi-select-option-icon");
      if (icon) {
        expect(getComputedStyle(icon).visibility).toBe("hidden");
      }
    }

    // 2. OmniInputNumber：单位「万元」渲染在 .semi-input-wrapper 内，位于步进按钮 .semi-input-number-suffix-btns 左侧
    const numRoot = container.querySelector(".semi-input-number")!;
    expect(numRoot).not.toBeNull();
    const unitEl = numRoot.querySelector(".oui-number-unit");
    const stepperEl = numRoot.querySelector(".semi-input-number-suffix-btns");
    expect(unitEl?.textContent).toBe("万元");
    expect(stepperEl).not.toBeNull();
    expect(getComputedStyle(stepperEl!).width).toBe("22px");
    expect(
      Boolean(
        unitEl!.compareDocumentPosition(stepperEl!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    // 3. OmniTextArea：仅存在顶部唯一 .oui-textarea-count，严禁底部重复渲染 Semi .semi-input-textarea-counter
    expect(container.querySelectorAll(".oui-textarea-count")).toHaveLength(1);
    expect(container.querySelectorAll(".semi-input-textarea-counter")).toHaveLength(0);
  });

  it("React 19 DOM 属性合规契约：OmniInputNumber 渲染不得输出 Invalid DOM property 'autofocus' 报错", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { container } = render(
        <div>
          <OmniInputNumber label="预计金额" aria-label="预计金额" defaultValue={100} />
          <OmniInputNumber label="排序号" aria-label="排序号" autoFocus defaultValue={1} />
        </div>,
      );
      const inputs = container.querySelectorAll("input");
      expect(inputs.length).toBeGreaterThanOrEqual(2);
      for (const input of Array.from(inputs)) {
        expect(input.hasAttribute("autofocus")).toBe(false);
      }
      const offendingCalls = errorSpy.mock.calls.filter((args) =>
        args.some((arg) => /Invalid DOM property|autofocus/i.test(String(arg))),
      );
      expect(offendingCalls).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("单选展开跨过 180px 阈值时更新锚点和宽度，保留搜索与键盘焦点", () => {
    const change = vi.fn();
    const { container } = render(
      <OmniSelect label="销货组织" searchable defaultValue="gd" onChange={change} options={[
        { ...SELECT_OPTIONS[0], group: "总部", dotColor: "#0f5ea8" },
        { ...SELECT_OPTIONS[1], group: "分部" },
        { ...SELECT_OPTIONS[2], group: "分部", disabled: true },
      ]} />,
    );
    let width = 331;
    Object.defineProperty(container.querySelector(".oui-root")!, "offsetWidth", { get: () => width });
    Object.defineProperty(container.querySelector(".oui-prefix")!, "offsetWidth", { value: 76 });
    fireEvent.click(screen.getByRole("combobox"));
    const portal = document.querySelector<HTMLElement>(".oui-select-portal")!;
    const wrapper = portal.closest(".semi-popover-wrapper")!;
    expect(portal.style.width).toBe("255px");
    expect(portal.style.marginLeft).toBe("");
    expect(wrapper.getAttribute("x-placement")).toBe("bottomRight");
    expect(getComputedStyle(portal).paddingTop).toBe("0px");
    expect(resolveCssValue(screen.getByRole("listbox"), "border-radius")).toBe("8px");
    expect(portal.querySelectorAll(".oui-dot")).toHaveLength(1);
    expect(portal.querySelectorAll(".oui-badge")).toHaveLength(1);
    expect(portal.querySelectorAll(".semi-select-group")).toHaveLength(2);
    expect(portal.querySelectorAll('[aria-disabled="true"]')).toHaveLength(1);
    const input = container.querySelector("input")!;
    input.focus();
    fireEvent.change(input, { target: { value: "苏州" } });
    expect(portal.querySelector(".oui-opt-title .oui-hl")?.textContent).toBe("苏州");
    expect(getComputedStyle(container.querySelector(".semi-select-selection-text")!).display).toBe("none");
    fireEvent.change(input, { target: { value: "华东" } });
    expect(portal.querySelector(".oui-opt-sub .oui-hl")?.textContent).toBe("华东");
    width = 218;
    fireEvent(window, new Event("resize"));
    expect(portal.style.width).toBe("218px");
    expect(wrapper.getAttribute("x-placement")).toBe("bottomLeft");
    width = 256;
    fireEvent(window, new Event("resize"));
    expect(portal.style.width).toBe("180px");
    expect(wrapper.getAttribute("x-placement")).toBe("bottomRight");
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("华东");
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    expect(change).toHaveBeenCalledWith("sz", expect.objectContaining(SELECT_OPTIONS[1]));
  });

  it("悬停第三项后搜索到唯一结果，输入法确认不误选，回车直接回填并恢复完整列表", () => {
    const change = vi.fn();
    const { container } = render(
      <OmniSelect label="销货组织" searchable defaultValue="gd" options={SELECT_OPTIONS} onChange={change} />,
    );
    const trigger = screen.getByRole("combobox");
    fireEvent.click(trigger);
    const input = container.querySelector("input")!;
    const third = screen.getAllByRole("option")[2];
    fireEvent.mouseEnter(third);
    expect(input.getAttribute("aria-activedescendant")).toBe(third.id);
    fireEvent.change(input, { target: { value: "香港" } });
    const hit = screen.getByRole("option");
    expect(input.getAttribute("aria-activedescendant")).toBe(hit.id);
    expect(hit.querySelector(".oui-hl")?.textContent).toBe("香港");
    expect(input.value).toBe("香港");
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13, isComposing: true });
    expect(change).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    expect(change).toHaveBeenCalledWith("hk", SELECT_OPTIONS[2]);
    expect(trigger.textContent).toContain(SELECT_OPTIONS[2].label);
    fireEvent.click(trigger);
    expect(screen.getAllByRole("option")).toHaveLength(SELECT_OPTIONS.length);
    expect(container.querySelector("input")!.value).toBe("");
    expect(screen.getByRole("option", { selected: true }).textContent).toContain(SELECT_OPTIONS[2].label);
  });

  it("关闭重开后重新定位分组搜索，禁用项不提交，清空与受控回填保留完整数据", async () => {
    const change = vi.fn();
    const options = SELECT_OPTIONS.map((opt, i) => ({ ...opt, group: "国内外", disabled: i === 2 }));
    const props = { label: "销货组织", searchable: true, options, onChange: change };
    const { container, rerender } = render(<OmniSelect {...props} value="gd" />);
    const trigger = screen.getByRole("combobox");
    fireEvent.click(trigger);
    const disabled = screen.getAllByRole("option")[2];
    fireEvent.mouseEnter(disabled);
    fireEvent.click(disabled);
    fireEvent.keyDown(container.querySelector("input")!, { key: "Escape", keyCode: 27 });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    const input = container.querySelector("input")!;
    fireEvent.change(input, { target: { value: "香港" } });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    expect(change).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.getAllByRole("option")).toHaveLength(options.length);
    expect(trigger.textContent).toContain(options[0].label);
    fireEvent.mouseEnter(screen.getAllByRole("option")[2]);
    fireEvent.change(input, { target: { value: "华东" } });
    expect(input.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option").id);
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    await waitFor(() => expect(change).toHaveBeenCalledWith("sz", options[1]));
    expect(trigger.textContent).toContain(options[0].label);
    rerender(<OmniSelect {...props} value="sz" />);
    expect(trigger.textContent).toContain(options[1].label);
    fireEvent.click(trigger);
    expect(screen.getByRole("option", { selected: true }).textContent).toContain(options[1].label);
  });

  it("显式宽度和展开方向优先，远程同名组的新结果仍响应搜索", () => {
    const onSearch = vi.fn();
    const props = { label: "机构", remote: true, onSearch, dropdownStyle: { width: 160 }, position: "topLeft" as const };
    const { container, rerender } = render(
      <OmniSelect {...props} options={[{ value: "1", label: "原机构", group: "华东" }]} />,
    );
    Object.defineProperty(container.querySelector(".oui-root")!, "offsetWidth", { value: 400 });
    Object.defineProperty(container.querySelector(".oui-prefix")!, "offsetWidth", { value: 60 });
    fireEvent.click(screen.getByRole("combobox"));
    const portal = document.querySelector<HTMLElement>(".oui-select-portal")!;
    expect(portal.style.width).toBe("160px");
    expect(portal.style.minWidth).toBe("");
    expect(portal.closest(".semi-popover-wrapper")?.getAttribute("x-placement")).toBe("topLeft");
    fireEvent.change(container.querySelector("input")!, { target: { value: "南京" } });
    expect(onSearch).toHaveBeenCalledWith("南京");
    expect(screen.getByRole("option").textContent).toBe("原机构");
    rerender(<OmniSelect {...props} options={[{ value: "2", label: "南京分部", group: "华东" }]} />);
    expect(screen.getByRole("option").querySelector(".oui-hl")?.textContent).toBe("南京");
    rerender(<OmniSelect {...props} options={[{ value: "2", label: "南京总部", group: "华东" }]} />);
    expect(screen.getByRole("option").textContent).toBe("南京总部");
  });

  it("宽框多选用右锚点，标签下方没有透明占位", () => {
    render(<OmniMultiSelect label="意向产品线" options={MULTI_OPTIONS} />);
    const trigger = screen.getByRole("combobox");
    Object.defineProperty(trigger, "offsetWidth", { value: 680 });
    Object.defineProperty(trigger.querySelector(".oui-prefix")!, "offsetWidth", { value: 86 });
    fireEvent.click(trigger);
    const panel = screen.getByRole("dialog");
    expect(panel.style.width).toBe("594px");
    expect(resolveCssValue(panel.querySelector(".oui-panel")!, "border-radius")).toBe("8px");
    expect(panel.style.marginLeft).toBe("");
    expect(panel.closest(".semi-popover-wrapper")?.getAttribute("x-placement")).toBe("bottomRight");
  });

  it("详情诊断卡保持 Semi 外壳背景和链接点击能力", async () => {
    render(<OmniDetailKpiHoverSlot trigger={<span>回访</span>} cardTitle="跟进明细"
      cardAction={<a href="#history">查看记录</a>} cardContent="已回访" />);
    fireEvent.mouseEnter(screen.getByText("回访").parentElement!);
    const link = await screen.findByRole("link", { name: "查看记录" });
    const wrapper = link.closest(".semi-popover-wrapper")!;
    expect(resolveCssValue(link.closest(".oui-detail-hover-card")!, "--oui-panel-radius")).toBe("2px");
    expect(getComputedStyle(wrapper).pointerEvents).toBe("auto");
    expect(getComputedStyle(wrapper).backgroundColor).not.toBe("transparent");
    expect(getComputedStyle(link).pointerEvents).toBe("auto");
  });
});
