import { Activity, useCallback, useId, useRef, useState } from "react";
import { Banner, Button, Input, Select, Table, Toast } from "@douyinfe/semi-ui";
import {
  OmniCascader, OmniDatePicker, OmniDateRangePicker, OmniDrawerForm, OmniDrawerSection,
  OmniFileUpload, OmniFormPage, OmniFormSection, OmniInput, OmniInputNumber, OmniMultiSelect,
  OmniOrgMemberPicker, OmniSegmentTabs, OmniSegmentedChoice, OmniSelect, OmniStatusTag,
  OmniSwitchField, OmniTextArea, useOmniFormConfig,
  type OmniOrgSelectionValue, type OmniSelectOption, type OmniUploadFileItem,
} from "../kit/components";
import { Choice, DemoFrame, mountDemo, useFieldSettings } from "./shared";
import { departments, regions } from "./fixtures";
import { grades, industries, organizations, products } from "./options";
import "./forms.css";

const scenes = [
  { key: "customer", label: "新建客户" },
  { key: "opportunity", label: "新建商机" },
  { key: "drawer", label: "跟进抽屉" },
  { key: "filter", label: "高级筛选" },
  { key: "matrix", label: "10 类控件边界" },
];

const customerSections = [
  { id: "identity", index: "01", title: "主体与工商信息" },
  { id: "contacts", index: "02", title: "联系人" },
  { id: "business", index: "03", title: "经营资料" },
  { id: "ownership", index: "04", title: "分类与归属" },
  { id: "remarks", index: "05", title: "备注" },
];

const opportunitySections = [
  { id: "basic", index: "01", title: "基础信息" },
  { id: "estimate", index: "02", title: "规则与预估" },
  { id: "requirements", index: "03", title: "需求与产品" },
];

const sources = [
  { value: "expo", label: "工业展会（深圳工博会）" },
  { value: "referral", label: "老客户转介绍" },
  { value: "website", label: "官网询盘" },
];

const customers = [
  { value: "xh", label: "深圳星河智控装备股份有限公司", owner: "u1", grade: "A", source: "expo", online: "yes", status: "active", risk: "protected", updated: "2026-12-12" },
  { value: "hr", label: "深圳华锐电力电子股份有限公司", owner: "u2", grade: "B", source: "referral", online: "no", status: "active", risk: "normal", updated: "2026-12-10" },
  { value: "sz", label: "苏州新源精密科技有限公司", owner: "u1", grade: "C", source: "website", online: "no", status: "quiet", risk: "pending", updated: "2026-11-20" },
];

const contacts = [
  { value: "liu", label: "刘志诚 · 采购经理" },
  { value: "lin", label: "林志远 · 结构工程师" },
];

const owner: OmniOrgSelectionValue = { departmentIds: [], memberIds: ["u1"] };

interface SceneProps {
  top: boolean;
  preview: boolean;
  getPopupContainer: () => HTMLElement;
}

interface FieldProps extends Omit<SceneProps, "preview"> {
  label: string;
  options?: OmniSelectOption[];
  initial?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
}

