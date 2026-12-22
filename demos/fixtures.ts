import type { OmniCascaderNode, OmniOrgDepartment } from "../kit/components";

export const departments: OmniOrgDepartment[] = [
  {
    id: "sales",
    name: "华南销售部",
    members: [
      { id: "u1", name: "王明辉", role: "销售经理", code: "S001", avatarTone: "brand" },
      { id: "u2", name: "李思远", role: "客户经理", code: "S002", avatarTone: "indigo" },
    ],
  },
  {
    id: "tech",
    name: "技术支持部",
    members: [
      { id: "u3", name: "张启铭", role: "技术主管", code: "T001", avatarTone: "green" },
      { id: "u4", name: "赵启航", role: "应用工程师", code: "T002", avatarTone: "amber" },
    ],
  },
];

export const regions: OmniCascaderNode[] = [
  {
    value: "guangdong",
    label: "广东省",
    children: [
      {
        value: "shenzhen",
        label: "深圳市",
        children: [
          { value: "nanshan", label: "南山区" },
          { value: "baoan", label: "宝安区" },
          { value: "futian", label: "福田区" },
        ],
      },
      {
        value: "guangzhou",
        label: "广州市",
        children: [
          { value: "tianhe", label: "天河区" },
          { value: "haizhu", label: "海珠区" },
        ],
      },
    ],
  },
  {
    value: "jiangsu",
    label: "江苏省",
    children: [
      {
        value: "suzhou",
        label: "苏州市",
        children: [
          { value: "park", label: "工业园区" },
          { value: "wuzhong", label: "吴中区" },
        ],
      },
      {
        value: "nanjing",
        label: "南京市",
        children: [
          { value: "jiangning", label: "江宁区" },
          { value: "gulou", label: "鼓楼区" },
        ],
      },
    ],
  },
];
