import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  OmniDataTable,
  OmniStatusTag,
  type OmniOrgDepartment,
  type OmniRowAction,
  type OmniSelectOption,
  type OmniTableColumn,
  type OmniTableSegmentTab,
} from "../components";

const STYLE_FILES = [
  "../styles/oui-tokens.css",
  "../styles/oui-shield.css",
  "../styles/oui-pickers.css",
  "../styles/oui-table.css",
] as const;

const HOSTILE_HOST_CSS = `
body { font-size: 20px; letter-spacing: 3px; font-style: italic; color: #7e22ce; }
table { border-collapse: collapse; margin: 24px; background: #fef08a; }
th, td { padding: 22px; font-size: 19px; background: #fde68a; border: 3px dashed #dc2626; }
button { padding: 14px 20px; border-radius: 22px; font-size: 18px; }
input { width: 100%; height: 46px; padding: 14px; font-size: 18px; }
.semi-select-selection { font-size: 17px; }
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

interface CustomerRow {
  id: string;
  code: string;
  name: string;
  grade: "S" | "A" | "B" | "C";
  status: string;
  owner: string;
  industry: string;
  orders: number;
  amount: number;
}

const SAMPLE_ROWS: CustomerRow[] = [
  {
    id: "c1",
    code: "KH-20261218-0001",
    name: "深圳凌云工业连接技术有限公司",
    grade: "S",
    status: "正常跟进",
    owner: "王明辉",
    industry: "工业自动化",
    orders: 18,
    amount: 2450000,
  },
  {
    id: "c2",
    code: "KH-20261218-0002",
    name: "苏州阳光储能装备股份有限公司",
    grade: "A",
    status: "回收预警",
    owner: "李思远",
    industry: "储能逆变器",
    orders: 9,
    amount: 1280000,
  },
  {
    id: "c3",
    code: "KH-20261218-0003",
    name: "东莞精工新能源线束厂",
    grade: "B",
    status: "正常跟进",
    owner: "赵启航",
    industry: "新能源汽车",
    orders: 12,
    amount: 680000,
  },
  {
    id: "c4",
    code: "KH-20261218-0004",
    name: "杭州星河传感连接器贸易行",
    grade: "C",
    status: "沉默客户",
    owner: "王明辉",
    industry: "激光与自动化",
    orders: 2,
    amount: 95000,
  },
];

const GRADE_OPTIONS: OmniSelectOption<string>[] = [
  { value: "S", label: "S 级" },
  { value: "A", label: "A 级" },
  { value: "B", label: "B 级" },
  { value: "C", label: "C 级" },
];

const INDUSTRY_OPTIONS: OmniSelectOption<string>[] = [
  { value: "工业自动化", label: "工业自动化" },
  { value: "储能逆变器", label: "储能逆变器" },
  { value: "新能源汽车", label: "新能源汽车" },
  { value: "激光与自动化", label: "激光与自动化" },
  { value: "协作机器人", label: "协作机器人" },
  { value: "精密医疗设备", label: "精密医疗设备" },
  { value: "轨道交通", label: "轨道交通" },
  { value: "半导体设备", label: "半导体设备" },
  { value: "光伏发电", label: "光伏发电" },
  { value: "通信基站", label: "通信基站" },
  { value: "低空无人机", label: "低空无人机" },
  { value: "消费电子制造", label: "消费电子制造" },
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
          {
            id: "u-chen",
            name: "王明辉",
            role: "华南大区经理",
            code: "OM0102",
            avatarTone: "brand",
          },
          {
            id: "u-he",
            name: "赵启航",
            role: "高级销售顾问",
            code: "OM0118",
            avatarTone: "green",
          },
        ],
      },
      {
        id: "d-east",
        name: "华东销售部",
        members: [
          {
            id: "u-lin",
            name: "李思远",
            role: "华东大区总监",
            code: "OM0201",
            avatarTone: "indigo",
          },
        ],
      },
    ],
  },
];

const SEGMENT_TABS: OmniTableSegmentTab[] = [
  { key: "all", label: "全部客户", count: 4 },
  { key: "active", label: "正常跟进", count: 2 },
  { key: "warn", label: "回收预警", count: 1 },
];

function buildColumns(
  remoteSearch?: OmniTableColumn<CustomerRow>["filter"] extends infer F
    ? F extends { remoteSearch?: infer R }
      ? R
      : never
    : never,
): OmniTableColumn<CustomerRow>[] {
  return [
    {
      id: "name",
      title: "客户名称",
      dataIndex: "name",
      fixed: "left",
      locked: true,
      hideable: false,
      sortable: true,
      width: 210,
      filter: { type: "text" },
    },
    {
      id: "code",
      title: "客户编码",
      dataIndex: "code",
      sortable: true,
      width: 156,
      filter: remoteSearch
        ? { type: "enum", remoteSearch }
        : { type: "text" },
    },
    {
      id: "grade",
      title: "客户等级",
      dataIndex: "grade",
      sortable: true,
      isTagCell: true,
      filter: { type: "enum", options: GRADE_OPTIONS },
      render: (val) => {
        const g = String(val);
        const tone =
          g === "S"
            ? "indigo"
            : g === "A"
              ? "blue"
              : g === "B"
                ? "green"
                : "grey";
        return <OmniStatusTag tone={tone}>{`${g} 级`}</OmniStatusTag>;
      },
    },
    {
      id: "status",
      title: "资源状态",
      dataIndex: "status",
      isTagCell: true,
      render: (val) => {
        const s = String(val);
        const tone =
          s === "正常跟进" ? "green" : s === "回收预警" ? "amber" : "grey";
        return (
          <OmniStatusTag tone={tone} dot>
            {s}
          </OmniStatusTag>
        );
      },
    },
    {
      id: "owner",
      title: "负责人",
      dataIndex: "owner",
      filter: {
        type: "org-member",
        departments: ORG_DEPARTMENTS,
        orgSelectionMode: "dept-and-user",
      },
    },
    {
      id: "industry",
      title: "所属行业",
      dataIndex: "industry",
      filter: { type: "enum", options: INDUSTRY_OPTIONS },
    },
    {
      id: "orders",
      title: "有效订单",
      dataIndex: "orders",
      align: "right",
      sortable: true,
      filter: { type: "number" },
    },
    {
      id: "amount",
      title: "累计成交额",
      dataIndex: "amount",
      align: "right",
      sortable: true,
      filter: { type: "number" },
      render: (val) =>
        `¥ ${Number(val).toLocaleString("zh-CN", { minimumFractionDigits: 2 })}`,
    },
  ];
}

describe("OmniDataTable 四层防污染装甲与交互契约测试", () => {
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
  });

  afterAll(() => {
    for (const el of injectedStyles) {
      el.remove();
    }
    injectedStyles.length = 0;
  });

  it("在恶劣宿主 table/th/td/button/input/body 污染下锁定几何/字号与 Tag 内敛省略，且绝不反向污染宿主原生表格", () => {
    const { container } = render(
      <div>
        <table className="host-native-table">
          <thead>
            <tr>
              <th>宿主原生表头</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>宿主原生单元格</td>
            </tr>
          </tbody>
        </table>

        <OmniDataTable
          listKey="customers-shield-test"
          columns={buildColumns()}
          dataSource={SAMPLE_ROWS}
          rowKey="id"
          density="normal"
          segmentTabs={SEGMENT_TABS}
          activeSegmentKey="all"
          selectable
          advancedFilterEnabled
          onRefresh={vi.fn()}
          rowActions={[
            { key: "edit", label: "编辑", onClick: vi.fn() },
            { key: "follow", label: "写跟进", onClick: vi.fn() },
            { key: "pool", label: "移入公海", danger: true, onClick: vi.fn() },
          ]}
        />
      </div>,
    );

    const root = container.querySelector(".oui-root.oui-table-root");
    expect(root).not.toBeNull();
    expect(root!.getAttribute("data-oui")).toBe("1");
    expect(root!.getAttribute("data-oui-density")).toBe("normal");

    // 1. 根容器免疫恶劣 body 样式污染
    const rootStyle = getComputedStyle(root!);
    expect(rootStyle.fontStyle).toBe("normal");
    expect(["0", "0px"]).toContain(rootStyle.letterSpacing);
    expect(resolveCssValue(root!, "font-size")).toBe("12px");

    // 2. 表头与数据行稳压宿主 th/td 19px / 22px padding 污染
    const th = root!.querySelector("table.oui-table thead th[data-col-id='name']");
    const td = root!.querySelector("table.oui-table tbody td[data-col-id='name']");
    expect(th).not.toBeNull();
    expect(td).not.toBeNull();
    expect(getComputedStyle(th!).fontSize).toBe("12px");
    expect(resolveCssValue(th!, "height")).toBe("32px");
    expect(getComputedStyle(td!).fontSize).toBe("12.5px");
    expect(resolveCssValue(td!, "height")).toBe("36px");
    expect(getComputedStyle(td!).paddingLeft).toBe("10px");

    // 3. OmniStatusTag 内敛省略：td.is-tag-cell 为 text-overflow: clip，Tag 内部文本 ellipsis 且带 title 与圆点
    const statusCell = root!.querySelector("table.oui-table tbody td[data-col-id='status']");
    expect(statusCell).not.toBeNull();
    expect(statusCell!.classList.contains("is-tag-cell")).toBe(true);
    expect(getComputedStyle(statusCell!).textOverflow).toBe("clip");

    const statusTag = statusCell!.querySelector(".oui-status-tag");
    expect(statusTag).not.toBeNull();
    expect(statusTag!.getAttribute("title")).toBe("正常跟进");
    expect(getComputedStyle(statusTag!).overflow).toBe("hidden");
    expect(statusTag!.querySelector(".oui-tag-dot")).not.toBeNull();

    const tagText = statusTag!.querySelector(".oui-tag-text");
    expect(tagText).not.toBeNull();
    expect(getComputedStyle(tagText!).textOverflow).toBe("ellipsis");

    // 4. 工具栏搜索框稳压宿主 46px input 污染，零原生 <select>，零违禁 Unicode 符号
    const searchBox = root!.querySelector(".oui-table-search");
    expect(searchBox).not.toBeNull();
    expect(resolveCssValue(searchBox!, "height")).toBe("28px");
    expect(root!.querySelectorAll("select")).toHaveLength(0);
    for (const btn of Array.from(root!.querySelectorAll("button"))) {
      expect(btn.textContent).not.toMatch(/[×▾✓]/);
    }

    // 5. 对照组：宿主原生 <table> 绝不被反向污染，保留宿主 19px / 22px padding
    const hostTd = container.querySelector(".host-native-table td");
    expect(hostTd).not.toBeNull();
    const hostTdStyle = getComputedStyle(hostTd!);
    expect(hostTdStyle.fontSize).toBe("19px");
    expect(hostTdStyle.paddingTop).toBe("22px");
  });

  it("表头排序 2px 紧密双箭头、三态循环与多列排序优先级序号及 Chips 双向同步", () => {
    const onSortsChange = vi.fn();
    const { container } = render(
      <OmniDataTable
        listKey="sort-test"
        columns={buildColumns()}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
        onSortsChange={onSortsChange}
      />,
    );

    // 校验 .oui-sort-carets 紧密 2px 间距与 5px 箭头高度
    const carets = container.querySelector(".oui-sort-carets");
    expect(carets).not.toBeNull();
    const caretsStyle = getComputedStyle(carets!);
    expect(caretsStyle.gap).toBe("2px");
    expect(["0", "0px"]).toContain(caretsStyle.lineHeight);
    const caretChild = carets!.querySelector("span");
    expect(caretChild).not.toBeNull();
    expect(getComputedStyle(caretChild!).height).toBe("5px");

    const amountSortBtn = screen.getByRole("button", { name: "累计成交额" });
    const ordersSortBtn = screen.getByRole("button", { name: "有效订单" });

    // 第 1 次点击：升序
    fireEvent.click(amountSortBtn);
    expect(onSortsChange).toHaveBeenLastCalledWith([
      { columnId: "amount", dir: "asc" },
    ]);
    // 第 2 次点击：降序
    fireEvent.click(amountSortBtn);
    expect(onSortsChange).toHaveBeenLastCalledWith([
      { columnId: "amount", dir: "desc" },
    ]);
    // 首行应为累计成交额最大的客户 c1 (2,450,000)
    const firstRowKey = container
      .querySelector("tbody tr")
      ?.getAttribute("data-row-key");
    expect(firstRowKey).toBe("c1");

    // 再点击第二列触发多列排序，应出现 .oui-sort-rank 序号 1 / 2 与 Chips 条
    fireEvent.click(ordersSortBtn);
    expect(onSortsChange).toHaveBeenLastCalledWith([
      { columnId: "amount", dir: "desc" },
      { columnId: "orders", dir: "asc" },
    ]);
    const ranks = Array.from(container.querySelectorAll(".oui-sort-rank")).map(
      (el) => el.textContent,
    );
    expect(ranks).toEqual(["2", "1"]); // orders 列在 amount 左侧，但优先级 rank 为 2

    const chipsBar = container.querySelector(".oui-chips-bar");
    expect(chipsBar).not.toBeNull();
    expect(chipsBar!.textContent).toContain("排序1：累计成交额 ↓");
    expect(chipsBar!.textContent).toContain("排序2：有效订单 ↑");

    // 点击 Chip 移除按钮同步移除对应排序
    const removeChipBtn = screen.getByRole("button", {
      name: "移除 排序1：累计成交额 ↓",
    });
    fireEvent.click(removeChipBtn);
    expect(onSortsChange).toHaveBeenLastCalledWith([
      { columnId: "orders", dir: "asc" },
    ]);
  });

  it("高级筛选的枚举选择器撑满网格列，选项宽度不按当前短值收缩", () => {
    render(<OmniDataTable listKey="enum-width" advancedFilterEnabled
      columns={buildColumns().filter(column => column.id === "grade")} dataSource={SAMPLE_ROWS} rowKey="id" />);
    fireEvent.click(screen.getByRole("button", { name: "高级筛选" }));
    const fields = document.querySelectorAll<HTMLElement>(".oui-hf-panel .oui-semi-select");
    expect(fields).toHaveLength(3);
    expect(getComputedStyle(fields[2]).width).toBe("100%");
    fireEvent.click(fields[2]);
    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual(GRADE_OPTIONS.map(opt => opt.label));
  });

  it("三档量级表头漏斗（≤8直选 / 9-50搜索高亮全选 / 远程懒加载）与 604px 双栏 org-member 选人过滤", async () => {
    const remoteSearch = vi.fn(
      async ({ keyword, page }: { keyword: string; page: number; pageSize: number }) => {
        const all: OmniSelectOption<string>[] = Array.from({ length: 30 }, (_, i) => ({
          value: `KH-20261218-${String(i + 1).padStart(4, "0")}`,
          label: `KH-20261218-${String(i + 1).padStart(4, "0")}`,
          sub: `批次 ${Math.floor(i / 20) + 1}`,
        }));
        const filtered = keyword
          ? all.filter((item) => item.label.includes(keyword))
          : all;
        const start = (page - 1) * 20;
        return {
          items: filtered.slice(start, start + 20),
          total: filtered.length,
        };
      },
    );

    const { container } = render(
      <OmniDataTable
        listKey="filter-tiers-test"
        columns={buildColumns(remoteSearch)}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
      />,
    );

    // 1. 轻量枚举（≤8 项）：客户等级（4 项直选，无搜索框）
    fireEvent.click(screen.getByRole("button", { name: "筛选 客户等级" }));
    expect(document.body.textContent).toContain("轻量直选 · 4 项");
    expect(document.querySelector(".oui-portal .oui-search-input")).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "S 级" }));
    fireEvent.click(screen.getByRole("button", { name: "确定 (1)" }));
    expect(container.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(container.querySelector("tbody tr")?.getAttribute("data-row-key")).toBe("c1");
    // 清空
    fireEvent.click(screen.getByRole("button", { name: "清空全部" }));
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);

    // 2. 中量枚举（9-50 项）：所属行业（12 项，自动开搜索框 + .oui-hl 高亮 + 全选当前）
    fireEvent.click(screen.getByRole("button", { name: "筛选 所属行业" }));
    expect(document.body.textContent).toContain("中量字典 · 12 项");
    const industrySearch = screen.getByLabelText("搜索所属行业筛选项");
    fireEvent.change(industrySearch, { target: { value: "自动化" } });
    expect(document.querySelector(".oui-portal .oui-hl")?.textContent).toBe("自动化");
    fireEvent.click(screen.getByRole("button", { name: "全选当前" }));
    fireEvent.click(screen.getByRole("button", { name: "确定 (2)" }));
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "清空全部" }));

    // 3. 高基数远程（remoteSearch）：首批 20 条 + 点击加载更多追加第 2 页
    fireEvent.click(screen.getByRole("button", { name: "筛选 客户编码" }));
    await waitFor(() => {
      expect(remoteSearch).toHaveBeenCalledWith({
        keyword: "",
        page: 1,
        pageSize: 20,
      });
    });
    const loadMoreBtn = await screen.findByRole("button", {
      name: /已加载 20 \/ 30 项/,
    });
    fireEvent.click(loadMoreBtn);
    await waitFor(() => {
      expect(remoteSearch).toHaveBeenCalledWith({
        keyword: "",
        page: 2,
        pageSize: 20,
      });
    });
    expect(document.querySelectorAll(".oui-portal .oui-hf-item")).toHaveLength(30);
    // 关闭编码浮层
    fireEvent.click(screen.getByRole("button", { name: "重置" }));

    // 4. org-member 604px 双栏组织树 + 成员列表过滤
    fireEvent.click(screen.getByRole("button", { name: "筛选 负责人" }));
    const orgPortal = await waitFor(() => {
      const el = document.querySelector<HTMLElement>(
        '.oui-portal[data-oui-portal="1"][data-oui-filter-col="owner"]',
      );
      expect(el).not.toBeNull();
      return el!;
    });
    expect(orgPortal.style.width).toBe("604px");

    // 点击左侧部门「华南销售部」浏览部门成员（应收敛到华南 2 人），再勾选「王明辉」
    const southDeptRow = Array.from(
      orgPortal.querySelectorAll(".oui-org-left .oui-tree-row"),
    ).find((el) => el.textContent?.includes("华南销售部"));
    expect(southDeptRow).not.toBeNull();
    fireEvent.click(southDeptRow!);
    expect(
      orgPortal.querySelectorAll(".oui-org-right .oui-member-row"),
    ).toHaveLength(2);

    const memberRow = Array.from(
      orgPortal.querySelectorAll(".oui-member-row"),
    ).find((el) => el.textContent?.includes("王明辉"));
    expect(memberRow).not.toBeNull();
    fireEvent.click(memberRow!);

    // 底部出现绿色已选 Chip
    const selectedChip = document.querySelector(
      ".oui-org-selected-strip .oui-tag.tone-user",
    );
    expect(selectedChip).not.toBeNull();
    expect(selectedChip!.textContent).toContain("王明辉");

    // 确定后表格按负责人过滤并生成对应 Chip
    fireEvent.click(screen.getByRole("button", { name: "确定 (1)" }));
    const visibleKeys = Array.from(container.querySelectorAll("tbody tr")).map(
      (tr) => tr.getAttribute("data-row-key"),
    );
    expect(visibleKeys).toEqual(["c1", "c4"]);
    expect(container.querySelector(".oui-chips-bar")?.textContent).toContain(
      "负责人 属于 王明辉",
    );

    // 再次打开负责人漏斗，验证直接勾选部门「华东销售部」也能过滤其下成员「李思远」
    fireEvent.click(screen.getByRole("button", { name: "筛选 负责人" }));
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "选择部门 华东销售部" }));
    fireEvent.click(screen.getByRole("button", { name: "确定 (1)" }));
    const eastKeys = Array.from(container.querySelectorAll("tbody tr")).map(
      (tr) => tr.getAttribute("data-row-key"),
    );
    expect(eastKeys).toEqual(["c2"]);
  });

  it("表头枚举和选人支持键盘选择，取消与应用后焦点返回各自的漏斗", () => {
    const { container } = render(
      <OmniDataTable listKey="filter-keyboard" columns={buildColumns()} dataSource={SAMPLE_ROWS} rowKey="id" />,
    );
    const grade = screen.getByRole("button", { name: "筛选 客户等级" });
    grade.focus();
    fireEvent.keyDown(grade, { key: "Enter" });
    const first = screen.getByRole("option", { name: "S 级" });
    const second = screen.getByRole("option", { name: "A 级" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "Enter" });
    expect(second.getAttribute("aria-selected")).toBe("true");
    expect(second.tabIndex).toBe(0);
    expect(first.tabIndex).toBe(-1);
    fireEvent.keyDown(second, { key: "Escape" });
    expect(document.activeElement).toBe(grade);
    expect(grade.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);

    const owner = screen.getByRole("button", { name: "筛选 负责人" });
    owner.focus();
    fireEvent.keyDown(owner, { key: "ArrowDown" });
    const search = screen.getByRole("searchbox", { name: "搜索负责人" });
    expect(document.activeElement).toBe(search);
    const tree = screen.getByRole("tree", { name: "组织部门" });
    const all = screen.getByRole("treeitem", { name: "全部部门" });
    expect(tree.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(all.tabIndex).toBe(0);
    fireEvent.keyDown(search, { key: "ArrowDown" });
    const member = screen.getByRole("option", { name: /王明辉/ });
    expect(document.activeElement).toBe(member);
    fireEvent.keyDown(member, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(all);
    fireEvent.keyDown(all, { key: "ArrowDown" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    const south = screen.getByRole("treeitem", { name: "华南销售部" });
    expect(document.activeElement).toBe(south);
    expect(all.tabIndex).toBe(-1);
    expect(south.tabIndex).toBe(0);
    fireEvent.keyDown(south, { key: "Enter" });
    expect(south.getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("option", { name: /李思远/ })).toBeNull();
    fireEvent.keyDown(south, { key: " " });
    expect(south.getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(south, { key: " " });
    fireEvent.keyDown(south, { key: "ArrowRight" });
    expect(document.activeElement).toBe(member);
    fireEvent.keyDown(member, { key: "ArrowDown" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(document.activeElement).toBe(member);
    fireEvent.keyDown(member, { key: "Enter" });
    expect(member.getAttribute("aria-selected")).toBe("true");
    const apply = screen.getByRole("button", { name: "确定 (1)" });
    apply.focus();
    fireEvent.click(apply);
    expect(document.activeElement).toBe(owner);
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
  });

  it("十万级服务端分页：中间手输页码 12845 回车跳页、自动扩宽 .is-wide-4 且不客户端二次截断", () => {
    const onPageChange = vi.fn();
    const onSortsChange = vi.fn();
    const { container } = render(
      <OmniDataTable
        listKey="massive-server-table"
        columns={buildColumns()}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
        onSortsChange={onSortsChange}
        serverPagination={{
          total: 128460,
          page: 1,
          pageSize: 10,
          onChange: onPageChange,
        }}
      />,
    );

    expect(container.querySelector(".oui-total-text")?.textContent).toBe(
      "共 128,460 条",
    );
    expect(container.querySelector(".oui-page-jumper")?.textContent).toContain(
      "12,846 页",
    );

    const pageInput = screen.getByLabelText("当前页码，输入后按回车跳转");
    expect(pageInput.classList.contains("is-wide-4")).toBe(true);
    expect(getComputedStyle(pageInput).width).toBe("62px");

    // 手输 12845 回车直跳
    fireEvent.change(pageInput, { target: { value: "12845" } });
    fireEvent.keyDown(pageInput, { key: "Enter" });
    expect(onPageChange).toHaveBeenCalledWith(12845, 10);

    // 超界页码自动收敛到最大页数 12846
    fireEvent.change(pageInput, { target: { value: "999999" } });
    fireEvent.blur(pageInput);
    expect(onPageChange).toHaveBeenLastCalledWith(12846, 10);

    // 服务端模式下点击排序仅透传 onSortsChange，不改写服务端当前页行序
    fireEvent.click(screen.getByRole("button", { name: "累计成交额" }));
    expect(onSortsChange).toHaveBeenCalledWith([{ columnId: "amount", dir: "asc" }]);
    expect(
      container.querySelector("tbody tr")?.getAttribute("data-row-key"),
    ).toBe("c1");
  });

  it.each(["Enter", " "])("字段设置双向循环，按 %j 聚焦列宽输入框，Esc 逐层退出", async (key) => {
    const columns = buildColumns();
    const code = columns.find(col => col.id === "code")!;
    delete code.width;
    code.minWidth = 196;
    render(
      <OmniDataTable listKey="drawer-keyboard" columns={columns} dataSource={SAMPLE_ROWS} rowKey="id" />,
    );
    const trigger = screen.getByRole("button", { name: "字段设置" });
    trigger.focus();
    fireEvent.click(trigger);
    const search = screen.getByLabelText("搜索字段名称");
    expect(document.activeElement).toBe(search);
    trigger.focus();
    expect(document.activeElement).toBe(search);
    const close = screen.getByLabelText("关闭字段设置");
    const done = screen.getByRole("button", { name: "完成" });
    close.focus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(done);
    fireEvent.keyDown(done, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    const width = screen.getByLabelText("调整 客户编码 列宽");
    width.focus();
    fireEvent.keyDown(width, { key });
    const input = screen.getByRole("spinbutton", { name: "客户编码 自定义像素宽度" });
    await waitFor(() => expect(document.activeElement).toBe(input));
    expect(input.getAttribute("value")).toBe("196");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(width.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(width);
    fireEvent.keyDown(width, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "字段设置" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("416px 页签内字段设置抽屉：显隐、左冻结、双击自定义宽度与恢复默认撤销闭环", () => {
    const { container } = render(
      <OmniDataTable
        listKey="col-settings-test"
        columns={buildColumns()}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "字段设置" }));
    const drawer = container.querySelector(".oui-drawer");
    expect(drawer).not.toBeNull();
    expect(getComputedStyle(drawer!).width).toBe("416px");
    expect(container.querySelector(".oui-col-summary")?.textContent).toContain(
      "已显 8/8 · 左冻结 1 · 已锁 1",
    );

    // 1. 隐藏「所属行业」列
    fireEvent.click(screen.getByRole("button", { name: "隐藏 所属行业" }));
    expect(
      container.querySelector("thead th[data-col-id='industry']"),
    ).toBeNull();
    expect(container.querySelector(".oui-col-summary")?.textContent).toContain(
      "已显 7/8",
    );

    // 2. 冻结「客户编码」列到左侧
    fireEvent.click(
      screen.getByRole("button", { name: "冻结 客户编码 到左侧" }),
    );
    const codeTh = container.querySelector("thead th[data-col-id='code']");
    expect(codeTh).not.toBeNull();
    expect(codeTh!.classList.contains("is-fixed-left")).toBe(true);
    expect(container.querySelector(".oui-col-summary")?.textContent).toContain(
      "左冻结 2",
    );

    // 3. 双击宽度标签调整「客户编码」像素宽度
    const widthBtn = screen.getByRole("button", { name: "调整 客户编码 列宽" });
    expect(widthBtn.textContent).toBe("自适应");
    fireEvent.doubleClick(widthBtn);
    const widthInput = screen.getByLabelText("客户编码 自定义像素宽度");
    fireEvent.change(widthInput, { target: { value: "230" } });
    fireEvent.click(screen.getByRole("button", { name: "应用" }));
    expect(widthBtn.textContent).toBe("230px");

    // 4. 点击「恢复默认」还原初始配置并出现「撤销恢复」按钮
    fireEvent.click(screen.getByRole("button", { name: "恢复默认" }));
    expect(
      container.querySelector("thead th[data-col-id='industry']"),
    ).not.toBeNull();
    expect(widthBtn.textContent).toBe("自适应");
    expect(
      screen.getByRole("button", { name: "撤销恢复" }),
    ).not.toBeNull();
  });

  it("批量勾选动态动作条与方案 A 行内操作列「编辑 | 更多 ⌄」危险分隔菜单", () => {
    const onBatchAssign = vi.fn();
    const onEdit = vi.fn();
    const onMovePool = vi.fn();
    const rowActions: OmniRowAction<CustomerRow>[] = [
      { key: "edit", label: "编辑", onClick: onEdit },
      { key: "follow", label: "写跟进", onClick: vi.fn() },
      { key: "pool", label: "移入公海", danger: true, onClick: onMovePool },
    ];

    const { container } = render(
      <OmniDataTable
        listKey="batch-actions-test"
        columns={buildColumns()}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
        selectable
        batchActions={[
          { key: "assign", label: "批量分配负责人", onClick: onBatchAssign },
        ]}
        rowActions={rowActions}
        visibleRowActionCount={1}
      />,
    );

    // 未勾选时不渲染批量条
    expect(container.querySelector(".oui-batch-bar")).toBeNull();

    // 勾选前两行
    fireEvent.click(screen.getByRole("checkbox", { name: "选择第 1 行" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "选择第 2 行" }));

    const batchBar = container.querySelector(".oui-batch-bar");
    expect(batchBar).not.toBeNull();
    expect(batchBar!.textContent).toContain("已勾选 2 项");

    fireEvent.click(screen.getByRole("button", { name: "批量分配负责人" }));
    expect(onBatchAssign).toHaveBeenCalledTimes(1);
    expect(onBatchAssign.mock.calls[0][0]).toEqual(["c1", "c2"]);
    expect(onBatchAssign.mock.calls[0][1]).toHaveLength(2);

    // 取消勾选后批量条消失
    fireEvent.click(screen.getByRole("button", { name: "取消勾选" }));
    expect(container.querySelector(".oui-batch-bar")).toBeNull();

    // 方案 A 行内操作列：点击第一行「编辑」与「更多」菜单中的危险项「移入公海」
    const firstRow = container.querySelector("tbody tr[data-row-key='c1']")!;
    expect(firstRow.querySelector(".oui-act-sep")).not.toBeNull();

    const editBtn = firstRow.querySelector("button.oui-act-btn")!;
    fireEvent.click(editBtn);
    expect(onEdit).toHaveBeenCalledWith(SAMPLE_ROWS[0]);

    const moreBtn = Array.from(
      firstRow.querySelectorAll("button.oui-act-btn"),
    ).find((b) => b.textContent?.includes("更多"))!;
    fireEvent.click(moreBtn);

    const divider = document.querySelector(".oui-portal .oui-more-divider");
    expect(divider).not.toBeNull();
    const dangerItem = document.querySelector(
      ".oui-portal .oui-more-item.is-danger",
    );
    expect(dangerItem).not.toBeNull();
    expect(dangerItem!.textContent).toBe("移入公海");

    fireEvent.click(dangerItem!);
    expect(onMovePool).toHaveBeenCalledWith(SAMPLE_ROWS[0]);
  });

  it("五态完备：加载骨架屏 / 合并错误重试卡 / 空列表与搜索无结果插画槽", async () => {
    const onRetry = vi.fn();
    const renderArtwork = (variant: "empty" | "search" | "error") => (
      <div data-testid={`artwork-${variant}`}>artwork-{variant}</div>
    );

    // 1. 加载骨架屏
    const { rerender, container } = render(
      <OmniDataTable
        listKey="states-test"
        columns={buildColumns()}
        dataSource={[]}
        rowKey="id"
        loading
        renderStateArtwork={renderArtwork}
      />,
    );
    expect(container.querySelectorAll(".oui-skel-bar").length).toBeGreaterThan(
      10,
    );

    // 2. 错误状态单条重试卡
    rerender(
      <OmniDataTable
        listKey="states-test"
        columns={buildColumns()}
        dataSource={[]}
        rowKey="id"
        error="客户列表加载失败（504）"
        onRetry={onRetry}
        renderStateArtwork={renderArtwork}
      />,
    );
    expect(screen.getByTestId("artwork-error")).not.toBeNull();
    expect(screen.getByText("客户列表加载失败（504）")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "重新加载" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // 3. 空列表态
    rerender(
      <OmniDataTable
        listKey="states-test"
        columns={buildColumns()}
        dataSource={[]}
        rowKey="id"
        renderStateArtwork={renderArtwork}
      />,
    );
    expect(screen.getByTestId("artwork-empty")).not.toBeNull();

    // 4. 搜索无结果态 + 一键清空筛选条件
    rerender(
      <OmniDataTable
        listKey="states-test"
        columns={buildColumns()}
        dataSource={SAMPLE_ROWS}
        rowKey="id"
        renderStateArtwork={renderArtwork}
      />,
    );
    const searchInput = screen.getByPlaceholderText("搜索关键词...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "不存在的公司XYZ" } });
    });
    expect(screen.getByTestId("artwork-search")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "清空全部筛选条件" }));
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);
  });
});