// 两种布局共用字段值。只有基础文本与单选切换为 Semi 顶标签对照组。
function Field({ top, label, options, getPopupContainer, initial = "", value, onChange,
  required, error, placeholder }: FieldProps) {
  const [local, setLocal] = useState(initial);
  const { size } = useOmniFormConfig();
  const id = useId();
  const current = value ?? local;
  const update = onChange ?? setLocal;
  const select = (next?: string | string[]) => update((Array.isArray(next) ? next[0] : next) ?? "");

  if (!top) {
    return options
      ? <OmniSelect<string> label={label} required={required} error={error} options={options} searchable
          value={current || undefined} onChange={select} getPopupContainer={getPopupContainer} />
      : <OmniInput label={label} required={required} error={error} placeholder={placeholder}
          value={current} onChange={update} />;
  }

  const props = {
    size: size === "sm" ? "small" : size === "lg" ? "large" : "default",
    validateStatus: error ? "error" : "default",
    "aria-labelledby": id,
    "aria-required": required,
    "aria-invalid": !!error,
    showClear: true,
  } as const;
  return (
    <div className="fields-top">
      <span id={id}>{required && <span className="fields-required" aria-hidden="true">* </span>}{label}</span>
      {options
        ? <Select<string> {...props} filter style={{ width: "100%" }} placeholder="请选择"
            optionList={options} value={current || undefined} onChange={select} getPopupContainer={getPopupContainer} />
        : <Input {...props} placeholder={placeholder ?? "请输入"} value={current} onChange={update} />}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}

function Customer({ preview, ...field }: SceneProps) {
  return (
    <>
      <OmniFormSection {...customerSections[0]} columns={1} description="企业名称、信用代码与地区">
        <Field {...field} label="客户名称" required initial={customers[0].label}
          error={preview ? "请确认客户名称与登记信息一致" : undefined} />
        <div className="fields-grid">
          <OmniInput label="信用代码" readOnly value="91000000TEST00010X" />
          <OmniCascader label="所在地区" options={regions} defaultValue={["guangdong", "shenzhen", "nanshan"]}
            getPopupContainer={field.getPopupContainer} />
        </div>
      </OmniFormSection>
      <OmniFormSection {...customerSections[1]} columns={1} description="明细使用独立表头">
        <div className="fields-contacts">
          <Table size="small" pagination={false} rowKey="name"
            dataSource={[{ name: "刘志诚", role: "采购经理", phone: "13800000003" }]}
            columns={[
              { title: "姓名", dataIndex: "name" },
              { title: "职位", dataIndex: "role" },
              { title: "手机号", dataIndex: "phone" },
              { title: "状态", render: () => <OmniStatusTag tone="green">在职</OmniStatusTag> },
              { title: "主联系人", render: () => <OmniStatusTag tone="blue">主联系人</OmniStatusTag> },
            ]} />
        </div>
      </OmniFormSection>
      <OmniFormSection {...customerSections[2]} columns={1} description="企业性质、发展阶段与销售规模">
        <div className="fields-grid fields-triple">
          <Field {...field} label="企业性质" initial="private" options={[
            { value: "private", label: "民营上市企业" }, { value: "foreign", label: "外资企业" },
            { value: "state", label: "国有企业" },
          ]} />
          <Field {...field} label="发展阶段" initial="growth" options={[
            { value: "early", label: "初创期" }, { value: "growth", label: "规模扩张期" },
            { value: "stable", label: "成熟稳定期" },
          ]} />
          <OmniInputNumber label="年销售额" defaultValue={145000} step={500} min={0} suffixUnit="万元" />
        </div>
      </OmniFormSection>
      <OmniFormSection {...customerSections[3]} columns={1} description="来源、客户等级与负责人">
        <div className="fields-grid">
          <Field {...field} label="客户来源" required initial="expo" options={sources}
            error={preview ? "请选择客户来源" : undefined} />
          <Field {...field} label="客户分类" initial="A" options={grades} />
          <OmniOrgMemberPicker label="负责人" required departments={departments} defaultValue={owner}
            getPopupContainer={field.getPopupContainer} />
          <Field {...field} label="介绍客户" options={customers.slice(1)} />
        </div>
      </OmniFormSection>
      <OmniFormSection {...customerSections[4]} columns={1} description="内部跟进与协作备忘">
        <OmniTextArea label="备注说明" rows={3} maxCount={1024}
          defaultValue="客户的伺服驱动器与步进系统需要稳定供应 M12 航空防水连接器，优先安排工程对接送样。" />
      </OmniFormSection>
    </>
  );
}

function Opportunity({ preview, ...field }: SceneProps) {
  const settings = useOmniFormConfig();
  const [amount, setAmount] = useState<number | string>(128000);
  return (
    <>
      <OmniFormSection {...opportunitySections[0]} columns={1} description="客户、销货组织与负责人">
        <Field {...field} label="商机名称" required initial="M12 防水连接器年度框架采购"
          error={preview ? "商机名称不能为空" : undefined} />
        <div className="fields-grid">
          <Field {...field} label="关联客户" required initial="xh" options={customers} />
          <Field {...field} label="销货组织" required initial="gd" options={organizations} />
          <Field {...field} label="联系人" initial="liu" options={contacts} />
          <OmniOrgMemberPicker label="负责人" required departments={departments} defaultValue={owner}
            getPopupContainer={field.getPopupContainer} />
        </div>
      </OmniFormSection>
      <OmniFormSection {...opportunitySections[1]} columns={1} description="金额可直接输入或按千元步进">
        <div className="fields-grid fields-triple">
          <Field {...field} label="商机类型" required initial="standard" options={[
            { value: "standard", label: "标准件批量采购" }, { value: "custom", label: "非标定制开发" },
          ]} />
          <OmniInputNumber label="预计金额" required value={amount} step={1000} min={0} precision={2}
            suffixUnit="CNY" onChange={setAmount}
            error={preview || Number(amount) <= 0 ? "预计金额必须大于 0" : undefined} />
          <OmniDatePicker label="预计成交" defaultValue="2027-01-15" getPopupContainer={field.getPopupContainer} />
        </div>
      </OmniFormSection>
      <OmniFormSection {...opportunitySections[2]} columns={1} description="标签换行与多行输入">
        <OmniMultiSelect {...settings} label="意向产品" options={products} tagLayout="wrap"
          defaultValue={["m12-4p", "m12-8p", "ul1007", "harness"]} getPopupContainer={field.getPopupContainer} />
        <OmniTextArea label="需求说明" required maxCount={2000} rows={4}
          defaultValue="防水等级要求 IP68，耐盐雾 72 小时，预计一季度完成试产验样并签署框架协议。" />
      </OmniFormSection>
    </>
  );
}

const initialNote = {
  method: "visit", contact: "liu", opportunity: "m12", date: "2026-12-12",
  note: "已确认 4P 和 8P 镀金样品测试结果，下周三前发正式报价单。",
  next: "2026-12-16", remind: true,
};

interface FollowUpProps extends SceneProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  measure: (element: HTMLDivElement | null) => void;
}

