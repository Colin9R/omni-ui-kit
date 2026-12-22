import { useRef, useState } from "react";
import { IconAlertCircle, IconCopy, IconDownload, IconInbox, IconSearch, IconStar, IconStarStroked } from "@douyinfe/semi-icons";
import { Switch, Toast } from "@douyinfe/semi-ui";
import {
  OmniDataTable, OmniDrawerForm, OmniDrawerSection, OmniInput, OmniSelect, OmniStatusTag,
  type OmniTableColumn, type OmniTableDensity, type OmniTableFilterCondition, type OmniTableSort,
} from "../kit/components";
import { Choice, DemoFrame, mountDemo } from "./shared";
import { departments } from "./fixtures";
import "./table.css";

const gradeTones = { S: "indigo", A: "blue", B: "green", C: "grey" } as const;
const statusTones = { 正常跟进: "green", 回收预警: "amber", 沉默客户: "grey" } as const;
const statuses = Object.keys(statusTones);
const grades = (Object.keys(gradeTones) as (keyof typeof gradeTones)[])
  .map(value => ({ value, label: value + " 级" }));
const owners = departments.flatMap(dept => dept.members ?? []);
const ownerOptions = owners.map(({ name }) => ({ value: name, label: name }));
const industries = [
  "工业自动化", "储能逆变器", "新能源汽车", "激光与自动化", "协作机器人", "精密医疗设备",
  "光伏发电装备", "锂电生产设备", "半导体封测设备", "轨交信号系统", "工业视觉检测", "智能物流分拣",
  "特种电源模块", "数据中心液冷", "风电变桨控制", "低空无人机电控", "工业物联网网关", "智慧农业传感",
  "纺织机械电控", "包装印刷机械", "注塑成型装备", "数控机床主轴", "海洋工程监测", "安防监控终端",
  "商用充电桩", "氢能电堆系统",
].map(value => ({ value, label: value }));

interface Customer {
  code: string;
  name: string;
  grade: keyof typeof gradeTones;
  owner: string;
  industry: string;
  orders: number;
  amount: number;
  protected: boolean;
  starred: boolean;
  lastFollow: string;
  daysLeft: number;
}

const samples: Customer[] = [
  { code: "KH-20261218-0001", name: "深圳凌云精密驱动技术有限公司", grade: "S", owner: "王明辉", industry: "工业自动化", orders: 24, amount: 3284500, protected: true, starred: true, lastFollow: "2026-12-17 16:40", daysLeft: 26 },
  { code: "KH-20261218-0002", name: "苏州蓝海新能源储能科技有限公司", grade: "S", owner: "李思远", industry: "储能逆变器", orders: 19, amount: 2641200.5, protected: true, starred: true, lastFollow: "2026-12-18 09:15", daysLeft: 19 },
  { code: "KH-20261217-0018", name: "东莞恒远智能装备制造有限公司", grade: "A", owner: "赵启航", industry: "激光与自动化", orders: 15, amount: 1856000, protected: false, starred: true, lastFollow: "2026-12-16 14:22", daysLeft: 22 },
  { code: "KH-20261216-0009", name: "惠州启航动力系统集成事业部", grade: "A", owner: "张启铭", industry: "新能源汽车", orders: 11, amount: 1492800, protected: false, starred: false, lastFollow: "2026-12-04 11:08", daysLeft: 5 },
  { code: "KH-20261215-0023", name: "无锡华科精密传感设备有限公司", grade: "A", owner: "李思远", industry: "工业自动化", orders: 14, amount: 1320400, protected: true, starred: false, lastFollow: "2026-12-17 18:05", daysLeft: 28 },
  { code: "KH-20261214-0012", name: "宁波晨光光储逆变器有限公司", grade: "B", owner: "李思远", industry: "储能逆变器", orders: 9, amount: 948600, protected: false, starred: false, lastFollow: "2026-12-13 10:30", daysLeft: 15 },
  { code: "KH-20261212-0007", name: "佛山智联协作机器人有限公司", grade: "B", owner: "赵启航", industry: "协作机器人", orders: 6, amount: 712500, protected: false, starred: false, lastFollow: "2026-11-29 15:48", daysLeft: 2 },
  { code: "KH-20261211-0031", name: "珠海海川电驱系统有限公司", grade: "A", owner: "张启铭", industry: "新能源汽车", orders: 12, amount: 1185000, protected: true, starred: true, lastFollow: "2026-12-16 17:10", daysLeft: 24 },
  { code: "KH-20261209-0004", name: "深圳康泰生命医疗器械事业部", grade: "S", owner: "王明辉", industry: "精密医疗设备", orders: 17, amount: 2190300, protected: true, starred: false, lastFollow: "2026-12-15 09:50", daysLeft: 20 },
  { code: "KH-20261205-0019", name: "常州瑞丰精密结构件有限公司", grade: "B", owner: "张启铭", industry: "新能源汽车", orders: 8, amount: 684000, protected: false, starred: false, lastFollow: "2026-12-11 14:15", daysLeft: 14 },
  { code: "KH-20261128-0011", name: "中山明远工业照明电子厂", grade: "C", owner: "赵启航", industry: "工业自动化", orders: 2, amount: 128400, protected: false, starred: false, lastFollow: "2026-11-02 10:20", daysLeft: -46 },
  { code: "KH-20261120-0006", name: "杭州星河传感连接器贸易行", grade: "C", owner: "王明辉", industry: "激光与自动化", orders: 1, amount: 64200, protected: false, starred: false, lastFollow: "2026-10-17 16:00", daysLeft: -62 },
];

