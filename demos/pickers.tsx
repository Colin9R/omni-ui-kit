import { useRef, useState, type ReactNode } from "react";
import { Input, Switch } from "@douyinfe/semi-ui";
import {
  OmniCascader, OmniInput, OmniMultiSelect, OmniOrgMemberPicker, OmniSelect,
  OmniSwitchField, OmniTreeSelect, type OmniCascaderNode, type OmniOrgDisplayMode,
} from "../kit/components";
import { Choice, DemoFrame, mountDemo, useFieldSettings } from "./shared";
import { departments, regions } from "./fixtures";
import { grades, industries, organizations, products } from "./options";
import "./pickers.css";

const salesOrganizations = [
  ...organizations,
  { value: "hz", label: "星云精密工业自动化设备与新能源连接系统技术服务有限公司杭州滨江分公司" },
];

const materials: OmniCascaderNode[] = [
  {
    value: "connector", label: "连接器", children: [
      {
        value: "m12", label: "M12 防水", children: [
          { value: "4p", label: "4P 镀金" }, { value: "8p", label: "8P 镀金" },
          { value: "12p", label: "12P 屏蔽" },
        ],
      },
      {
        value: "hv", label: "高压储能", children: [
          { value: "200a", label: "200A 橙色" }, { value: "280a", label: "280A 黑色" },
        ],
      },
    ],
  },
  {
    value: "wire", label: "线缆", children: [
      {
        value: "ul", label: "UL1007", children: [
          { value: "18awg", label: "18AWG 黑色" }, { value: "20awg", label: "20AWG 红色" },
        ],
      },
      {
        value: "rvv", label: "RVV 护套", children: [
          { value: "two", label: "2×1.0mm²" }, { value: "four", label: "4×1.5mm²" },
        ],
      },
    ],
  },
];

const categories = materials.map(({ value, label, children }) => ({
  id: value, label,
  children: children?.map(series => ({
    id: series.value, label: series.label,
    children: series.children?.map(item => ({ id: item.value, label: item.label })),
  })),
}));

const territories = regions.map(({ value, label, children }) => ({
  id: value, label, children: children?.map(city => ({ id: city.value, label: city.label })),
}));

function Panel({ title, hint, children }: { title: string; hint: ReactNode; children: ReactNode }) {
  return (
    <section className="demo-panel">
      <header className="picker-heading">
        <h2>{title}</h2>
        <div>{hint}</div>
      </header>
      {children}
    </section>
  );
}

