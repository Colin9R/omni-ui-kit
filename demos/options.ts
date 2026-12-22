import type { OmniSelectOption } from "../kit/components";

export const organizations: OmniSelectOption[] = [
  { value: "gd", label: "广东星云精密制造有限公司", badge: "默认" },
  { value: "sz", label: "星云精密（苏州）分公司", sub: "华东区" },
  { value: "hk", label: "星云国际贸易（香港）有限公司", sub: "外贸主体" },
  { value: "dg", label: "东莞智造生产基地", sub: "暂停接单", disabled: true },
];

export const grades: OmniSelectOption[] = [
  { value: "S", label: "S 级核心战略", group: "重点分层", sub: "年采 ≥ 500 万", dotColor: "#4f46e5" },
  { value: "A", label: "A 级战略客户", group: "重点分层", sub: "年采 ≥ 100 万", dotColor: "#0f5ea8" },
  { value: "B", label: "B 级成长客户", group: "常规分层", sub: "持续复购", dotColor: "#10b981" },
  { value: "C", label: "C 级潜力客户", group: "常规分层", sub: "培育阶段", dotColor: "#94a3b8" },
];

export const products: OmniSelectOption[] = [
  { value: "m12-4p", label: "M12 航空防水连接器 4P", sub: "IP68 镀金" },
  { value: "m12-8p", label: "M12 航空防水连接器 8P", sub: "IP68 屏蔽" },
  { value: "ul1007", label: "UL1007 镀锡铜电子线", sub: "18AWG" },
  { value: "harness", label: "定制工业线束总成", sub: "非标定制" },
  { value: "hv280", label: "新能源高压连接器 280A", sub: "储能与电控" },
  { value: "rvv", label: "RVV 聚氯乙烯护套软电缆", sub: "2×1.0mm²" },
];

export const industries: OmniSelectOption[] = [
  { value: "auto", label: "工业自动化", sub: "伺服 / PLC" },
  { value: "ev", label: "新能源汽车", sub: "三电系统" },
  { value: "ess", label: "储能逆变器", sub: "PCS / BMS" },
  { value: "robot", label: "协作机器人", sub: "高柔线束" },
  { value: "med", label: "精密医疗设备", sub: "低噪屏蔽" },
];
