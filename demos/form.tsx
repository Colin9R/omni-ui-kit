import { useEffect, useRef, useState } from "react";
import { Banner, Button, Tag, Toast } from "@douyinfe/semi-ui";
import {
  OmniCascader, OmniDatePicker, OmniDrawerForm, OmniDrawerSection, OmniFormErrorBanner,
  OmniFormPage, OmniFormSection, OmniInput, OmniInputNumber, OmniLookupInput,
  OmniOrgMemberPicker, OmniRepeatableCardGroup, OmniSegmentedChoice, OmniSelect,
  OmniSwitchField, OmniTextArea, OmniUnsavedGuardModal,
  type OmniFormErrorItem, type OmniLookupVerifiedSummary, type OmniOrgSelectionValue,
} from "../kit/components";
import { Choice, DemoFrame, mountDemo, useFieldSettings } from "./shared";
import { departments, regions } from "./fixtures";
import "./form.css";

const sections = [
  { id: "identity", index: "01", title: "主体与工商信息" },
  { id: "contacts", index: "02", title: "联系人" },
  { id: "business", index: "03", title: "经营资料" },
  { id: "ownership", index: "04", title: "分类与归属" },
  { id: "notes", index: "05", title: "备注" },
];

const suzhou = ["jiangsu", "suzhou", "park"];
const shenzhen = ["guangdong", "shenzhen", "nanshan"];
const companies = [
  {
    title: "华东精密装备制造有限公司", code: "91000000DEMO000011", region: suzhou,
    address: "江苏省苏州市工业园区兴浦路 188 号", owner: "张建华", capital: "5,000 万元", since: "2014-05-16",
    statusText: "存续", industry: "专用设备制造", scope: "精密设备、工装夹具的研发、生产与销售",
  },
  {
    title: "南山精密电子有限公司", code: "91000000DEMO000022", region: shenzhen,
    address: "广东省深圳市南山区科创路 12 号", owner: "李文杰", capital: "2,800 万元", since: "2018-09-06",
    statusText: "在业", industry: "电子元器件", scope: "连接器、线束的设计与销售",
  },
  {
    title: "华东精密设备服务有限公司", code: "91000000DEMO000033", region: suzhou,
    address: "江苏省苏州市工业园区兴浦路 19 号", owner: "周云", capital: "100 万元", since: "2016-02-18",
    statusText: "已注销", industry: "设备维修", scope: "设备安装、维修服务",
  },
].map(company => ({
  ...company, id: company.code, disabled: company.statusText === "已注销",
  subItems: [`法人 ${company.owner}`, company.since, company.capital],
}));

function registration(company: typeof companies[number]): OmniLookupVerifiedSummary {
  return {
    badgeText: "已选择工商主体", statusText: company.statusText, codeText: company.code,
    factsText: `法人 ${company.owner} · 注册资本 ${company.capital}`,
    viewDetailLabel: "查看工商信息", detailTitle: "工商登记信息（示例）",
    detailFields: [
      { label: "工商登记名称", value: company.title, wide: true },
      { label: "法定代表人", value: company.owner },
      { label: "经营状态", value: company.statusText },
      { label: "联系方式", value: "13800000001" },
      { label: "邮箱", value: "contact@example.com" },
      { label: "注册资本", value: company.capital },
      { label: "成立日期", value: company.since },
      { label: "统一社会信用代码", value: company.code, mono: true, wide: true },
      { label: "组织机构代码", value: company.code.slice(8, 17), mono: true },
      { label: "企业类型", value: "有限责任公司" },
      { label: "所属行业", value: company.industry },
      { label: "营业期限", value: "长期" },
      { label: "核准日期", value: "2025-04-18" },
      { label: "登记机关", value: company.region === suzhou ? "苏州市市场监督管理局" : "深圳市市场监督管理局" },
      { label: "曾用名", value: "无" },
      { label: "注册号", value: company.id.slice(8), mono: true },
      { label: "企业英文名", value: "未登记", wide: true },
      { label: "注册地址", value: company.address, wide: true },
      { label: "经营范围", value: company.scope, wide: true },
    ],
  };
}

const options = (...labels: string[]) => labels.map(label => ({ label, value: label }));
const referrers = companies.filter(company => !company.disabled).map(c => ({ value: c.id, label: c.title }));
const sampleContact = {
  id: 1, name: "赵志刚", phone: "13800000002", email: "contact@example.com",
  wechat: "demo_wechat_01", region: suzhou, address: "兴浦路 188 号 3 号厂房采购收货台",
};
type Contact = typeof sampleContact;