function FollowUp({ open, onOpenChange, measure, preview, ...field }: FollowUpProps) {
  const settings = useOmniFormConfig();
  const [record, setRecord] = useState(initialNote);
  const [draft, setDraft] = useState(record);
  const [submitted, setSubmitted] = useState(false);
  const dirty = Object.entries(record).some(([key, value]) => draft[key as keyof typeof draft] !== value);
  const invalid = !draft.method || !draft.date || draft.note.trim().length < 5;
  const change = (patch: Partial<typeof draft>) => setDraft(current => ({ ...current, ...patch }));

  function save() {
    if (invalid) {
      setSubmitted(true);
      return;
    }
    setRecord(draft);
    setSubmitted(false);
    onOpenChange(false);
    Toast.success({ content: "已更新本页示例记录", duration: 2 });
  }

  return (
    <div className="fields-workspace">
      <article className="fields-record">
        <OmniStatusTag tone="blue">客户跟进</OmniStatusTag>
        <h2>{customers[0].label}</h2>
        <p>{record.date} · {contacts.find(c => c.value === record.contact)?.label ?? "未关联联系人"}</p>
        <p>{record.note}</p>
        <p>下次跟进　{record.next || "未安排"} · {record.remind ? "已开启提醒" : "不提醒"}</p>
        <Button theme="solid" onClick={() => onOpenChange(true)}>写跟进</Button>
      </article>
      <OmniDrawerForm {...settings} open={open} width={560} title="写客户跟进"
        description={preview ? "正在展示校验示例，切回正常状态后可更新记录。" : "仅更新本页示例记录，刷新后恢复初始值。"}
        dirty={dirty} guardOnClose maskClosable={false}
        onClose={() => { setDraft(record); setSubmitted(false); onOpenChange(false); }}
        onSubmit={save} submitDisabled={preview} submitLabel="更新示例">
        <div ref={measure} className="fields-drawer-content">
          <OmniDrawerSection index="01" title="跟进方式与对象" columns={1}>
            <div className="fields-grid">
              <Field {...field} label="跟进方式" required value={draft.method}
                options={[{ value: "visit", label: "现场拜访" }, { value: "call", label: "电话沟通" },
                  { value: "chat", label: "即时消息" }]}
                onChange={method => change({ method })}
                error={preview || (submitted && !draft.method) ? "请选择跟进方式" : undefined} />
              <Field {...field} label="联系人" options={contacts} value={draft.contact}
                onChange={contact => change({ contact })} />
              <OmniDatePicker label="跟进日期" required value={draft.date || null}
                getPopupContainer={field.getPopupContainer} onChange={(_, date) => change({ date: date ?? "" })}
                error={submitted && !draft.date ? "请选择跟进日期" : undefined} />
              <Field {...field} label="关联商机" value={draft.opportunity} onChange={opportunity => change({ opportunity })}
                options={[{ value: "m12", label: "M12 年度采购" }, { value: "ul", label: "UL1007 试样" }]} />
            </div>
          </OmniDrawerSection>
          <OmniDrawerSection index="02" title="沟通记录与下次计划" columns={1}>
            <OmniTextArea label="跟进内容" required maxCount={1000} rows={4} value={draft.note}
              onChange={note => change({ note })}
              error={preview || (submitted && draft.note.trim().length < 5) ? "请填写至少 5 个字的跟进内容" : undefined} />
            <div className="fields-grid">
              <OmniDatePicker label="下次跟进" value={draft.next || null} getPopupContainer={field.getPopupContainer}
                onChange={(_, next) => change({ next: next ?? "" })} />
              <OmniSwitchField label="提醒日程" checked={draft.remind} onChange={remind => change({ remind })}
                checkedLabel="同步提醒" uncheckedLabel="不提醒" />
            </div>
          </OmniDrawerSection>
        </div>
      </OmniDrawerForm>
    </div>
  );
}

