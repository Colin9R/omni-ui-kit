import { useMemo, useRef, useState } from "react";
import { IconAlertTriangle, IconChevronRight } from "@douyinfe/semi-icons";
import { Toast } from "@douyinfe/semi-ui";
import {
  OmniDatePicker,
  OmniDetailActionStrip,
  OmniDetailCheckGrid,
  OmniDetailErrorBanner,
  OmniDetailFactsGrid,
  OmniDetailKpiHoverSlot,
  OmniDetailKpiStrip,
  OmniDetailMediaStrip,
  OmniDetailMiniTable,
  OmniDetailOverview,
  OmniDetailPage,
  OmniDetailSection,
  OmniDetailSplitCanvas,
  OmniDetailSubTabs,
  OmniDrawerForm,
  OmniDrawerSection,
  OmniFormErrorBanner,
  OmniInput,
  OmniInputNumber,
  OmniOrgMemberPicker,
  OmniSelect,
  OmniStatusTag,
  OmniSwitchField,
  OmniTextArea,
  type OmniDetailCheckItem,
  type OmniDetailErrorItem,
  type OmniDetailFactGroup,
  type OmniDetailMediaItem,
  type OmniDetailMiniColumn,
  type OmniDetailTabItem,
  type OmniOrgSelectionValue,
  type OmniStatusTone,
} from "../kit/components";
import { departments } from "./fixtures";
import { Choice, DemoFrame, mountDemo } from "./shared";
import "./detail.css";

type GradeKey = "S" | "A" | "B" | "C";

interface CustomerState {
  code: string;
  name: string;
  grade: GradeKey;
  industry: string;
  regionTag: string;
  nature: string;
  phase: string;
  source: string;
  creditCode: string;
  legalRep: string;
  address: string;
  ownerId: string;
  ownerName: string;
  ownerDept: string;
  protected: boolean;
  settlement: string;
  billingNote: string;
  mainContact: string;
  mainContactPhone: string;
}

interface OpportunityRow extends Record<string, unknown> {
  code: string;
  name: string;
  stage: string;
  stageTone: OmniStatusTone;
  amount: number;
  expectedDate: string;
  owner: string;
}

interface ContractRow extends Record<string, unknown> {
  code: string;
  title: string;
  signedDate: string;
  amount: number;
  status: string;
  statusTone: OmniStatusTone;
}

interface OrderRow extends Record<string, unknown> {
  code: string;
  subject: string;
  deliveryDate: string;
  amount: number;
  status: string;
  statusTone: OmniStatusTone;
}

interface FieldVisitRow extends Record<string, unknown> {
  code: string;
  date: string;
  visitor: string;
  engineer: string;
  topic: string;
  status: string;
  statusTone: OmniStatusTone;
}

interface ReceptionRow extends Record<string, unknown> {
  code: string;
  date: string;
  guests: string;
  host: string;
  agenda: string;
  result: string;
}

interface ContactRecordRow extends Record<string, unknown> {
  id: string;
  time: string;
  method: string;
  methodTone: OmniStatusTone;
  contactName: string;
  recorder: string;
  summary: string;
  nextDate: string;
}

interface AuditLogRow extends Record<string, unknown> {
  id: string;
  time: string;
  operator: string;
  module: string;
  action: string;
  actionTone: OmniStatusTone;
  detail: string;
}

const GRADE_TONES: Record<GradeKey, OmniStatusTone> = {
  S: "indigo",
  A: "blue",
  B: "green",
  C: "grey",
};

const METHOD_TONES: Record<string, OmniStatusTone> = {
  现场拜访: "blue",
  电话沟通: "green",
  在线会议: "indigo",
  样品回访: "amber",
};

const ALL_MEMBERS = departments.flatMap((dept) =>
  (dept.members ?? []).map((member) => ({
    ...member,
    deptName: dept.name,
  })),
);

const INITIAL_CUSTOMER: CustomerState = {
  code: "KH-20261218-0001",
  name: "华东精密装备制造有限公司",
  grade: "S",
  industry: "工业自动化",
  regionTag: "华东大区",
  nature: "民营企业",
  phase: "扩张期",
  source: "行业展会",
  creditCode: "91000000DEMO000011",
  legalRep: "张建华",
  address: "江苏省苏州市工业园区兴浦路 188 号",
  ownerId: "u1",
  ownerName: "王明辉",
  ownerDept: "华南销售部",
  protected: true,
  settlement: "月结 60 天",
  billingNote: "开具 13% 增值税专用发票，二期交付须附批次检验报告与温升测试记录。",
  mainContact: "赵志刚",
  mainContactPhone: "13800000002",
};

const INITIAL_OPPORTUNITIES: OpportunityRow[] = [
  {
    code: "SJ-20261202-0014",
    name: "二期产线高压连接器配套项目",
    stage: "商务报价谈判",
    stageTone: "blue",
    amount: 168.0,
    expectedDate: "2027-01-15",
    owner: "王明辉",
  },
  {
    code: "SJ-20261119-0008",
    name: "储能机柜重载接插件年度框架",
    stage: "打样测试中",
    stageTone: "amber",
    amount: 96.0,
    expectedDate: "2027-02-10",
    owner: "王明辉",
  },
  {
    code: "SJ-20261211-0021",
    name: "伺服驱控线束国产替代包",
    stage: "需求澄清",
    stageTone: "indigo",
    amount: 54.0,
    expectedDate: "2027-03-05",
    owner: "李思远",
  },
];

const INITIAL_CONTRACTS: ContractRow[] = [
  {
    code: "HT-20260312-0006",
    title: "2026 年度精密连接器框架采购协议",
    signedDate: "2026-03-12",
    amount: 240.0,
    status: "履约中",
    statusTone: "green",
  },
  {
    code: "HT-20260718-0011",
    title: "一期产线防松动接插件补充合同",
    signedDate: "2026-07-18",
    amount: 118.0,
    status: "履约中",
    statusTone: "green",
  },
  {
    code: "HT-20261029-0019",
    title: "特种耐温线束组件定制合同",
    signedDate: "2026-10-29",
    amount: 70.0,
    status: "履约中",
    statusTone: "blue",
  },
];

const INITIAL_ORDERS: OrderRow[] = [
  {
    code: "DD-20261216-0042",
    subject: "16 芯高压连接器（批次 B2612）",
    deliveryDate: "2026-12-28",
    amount: 52.4,
    status: "排产中",
    statusTone: "blue",
  },
  {
    code: "DD-20261212-0035",
    subject: "重载矩形接插件套件 1,200 套",
    deliveryDate: "2026-12-25",
    amount: 46.0,
    status: "已质检待发",
    statusTone: "green",
  },
  {
    code: "DD-20261206-0019",
    subject: "伺服编码器屏蔽线束 800 根",
    deliveryDate: "2027-01-04",
    amount: 34.0,
    status: "备料中",
    statusTone: "amber",
  },
  {
    code: "DD-20261202-0012",
    subject: "IP67 防水密封端盖增补单",
    deliveryDate: "2026-12-24",
    amount: 28.0,
    status: "运输中",
    statusTone: "green",
  },
  {
    code: "DD-20261128-0009",
    subject: "测试治具专用插针耗材包",
    deliveryDate: "2027-01-08",
    amount: 24.0,
    status: "排产中",
    statusTone: "blue",
  },
];

const FIELD_VISITS: FieldVisitRow[] = [
  {
    code: "BF-20261218-0005",
    date: "2026-12-18",
    visitor: "王明辉",
    engineer: "张启铭",
    topic: "二期高压连接器温升实测评审与交期对齐",
    status: "已完成",
    statusTone: "green",
  },
  {
    code: "BF-20261129-0012",
    date: "2026-11-29",
    visitor: "王明辉",
    engineer: "赵启航",
    topic: "储能机柜端接插件插拔力现场复测",
    status: "已完成",
    statusTone: "green",
  },
  {
    code: "BF-20261015-0003",
    date: "2026-10-15",
    visitor: "李思远",
    engineer: "张启铭",
    topic: "季度质量回顾与新机型 BOM 导入交流",
    status: "已完成",
    statusTone: "green",
  },
];

const RECEPTIONS: ReceptionRow[] = [
  {
    code: "LF-20261114-0002",
    date: "2026-11-14",
    guests: "赵志刚（采购总监）、陈立群（研发经理）",
    host: "王明辉、张启铭",
    agenda: "自动化冲压与盐雾实验室审厂考察",
    result: "通过二期合格供应商复审，获准进入核心配套名录",
  },
  {
    code: "LF-20260621-0001",
    date: "2026-06-21",
    guests: "周敏（品质主管）",
    host: "李思远、赵启航",
    agenda: "首批连接器出厂抽检标准对标",
    result: "确认 AQL 抽检方案与随货检验单模板",
  },
];

const INITIAL_CONTACTS_LOG: ContactRecordRow[] = [
  {
    id: "c-3",
    time: "2026-12-20 15:30",
    method: "现场拜访",
    methodTone: "blue",
    contactName: "赵志刚 · 采购总监",
    recorder: "王明辉",
    summary: "完成温升测试报告评审，客户确认下周锁定二期首批交付排产与阶梯价格。",
    nextDate: "2026-12-26",
  },
  {
    id: "c-2",
    time: "2026-12-14 10:15",
    method: "电话沟通",
    methodTone: "green",
    contactName: "陈立群 · 研发经理",
    recorder: "张启铭",
    summary: "确认 16 芯接口端防误插键位变更图纸，已回传最新 3D 模型与公差说明。",
    nextDate: "2026-12-18",
  },
  {
    id: "c-1",
    time: "2026-12-05 16:40",
    method: "样品回访",
    methodTone: "amber",
    contactName: "周敏 · 品质主管",
    recorder: "王明辉",
    summary: "回访盐雾 72 小时测试结果，镀层表现稳定无氧化点，客户对样品一致性满意。",
    nextDate: "2026-12-14",
  },
];