function status(row: Customer) {
  if (row.daysLeft < 0) return "沉默客户";
  return row.daysLeft <= 7 && !row.protected ? "回收预警" : "正常跟进";
}

function warning(row: Customer) {
  if (row.protected) return "回收保护中";
  if (row.daysLeft < 0) return `已沉默 ${-row.daysLeft} 天`;
  return row.daysLeft <= 7 ? `${row.daysLeft} 天后自动回收` : `安全（余 ${row.daysLeft} 天）`;
}

const currency = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY" });
const total = 128460;
const pageSizes = [8, 12, 20, 50, 100];

function mockPage(page: number, pageSize: number) {
  const offset = (page - 1) * pageSize;
  return Array.from({ length: Math.min(pageSize, total - offset) }, (_, i) => {
    const index = offset + i;
    const base = samples[index % samples.length];
    const serial = String(index + 1).padStart(6, "0");
    return { ...base, code: "KH-DEMO-" + serial, name: base.name.slice(0, 6) + " · 分部 " + serial };
  });
}

async function copyCode({ code }: Customer) {
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    Toast.error({ content: "浏览器未允许复制，请手动选择编码复制", duration: 4 });
    return;
  }
  Toast.success({ content: "已复制客户编码", duration: 2 });
}

type View = "data" | "search" | "empty" | "loading" | "error";
const initialSort: OmniTableSort[] = [{ columnId: "amount", dir: "desc" }];