const emptyFilter = {
  keyword: "", owner: { departmentIds: [], memberIds: [] } as OmniOrgSelectionValue,
  grade: "", source: "", status: "", risk: "", online: "all", dates: [] as string[],
};

function Filters({ preview, ...field }: SceneProps) {
  const [query, setQuery] = useState({ ...emptyFilter, grade: "A", owner });
  const [undo, setUndo] = useState<typeof query>();
  const update = (patch: Partial<typeof query>) => {
    setQuery(current => ({ ...current, ...patch }));
    setUndo(undefined);
  };
  const matches = customers.filter(c =>
    c.label.includes(query.keyword.trim()) &&
    (!query.owner.memberIds.length || query.owner.memberIds.includes(c.owner)) &&
    (!query.grade || c.grade === query.grade) &&
    (!query.source || c.source === query.source) &&
    (!query.status || c.status === query.status) &&
    (!query.risk || c.risk === query.risk) &&
    (query.online === "all" || query.online === c.online) &&
    (!query.dates[0] || c.updated >= query.dates[0]) &&
    (!query.dates[1] || c.updated <= query.dates[1])
  );

  return (
    <div className="fields-filter">
      <div className="demo-grid demo-grid-3">
        <Field {...field} label="客户名称" value={query.keyword} onChange={keyword => update({ keyword })}
          placeholder="输入名称关键词" error={preview ? "请缩短搜索关键词" : undefined} />
        <OmniOrgMemberPicker label="负责人" departments={departments} value={query.owner} placeholder="全部负责人"
          onChange={owner => update({ owner })} getPopupContainer={field.getPopupContainer} />
        <Field {...field} label="客户分类" value={query.grade} options={grades} onChange={grade => update({ grade })} />
        <Field {...field} label="客户状态" value={query.status} onChange={status => update({ status })}
          options={[{ value: "active", label: "正常" }, { value: "quiet", label: "沉默客户" }]} />
        <Field {...field} label="回收预警" value={query.risk} onChange={risk => update({ risk })}
          options={[{ value: "normal", label: "正常" }, { value: "pending", label: "即将回收" },
            { value: "protected", label: "免回收保护" }]} />
        <OmniSegmentedChoice label="商城客户" value={query.online} onChange={online => update({ online })}
          options={[{ value: "all", label: "全部" }, { value: "yes", label: "是" }, { value: "no", label: "否" }]} />
        <div className="fields-date-range">
          <OmniDateRangePicker label="更新时间" value={query.dates} format="yyyy-MM-dd"
            getPopupContainer={field.getPopupContainer} onChange={(_, dates) => update({ dates: dates ?? [] })} />
        </div>
        <Field {...field} label="客户来源" value={query.source} options={sources} onChange={source => update({ source })} />
      </div>
      <div className="fields-results">
        <strong role="status">匹配 {matches.length} / {customers.length} 家示例客户</strong>
        <Button size="small" onClick={() => { setUndo(query); setQuery(emptyFilter); }}
          disabled={query === emptyFilter}>重置条件</Button>
      </div>
      {undo && <Banner type="info" closeIcon={null} description={
        <>筛选条件已重置。<Button size="small" theme="borderless" onClick={() => update(undo)}>撤销重置</Button></>
      } />}
      {matches.map(c => <p key={c.value}>{c.label}　·　{c.grade} 级　·　更新于 {c.updated}</p>)}
      {!matches.length && <p>没有匹配的客户，请调整筛选条件。</p>}
    </div>
  );
}