const INITIAL_APPROVALS = [
  {
    code: "SP-20261215-0008",
    title: "S 级客户年度保级复评",
    applicant: "王明辉",
    time: "2026-12-15 14:20",
    status: "审批中",
    tone: "amber" as OmniStatusTone,
    node: "当前节点：大区销售总监复核",
  },
  {
    code: "SP-20261010-0003",
    title: "授信额度调增至 300 万元",
    applicant: "王明辉",
    time: "2026-10-10 09:45",
    status: "已通过",
    tone: "green" as OmniStatusTone,
    node: "财务风控终审通过 · 生效期 1 年",
  },
];

const INITIAL_LOGS: AuditLogRow[] = [
  {
    id: "log-4",
    time: "2026-12-20 15:36",
    operator: "王明辉",
    module: "联络跟进",
    action: "新增联络",
    actionTone: "blue",
    detail: "登记现场拜访记录（沟通对象：赵志刚），下次跟进计划更新为 2026-12-26。",
  },
  {
    id: "log-3",
    time: "2026-12-15 14:20",
    operator: "王明辉",
    module: "客户等级",
    action: "发起评审",
    actionTone: "amber",
    detail: "提交 S 级客户年度保级复评申请（审批单号：SP-20261215-0008）。",
  },
  {
    id: "log-2",
    time: "2026-11-18 11:05",
    operator: "王明辉",
    module: "年度目标",
    action: "调整目标",
    actionTone: "indigo",
    detail: "2026 年度销售目标由「780.0 万元」调整为「850.0 万元」，备注：纳入二期产线配套增量。",
  },
  {
    id: "log-1",
    time: "2026-10-10 10:12",
    operator: "系统风控",
    module: "授信账期",
    action: "额度生效",
    actionTone: "green",
    detail: "授信总额由「200.00 万元」生效为「300.00 万元」，结算方式保持「月结 60 天」。",
  },
];

const MOCK_AGGREGATED_ERRORS: OmniDetailErrorItem[] = [
  {
    label: "授信与应收健康",
    message: "财务应收网关响应超时，暂展示上次缓存快照",
  },
  {
    label: "年度销售目标汇总",
    message: "经营分析服务短暂不可用，达成率待刷新",
  },
  {
    label: "近半年售后满意度",
    message: "售后工单聚合接口返回 503，悬浮诊断指标待同步",
  },
];

const SATISFACTION_DIMS = [
  { name: "交付准时率", score: 4.9 },
  { name: "产品一致性", score: 4.8 },
  { name: "技术响应速度", score: 4.6 },
  { name: "商务配合度", score: 4.5 },
];

const COMPLETED_SALES = 612.4;

const options = (...labels: string[]) =>
  labels.map((label) => ({ label, value: label }));

function formatNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function formatAmount(amount: number): string {
  return `${amount.toFixed(1)} 万元`;
}

type WorkbenchStageKey = "plan" | "trials" | "gates" | "media";

interface WorkbenchTaskRow extends Record<string, unknown> {
  code: string;
  title: string;
  owner: string;
  reviewer: string;
  dueDate: string;
  status: string;
  statusTone: OmniStatusTone;
}

const WORKBENCH_TASKS: WorkbenchTaskRow[] = [
  {
    code: "WP-01",
    title: "16 芯高压连接器端子模具 3D 评审",
    owner: "张启铭",
    reviewer: "赵启航",
    dueDate: "2026-12-26",
    status: "已验收",
    statusTone: "green",
  },
  {
    code: "WP-02",
    title: "IP67 防水密封圈耐温老化首轮验证",
    owner: "赵启航",
    reviewer: "张启铭",
    dueDate: "2027-01-05",
    status: "进行中",
    statusTone: "blue",
  },
  {
    code: "WP-03",
    title: "首件打样治具与包胶产线排期确认",
    owner: "李思远",
    reviewer: "王明辉",
    dueDate: "2027-01-12",
    status: "待提交",
    statusTone: "amber",
  },
];

const WORKBENCH_TRIAL_ROWS: WorkbenchTaskRow[] = [
  {
    code: "V2.1-B01",
    title: "16 芯高压连接器（图纸 V2.1 · 首样内检）",
    owner: "周敏",
    reviewer: "王明辉",
    dueDate: "2026-12-24",
    status: "内检通过",
    statusTone: "green",
  },
  {
    code: "V2.1-B02",
    title: "重载矩形接插件套件（图纸 V1.4 · 客户寄样承认）",
    owner: "王明辉",
    reviewer: "赵志刚",
    dueDate: "2027-01-08",
    status: "待核验承认",
    statusTone: "blue",
  },
];

const WORKBENCH_GATE_ITEMS: OmniDetailCheckItem[] = [
  {
    key: "annual",
    label: "预计项目年销售额",
    rule: "准入基准 ≥ 20.0 万元",
    value: "168.0 万元",
    tone: "pass",
    badge: <OmniStatusTag tone="green">达标</OmniStatusTag>,
  },
  {
    key: "margin",
    label: "预估综合毛利率",
    rule: "准入基准 ≥ 25.0%",
    value: "31.5%",
    tone: "pass",
    badge: <OmniStatusTag tone="green">达标</OmniStatusTag>,
  },
  {
    key: "payment",
    label: "结算账期要求",
    rule: "常规基准 ≤ 60 天",
    value: "月结 60 天",
    tone: "pass",
    badge: <OmniStatusTag tone="green">达标</OmniStatusTag>,
  },
  {
    key: "credit",
    label: "信用与履约核验",
    rule: "无逾期坏账或法律纠纷",
    value: "正常履约",
    tone: "pass",
    badge: <OmniStatusTag tone="green">通过</OmniStatusTag>,
  },
];

const WORKBENCH_SCORE_ITEMS: OmniDetailCheckItem[] = [
  { key: "profit", label: "盈利水平", value: "18 / 20" },
  { key: "creditScore", label: "付款信誉", value: "15 / 15" },
  { key: "mold", label: "模具条款", value: "12 / 15" },
  { key: "reuse", label: "标准件复用", value: "5 / 5" },
  { key: "capacity", label: "技术与产能", value: "5 / 5" },
  {
    key: "scale",
    label: "项目规模分",
    rule: "评审时核定",
    value: "12 / 14",
    tone: "pending",
  },
];

const WORKBENCH_MEDIA_ITEMS: OmniDetailMediaItem[] = [
  {
    key: "dwg-1",
    title: "16芯高压连接器总成图",
    badge: <OmniStatusTag tone="blue">V2.1</OmniStatusTag>,
    meta: "关联产品 1 · PDF 图纸 · 2.4 MB",
  },
  {
    key: "img-1",
    title: "端子包胶结构首样实拍",
    src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'><rect width='320' height='180' fill='%23eef4fb'/><rect x='46' y='48' width='228' height='84' rx='6' fill='%23ffffff' stroke='%230F5EA8' stroke-width='2'/><circle cx='96' cy='90' r='16' fill='%23dbeafe' stroke='%230F5EA8' stroke-width='2'/><circle cx='160' cy='90' r='16' fill='%23dbeafe' stroke='%230F5EA8' stroke-width='2'/><circle cx='224' cy='90' r='16' fill='%23dbeafe' stroke='%230F5EA8' stroke-width='2'/></svg>",
    badge: <OmniStatusTag tone="green">首样</OmniStatusTag>,
    meta: "关联产品 1 · 产品图片 · 680 KB",
  },
  {
    key: "dwg-2",
    title: "IP67 密封端盖公差检测表",
    badge: <OmniStatusTag tone="grey">V1.4</OmniStatusTag>,
    meta: "关联产品 2 · 检测报告 · 1.1 MB",
  },
];

