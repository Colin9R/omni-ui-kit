import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
// Semi 的入口自带基础 CSS，各控件加载自己的样式，无需再导入 dist/css/semi.css。
import { RadioGroup, Switch } from "@douyinfe/semi-ui";
import type { OmniLabelAlign, OmniSize, OmniSlotVariant } from "../kit/components";
import "../kit/styles/all.css";
import "./shared.css";

export function mountDemo(app: ReactNode) {
  createRoot(document.getElementById("root")!).render(app);
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}

export function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  const name = useId();
  return (
    <div className="demo-choice">
      <span>{label}</span>
      <RadioGroup
        name={name}
        aria-label={label}
        type="button"
        buttonSize="small"
        value={value}
        options={options.map(([value, label]) => ({
          value,
          label,
          addonStyle: { paddingInline: 8, whiteSpace: "nowrap" as const },
        }))}
        onChange={event => onChange(event.target.value)}
      />
    </div>
  );
}

export function useFieldSettings(showSize = true) {
  const [size, setSize] = useState<OmniSize>("md");
  const [slotVariant, setSlot] = useState<OmniSlotVariant>("clean");
  const [labelAlign, setAlign] = useState<OmniLabelAlign>("auto");

  return {
    fields: { size, slotVariant, labelAlign },
    controls: (
      <>
        {showSize && (
          <Choice label="高度" value={size} onChange={setSize}
            options={[["sm", "28px"], ["md", "32px"], ["lg", "34px"]]} />
        )}
        <Choice label="标签样式" value={slotVariant} onChange={setSlot}
          options={[["clean", "白底细线"], ["tint", "浅灰槽"]]} />
        <Choice label="标签宽度" value={labelAlign} onChange={setAlign}
          options={[["auto", "按字贴合"], ["fixed", "定宽 86px"]]} />
      </>
    ),
  };
}

const pages = {
  pickers: "选择器",
  forms: "字段对照",
  form: "客户表单",
  table: "客户列表",
  detail: "客户详情",
};

const brands = [
  ["#0F5EA8", "深蓝"], ["#1D4ED8", "亮蓝"], ["#0F766E", "青绿"], ["#4F46E5", "靛紫"],
] as const;

interface DemoFrameProps {
  page: keyof typeof pages;
  controls: ReactNode;
  children: ReactNode;
}

export function DemoFrame({ page, controls, children }: DemoFrameProps) {
  const [brand, setBrand] = useState<string>(brands[0][0]);
  const [zoom, setZoom] = useState("1");
  const [polluted, setPolluted] = useState(false);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--brand-primary", brand);
    root.style.zoom = zoom;
  }, [brand, zoom]);

  return (
    <div className="demo-frame" data-page={page}>
      <header className="demo-header">
        <div className="demo-container demo-bar">
          <strong>Omni UI Kit</strong>
          {location.protocol === "file:" ? (
            <span>{pages[page]} · 离线演示</span>
          ) : (
            <nav aria-label="组件演示">
              {Object.entries(pages).map(([key, title]) => (
                <a key={key} href={`./omni-${key}-showcase-demo.html`}
                  aria-current={page === key ? "page" : undefined}>
                  {title}
                </a>
              ))}
            </nav>
          )}
          <div className="demo-settings">
            <Choice label="主色" value={brand} onChange={setBrand} options={brands} />
            <Choice label="缩放" value={zoom} onChange={setZoom}
              options={[["1", "100%"], ["1.1", "110%"], ["1.28", "128%"]]} />
            <div className="demo-pollution">
              <label htmlFor="demo-pollution">宿主样式污染</label>
              <Switch
                id="demo-pollution"
                aria-label="宿主样式污染"
                size="small"
                checked={polluted}
                onChange={setPolluted}
                style={polluted ? undefined : { backgroundColor: "#6685a0" }}
              />
            </div>
          </div>
        </div>
      </header>
      <div className="demo-toolbar">
        <div className="demo-container demo-controls">{controls}</div>
      </div>
      <main className="demo-container demo-main" data-polluted={polluted}>
        {children}
      </main>
    </div>
  );
}