function recognizeAddress(contact: Contact) {
  const source = contact.address.trim();
  const text = source || "王小林 13800000003 广东省深圳市南山区科创路 12 号";
  for (const province of regions) {
    for (const city of province.children ?? []) {
      for (const district of city.children ?? []) {
        if (!text.includes(district.label)) continue;
        const phone = text.match(/1[3-9]\d{9}/)?.[0];
        const parts = text.replace(phone ?? "", " ").replace(province.label, "")
          .replace(city.label, "").replace(district.label, "").split(/[\s,，]+/).filter(Boolean);
        const name = phone && /^[\u4e00-\u9fa5]{2,4}$/.test(parts[0]) ? parts.shift() : "";
        return {
          region: [province.value, city.value, district.value], address: parts.join(" "),
          name: name && (source || !contact.name) ? name : contact.name,
          phone: phone && (source || !contact.phone) ? phone : contact.phone,
        };
      }
    }
  }
}

interface Customer {
  name: string;
  companyId: string | null;
  region: string[];
  contacts: Contact[];
  nature: string | null;
  phase: string | null;
  sales: number | string;
  source: string | null;
  category: string | null;
  owner: OmniOrgSelectionValue;
  referrer: string | null;
  note: string;
}

const initial: Customer = {
  name: companies[0].title, companyId: companies[0].id, region: suzhou, contacts: [sampleContact],
  nature: "民营企业", phase: "扩张期", sales: 6800, source: "行业展会", category: "重点客户",
  owner: { departmentIds: [], memberIds: ["u1"] }, referrer: companies[1].id,
  note: "一期连接器已完成温升测试，二期交付需附检测报告与批次检验单。",
};
const example: Customer = { ...initial, phase: "行业龙头", sales: 9200, note: "下周确认二期项目的交付计划。" };

function validate(customer: Customer) {
  const errors: OmniFormErrorItem[] = [];
  if (!customer.companyId) {
    errors.push({
      label: "客户名称", message: customer.name.trim() ? "请检索并选择工商主体" : "请填写客户名称",
      fieldId: "customer-name", sectionId: "identity",
    });
  }
  customer.contacts.forEach((contact, index) => {
    const { name, phone, email, wechat, address, region } = contact;
    if (![name, phone, email, wechat, address].some(value => value.trim()) && !region.length) return;
    const add = (key: string, message: string) => errors.push({
      fieldId: `contact-${contact.id}-${key}`, sectionId: "contacts", label: `联系人 ${index + 1}`, message,
    });
    if (!name.trim()) add("name", "请填写姓名");
    else if (![phone, email, wechat].some(value => value.trim())) add("phone", "手机号、邮箱、微信至少填一项");
    else if (phone && !/^1[3-9]\d{9}$/.test(phone)) add("phone", "手机号应为 11 位数字");
    else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) add("email", "请输入有效邮箱");
  });
  return errors;
}

const draftKey = "omni-demo:customer:v1.2:new";
type Draft = { data: Customer; savedAt?: number; kind: "sample" | "local" | "memory" };

// 只写入示例选项和预置值的标识。任一自由输入变化后，整份表单仅可在当前页暂存。
function localData(customer: Customer) {
  const { companyId, name, contacts, note, sales, region, nature, phase, source, category, owner, referrer } = customer;
  if (!companies.some(c => c.id === companyId && name === c.title) ||
    JSON.stringify(contacts) !== JSON.stringify(initial.contacts) ||
    (note !== initial.note && note !== example.note) ||
    (sales !== initial.sales && sales !== example.sales)) return null;
  return {
    companyId, region, nature, phase, source, category, owner, referrer,
    exampleNote: note === example.note, exampleSales: sales === example.sales,
  };
}

function readDraft(): { raw: string | null; draft: Draft | null; error: string } {
  try {
    const raw = localStorage.getItem(draftKey);
    if (raw) {
      const { savedAt, values } = JSON.parse(raw);
      if (Date.now() - savedAt < 7 * 86400000) {
        const { companyId, region, nature, phase, source, category, owner, referrer } = values;
        const company = companies.find(c => c.id === companyId && !c.disabled);
        if (!company || !Array.isArray(region) || !Array.isArray(owner?.memberIds)) {
          return { raw, draft: null, error: "本地草稿格式不匹配，已停止自动暂存。" };
        }
        const data = {
          ...initial, name: company.title, companyId, region, nature, phase, source, category, owner, referrer,
          note: values.exampleNote ? example.note : initial.note,
          sales: values.exampleSales ? example.sales : initial.sales,
        };
        return { raw, draft: { data, savedAt, kind: "local" }, error: "" };
      }
      localStorage.removeItem(draftKey);
    }
    return { raw: null, draft: { data: example, kind: "sample" }, error: "" };
  } catch {
    return { raw: null, draft: null, error: "无法读取浏览器存储，草稿仅保留在当前页。" };
  }
}