function ProjectWorkbenchDemo({
  stageKey,
  onStageChange,
  onOpenContactDrawer,
}: {
  stageKey: WorkbenchStageKey;
  onStageChange: (next: WorkbenchStageKey) => void;
  onOpenContactDrawer: () => void;
}) {
  const teamGroups: OmniDetailFactGroup[] = [
    {
      key: "team",
      title: "五岗协同分工",
      items: [
        { key: "pm", label: "项目负责人", value: "张启铭" },
        { key: "eng", label: "工程负责人", value: "赵启航" },
        { key: "qa", label: "质量负责人", value: "周敏" },
        { key: "prod", label: "生产接口人", value: "李思远" },
        { key: "sales", label: "业务负责人", value: "王明辉" },
        { key: "delivery", label: "计划交付基线", value: "2027-01-20", emphasized: true, mono: true },
      ],
    },
  ];

  const taskColumns: OmniDetailMiniColumn<WorkbenchTaskRow>[] = [
    { key: "code", title: "编号", dataIndex: "code", width: 92 },
    { key: "title", title: "事项名称", dataIndex: "title" },
    { key: "owner", title: "责任人", dataIndex: "owner", width: 88 },
    { key: "reviewer", title: "验收人", dataIndex: "reviewer", width: 88 },
    { key: "dueDate", title: "计划完成", dataIndex: "dueDate", width: 108 },
    {
      key: "status",
      title: "状态",
      width: 96,
      render: (_, row) => (
        <OmniStatusTag tone={row.statusTone}>{row.status}</OmniStatusTag>
      ),
    },
  ];

  return (
    <OmniDetailOverview ariaLabel="多阶段项目办理工作台">
      <OmniDetailKpiStrip
        ariaLabel="项目阶段核心摘要"
        items={[
          {
            key: "stage",
            primary: true,
            label: "当前执行阶段",
            value: "样品验证",
            sub: "管理状态：立项 · 无逾期阻塞",
          },
          {
            key: "total",
            label: "项目总金额（3 年）",
            value: "504.0",
            unit: "万元",
            sub: "年预计 168.0 万元 × 3 年生命周期",
          },
          {
            key: "packages",
            label: "工作包验收进度",
            value: "1 / 3",
            unit: "项",
            sub: "进行中 1 项 · 待提交 1 项",
          },
          {
            key: "score",
            label: "准入综合评分",
            value: "82.0",
            unit: "分",
            sub: "V1 当前生效快照 · 5 道门槛全过",
          },
        ]}
      />
      <OmniDetailActionStrip
        title="当前办理"
        slots={[
          {
            key: "next",
            label: "下一步待办",
            content: "核验客户寄样签收与首样承认书（V2.1-B02）",
          },
          {
            key: "risk",
            label: "执行风险监控",
            content: "正常推进 · 下次半年经营复审 2027-06-30",
          },
        ]}
        action={
          <button
            type="button"
            className="oui-detail-link-btn"
            onClick={onOpenContactDrawer}
          >
            登记推进联络
          </button>
        }
      />
      <OmniDetailSubTabs
        bleed
        ariaLabel="项目办理子阶段"
        activeKey={stageKey}
        onChange={(next) => onStageChange(next as WorkbenchStageKey)}
        items={[
          { key: "plan", label: "计划与任务", count: WORKBENCH_TASKS.length },
          { key: "trials", label: "样品与试产", count: WORKBENCH_TRIAL_ROWS.length },
          { key: "gates", label: "准入与评分矩阵", count: WORKBENCH_GATE_ITEMS.length },
          { key: "media", label: "图纸与产品图集", count: WORKBENCH_MEDIA_ITEMS.length },
        ]}
        extra={
          <span className="detail-subpane-note">
            工作台页签默认释放 100% 全宽（自动隐藏右侧栏），直属二级导航带零套娃对齐
          </span>
        }
      />

      {stageKey === "plan" && (
        <OmniDetailSplitCanvas
          leftAriaLabel="工作包推进清单"
          rightAriaLabel="项目团队与计划基线"
          left={
            <OmniDetailSection
              title="分派工作包与节点验收"
              badge={<span className="oui-detail-count-pill">{WORKBENCH_TASKS.length} 项</span>}
            >
              <OmniDetailMiniTable
                ariaLabel="项目工作包清单"
                columns={taskColumns}
                dataSource={WORKBENCH_TASKS}
                rowKey="code"
                onRowClick={(row) =>
                  Toast.info({
                    content: `查看工作包：${row.code} · ${row.title}`,
                    duration: 2,
                  })
                }
              />
            </OmniDetailSection>
          }
          right={
            <OmniDetailSection title="项目团队与计划基线" tone="slate">
              <OmniDetailFactsGrid columns={2} groups={teamGroups} />
            </OmniDetailSection>
          }
        />
      )}

      {stageKey === "trials" && (
        <OmniDetailSection
          title="按产品与图纸版本批次推进（内检 → 寄样承认 → 试产评审）"
          tone="green"
        >
          <OmniDetailMiniTable
            ariaLabel="样品与试产批次表"
            columns={taskColumns}
            dataSource={WORKBENCH_TRIAL_ROWS}
            rowKey="code"
          />
        </OmniDetailSection>
      )}

      {stageKey === "gates" && (
        <OmniDetailSplitCanvas
          leftAriaLabel="准入门槛判定"
          rightAriaLabel="多维加权评分"
          left={
            <OmniDetailSection title="准入门槛核验矩阵" tone="brand">
              <OmniDetailCheckGrid
                ariaLabel="准入门槛核验"
                columns={2}
                header={
                  <>
                    <span>规则版本 NS-V2 · 冻结快照 V1</span>
                    <strong>5 道门槛核验通过</strong>
                  </>
                }
                items={WORKBENCH_GATE_ITEMS}
                footer="全部硬性门槛达标，未触发例外特批与信用否决。"
              />
            </OmniDetailSection>
          }
          right={
            <OmniDetailSection title="多维评分明细" tone="slate">
              <OmniDetailCheckGrid
                ariaLabel="多维评分明细"
                columns={2}
                header={
                  <>
                    <span>综合得分</span>
                    <strong>82.0 / 100 分</strong>
                  </>
                }
                items={WORKBENCH_SCORE_ITEMS}
              />
            </OmniDetailSection>
          }
        />
      )}

      {stageKey === "media" && (
        <OmniDetailSection title="关联产品图纸与样品图集" tone="slate">
          <OmniDetailMediaStrip
            ariaLabel="产品图纸与样品图片"
            items={WORKBENCH_MEDIA_ITEMS}
            onPreview={(item) =>
              Toast.info({
                content: `预览附件：${String(item.title)}`,
                duration: 2,
              })
            }
          />
        </OmniDetailSection>
      )}
    </OmniDetailOverview>
  );
}