function App() {
  const stage = useRef<HTMLDivElement>(null);
  const getPopupContainer = () => stage.current!;
  const [density, setDensity] = useState<OmniTableDensity>("normal");
  const [mode, setMode] = useState<"sample" | "large">("sample");
  const [view, setView] = useState<View>("data");
  const [pagination, setPagination] = useState({ page: 1, pageSize: 8 });
  const [customers, setCustomers] = useState(samples);
  const [segment, setSegment] = useState("全部客户");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<OmniTableFilterCondition[]>([]);
  const [sorts, setSorts] = useState(initialSort);
  const [selection, setSelection] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<{ code: string; edit: boolean }>();
  const current = customers.find(row => row.code === drawer?.code);
  const large = mode === "large";
  const interactive = !large && (view === "data" || view === "search");

  function show(next: View) {
    setView(next);
    setSearch(next === "search" ? "未收录的客户" : "");
    setSegment("全部客户");
    setOnlyStarred(false);
    setFilters([]);
    setSorts(next === "data" ? initialSort : []);
    setSelection([]);
    setDrawer(undefined);
  }

  function update(keys: string[], patch: Partial<Customer>) {
    setCustomers(rows => rows.map(row => keys.includes(row.code) ? { ...row, ...patch } : row));
    setSelection([]);
  }

  const rows = customers.filter(row =>
    (segment === "全部客户" || segment === status(row)) && (!onlyStarred || row.starred));
  const tabs = ["全部客户", ...statuses].map(key => ({
    key, label: key, count: customers.filter(row => key === "全部客户" || status(row) === key).length,
  }));

  const columns: OmniTableColumn<Customer>[] = [
    {
      id: "name", title: "客户名称", dataIndex: "name", fixed: "left", locked: true, hideable: false,
      minWidth: 244, maxWidth: 284, sortable: true, filter: { type: "text" },
      render: (_, row) => large ? row.name : (
        <div className="customer-cell">
          <button type="button" className="oui-act-btn" title={row.name}
            onClick={() => setDrawer({ code: row.code, edit: false })}>
            <span className="customer-ellipsis">{row.name}</span>
          </button>
          <button type="button" className="oui-act-btn" aria-pressed={row.starred}
            aria-label={`关注${row.name}`} title={row.starred ? "取消关注" : "关注客户"}
            onClick={() => update([row.code], { starred: !row.starred })}>
            {row.starred ? <IconStar style={{ color: "var(--semi-color-warning)" }} /> : <IconStarStroked />}
          </button>
        </div>
      ),
    },
    {
      id: "code", title: "客户编码", dataIndex: "code", minWidth: 196, sortable: true, filter: { type: "text" },
      render: (_, row) => (
        <div className="customer-cell">
          <span className="customer-ellipsis" title={row.code}>{row.code}</span>
          <button type="button" className="oui-act-btn" aria-label={`复制编码 ${row.code}`}
            title="复制客户编码" onClick={() => copyCode(row)}><IconCopy /></button>
        </div>
      ),
    },
    {
      id: "grade", title: "客户等级", dataIndex: "grade", sortable: true, isTagCell: true,
      filter: { type: "enum", options: grades }, measureText: row => row.grade + " 级",
      render: (_, row) => <OmniStatusTag tone={gradeTones[row.grade]}>{row.grade + " 级"}</OmniStatusTag>,
    },
    {
      id: "status", title: "资源状态", getValue: status, isTagCell: true, minWidth: 104,
      filter: { type: "enum", options: statuses.map(value => ({ value, label: value })) },
      render: (_, row) => <OmniStatusTag dot tone={statusTones[status(row)]}>{status(row)}</OmniStatusTag>,
    },
    {
      id: "warning", title: "回收预警", getValue: warning, isTagCell: true, minWidth: 134,
      render: (_, row) => (
        <OmniStatusTag tone={row.protected ? "blue" : status(row) === "回收预警" ? "red" : statusTones[status(row)]}>
          {warning(row)}
        </OmniStatusTag>
      ),
    },
    {
      id: "owner", title: "负责人", dataIndex: "owner", minWidth: 100,
      filter: { type: "org-member", departments, orgSelectionMode: "multi-user" },
      render: (_, row) => (
        <div className="customer-cell">
          <span className={`oui-avatar tone-${owners.find(owner => owner.name === row.owner)?.avatarTone}`}
            aria-hidden="true">{row.owner[0]}</span>
          <span className="customer-ellipsis" title={row.owner}>{row.owner}</span>
        </div>
      ),
    },
    {
      id: "protected", title: "回收保护", dataIndex: "protected", align: "center",
      measureText: row => row.protected ? "开启" : "关闭",
      render: (_, row) => (
        <Switch size="small" checked={row.protected} disabled={large} aria-label={row.name + "回收保护"}
          onChange={checked => update([row.code], { protected: checked })} />
      ),
    },
    {
      id: "amount", title: "累计成交额", dataIndex: "amount", sortable: true, align: "right",
      filter: { type: "number" }, measureText: row => currency.format(row.amount), minWidth: 140,
      render: (_, row) => <strong>{currency.format(row.amount)}</strong>,
    },
    {
      id: "orders", title: "有效订单", dataIndex: "orders", sortable: true, align: "right",
      filter: { type: "number" }, measureText: row => row.orders + " 单", render: (_, row) => row.orders + " 单",
    },
    {
      id: "industry", title: "所属行业", dataIndex: "industry", minWidth: 112,
      filter: { type: "enum", options: industries }, render: (_, row) => <span title={row.industry}>{row.industry}</span>,
    },
    {
      id: "lastFollow", title: "最近跟进时间", dataIndex: "lastFollow", minWidth: 148, sortable: true,
      render: (_, row) => <time title={row.lastFollow} style={{ fontVariantNumeric: "tabular-nums" }}>{row.lastFollow}</time>,
    },
  ];

  return (
    <DemoFrame page="table" controls={<>
      <Choice label="行密度" value={density} onChange={setDensity}
        options={[["compact", "紧凑 32px"], ["normal", "标准 36px"], ["loose", "宽松 42px"]]} />
      <Choice label="数据规模" value={mode} onChange={next => { setMode(next); show("data"); }}
        options={[["sample", "12 条实操"], ["large", "10 万+ 模拟分页"]]} />
      {large ? <span>只读模拟 · 按页生成 128,460 条虚构数据，可输入页码跳转。</span> : (
        <Choice label="五态演示" value={view} onChange={show} options={[
          ["data", "有数据"], ["search", "无结果"], ["empty", "空列表"], ["loading", "骨架屏"], ["error", "失败重试"],
        ]} />
      )}
    </>}>
      <div className="demo-panel customer-list-stage" ref={stage}>
        <OmniDataTable<Customer>
          key={mode}
          listKey="demo.customers"
          rowKey="code"
          style={{ minHeight: interactive ? 488 : 380 }}
          density={density}
          getPopupContainer={getPopupContainer}
          columns={interactive ? columns : columns.map(({ sortable, filter, ...col }) => col)}
          dataSource={large ? mockPage(pagination.page, pagination.pageSize) : interactive ? rows : []}
          segmentTabs={interactive ? tabs : undefined}
          segmentExtra="试试表头筛选 · 客户等级、所属行业、负责人、累计成交额"
          activeSegmentKey={segment}
          onSegmentChange={key => { setSegment(key); setSelection([]); }}
          searchable={interactive}
          searchPlaceholder="搜索客户名称 / 编码 / 负责人"
          searchValue={interactive ? search : ""}
          onSearchChange={keyword => { setSearch(keyword); setView("data"); setSelection([]); }}
          sorts={interactive ? sorts : []}
          onSortsChange={setSorts}
          filters={filters}
          onFiltersChange={next => { setFilters(next); setSelection([]); }}
          specificFilters={interactive && (
            <button type="button" className={`oui-btn-tool${onlyStarred ? " is-filter-active" : ""}`}
              aria-pressed={onlyStarred} onClick={() => { setOnlyStarred(!onlyStarred); setSelection([]); }}>
              {onlyStarred ? <IconStar /> : <IconStarStroked />}只看关注
              <span className="oui-btn-badge">{customers.filter(row => row.starred).length}</span>
            </button>
          )}
          advancedFilterEnabled={interactive}
          actions={interactive && (
            <a className="oui-btn-tool is-primary" download="示例客户.json"
              href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(customers, null, 2))}`}>
              <IconDownload />导出全部样例
            </a>
          )}
          onRefresh={large ? undefined : () => {
            setCustomers(samples);
            show("data");
            Toast.success({ content: "已重新载入 12 条初始样例", duration: 2 });
          }}
          selectable={interactive}
          selectedRowKeys={selection}
          onSelectionChange={setSelection}
          batchActions={[
            { key: "star", label: "批量关注", onClick: keys => update(keys, { starred: true }) },
            { key: "unstar", label: "取消关注", onClick: keys => update(keys, { starred: false }) },
            { key: "protect", label: "开启回收保护", onClick: keys => update(keys, { protected: true }) },
            { key: "unprotect", label: "关闭回收保护", onClick: keys => update(keys, { protected: false }) },
          ]}
          rowActions={interactive ? [
            { key: "edit", label: "编辑", onClick: row => setDrawer({ code: row.code, edit: true }) },
            { key: "copy", label: "复制客户编码", onClick: copyCode },
            { key: "protect", label: "开启回收保护", hidden: row => row.protected,
              onClick: row => update([row.code], { protected: true }) },
            { key: "unprotect", label: "关闭回收保护", hidden: row => !row.protected,
              onClick: row => update([row.code], { protected: false }) },
          ] : undefined}
          defaultPageSize={8}
          pageSizeOptions={pageSizes}
          serverPagination={large ? {
            total, ...pagination, onChange: (page, pageSize) => setPagination({ page, pageSize }),
          } : undefined}
          loading={view === "loading"}
          error={view === "error" ? "模拟请求失败，未能载入客户列表" : null}
          onRetry={() => show("data")}
          renderStateArtwork={variant => {
            const Icon = { empty: IconInbox, search: IconSearch, error: IconAlertCircle }[variant];
            return <Icon aria-hidden="true" style={{ color: "var(--oui-brand)", fontSize: 32 }} />;
          }}
          emptyAction={<button type="button" className="oui-btn-tool" onClick={() => show("data")}>返回全部客户</button>}
          footerHint={large ? "模拟服务端分页，仅生成当前页。试试输入末页页码。" : "仅修改本页虚构数据，刷新列表会还原样例。"}
        />
        {current && drawer && (
          <OmniDrawerForm open title={drawer.edit ? "编辑客户" : "客户详情"} subtitleBadge={current.code}
            description={drawer.edit ? "修改等级或负责人后立即更新本页样例。" : "本页展示虚构客户的交易与跟进记录。"}
            maskClosable={!drawer.edit} onClose={() => setDrawer(undefined)} hideFooter>
            <OmniDrawerSection title="客户资料" columns={1}>
              <OmniInput label="客户名称" value={current.name} readOnly />
              <OmniInput label="所属行业" value={current.industry} readOnly />
              <OmniSelect label="客户等级" options={grades} value={current.grade} readOnly={!drawer.edit}
                clearable={false} getPopupContainer={getPopupContainer}
                onChange={grade => { if (grade) update([current.code], { grade }); }} />
              <OmniSelect label="负责人" options={ownerOptions} value={current.owner} readOnly={!drawer.edit}
                clearable={false} getPopupContainer={getPopupContainer}
                onChange={owner => { if (owner) update([current.code], { owner }); }} />
            </OmniDrawerSection>
            <OmniDrawerSection title="交易与跟进">
              <OmniInput label="成交额" value={currency.format(current.amount)} readOnly />
              <OmniInput label="有效订单" value={current.orders + " 单"} readOnly />
              <OmniInput label="最近跟进" value={current.lastFollow} readOnly />
              <OmniInput label="回收预警" value={warning(current)} readOnly />
            </OmniDrawerSection>
          </OmniDrawerForm>
        )}
      </div>
    </DemoFrame>
  );
}

mountDemo(<App />);