function App() {
  const { fields, controls } = useFieldSettings();
  const [errors, setErrors] = useState("off");
  const [displayMode, setDisplayMode] = useState<OmniOrgDisplayMode>("popover");
  const [sample, setSample] = useState("华南销售部 · S001");
  const [enabled, setEnabled] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const popup = { ...fields, getPopupContainer: () => stage.current! };
  // 独立演示页的弹窗由 Semi 按视口居中，锚定浮层仍挂到触发器所在的舞台。
  const org = { ...(displayMode === "modal" ? fields : popup), departments, displayMode };
  const error = (message: string) => errors === "on" ? message : undefined;

  return (
    <DemoFrame page="pickers" controls={<>
      {controls}
      <Choice label="报错演练" value={errors} onChange={setErrors}
        options={[["off", "正常"], ["on", "显示示例"]]} />
    </>}>
      <div className="picker-stage" ref={stage}>
        <Panel title="OmniSelect · 单选与搜索" hint="试搜「分公司」对比长短名称，展开客户等级查看分组">
          <div className="demo-grid demo-grid-3">
            <OmniSelect {...popup} label="销货组织" required searchable options={salesOrganizations}
              defaultValue="gd" error={error("请选择销货组织")} />
            <OmniSelect {...popup} label="客户等级" options={grades} defaultValue="A" />
            <OmniSelect {...popup} label="结算币种" disabled defaultValue="CNY"
              options={[{ value: "CNY", label: "CNY 人民币（已锁单）" }]} />
          </div>
        </Panel>

        <Panel title="OmniMultiSelect · 多选标签" hint="全选后对比产品线的自动换行和行业的单行折叠">
          <div className="demo-grid">
            <OmniMultiSelect {...popup} label="意向产品线" required tagLayout="wrap" options={products}
              defaultValue={["m12-4p", "ul1007", "harness"]} error={error("请至少勾选一条产品线")} />
            <OmniMultiSelect {...popup} label="适用行业" tagLayout="collapse" maxTagCount={1}
              options={industries} defaultValue={["auto", "ev", "ess", "robot"]} />
          </div>
        </Panel>

        <Panel title="OmniTreeSelect · 树形单选与多选" hint="搜索型号定位产品，勾选省份联动下属城市">
          <div className="demo-grid">
            <OmniTreeSelect {...popup} label="产品类目" required nodes={categories}
              defaultExpandedIds={["connector", "m12"]} defaultValue="4p" error={error("请选择产品类目")} />
            <OmniTreeSelect {...popup} label="负责区域" multiple nodes={territories}
              defaultValue={["shenzhen", "suzhou"]} />
          </div>
        </Panel>

        <Panel title="OmniOrgMemberPicker · 选人与部门" hint={
          <Choice label="展开方式" value={displayMode} onChange={setDisplayMode}
            options={[["popover", "双栏浮层"], ["modal", "居中弹窗"]]} />
        }>
          <div className="demo-grid demo-grid-3">
            <OmniOrgMemberPicker {...org} label="负责人" required selectionMode="single-user"
              defaultValue={{ departmentIds: [], memberIds: ["u1"] }} error={error("请选择负责人")} />
            <OmniOrgMemberPicker {...org} label="协作销售" selectionMode="multi-user"
              defaultValue={{ departmentIds: [], memberIds: ["u1", "u2"] }} />
            <OmniOrgMemberPicker {...org} label="可见范围" selectionMode="dept-and-user"
              defaultValue={{ departmentIds: ["sales"], memberIds: ["u3", "u4"] }} />
          </div>
        </Panel>

        <Panel title="OmniCascader · 多级联动" hint="地区选一条路径，物料可跨分类多选">
          <div className="demo-grid">
            <OmniCascader {...popup} label="所在地区" required options={regions}
              defaultValue={["guangdong", "shenzhen", "nanshan"]} error={error("请选择完整的省市区")} />
            <OmniCascader {...popup} label="物料分类" multiple options={materials}
              defaultValues={[["connector", "m12", "4p"], ["wire", "ul", "18awg"]]} />
          </div>
        </Panel>

        <Panel title="OmniSwitchField · 状态开关" hint="点击开关或右侧状态文字切换">
          <div className="demo-grid demo-grid-3">
            <OmniSwitchField {...fields} label="状态" defaultChecked checkedLabel="已启用"
              uncheckedLabel="已停用" error={error("请先启用当前规则")} />
            <OmniSwitchField {...fields} label="回收保护" switchSize="small"
              checkedLabel="已开启保护" uncheckedLabel="未开启" />
            <OmniSwitchField {...fields} label="自动同步" defaultChecked disabled checkedLabel="已启用（系统锁定）" />
          </div>
        </Panel>

        <Panel title="宿主样式对照" hint="开启顶部「宿主样式污染」，对比相同内容的字号、颜色和字距">
          <div className="demo-grid">
            <div className="picker-sample">
              <strong>Semi 原生控件</strong>
              <Input aria-label="宿主部门" value={sample} onChange={setSample} />
              <div><Switch aria-label="宿主状态" checked={enabled} onChange={setEnabled} /> 同步状态</div>
            </div>
            <div className="picker-sample">
              <strong>Omni UI Kit</strong>
              <OmniInput {...fields} label="部门" value={sample} onChange={setSample} />
              <OmniSwitchField {...fields} label="同步状态" checked={enabled} onChange={setEnabled}
                checkedLabel="已开启" uncheckedLabel="已关闭" />
            </div>
          </div>
        </Panel>
      </div>
    </DemoFrame>
  );
}

mountDemo(<App />);