function App() {
  const stage = useRef<HTMLDivElement>(null);
  const getPopupContainer = () => stage.current ?? document.body;

  // 顶栏演示控制开关
  const [viewMode, setViewMode] = useState<"normal" | "error">("normal");
  const [retrying, setRetrying] = useState(false);
  const [viewportMode, setViewportMode] = useState<"wide" | "narrow">("wide");

  // 详情页页签与定位状态
  const [activeTab, setActiveTab] = useState("overview");
  const [interactionSubTab, setInteractionSubTab] = useState("field");
  const [dealsSubTab, setDealsSubTab] = useState("opportunity");
  const [workbenchStage, setWorkbenchStage] =
    useState<WorkbenchStageKey>("plan");
  const [highlightedRecord, setHighlightedRecord] = useState<string | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);

  // 客户核心动态状态
  const [customer, setCustomer] = useState<CustomerState>(INITIAL_CUSTOMER);
  const [annualTarget, setAnnualTarget] = useState<number>(850);
  const [q4SprintTarget, setQ4SprintTarget] = useState<number>(240);
  const [targetRemark, setTargetRemark] = useState(
    "含二期高压连接器配套增量与年度框架保底采购额。",
  );
  const [nextPlanText, setNextPlanText] = useState(
    "2026-12-26 · 确认二期连接器阶梯报价与首批交期排产",
  );
  const [contactRecords, setContactRecords] =
    useState<ContactRecordRow[]>(INITIAL_CONTACTS_LOG);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>(INITIAL_LOGS);

  // 抽屉开关：年度目标 / 登记联络 / 编辑客户 / 客户移交
  const [targetDrawerOpen, setTargetDrawerOpen] = useState(false);
  const [targetForm, setTargetForm] = useState({
    fiscalYear: "2026 财年",
    amount: 850 as number | string,
    q4Sprint: 240 as number | string,
    remark: "含二期高压连接器配套增量与年度框架保底采购额。",
  });
  const [negativeAttemptCount, setNegativeAttemptCount] = useState(0);
  const [targetCheck, setTargetCheck] = useState(false);

  const [contactDrawerOpen, setContactDrawerOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    method: "电话沟通",
    date: "2026-12-22",
    contactName: "赵志刚 · 采购总监",
    opportunity: INITIAL_OPPORTUNITIES[0].code,
    summary: "",
    nextDate: "2026-12-28",
    nextPlan: "",
  });
  const [contactCheck, setContactCheck] = useState(false);

  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    grade: INITIAL_CUSTOMER.grade,
    industry: INITIAL_CUSTOMER.industry,
    settlement: INITIAL_CUSTOMER.settlement,
    protected: INITIAL_CUSTOMER.protected,
    billingNote: INITIAL_CUSTOMER.billingNote,
  });

  const [transferDrawerOpen, setTransferDrawerOpen] = useState(false);
  const [transferSelection, setTransferSelection] =
    useState<OmniOrgSelectionValue>({
      departmentIds: [],
      memberIds: [INITIAL_CUSTOMER.ownerId],
    });
  const [transferReason, setTransferReason] = useState("");
  const [transferCheck, setTransferCheck] = useState(false);

  // 派生经营指标
  const achievementRate =
    annualTarget > 0 ? Math.min(999, (COMPLETED_SALES / annualTarget) * 100) : 0;
  const remainingGap = Math.max(0, annualTarget - COMPLETED_SALES);
  const latestContact = contactRecords[0];

  const appendLog = (
    module: string,
    action: string,
    actionTone: OmniStatusTone,
    detail: string,
  ) => {
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: formatNow(),
        operator: customer.ownerName,
        module,
        action,
        actionTone,
        detail,
      },
      ...prev,
    ]);
  };

  // 聚合异常一键重试
  const handleRetryErrors = () => {
    setRetrying(true);
    window.setTimeout(() => {
      setRetrying(false);
      setViewMode("normal");
      Toast.success({ content: "已重试并恢复全部接口数据", duration: 2 });
    }, 450);
  };

  // 穿透跳转辅助
  const navigateToDeal = (
    subTab: "opportunity" | "contract" | "order",
    focusLabel: string,
  ) => {
    setActiveTab("deals");
    setDealsSubTab(subTab);
    setHighlightedRecord(focusLabel);
    Toast.info({ content: `已定位至：${focusLabel}`, duration: 2 });
  };

  // 打开抽屉动作
  const openTargetDrawer = () => {
    setTargetForm({
      fiscalYear: "2026 财年",
      amount: annualTarget,
      q4Sprint: q4SprintTarget,
      remark: targetRemark,
    });
    setNegativeAttemptCount(0);
    setTargetCheck(false);
    setTargetDrawerOpen(true);
  };

  const openContactDrawer = () => {
    setContactForm({
      method: "电话沟通",
      date: "2026-12-22",
      contactName: "赵志刚 · 采购总监",
      opportunity: INITIAL_OPPORTUNITIES[0].code,
      summary: "",
      nextDate: "2026-12-28",
      nextPlan: "",
    });
    setContactCheck(false);
    setContactDrawerOpen(true);
  };

  const openEditDrawer = () => {
    setEditForm({
      grade: customer.grade,
      industry: customer.industry,
      settlement: customer.settlement,
      protected: customer.protected,
      billingNote: customer.billingNote,
    });
    setEditDrawerOpen(true);
  };

  const openTransferDrawer = () => {
    setTransferSelection({
      departmentIds: [],
      memberIds: [customer.ownerId],
    });
    setTransferReason("");
    setTransferCheck(false);
    setTransferDrawerOpen(true);
  };

  // 年度目标抽屉：实时负号拦阻 + 保存联动
  const handleNegativeAttempt = () => {
    setNegativeAttemptCount((n) => n + 1);
    Toast.warning({
      content: "目标金额不允许为负数，已实时拦阻负号输入",
      duration: 2,
    });
  };

  const targetDirty =
    Number(targetForm.amount) !== annualTarget ||
    Number(targetForm.q4Sprint) !== q4SprintTarget ||
    targetForm.remark !== targetRemark;

  const parsedTargetAmount = Number(targetForm.amount);
  const parsedQ4Sprint = Number(targetForm.q4Sprint);
  const targetErrors = {
    amount:
      targetForm.amount === "" ||
      Number.isNaN(parsedTargetAmount) ||
      parsedTargetAmount <= 0
        ? "请输入大于 0 的年度目标金额"
        : undefined,
    q4Sprint:
      targetForm.q4Sprint !== "" &&
      (Number.isNaN(parsedQ4Sprint) || parsedQ4Sprint < 0)
        ? "季度冲刺目标不能小于 0"
        : undefined,
  };

  const handleSubmitTarget = () => {
    setTargetCheck(true);
    if (targetErrors.amount || targetErrors.q4Sprint) return;
    const prevVal = annualTarget;
    const nextVal = Number(parsedTargetAmount.toFixed(1));
    const nextQ4 = Number((parsedQ4Sprint || 0).toFixed(1));
    setAnnualTarget(nextVal);
    setQ4SprintTarget(nextQ4);
    setTargetRemark(targetForm.remark.trim() || "暂无补充说明");
    setTargetDrawerOpen(false);
    appendLog(
      "年度目标",
      "调整目标",
      "indigo",
      `${targetForm.fiscalYear}销售目标由「${prevVal.toFixed(1)} 万元」更新为「${nextVal.toFixed(1)} 万元」，第四季度冲刺目标设为「${nextQ4.toFixed(1)} 万元」。`,
    );
    Toast.success({
      content: `已更新 ${targetForm.fiscalYear}销售目标为 ${nextVal.toFixed(1)} 万元`,
      duration: 2.5,
    });
  };

  // 登记联络抽屉：保存并实时回写焦点横带、联络表、右侧时间轴与日志
  const contactDirty =
    contactForm.summary.trim().length > 0 ||
    contactForm.nextPlan.trim().length > 0;
  const contactErrors = {
    method: !contactForm.method ? "请选择联络方式" : undefined,
    date: !contactForm.date ? "请选择联络日期" : undefined,
    summary: !contactForm.summary.trim() ? "请填写本次联络纪要" : undefined,
  };

  const handleSubmitContact = () => {
    setContactCheck(true);
    if (contactErrors.method || contactErrors.date || contactErrors.summary) {
      return;
    }
    const cleanSummary = contactForm.summary.trim();
    const newRecord: ContactRecordRow = {
      id: `c-${Date.now()}`,
      time: `${contactForm.date} ${formatNow().slice(11)}`,
      method: contactForm.method,
      methodTone: METHOD_TONES[contactForm.method] ?? "blue",
      contactName: contactForm.contactName,
      recorder: customer.ownerName,
      summary: cleanSummary,
      nextDate: contactForm.nextDate || "待定",
    };
    setContactRecords((prev) => [newRecord, ...prev]);
    if (contactForm.nextPlan.trim() || contactForm.nextDate) {
      const planDesc = contactForm.nextPlan.trim() || "按本次纪要推进下一节点";
      setNextPlanText(
        `${contactForm.nextDate || "待定"} · ${planDesc}`,
      );
    }
    setContactDrawerOpen(false);
    appendLog(
      "联络跟进",
      "新增联络",
      "blue",
      `登记${contactForm.method}（沟通对象：${contactForm.contactName}）：${cleanSummary}`,
    );
    Toast.success({
      content: "联络记录已登记，并实时同步至最近跟进与右侧时间轴",
      duration: 2.5,
    });
  };

  // 编辑客户抽屉
  const editDirty =
    editForm.grade !== customer.grade ||
    editForm.industry !== customer.industry ||
    editForm.settlement !== customer.settlement ||
    editForm.protected !== customer.protected ||
    editForm.billingNote !== customer.billingNote;

  const handleSubmitEdit = () => {
    setCustomer((prev) => ({
      ...prev,
      grade: editForm.grade,
      industry: editForm.industry,
      settlement: editForm.settlement,
      protected: editForm.protected,
      billingNote: editForm.billingNote.trim() || prev.billingNote,
    }));
    setEditDrawerOpen(false);
    appendLog(
      "客户档案",
      "编辑资料",
      "blue",
      `更新客户资料：等级「${editForm.grade} 级」、行业「${editForm.industry}」、结算方式「${editForm.settlement}」、回收保护「${editForm.protected ? "已开启" : "未开启"}」。`,
    );
    Toast.success({ content: "客户档案已更新", duration: 2 });
  };

  // 客户移交抽屉
  const pickedOwnerId = transferSelection.memberIds[0] ?? "";
  const transferDirty =
    pickedOwnerId !== customer.ownerId || transferReason.trim().length > 0;
  const transferErrors = {
    owner: !pickedOwnerId
      ? "请选择接手负责人"
      : pickedOwnerId === customer.ownerId
        ? "新负责人不能与当前负责人相同"
        : undefined,
    reason: !transferReason.trim() ? "请填写客户移交说明" : undefined,
  };

  const handleSubmitTransfer = () => {
    setTransferCheck(true);
    if (transferErrors.owner || transferErrors.reason) return;
    const nextMember = ALL_MEMBERS.find((m) => m.id === pickedOwnerId);
    if (!nextMember) return;
    const prevOwner = customer.ownerName;
    setCustomer((prev) => ({
      ...prev,
      ownerId: nextMember.id,
      ownerName: nextMember.name,
      ownerDept: nextMember.deptName,
    }));
    setTransferDrawerOpen(false);
    appendLog(
      "客户归属",
      "客户移交",
      "amber",
      `负责人由「${prevOwner}」移交至「${nextMember.name}（${nextMember.deptName}）」，原因：${transferReason.trim()}。`,
    );
    Toast.success({
      content: `客户已移交至 ${nextMember.name}`,
      duration: 2.5,
    });
  };

  // 档案矩阵配置
  const creditFacts: OmniDetailFactGroup[] = useMemo(
    () => [
      {
        key: "credit",
        items: [
          {
            key: "limit",
            label: "授信总额",
            value: "300.00 万元",
            emphasized: true,
            mono: true,
          },
          { key: "used", label: "已用额度", value: "80.40 万元", mono: true },
          {
            key: "avail",
            label: "可用余额",
            value: "219.60 万元",
            emphasized: true,
            mono: true,
          },
          { key: "settlement", label: "结算方式", value: customer.settlement },
          { key: "cycle", label: "账期起算", value: "开票次月 1 日" },
          { key: "rating", label: "信用评级", value: "AAA · 优质履约" },
        ],
      },
    ],
    [customer.settlement],
  );

  const mainProfileFacts: OmniDetailFactGroup[] = useMemo(
    () => [
      {
        key: "base",
        title: "基础与工商主档",
        tone: "brand",
        items: [
          { key: "code", label: "客户编码", value: customer.code, mono: true },
          { key: "grade", label: "客户等级", value: `${customer.grade} 级` },
          { key: "source", label: "客户来源", value: customer.source },
          { key: "industry", label: "所属行业", value: customer.industry },
          { key: "nature", label: "企业性质", value: customer.nature },
          { key: "phase", label: "发展阶段", value: customer.phase },
          {
            key: "creditCode",
            label: "统一社会信用代码",
            value: customer.creditCode,
            span: 2,
            mono: true,
          },
          { key: "legalRep", label: "法定代表人", value: customer.legalRep },
          {
            key: "address",
            label: "注册地址",
            value: customer.address,
            span: "full",
          },
        ],
      },
      {
        key: "ownership",
        title: "归属与保护策略",
        tone: "green",
        items: [
          { key: "owner", label: "当前负责人", value: customer.ownerName },
          { key: "dept", label: "所属部门", value: customer.ownerDept },
          {
            key: "protect",
            label: "公海回收保护",
            value: customer.protected ? "已开启 · 长期保护" : "未开启",
          },
        ],
      },
    ],
    [customer],
  );

  const extraProfileFacts: OmniDetailFactGroup[] = useMemo(
    () => [
      {
        key: "extended",
        title: "经营规模与外部标识",
        tone: "slate",
        items: [
          {
            key: "annualSales",
            label: "企业年销售额",
            value: "6,800 万元",
            mono: true,
          },
          {
            key: "capital",
            label: "注册资本",
            value: "5,000 万元",
            mono: true,
          },
          {
            key: "founded",
            label: "成立日期",
            value: "2014-05-16",
            mono: true,
          },
          {
            key: "erpCode",
            label: "财务客商编码",
            value: "ERP-CUST-00418",
            mono: true,
          },
          {
            key: "referrer",
            label: "介绍客户",
            value: "南山精密电子有限公司",
          },
          { key: "taxType", label: "纳税人类型", value: "一般纳税人" },
          {
            key: "email",
            label: "对账邮箱",
            value: "finance@example.com",
            mono: true,
          },
          {
            key: "phone",
            label: "主联系手机",
            value: customer.mainContactPhone,
            mono: true,
          },
          { key: "contact", label: "主联系人", value: customer.mainContact },
          {
            key: "billingNote",
            label: "开票与交付备注",
            value: customer.billingNote,
            span: "full",
          },
        ],
      },
    ],
    [customer.billingNote, customer.mainContact, customer.mainContactPhone],
  );

  // 内嵌子表列定义
  const opportunityColumns: OmniDetailMiniColumn<OpportunityRow>[] = [
    {
      key: "name",
      title: "商机名称",
      dataIndex: "name",
      render: (_, row) => (
        <button
          type="button"
          className="oui-detail-mini-link"
          onClick={(e) => {
            e.stopPropagation();
            navigateToDeal("opportunity", `${row.code} · ${row.name}`);
          }}
        >
          {row.name}
        </button>
      ),
    },
    {
      key: "stage",
      title: "推进阶段",
      dataIndex: "stage",
      width: 118,
      render: (_, row) => (
        <OmniStatusTag tone={row.stageTone}>{row.stage}</OmniStatusTag>
      ),
    },
    {
      key: "amount",
      title: "预估金额",
      dataIndex: "amount",
      align: "right",
      width: 96,
      render: (_, row) => formatAmount(row.amount),
    },
    {
      key: "expectedDate",
      title: "预计签约",
      dataIndex: "expectedDate",
      align: "right",
      width: 96,
    },
    {
      key: "owner",
      title: "负责人",
      dataIndex: "owner",
      width: 74,
    },
  ];

  const contractColumns: OmniDetailMiniColumn<ContractRow>[] = [
    {
      key: "code",
      title: "合同编号",
      dataIndex: "code",
      width: 148,
      render: (_, row) => <span className="detail-mono">{row.code}</span>,
    },
    {
      key: "title",
      title: "合同名称",
      dataIndex: "title",
      render: (_, row) => (
        <button
          type="button"
          className="oui-detail-mini-link"
          onClick={(e) => {
            e.stopPropagation();
            setHighlightedRecord(`${row.code} · ${row.title}`);
            Toast.info({ content: `已查看合同：${row.code} · ${row.title}`, duration: 2 });
          }}
        >
          {row.title}
        </button>
      ),
    },
    {
      key: "signedDate",
      title: "签约日期",
      dataIndex: "signedDate",
      align: "right",
      width: 102,
    },
    {
      key: "amount",
      title: "合同总额",
      dataIndex: "amount",
      align: "right",
      width: 98,
      render: (_, row) => formatAmount(row.amount),
    },
    {
      key: "status",
      title: "履约状态",
      dataIndex: "status",
      width: 92,
      render: (_, row) => (
        <OmniStatusTag tone={row.statusTone}>{row.status}</OmniStatusTag>
      ),
    },
  ];

  const orderColumns: OmniDetailMiniColumn<OrderRow>[] = [
    {
      key: "code",
      title: "订单编号",
      dataIndex: "code",
      width: 148,
      render: (_, row) => <span className="detail-mono">{row.code}</span>,
    },
    {
      key: "subject",
      title: "货品摘要",
      dataIndex: "subject",
      render: (_, row) => (
        <button
          type="button"
          className="oui-detail-mini-link"
          onClick={(e) => {
            e.stopPropagation();
            setHighlightedRecord(`${row.code} · ${row.subject}`);
            Toast.info({ content: `已查看订单：${row.code} · ${row.subject}`, duration: 2 });
          }}
        >
          {row.subject}
        </button>
      ),
    },
    {
      key: "deliveryDate",
      title: "承诺交期",
      dataIndex: "deliveryDate",
      align: "right",
      width: 102,
    },
    {
      key: "amount",
      title: "订单金额",
      dataIndex: "amount",
      align: "right",
      width: 96,
      render: (_, row) => formatAmount(row.amount),
    },
    {
      key: "status",
      title: "履约进度",
      dataIndex: "status",
      width: 100,
      render: (_, row) => (
        <OmniStatusTag tone={row.statusTone}>{row.status}</OmniStatusTag>
      ),
    },
  ];

  const fieldVisitColumns: OmniDetailMiniColumn<FieldVisitRow>[] = [
    {
      key: "code",
      title: "拜访单号",
      dataIndex: "code",
      width: 146,
      render: (_, row) => <span className="detail-mono">{row.code}</span>,
    },
    { key: "date", title: "拜访日期", dataIndex: "date", width: 96 },
    { key: "visitor", title: "主访销售", dataIndex: "visitor", width: 80 },
    { key: "engineer", title: "同行技术", dataIndex: "engineer", width: 80 },
    { key: "topic", title: "拜访主题与纪要", dataIndex: "topic" },
    {
      key: "status",
      title: "状态",
      dataIndex: "status",
      width: 82,
      render: (_, row) => (
        <OmniStatusTag tone={row.statusTone}>{row.status}</OmniStatusTag>
      ),
    },
  ];

  const receptionColumns: OmniDetailMiniColumn<ReceptionRow>[] = [
    {
      key: "code",
      title: "接待编号",
      dataIndex: "code",
      width: 146,
      render: (_, row) => <span className="detail-mono">{row.code}</span>,
    },
    { key: "date", title: "来访日期", dataIndex: "date", width: 96 },
    { key: "guests", title: "客户来访代表", dataIndex: "guests", width: 170 },
    { key: "host", title: "我方接待", dataIndex: "host", width: 112 },
    { key: "agenda", title: "考察议题", dataIndex: "agenda" },
    { key: "result", title: "接待结论", dataIndex: "result" },
  ];

  const contactRecordColumns: OmniDetailMiniColumn<ContactRecordRow>[] = [
    { key: "time", title: "联络时间", dataIndex: "time", width: 132 },
    {
      key: "method",
      title: "方式",
      dataIndex: "method",
      width: 86,
      render: (_, row) => (
        <OmniStatusTag tone={row.methodTone}>{row.method}</OmniStatusTag>
      ),
    },
    { key: "contactName", title: "沟通对象", dataIndex: "contactName", width: 138 },
    { key: "recorder", title: "登记人", dataIndex: "recorder", width: 72 },
    { key: "summary", title: "联络纪要", dataIndex: "summary" },
    {
      key: "nextDate",
      title: "下次跟进",
      dataIndex: "nextDate",
      align: "right",
      width: 96,
    },
  ];

  const logColumns: OmniDetailMiniColumn<AuditLogRow>[] = [
    { key: "time", title: "操作时间", dataIndex: "time", width: 138 },
    { key: "operator", title: "操作人", dataIndex: "operator", width: 82 },
    { key: "module", title: "业务模块", dataIndex: "module", width: 92 },
    {
      key: "action",
      title: "操作动作",
      dataIndex: "action",
      width: 96,
      render: (_, row) => (
        <OmniStatusTag tone={row.actionTone}>{row.action}</OmniStatusTag>
      ),
    },
    { key: "detail", title: "变更摘要（全中文业务口径）", dataIndex: "detail" },
  ];

  // 右侧辅助栏（审批记录 + 客户跟进时间轴）
  const rightRail = {
    getPopupContainer,
    approval: (
      <div className="detail-rail-panel">
        <div className="detail-rail-head">
          <h3 className="detail-rail-title">
            <span>审批记录</span>
            <span className="oui-detail-count-pill">
              {INITIAL_APPROVALS.length}
            </span>
          </h3>
        </div>
        <div className="detail-approval-list">
          {INITIAL_APPROVALS.map((item) => (
            <div key={item.code} className="detail-approval-item">
              <div className="detail-approval-top">
                <span className="detail-approval-name">{item.title}</span>
                <OmniStatusTag tone={item.tone}>{item.status}</OmniStatusTag>
              </div>
              <div className="detail-approval-meta">
                {item.code} · {item.applicant} · {item.time}
              </div>
              <div className="detail-approval-meta">{item.node}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    followup: (
      <div className="detail-rail-panel">
        <div className="detail-rail-head">
          <h3 className="detail-rail-title">
            <span>客户跟进时间轴</span>
            <span className="oui-detail-count-pill">
              {contactRecords.length}
            </span>
          </h3>
          <button
            type="button"
            className="oui-detail-link-btn"
            onClick={openContactDrawer}
          >
            登记联络
          </button>
        </div>
        <div className="detail-timeline">
          {contactRecords.map((item) => (
            <div key={item.id} className="detail-timeline-item">
              <span className="detail-timeline-dot" aria-hidden="true" />
              <div className="detail-timeline-head">
                <OmniStatusTag tone={item.methodTone}>
                  {item.method}
                </OmniStatusTag>
                <span className="detail-timeline-time">{item.time}</span>
              </div>
              <div className="detail-timeline-body">{item.summary}</div>
              <div className="detail-timeline-foot">
                {item.recorder} · 对接 {item.contactName}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  };

  // 四季度目标节奏
  const quarters = [
    { name: "第一季度", actual: 162.0, ratio: "104%", state: "已超额", tone: "green" as OmniStatusTone },
    { name: "第二季度", actual: 198.4, ratio: "101%", state: "已达成", tone: "green" as OmniStatusTone },
    { name: "第三季度", actual: 164.0, ratio: "92%", state: "稳步推进", tone: "blue" as OmniStatusTone },
    {
      name: "第四季度",
      actual: 88.0,
      ratio: q4SprintTarget > 0 ? `${Math.round((88.0 / q4SprintTarget) * 100)}%` : "—",
      state: `冲刺 ${q4SprintTarget.toFixed(0)} 万`,
      tone: "amber" as OmniStatusTone,
    },
  ];

  // 一级页签定义
  const tabs: OmniDetailTabItem[] = [
    {
      key: "overview",
      label: "概览",
      fullBleed: true,
      hideRightRail: true,
      content: (
        <OmniDetailOverview ariaLabel="客户 360 平面总览">
          {/* Layer 1：顶部全宽 KPI 一体指标带 */}
          <OmniDetailKpiStrip
            emphasizeFirst
            items={[
              {
                key: "target",
                primary: true,
                label: "2026 年度销售目标",
                value: annualTarget.toFixed(1),
                unit: "万元",
                sub:
                  annualTarget > 0
                    ? `已完成 ${COMPLETED_SALES.toFixed(1)} 万元 · 达成率 ${achievementRate.toFixed(1)}%`
                    : "暂未设定本年销售目标",
              },
              {
                key: "satisfaction",
                render: () => (
                  <OmniDetailKpiHoverSlot
                    getPopupContainer={getPopupContainer}
                    cardTitle="综合满意度多维诊断（近半年）"
                    cardAction={
                      <button
                        type="button"
                        className="detail-hover-link"
                        onClick={() => {
                          setActiveTab("interactions");
                          setInteractionSubTab("contact");
                          Toast.info({
                            content: "已切换至「拜访与联络 · 联络记录」",
                            duration: 2,
                          });
                        }}
                      >
                        <span>查看回访记录</span>
                        <IconChevronRight size="extra-small" aria-hidden="true" />
                      </button>
                    }
                    cardContent={
                      <div>
                        <div className="detail-sat-dims">
                          {SATISFACTION_DIMS.map((dim) => (
                            <div key={dim.name} className="detail-sat-row">
                              <span className="detail-sat-name">{dim.name}</span>
                              <div className="detail-sat-track">
                                <div
                                  className="detail-sat-fill"
                                  style={{ width: `${(dim.score / 5) * 100}%` }}
                                />
                              </div>
                              <span className="detail-sat-score">
                                {dim.score.toFixed(1)} 分
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="detail-sat-stats">
                          <div className="detail-sat-stat">
                            <span>近半年售后单</span>
                            <strong>2 笔（已闭环）</strong>
                          </div>
                          <div className="detail-sat-stat">
                            <span>平均闭环时长</span>
                            <strong>18.5 小时</strong>
                          </div>
                          <div className="detail-sat-stat">
                            <span>复购推荐意愿</span>
                            <strong>96% · 极高</strong>
                          </div>
                        </div>
                        <div className="detail-sat-quote">
                          最近回访评价（2026-12-05 · 周敏）：批次一致性与盐雾耐蚀表现稳定，二期产线倾向继续主供合作。
                        </div>
                      </div>
                    }
                    trigger={
                      <>
                        <div className="detail-kpi-head-row">
                          <span className="oui-detail-kpi-label">综合满意度</span>
                          <span className="detail-kpi-hint">悬停诊断</span>
                        </div>
                        <strong className="oui-detail-kpi-value">
                          4.7
                          <em className="oui-detail-kpi-unit">/ 5.0 分</em>
                        </strong>
                        <small className="oui-detail-kpi-sub">
                          近半年回访 12 次 · 售后零超时
                        </small>
                      </>
                    }
                  />
                ),
              },
              {
                key: "documents",
                render: () => (
                  <div className="detail-kpi-custom-pad">
                    <span className="oui-detail-kpi-label">执行中单据</span>
                    <div className="detail-kpi-pair">
                      <button
                        type="button"
                        className="detail-kpi-pair-btn"
                        onClick={() =>
                          navigateToDeal(
                            "contract",
                            "生效合同列表（3 份 · 428.0 万元）",
                          )
                        }
                      >
                        <span className="detail-kpi-pair-title">生效合同</span>
                        <span className="detail-kpi-pair-num">
                          {INITIAL_CONTRACTS.length} 份
                        </span>
                        <span className="detail-kpi-pair-meta">428.0 万元</span>
                      </button>
                      <button
                        type="button"
                        className="detail-kpi-pair-btn"
                        onClick={() =>
                          navigateToDeal(
                            "order",
                            "在途执行订单（5 笔 · 184.4 万元）",
                          )
                        }
                      >
                        <span className="detail-kpi-pair-title">执行订单</span>
                        <span className="detail-kpi-pair-num">
                          {INITIAL_ORDERS.length} 笔
                        </span>
                        <span className="detail-kpi-pair-meta">184.4 万元</span>
                      </button>
                    </div>
                  </div>
                ),
              },
              {
                key: "creditHealth",
                label: (
                  <div className="detail-kpi-head-row">
                    <span>授信与应收健康</span>
                    <OmniStatusTag tone="green" dot>
                      健康
                    </OmniStatusTag>
                  </div>
                ),
                value: "26.8",
                unit: "% 使用率",
                sub: "已用 80.4 / 授信 300 万元 · 逾期 0 元",
              },
            ]}
          />

          {/* Layer 2：全宽浅蓝「近期行动」焦点横带 */}
          <OmniDetailActionStrip
            title="近期行动"
            tone="brand"
            slots={[
              {
                key: "nextPlan",
                label: "下次跟进计划",
                content: nextPlanText,
                title: nextPlanText,
              },
              {
                key: "latestFollow",
                label: "最近跟进",
                content: latestContact
                  ? `${latestContact.time.slice(0, 10)} ${latestContact.method}（${latestContact.recorder}）：${latestContact.summary}`
                  : "暂无近期跟进记录",
                title: latestContact
                  ? `${latestContact.time} ${latestContact.method}（${latestContact.recorder}）：${latestContact.summary}`
                  : undefined,
                muted: !latestContact,
              },
            ]}
            action={
              <button
                type="button"
                className="oui-detail-link-btn"
                onClick={openContactDrawer}
              >
                登记联络
              </button>
            }
          />

          {/* Layer 3：贯穿中轴十字双域 */}
          <OmniDetailSplitCanvas
            leftAriaLabel="业务推进域"
            rightAriaLabel="授信与客户主档域"
            left={
              <>
                <OmniDetailSection
                  title="在办商机"
                  tone="brand"
                  badge={
                    <span className="oui-detail-count-pill">
                      {INITIAL_OPPORTUNITIES.length}
                    </span>
                  }
                  actions={
                    <button
                      type="button"
                      className="oui-detail-link-btn"
                      onClick={() =>
                        navigateToDeal("opportunity", "全部在办商机明细")
                      }
                    >
                      <span>查看全部商机</span>
                      <IconChevronRight size="extra-small" aria-hidden="true" />
                    </button>
                  }
                >
                  <div className="detail-summary-bar">
                    <div className="detail-summary-item">
                      <span className="detail-summary-label">在办商机数</span>
                      <strong className="detail-summary-val">
                        {INITIAL_OPPORTUNITIES.length} 个
                      </strong>
                    </div>
                    <div className="detail-summary-item">
                      <span className="detail-summary-label">预估总金额</span>
                      <strong className="detail-summary-val">318.0 万元</strong>
                    </div>
                    <div className="detail-summary-item">
                      <span className="detail-summary-label">加权预期额</span>
                      <strong className="detail-summary-val">224.5 万元</strong>
                    </div>
                    <div className="detail-summary-item">
                      <span className="detail-summary-label">最近预计签约</span>
                      <strong className="detail-summary-val">2027-01-15</strong>
                    </div>
                  </div>
                  <OmniDetailMiniTable
                    ariaLabel="在办商机列表"
                    columns={opportunityColumns}
                    dataSource={INITIAL_OPPORTUNITIES}
                    rowKey="code"
                    onRowClick={(row) =>
                      navigateToDeal("opportunity", `${row.code} · ${row.name}`)
                    }
                  />
                </OmniDetailSection>

                <OmniDetailSection
                  title="年度目标达成进度"
                  tone="green"
                  badge={
                    <OmniStatusTag
                      tone={achievementRate >= 70 ? "green" : "amber"}
                    >
                      达成 {achievementRate.toFixed(1)}%
                    </OmniStatusTag>
                  }
                >
                  <div className="detail-target-progress">
                    <div className="detail-target-meta">
                      <div className="detail-target-numbers">
                        <span>
                          已达成 <strong>{COMPLETED_SALES.toFixed(1)}</strong> 万元
                        </span>
                        <span>
                          年度目标 <strong>{annualTarget.toFixed(1)}</strong> 万元
                        </span>
                        <span>
                          剩余缺口 <strong>{remainingGap.toFixed(1)}</strong> 万元
                        </span>
                      </div>
                      <span className="detail-target-rate">
                        {achievementRate.toFixed(1)}%
                      </span>
                    </div>
                    <div
                      className="detail-progress-track"
                      role="progressbar"
                      aria-label="2026 年度销售目标达成率"
                      aria-valuenow={Math.round(achievementRate)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="detail-progress-fill"
                        style={{ width: `${Math.min(100, achievementRate)}%` }}
                      />
                    </div>
                    <div className="detail-subpane-note">
                      目标口径：{targetRemark}（由顶栏「年度目标」统一维护）
                    </div>
                  </div>

                  <div className="detail-quarter-grid">
                    {quarters.map((q) => (
                      <div key={q.name} className="detail-quarter-cell">
                        <div className="detail-quarter-head">
                          <span>{q.name}</span>
                          <OmniStatusTag tone={q.tone}>{q.state}</OmniStatusTag>
                        </div>
                        <strong className="detail-quarter-val">
                          {q.actual.toFixed(1)} 万元
                        </strong>
                        <span className="detail-quarter-sub">
                          季度达成 {q.ratio}
                        </span>
                      </div>
                    ))}
                  </div>
                </OmniDetailSection>
              </>
            }
            right={
              <>
                <OmniDetailSection
                  title="授信与账期"
                  tone="amber"
                  badge={
                    <OmniStatusTag tone="green" dot>
                      无逾期
                    </OmniStatusTag>
                  }
                >
                  <OmniDetailFactsGrid groups={creditFacts} columns={3} />
                </OmniDetailSection>

                <OmniDetailSection
                  title="客户档案"
                  tone="slate"
                  actions={
                    <button
                      type="button"
                      className="oui-detail-link-btn"
                      aria-expanded={profileExpanded}
                      aria-controls="customer-extra-facts"
                      onClick={() => setProfileExpanded((prev) => !prev)}
                    >
                      {profileExpanded ? "收起档案" : "更多档案"}
                    </button>
                  }
                >
                  <OmniDetailFactsGrid
                    groups={mainProfileFacts}
                    extraGroups={extraProfileFacts}
                    expanded={profileExpanded}
                    extraId="customer-extra-facts"
                    columns={3}
                    footer={
                      <div className="detail-facts-footer-row">
                        <span>工商核验有效 · 最近同步 2026-12-18 10:20</span>
                        <button
                          type="button"
                          className="oui-detail-link-btn"
                          onClick={() => {
                            setActiveTab("interactions");
                            setInteractionSubTab("contact");
                            Toast.info({
                              content: "已跳转至联系人联络记录视图",
                              duration: 2,
                            });
                          }}
                        >
                          <span>关联联系人（3 位）· 查联络记录</span>
                          <IconChevronRight size="extra-small" aria-hidden="true" />
                        </button>
                      </div>
                    }
                  />
                </OmniDetailSection>
              </>
            }
          />
        </OmniDetailOverview>
      ),
    },
    {
      key: "interactions",
      label: "拜访与联络",
      count: FIELD_VISITS.length + RECEPTIONS.length + contactRecords.length,
      hideRightRail: false,
      content: (
        <div>
          <OmniDetailSubTabs
            ariaLabel="拜访与联络子分类"
            activeKey={interactionSubTab}
            onChange={setInteractionSubTab}
            items={[
              { key: "field", label: "外勤拜访", count: FIELD_VISITS.length },
              { key: "reception", label: "客户来访", count: RECEPTIONS.length },
              {
                key: "contact",
                label: "联络记录",
                count: contactRecords.length,
              },
            ]}
          />
          <div className="detail-subpane-bar">
            <span className="detail-subpane-note">
              右侧辅助栏常驻审批与客户跟进时间轴，点击分割线按钮可随时折叠释放横向空间。
            </span>
            <button
              type="button"
              className="oui-detail-btn is-primary"
              onClick={openContactDrawer}
            >
              登记联络
            </button>
          </div>
          {interactionSubTab === "field" && (
            <OmniDetailMiniTable
              ariaLabel="外勤拜访记录"
              columns={fieldVisitColumns}
              dataSource={FIELD_VISITS}
              rowKey="code"
              onRowClick={(row) =>
                Toast.info({
                  content: `查看外勤拜访：${row.code} · ${row.topic}`,
                  duration: 2,
                })
              }
            />
          )}
          {interactionSubTab === "reception" && (
            <OmniDetailMiniTable
              ariaLabel="客户来访记录"
              columns={receptionColumns}
              dataSource={RECEPTIONS}
              rowKey="code"
              onRowClick={(row) =>
                Toast.info({
                  content: `查看来访接待：${row.code} · ${row.agenda}`,
                  duration: 2,
                })
              }
            />
          )}
          {interactionSubTab === "contact" && (
            <OmniDetailMiniTable
              ariaLabel="日常联络记录"
              columns={contactRecordColumns}
              dataSource={contactRecords}
              rowKey="id"
              onRowClick={(row) =>
                Toast.info({
                  content: `联络纪要（${row.time}）：${row.summary}`,
                  duration: 2.5,
                })
              }
            />
          )}
        </div>
      ),
    },
    {
      key: "deals",
      label: "商机与单据",
      count:
        INITIAL_OPPORTUNITIES.length +
        INITIAL_CONTRACTS.length +
        INITIAL_ORDERS.length,
      hideRightRail: false,
      content: (
        <div>
          <OmniDetailSubTabs
            ariaLabel="商机与单据子分类"
            activeKey={dealsSubTab}
            onChange={setDealsSubTab}
            items={[
              {
                key: "opportunity",
                label: "在办商机",
                count: INITIAL_OPPORTUNITIES.length,
              },
              {
                key: "contract",
                label: "生效合同",
                count: INITIAL_CONTRACTS.length,
              },
              {
                key: "order",
                label: "执行订单",
                count: INITIAL_ORDERS.length,
              },
            ]}
          />
          <div className="detail-subpane-bar">
            {highlightedRecord ? (
              <div className="detail-focus-chip">
                <span>当前穿透定位：{highlightedRecord}</span>
                <button
                  type="button"
                  className="oui-detail-link-btn"
                  onClick={() => setHighlightedRecord(null)}
                >
                  清除标记
                </button>
              </div>
            ) : (
              <span className="detail-subpane-note">
                支持行内划词复制单号，直接点击整行或蓝色名称可执行业务穿透。
              </span>
            )}
          </div>
          {dealsSubTab === "opportunity" && (
            <OmniDetailMiniTable
              ariaLabel="商机明细表"
              columns={opportunityColumns}
              dataSource={INITIAL_OPPORTUNITIES}
              rowKey="code"
              onRowClick={(row) => {
                setHighlightedRecord(`${row.code} · ${row.name}`);
                Toast.info({
                  content: `已定位商机：${row.code} · ${row.name}`,
                  duration: 2,
                });
              }}
            />
          )}
          {dealsSubTab === "contract" && (
            <OmniDetailMiniTable
              ariaLabel="生效合同明细表"
              columns={contractColumns}
              dataSource={INITIAL_CONTRACTS}
              rowKey="code"
              onRowClick={(row) => {
                setHighlightedRecord(`${row.code} · ${row.title}`);
                Toast.info({
                  content: `已定位合同：${row.code} · ${row.title}`,
                  duration: 2,
                });
              }}
            />
          )}
          {dealsSubTab === "order" && (
            <OmniDetailMiniTable
              ariaLabel="执行订单明细表"
              columns={orderColumns}
              dataSource={INITIAL_ORDERS}
              rowKey="code"
              onRowClick={(row) => {
                setHighlightedRecord(`${row.code} · ${row.subject}`);
                Toast.info({
                  content: `已定位订单：${row.code} · ${row.subject}`,
                  duration: 2,
                });
              }}
            />
          )}
        </div>
      ),
    },
    {
      key: "workbench",
      label: "项目办理",
      count: 4,
      fullBleed: true,
      content: (
        <ProjectWorkbenchDemo
          stageKey={workbenchStage}
          onStageChange={setWorkbenchStage}
          onOpenContactDrawer={openContactDrawer}
        />
      ),
    },
    {
      key: "logs",
      label: "日志",
      count: auditLogs.length,
      hideRightRail: false,
      content: (
        <div>
          <div className="detail-log-guide">
            业务审计规范：操作日志全量采用业务人员可直接阅读的中文描述与前后值对照，严禁直接暴露英文数据库列名、表名或底层接口技术字段。在演示页保存年度目标、登记联络、编辑资料或客户移交后，此处将实时追加记录。
          </div>
          <OmniDetailMiniTable
            ariaLabel="客户操作审计日志"
            columns={logColumns}
            dataSource={auditLogs}
            rowKey="id"
          />
        </div>
      ),
    },
  ];

  return (
    <DemoFrame
      page="detail"
      controls={
        <>
          <Choice
            label="视图状态"
            value={viewMode}
            onChange={(next) => {
              setRetrying(false);
              setViewMode(next);
            }}
            options={[
              ["normal", "正常视图"],
              ["error", "聚合异常重试演示"],
            ]}
          />
          <Choice
            label="容器模拟"
            value={viewportMode}
            onChange={setViewportMode}
            options={[
              ["wide", "宽屏 100%"],
              ["narrow", "窄容器 820px"],
            ]}
          />
          <span className="detail-stage-hint">
            {viewportMode === "narrow"
              ? "已切换至 820px 窄容器：@container 自动降级为单列 + KPI 2×2"
              : "页签舞台内集成概览三层平面骨架、按需可收折右栏与 560px 快捷抽屉"}
          </span>
        </>
      }
    >
      <div
        ref={stage}
        className={
          viewportMode === "narrow"
            ? "demo-panel detail-stage is-narrow"
            : "demo-panel detail-stage"
        }
      >
        <OmniDetailPage
          ariaLabel="客户详情工作区"
          activeTabKey={activeTab}
          onTabChange={setActiveTab}
          tabs={tabs}
          rightRail={rightRail}
          banner={
            viewMode === "error" ? (
              <OmniDetailErrorBanner
                errors={MOCK_AGGREGATED_ERRORS}
                retrying={retrying}
                onRetry={handleRetryErrors}
              />
            ) : null
          }
          header={{
            onBack: () =>
              Toast.info({ content: "返回客户列表页签", duration: 2 }),
            backTooltip: "返回客户列表",
            getPopupContainer,
            avatar: customer.name.slice(0, 1),
            title: customer.name,
            titleExtra: (
              <>
                <OmniStatusTag tone={GRADE_TONES[customer.grade]}>
                  {customer.grade} 级
                </OmniStatusTag>
                <OmniStatusTag tone="green" dot>
                  正常跟进
                </OmniStatusTag>
                {customer.protected && (
                  <OmniStatusTag tone="blue">回收保护中</OmniStatusTag>
                )}
              </>
            ),
            tags: (
              <>
                <OmniStatusTag tone="grey">{customer.industry}</OmniStatusTag>
                <OmniStatusTag tone="grey">{customer.regionTag}</OmniStatusTag>
              </>
            ),
            summary: `编码 ${customer.code} · ${customer.nature} · 负责人 ${customer.ownerName}（${customer.ownerDept}） · 主联系人 ${customer.mainContact} ${customer.mainContactPhone}`,
            actions: (
              <>
                <button
                  type="button"
                  className="oui-detail-btn is-primary"
                  onClick={openEditDrawer}
                >
                  编辑客户
                </button>
                <button
                  type="button"
                  className="oui-detail-btn"
                  onClick={openTargetDrawer}
                >
                  年度目标
                </button>
                <button
                  type="button"
                  className="oui-detail-btn"
                  onClick={openTransferDrawer}
                >
                  客户移交
                </button>
              </>
            ),
          }}
        />

        {/* 抽屉 1：年度目标（演示 OmniInputNumber + disallowNegative + onNegativeAttempt） */}
        <OmniDrawerForm
          open={targetDrawerOpen}
          title="调整年度销售目标"
          subtitleBadge="560px · lg 34px"
          description="启用 disallowNegative 实时拦阻负号键入与负数粘贴，保存后即时联动顶部 KPI 与目标进度。"
          width={560}
          size="lg"
          dirty={targetDirty}
          onClose={() => setTargetDrawerOpen(false)}
          onSubmit={handleSubmitTarget}
          submitLabel="保存目标"
          floatingBanner={
            targetCheck && (targetErrors.amount || targetErrors.q4Sprint) ? (
              <OmniFormErrorBanner
                title="目标参数未通过校验"
                message={[targetErrors.amount, targetErrors.q4Sprint]
                  .filter(Boolean)
                  .join("；")}
              />
            ) : null
          }
        >
          {negativeAttemptCount > 0 && (
            <div className="detail-neg-alert" role="status">
              <IconAlertTriangle size="default" aria-hidden="true" />
              <span>
                已实时拦阻负数输入（累计拦阻 {negativeAttemptCount}{" "}
                次）：年度销售目标与季度冲刺目标仅支持非负金额，请直接键入正数。
              </span>
            </div>
          )}
          <OmniDrawerSection
            index="01"
            title="目标金额配置"
            description="尝试在金额框中按下减号「-」或粘贴负数，即可体验实时拦阻反馈"
          >
            <OmniSelect
              label="目标财年"
              required
              getPopupContainer={getPopupContainer}
              value={targetForm.fiscalYear}
              options={options("2026 财年", "2027 财年")}
              onChange={(val) =>
                setTargetForm((prev) => ({
                  ...prev,
                  fiscalYear: val ?? "2026 财年",
                }))
              }
            />
            <OmniInputNumber
              label="年度目标"
              required
              suffixUnit="万元"
              step={50}
              precision={1}
              disallowNegative
              onNegativeAttempt={handleNegativeAttempt}
              value={targetForm.amount}
              error={targetCheck ? targetErrors.amount : undefined}
              help="支持非负正数，保存后同步更新 KPI 与达成率"
              onChange={(val) =>
                setTargetForm((prev) => ({ ...prev, amount: val }))
              }
            />
            <OmniInputNumber
              label="四季度冲刺"
              suffixUnit="万元"
              step={10}
              precision={1}
              disallowNegative
              onNegativeAttempt={handleNegativeAttempt}
              value={targetForm.q4Sprint}
              error={targetCheck ? targetErrors.q4Sprint : undefined}
              onChange={(val) =>
                setTargetForm((prev) => ({ ...prev, q4Sprint: val }))
              }
            />
            <OmniTextArea
              label="目标口径说明"
              className="is-span-full"
              rows={3}
              maxCount={200}
              value={targetForm.remark}
              onChange={(val) =>
                setTargetForm((prev) => ({ ...prev, remark: val }))
              }
            />
          </OmniDrawerSection>
        </OmniDrawerForm>

        {/* 抽屉 2：登记联络（提交后实时回写焦点横带与右侧跟进时间轴） */}
        <OmniDrawerForm
          open={contactDrawerOpen}
          title="登记客户联络"
          subtitleBadge="560px · lg 34px"
          description="提交后将实时更新「最近跟进」焦点横带、联络记录子表与右侧客户跟进时间轴。"
          width={560}
          size="lg"
          dirty={contactDirty}
          onClose={() => setContactDrawerOpen(false)}
          onSubmit={handleSubmitContact}
          submitLabel="保存联络"
          floatingBanner={
            contactCheck &&
            (contactErrors.method ||
              contactErrors.date ||
              contactErrors.summary) ? (
              <OmniFormErrorBanner
                title="联络记录未保存"
                message={[
                  contactErrors.method,
                  contactErrors.date,
                  contactErrors.summary,
                ]
                  .filter(Boolean)
                  .join("；")}
              />
            ) : null
          }
        >
          <OmniDrawerSection index="01" title="本次联络信息">
            <OmniSelect
              label="联络方式"
              required
              getPopupContainer={getPopupContainer}
              value={contactForm.method}
              options={options("电话沟通", "现场拜访", "在线会议", "样品回访")}
              error={contactCheck ? contactErrors.method : undefined}
              onChange={(val) =>
                setContactForm((prev) => ({ ...prev, method: val ?? "" }))
              }
            />
            <OmniDatePicker
              label="联络日期"
              required
              getPopupContainer={getPopupContainer}
              value={contactForm.date || null}
              error={contactCheck ? contactErrors.date : undefined}
              onChange={(_, str) =>
                setContactForm((prev) => ({ ...prev, date: str ?? "" }))
              }
            />
            <OmniSelect
              label="沟通对象"
              getPopupContainer={getPopupContainer}
              value={contactForm.contactName}
              options={options(
                "赵志刚 · 采购总监",
                "陈立群 · 研发经理",
                "周敏 · 品质主管",
              )}
              onChange={(val) =>
                setContactForm((prev) => ({
                  ...prev,
                  contactName: val ?? "赵志刚 · 采购总监",
                }))
              }
            />
            <OmniSelect
              label="关联商机"
              getPopupContainer={getPopupContainer}
              value={contactForm.opportunity}
              options={INITIAL_OPPORTUNITIES.map((item) => ({
                value: item.code,
                label: item.name,
              }))}
              onChange={(val) =>
                setContactForm((prev) => ({ ...prev, opportunity: val ?? "" }))
              }
            />
            <OmniTextArea
              label="联络纪要"
              required
              className="is-span-full"
              rows={4}
              maxCount={300}
              placeholder="请记录客户反馈、报价进展或待协调事项..."
              value={contactForm.summary}
              error={contactCheck ? contactErrors.summary : undefined}
              onChange={(val) =>
                setContactForm((prev) => ({ ...prev, summary: val }))
              }
            />
          </OmniDrawerSection>
          <OmniDrawerSection index="02" title="下次跟进计划">
            <OmniDatePicker
              label="计划日期"
              getPopupContainer={getPopupContainer}
              value={contactForm.nextDate || null}
              onChange={(_, str) =>
                setContactForm((prev) => ({ ...prev, nextDate: str ?? "" }))
              }
            />
            <OmniInput
              label="计划事项"
              className="is-span-full"
              placeholder="选填：如提交更新后的阶梯报价与交期排产表"
              value={contactForm.nextPlan}
              onChange={(val) =>
                setContactForm((prev) => ({ ...prev, nextPlan: val }))
              }
            />
          </OmniDrawerSection>
        </OmniDrawerForm>

        {/* 抽屉 3：编辑客户 */}
        <OmniDrawerForm
          open={editDrawerOpen}
          title="编辑客户档案"
          subtitleBadge="560px · lg 34px"
          description="保存后即时同步顶栏状态芯片与右侧客户档案矩阵。"
          width={560}
          size="lg"
          dirty={editDirty}
          onClose={() => setEditDrawerOpen(false)}
          onSubmit={handleSubmitEdit}
          submitLabel="保存档案"
        >
          <OmniDrawerSection index="01" title="分类与结算配置">
            <OmniSelect
              label="客户等级"
              getPopupContainer={getPopupContainer}
              value={editForm.grade}
              options={[
                { value: "S", label: "S 级" },
                { value: "A", label: "A 级" },
                { value: "B", label: "B 级" },
                { value: "C", label: "C 级" },
              ]}
              onChange={(val) =>
                setEditForm((prev) => ({
                  ...prev,
                  grade: (val as GradeKey) ?? prev.grade,
                }))
              }
            />
            <OmniSelect
              label="所属行业"
              getPopupContainer={getPopupContainer}
              value={editForm.industry}
              options={options(
                "工业自动化",
                "储能逆变器",
                "新能源汽车",
                "激光与自动化",
                "协作机器人",
              )}
              onChange={(val) =>
                setEditForm((prev) => ({
                  ...prev,
                  industry: val ?? prev.industry,
                }))
              }
            />
            <OmniSelect
              label="结算方式"
              getPopupContainer={getPopupContainer}
              value={editForm.settlement}
              options={options("月结 30 天", "月结 60 天", "月结 90 天", "款到发货")}
              onChange={(val) =>
                setEditForm((prev) => ({
                  ...prev,
                  settlement: val ?? prev.settlement,
                }))
              }
            />
            <OmniSwitchField
              label="回收保护"
              checked={editForm.protected}
              checkedLabel="长期保护"
              uncheckedLabel="不保护"
              onChange={(checked) =>
                setEditForm((prev) => ({ ...prev, protected: checked }))
              }
            />
            <OmniTextArea
              label="开票备注"
              className="is-span-full"
              rows={3}
              maxCount={200}
              value={editForm.billingNote}
              onChange={(val) =>
                setEditForm((prev) => ({ ...prev, billingNote: val }))
              }
            />
          </OmniDrawerSection>
        </OmniDrawerForm>

        {/* 抽屉 4：客户移交 */}
        <OmniDrawerForm
          open={transferDrawerOpen}
          title="客户移交"
          subtitleBadge="560px · lg 34px"
          description="选择新负责人后将同步更新顶栏摘要、客户归属档案并写入审计日志。"
          width={560}
          size="lg"
          dirty={transferDirty}
          onClose={() => setTransferDrawerOpen(false)}
          onSubmit={handleSubmitTransfer}
          submitLabel="确认移交"
          floatingBanner={
            transferCheck && (transferErrors.owner || transferErrors.reason) ? (
              <OmniFormErrorBanner
                title="无法完成移交"
                message={[transferErrors.owner, transferErrors.reason]
                  .filter(Boolean)
                  .join("；")}
              />
            ) : null
          }
        >
          <OmniDrawerSection index="01" title="移交目标与说明" columns={1}>
            <OmniOrgMemberPicker
              label="新负责人"
              required
              departments={departments}
              selectionMode="single-user"
              getPopupContainer={getPopupContainer}
              value={transferSelection}
              error={transferCheck ? transferErrors.owner : undefined}
              onChange={setTransferSelection}
            />
            <OmniTextArea
              label="移交说明"
              required
              rows={3}
              maxCount={200}
              placeholder="请说明客户移交背景、交接要点与待跟进承诺..."
              value={transferReason}
              error={transferCheck ? transferErrors.reason : undefined}
              onChange={setTransferReason}
            />
          </OmniDrawerSection>
        </OmniDrawerForm>
      </div>
    </DemoFrame>
  );
}

mountDemo(<App />);