function Matrix({ preview, ...field }: SceneProps) {
  const settings = useOmniFormConfig();
  const [files, setFiles] = useState<OmniUploadFileItem[]>([]);
  return (
    <>
      <OmniFormSection id="simple" index="01–05" title="单行字段" columns={1}
        description="文本、数字、单选、日期与只读编码">
        <div className="demo-grid">
          <Field {...field} label="客户简称" required initial="星河智控" error={preview ? "请填写客户简称" : undefined} />
          <OmniInputNumber label="账期" min={0} step={15} suffixUnit="天" defaultValue={30} />
          <Field {...field} label="币种" initial="CNY" options={[
            { value: "CNY", label: "CNY 人民币" }, { value: "USD", label: "USD 美元" },
          ]} />
          <OmniDatePicker label="交付日期" defaultValue="2027-01-20" getPopupContainer={field.getPopupContainer} />
          <OmniInput label="客户编码" readOnly value="KH-202612-0026" suffixUnit="自动生成" />
          <OmniInput label="订单编号" disabled value="PO-202612-0008" />
        </div>
      </OmniFormSection>
      <OmniFormSection id="complex" index="06–09" title="复合字段" columns={1}
        description="长文本独占整行，多选允许换行，短单选最多三项">
        <OmniTextArea label="报价备注" required maxCount={500} rows={3}
          defaultValue="含 13% 增值税专票，广东珠三角包邮。" />
        <div className="demo-grid">
          <OmniMultiSelect {...settings} label="适用行业" options={industries}
            defaultValue={["auto", "ev", "ess", "med"]} getPopupContainer={field.getPopupContainer} />
          <OmniCascader label="所在地区" options={regions} defaultValue={["jiangsu", "suzhou", "park"]}
            getPopupContainer={field.getPopupContainer} />
          <OmniSwitchField label="启用状态" defaultChecked checkedLabel="已启用" uncheckedLabel="已停用" />
          <OmniSegmentedChoice label="在职状态" defaultValue="active" options={[
            { value: "active", label: "在职" }, { value: "inactive", label: "离职" },
          ]} />
        </div>
      </OmniFormSection>
      <OmniFormSection id="attachment" index="10" title="附件" columns={1} description="独立文件区保留拖放空间">
        <OmniFileUpload label="报价附件" maxCount={1} items={files} triggerLabel="点击或拖入一份示例文件"
          hint="仅在本页展示文件名和大小，不上传文件。" inputAriaLabel="选择示例附件"
          onSelectFiles={([{ name, size }]) => setFiles([{ name, size }])} onRemove={() => setFiles([])} />
      </OmniFormSection>
    </>
  );
}

function App() {
  const { fields, controls } = useFieldSettings();
  const [scene, setScene] = useState("customer");
  const [layout, setLayout] = useState("inset");
  const [validation, setValidation] = useState("off");
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const sections = scene === "customer" ? customerSections : scene === "opportunity" ? opportunitySections : [];
  const props = {
    top: layout === "top",
    preview: validation === "on",
    getPopupContainer: () => stage.current!,
  };

  // 只测当前场景的内容区。抽屉测量滚动体内的分区，不把固定面板高度当作字段高度。
  const measure = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const read = () => setHeight(element.offsetHeight);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <DemoFrame page="forms" controls={<>
      <Choice label="基础字段" value={layout} onChange={setLayout}
        options={[["inset", "框内标签"], ["top", "外置顶标签"]]} />
      {controls}
      <Choice label="校验演练" value={validation} onChange={setValidation}
        options={[["off", "正常"], ["on", "显示示例"]]} />
    </>}>
      <div className="fields-stage" ref={stage}>
        <OmniFormPage {...fields} title="字段对照" sections={sections} hideFooter
          codeBadge={props.top ? "外置顶标签" : "框内标签"}
          headerExtra="可编辑单行文本和单选下拉参与布局对照。示例数据仅在本页有效。"
          tips={sections.length ? ["外置顶标签使用 Semi 原生控件。高度按当前布局实测，含分区间距和校验提示。",
            "试着切换标签宽度或增删多选标签，观察内容区高度变化。"] : undefined}
          tipsTitle="对照方法">
          <OmniSegmentTabs ariaLabel="字段演示场景" activeKey={scene}
            tabs={scenes.map(tab => ({ ...tab, disabled: open && tab.key !== scene }))}
            onChange={key => { setScene(key); setOpen(key === "drawer"); }}
            extra={scene === "drawer" && !open ? "点击「写跟进」重新打开抽屉" :
              <output>内容区实测高度　<strong>{height} px</strong></output>} />
          <Activity mode={scene === "customer" ? "visible" : "hidden"}>
            <div ref={measure}><Customer {...props} /></div>
          </Activity>
          <Activity mode={scene === "opportunity" ? "visible" : "hidden"}>
            <div ref={measure}><Opportunity {...props} /></div>
          </Activity>
          <Activity mode={scene === "drawer" ? "visible" : "hidden"}>
            <FollowUp {...props} open={open} onOpenChange={setOpen} measure={measure} />
          </Activity>
          <Activity mode={scene === "filter" ? "visible" : "hidden"}>
            <div ref={measure}><Filters {...props} /></div>
          </Activity>
          <Activity mode={scene === "matrix" ? "visible" : "hidden"}>
            <div ref={measure}><Matrix {...props} /></div>
          </Activity>
        </OmniFormPage>
      </div>
    </DemoFrame>
  );
}

mountDemo(<App />);