const initialFollow = {
  method: "现场拜访", date: "2026-12-18", stage: "打样测试中", remind: true,
  content: "已评审样品测试数据，下周三前补充盐雾测试报告并提交阶梯报价。",
  collaborators: { departmentIds: [], memberIds: ["u2"] } as OmniOrgSelectionValue,
  nextDate: "2026-12-23", priority: "优先",
};

type Action = "cancel" | "reset" | "restore" | "validate";

function App() {
  const { fields, controls } = useFieldSettings(false);
  const stage = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const getPopupContainer = () => stage.current!;
  const [mode, setMode] = useState<"edit" | "read">("edit");
  const readOnly = mode === "read";
  const followTitle = readOnly ? "查看跟进" : "快速写跟进";
  const inputProps = { readOnly, getPopupContainer };
  const [customer, setCustomer] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [validateNow, setValidateNow] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [stored] = useState(readDraft);
  const lastWrite = useRef(stored.raw);
  const [draft, setDraft] = useState(stored.draft);
  const [storageError, setStorageError] = useState(stored.error);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [follow, setFollow] = useState(initialFollow);
  const [savedFollow, setSavedFollow] = useState(initialFollow);
  const [checkFollow, setCheckFollow] = useState(false);
  const followDirty = JSON.stringify(follow) !== JSON.stringify(savedFollow);
  const dirty = JSON.stringify(customer) !== JSON.stringify(baseline);
  const reserved = draft !== null && draft.kind !== "sample";
  const errors = validateNow ? validate(customer) : [];
  const error = (fieldId: string) => errors.find(item => item.fieldId === fieldId)?.message;
  const company = companies.find(c => c.id === customer.companyId);
  const keyword = customer.name.trim().toUpperCase();
  const candidates = company ? companies : companies.filter(c => c.title.includes(keyword) || c.id.includes(keyword));

  function writeDraft(raw: string | null) {
    if (stored.error) return false;
    try {
      if (localStorage.getItem(draftKey) !== lastWrite.current) {
        setStorageError("其他页面已更新草稿。未覆盖该版本，请先保留当前输入，再重新打开此页。");
        return false;
      }
      if (raw) localStorage.setItem(draftKey, raw);
      else localStorage.removeItem(draftKey);
      lastWrite.current = raw;
      setStorageError("");
      return true;
    } catch {
      setStorageError("浏览器存储不可用，未更新本地草稿。请保留本页并在恢复存储后重试。");
      return false;
    }
  }

  function persist(savedAt: number) {
    const values = localData(customer);
    if (values) return writeDraft(JSON.stringify({ savedAt, values }));
    if (lastWrite.current) writeDraft(null);
    return false;
  }

  useEffect(() => {
    if (reserved || stored.error) return;
    if (!dirty) {
      if (lastWrite.current) writeDraft(null);
      return;
    }
    const flush = () => persist(Date.now());
    const timer = window.setTimeout(flush, 500);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [customer, dirty, reserved, stored]);

  const memoryOnly = dirty && (reserved || !!storageError || !localData(customer));
  useEffect(() => {
    if (!memoryOnly && draft?.kind !== "memory" && !followDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [memoryOnly, draft, followDirty]);

  function change(values: Partial<Customer>) {
    setCustomer(current => ({ ...current, ...values }));
  }

  function editContact(id: number, values: Partial<Contact>) {
    change({ contacts: customer.contacts.map(c => c.id === id ? { ...c, ...values } : c) });
  }

  function run(action: Action) {
    setPending(null);
    setValidateNow(action === "validate");
    if (action === "restore" && draft) {
      setCustomer(draft.data);
      setDraft(null);
    } else if (action === "validate") {
      setCustomer({ ...initial, companyId: null, contacts: [{ ...sampleContact, phone: "13800" }] });
    } else if (action === "reset") {
      setBaseline(initial);
      setCustomer(initial);
    } else {
      setCustomer(baseline);
    }
    scroll.current!.scrollTop = 0;
  }

  function request(action: Action) {
    if (dirty) setPending(action);
    else run(action);
  }

  function stash() {
    const savedAt = Date.now();
    const local = persist(savedAt);
    setDraft({ data: customer, savedAt, kind: local ? "local" : "memory" });
    setCustomer(baseline);
    setValidateNow(false);
    scroll.current!.scrollTop = 0;
  }

  function submit() {
    const invalid = validate(customer).length > 0;
    setValidateNow(invalid);
    if (invalid) return;
    setBaseline(customer);
    if (!reserved) setDraft(null);
    Toast.success({ content: "客户已保存至当前演示页", duration: 2 });
  }

  function updateFollow(values: Partial<typeof follow>) {
    setFollow(current => ({ ...current, ...values }));
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setFollow(savedFollow);
    setCheckFollow(false);
  }

  const followErrors = {
    method: !follow.method ? "请选择跟进方式" : undefined,
    date: !follow.date ? "请选择跟进日期" : undefined,
    content: !follow.content.trim() ? "请填写跟进纪要" : undefined,
  };
  const followInvalid = Object.values(followErrors).some(Boolean);
  function submitFollow() {
    setCheckFollow(true);
    if (followInvalid) return;
    setSavedFollow(follow);
    setDrawerOpen(false);
    setCheckFollow(false);
    Toast.success({ content: "跟进已保存至当前演示页", duration: 2 });
  }

  return (
    <DemoFrame page="form" controls={<>
      {controls}
      <Choice label="模式" value={mode} options={[["edit", "编辑"], ["read", "只读"]]} onChange={setMode} />
      <Button size="small" disabled={readOnly || drawerOpen || !!pending} onClick={() => request("validate")}>
        触发校验报错
      </Button>
      {!draft && <Button size="small" disabled={readOnly || drawerOpen || !!pending}
        onClick={() => setDraft({ data: example, kind: "sample" })}>显示示例草稿</Button>}
    </>}>
      <div className="demo-panel customer-stage" ref={stage}>
        <div className="customer-scroll" ref={scroll}>
          <OmniFormPage
            {...fields} title="新建客户" codeBadge={<em>离线演示 · 请勿填写真实资料</em>}
            headerExtra={<>
              <Button size="small" theme="outline" onClick={() => setDrawerOpen(true)}>{followTitle}</Button>
              {!readOnly && <Button size="small" type="tertiary" onClick={() => request("reset")}>重置演示值</Button>}
            </>}
            sections={sections} tocMeta={null} tipsTitle="客户建档说明"
            tips={[
              "检索示例工商主体后，信用代码和地区会自动填入。清空名称可查看所有候选。",
              "填写联系人时，请同时留下至少一种联系方式。",
              "示例选项的草稿在本机保留 7 天。手填信息、保存的客户和跟进仅在本页有效。",
            ]}
            errorBanner={errors.length ? { errors } : null}
            draftBanner={draft && !readOnly && (reserved || !errors.length) ? {
              title: draft.kind === "sample" ? "体验恢复示例草稿" :
                draft.kind === "local" ? "发现未提交的本地草稿" : "当前页有暂存草稿",
              description: draft.kind === "sample" ? "恢复后可查看年销售额 9,200 万元、发展阶段与备注的变化。" :
                draft.kind === "local" ? "请选择恢复或丢弃，处理前不会覆盖此草稿。" : "刷新或离开本页后，此草稿将丢失。",
              savedAt: draft.savedAt ? new Date(draft.savedAt).toLocaleString("zh-CN") : undefined,
              onRestore: () => request("restore"),
              onDiscard: () => {
                if (draft.kind !== "local" || writeDraft(null)) setDraft(null);
              },
            } : null}
            floatingExtra={storageError && <Banner type="warning" closeIcon={null} description={storageError} />}
            dirty={dirty} dirtyText={memoryOnly ? "当前修改仅保留在本页" : "有未提交的修改"}
            cleanText={readOnly ? "只读演示" : "演示数据 · 仅在本页保存"}
            guardOnCancel={false} onCancel={readOnly ? undefined : () => request("cancel")}
            onSaveDraft={!readOnly && !reserved && dirty ? stash : undefined}
            onSubmit={readOnly ? undefined : submit} submitLabel="保存客户"
          >
            <OmniFormSection {...sections[0]} columns={1} description="检索企业主体，核对信用代码与所在地区">
              <div id="customer-name">
                <OmniLookupInput {...inputProps} label="客户名称" required value={customer.name}
                  actionLabel="检索工商" placeholder="输入企业名称或信用代码" error={error("customer-name")}
                  onChange={name => change({ name, companyId: null })}
                  candidates={candidates} selectedCandidateId={customer.companyId}
                  unverifiedHint="试试“精密”或清空关键词检索全部示例"
                  onSelectCandidate={candidate => {
                    const selected = companies.find(c => c.id === candidate.id)!;
                    change({ companyId: selected.id, name: selected.title, region: selected.region });
                  }}
                  verifiedSummary={company ? {
                    ...registration(company), onClearVerification: () => change({ companyId: null }),
                  } : null}
                />
              </div>
              <OmniCascader {...inputProps} key={customer.companyId} label="地区" options={regions} value={customer.region}
                onChange={region => change({ region: region ?? [] })}
                className={customer.region === company?.region ? "is-synced" : undefined}
                suffixBadge={company && customer.region.join() === company.region.join()
                  ? <Tag color="green" size="small">工商地址</Tag> : undefined} />
            </OmniFormSection>

            <OmniFormSection {...sections[1]} columns={1} badge="多行明细" description="维护联系方式与收货地址">
              <OmniRepeatableCardGroup items={customer.contacts} readOnly={readOnly}
                getItemKey={contact => contact.id} addLabel="添加联系人"
                onAdd={() => change({ contacts: [...customer.contacts, {
                  id: customer.contacts.at(-1)!.id + 1, name: "", phone: "", email: "", wechat: "", address: "", region: [],
                }] })}
                hint={!readOnly && "可粘贴姓名、手机号和含区名的地址，留空可体验示例识别"}
                isItemError={contact => errors.some(e => e.fieldId?.startsWith(`contact-${contact.id}-`))}
                renderCardHeader={(contact, index) => <>
                  <strong>联系人 {index + 1}</strong>
                  {!readOnly && <div>
                    <Button size="small" theme="borderless" type="tertiary"
                      onClick={() => editContact(contact.id, { address: "", region: [] })}>清空收货地址</Button>
                    {customer.contacts.length > 1 && (
                      <Button size="small" theme="borderless" type="danger"
                        onClick={() => change({ contacts: customer.contacts.filter(c => c.id !== contact.id) })}>
                        移除联系人
                      </Button>
                    )}
                  </div>}
                </>}
                renderItem={contact => <>
                  {(["name", "phone", "email", "wechat"] as const).map((key, index) => {
                    const id = `contact-${contact.id}-${key}`;
                    return (
                      <div key={key} id={id}>
                        <OmniInput {...inputProps} label={["姓名", "手机号", "邮箱", "微信"][index]}
                          autoComplete="off" error={error(id)} value={contact[key]}
                          onChange={value => editContact(contact.id, { [key]: value })} />
                      </div>
                    );
                  })}
                  <OmniCascader {...inputProps} className="is-span-full" label="地区" options={regions}
                    value={contact.region} onChange={region => editContact(contact.id, { region: region ?? [] })} />
                  <OmniInput {...inputProps} className="is-span-full" label="详细地址"
                    value={contact.address} placeholder="例：王小林 13800000003 广东省深圳市南山区科创路 12 号"
                    onChange={address => editContact(contact.id, { address })}
                    suffix={readOnly ? null : <Button size="small" theme="borderless" onClick={() => {
                      const parsed = recognizeAddress(contact);
                      if (parsed) editContact(contact.id, parsed);
                      else Toast.info("请填写示例地区中的区名，或清空地址后体验识别");
                    }}>识别地址</Button>} />
                </>}
              />
            </OmniFormSection>

            <OmniFormSection {...sections[2]} columns={1} description="企业性质、发展阶段与年销售额">
              <div className="demo-grid customer-business">
                <OmniSelect {...inputProps} label="企业性质" options={options("民营企业", "上市公司", "国有企业", "外商独资")}
                  value={customer.nature} onChange={nature => change({ nature: nature ?? null })} />
                <OmniSelect {...inputProps} label="发展阶段" options={options("初创期", "扩张期", "成熟期", "行业龙头")}
                  value={customer.phase} onChange={phase => change({ phase: phase ?? null })} />
                <OmniInputNumber {...inputProps} label="年销售额" suffixUnit="万元" min={0} step={500}
                  value={customer.sales} onChange={sales => change({ sales })} />
              </div>
            </OmniFormSection>

            <OmniFormSection {...sections[3]} description="客户来源、客户分类及业务负责人">
              <OmniSelect {...inputProps} label="客户来源" options={options("行业展会", "客户转介绍", "官网咨询", "主动开发")}
                value={customer.source} onChange={source => change({ source: source ?? null })} />
              <OmniSelect {...inputProps} label="客户分类" options={options("重点客户", "潜力客户", "普通客户")}
                value={customer.category} onChange={category => change({ category: category ?? null })} />
              <OmniOrgMemberPicker {...inputProps} label="负责人" departments={departments}
                value={customer.owner} onChange={owner => change({ owner })} />
              <OmniSelect {...inputProps} label="介绍客户" options={referrers} searchable
                value={customer.referrer} onChange={referrer => change({ referrer: referrer ?? null })} />
            </OmniFormSection>

            <OmniFormSection {...sections[4]} columns={1} description="内部跟进与协作备忘">
              <OmniTextArea {...inputProps} label="备注" maxCount={1024} rows={4}
                value={customer.note} onChange={note => change({ note })} />
            </OmniFormSection>
          </OmniFormPage>
        </div>

        <OmniUnsavedGuardModal open={!!pending} onStay={() => setPending(null)}
          description={`当前客户有未提交的修改。放弃后将${pending === "restore" ? "恢复草稿" :
            pending === "validate" ? "载入报错示例" : pending === "reset" ? "重置为初始演示值" : "返回上次保存的内容"}。`}
          onDiscard={() => run(pending!)} />

        <OmniDrawerForm open={drawerOpen} title={followTitle} subtitleBadge="560px · lg 34px"
          slotVariant={fields.slotVariant} labelAlign={fields.labelAlign}
          description="仅演示记录与提醒设置，关闭页面后不保留，也不会发送通知。"
          dirty={followDirty} maskClosable={false} onClose={closeDrawer} cancelLabel={readOnly ? "关闭" : "取消"}
          onSubmit={readOnly ? undefined : submitFollow} submitLabel="保存跟进"
          floatingBanner={checkFollow && followInvalid &&
            <OmniFormErrorBanner title="跟进未保存" message={Object.values(followErrors).filter(Boolean).join("、")} />}
        >
          <OmniDrawerSection index="01" title="跟进记录">
            <OmniSelect {...inputProps} label="跟进方式" required value={follow.method || null}
              options={options("现场拜访", "电话沟通", "在线会议", "寄样评测")}
              error={checkFollow ? followErrors.method : undefined}
              onChange={method => updateFollow({ method: method ?? "" })} />
            <OmniDatePicker {...inputProps} label="跟进日期" required value={follow.date || null}
              error={checkFollow ? followErrors.date : undefined}
              onChange={(_, date) => updateFollow({ date: date ?? "" })} />
            <OmniSelect {...inputProps} label="商机阶段" value={follow.stage || null}
              options={options("需求澄清与选型", "打样测试中", "商务报价谈判", "待签年度框架协议")}
              onChange={stage => updateFollow({ stage: stage ?? "" })} />
            <OmniSwitchField {...inputProps} label="下次提醒" checked={follow.remind}
              checkedLabel="已开启" uncheckedLabel="不提醒" onChange={remind => updateFollow({ remind })} />
            <OmniTextArea {...inputProps} label="跟进纪要" required className="is-span-full"
              value={follow.content} rows={4} maxCount={300} error={checkFollow ? followErrors.content : undefined}
              onChange={content => updateFollow({ content })} />
          </OmniDrawerSection>
          <OmniDrawerSection index="02" title="关联协作与下次动作" columns={1}>
            <OmniOrgMemberPicker {...inputProps} label="抄送协作人"
              departments={departments} selectionMode="multi-user" value={follow.collaborators}
              onChange={collaborators => updateFollow({ collaborators })} />
            <OmniDatePicker {...inputProps} label="下次回访" value={follow.nextDate || null}
              onChange={(_, nextDate) => updateFollow({ nextDate: nextDate ?? "" })} />
            <OmniSegmentedChoice {...inputProps} label="紧急程度" value={follow.priority}
              options={options("常规", "优先", "紧急")} onChange={priority => updateFollow({ priority })} />
          </OmniDrawerSection>
        </OmniDrawerForm>
      </div>
    </DemoFrame>
  );
}

mountDemo(<App />);
