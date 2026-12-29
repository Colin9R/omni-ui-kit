import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  OmniCategorizedUpload,
  OmniDatePicker,
  OmniDateRangePicker,
  OmniDrawerForm,
  OmniDrawerSection,
  OmniFileUpload,
  OmniFormErrorBanner,
  OmniFormPage,
  OmniFormSection,
  OmniImageUpload,
  OmniImageWallUpload,
  OmniInput,
  OmniLookupInput,
  OmniMultiSelect,
  OmniRepeatableCardGroup,
  OmniUnsavedGuardModal,
  type OmniCategorizedUploadItem,
  type OmniFormErrorItem,
  type OmniFormSectionDef,
  type OmniLookupCandidate,
  type OmniLookupDetailField,
  type OmniUploadCategoryDef,
} from "../components";

const STYLE_FILES = [
  "../styles/oui-tokens.css",
  "../styles/oui-shield.css",
  "../styles/oui-pickers.css",
  "../styles/oui-form.css",
] as const;

const HOSTILE_HOST_CSS = `
body { font-size: 20px; letter-spacing: 3px; font-style: italic; color: #7e22ce; }
h1, h2, h3 { font-size: 32px; letter-spacing: 4px; color: #dc2626; }
ul, li { padding-left: 36px; list-style: square; }
button { padding: 14px 20px; border-radius: 22px; font-size: 18px; text-transform: uppercase; }
input, textarea { width: 100%; height: 48px; padding: 14px; font-size: 19px; border-radius: 16px; }
dl, dt, dd { margin: 16px; padding: 18px; white-space: normal; }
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

/**
 * 提取 CSS 文件中的全部选择器（自动剥离注释、@keyframes 动画帧及 @media 包装层），
 * 用于静态校验双锁作用域纪律。
 */
function extractCssSelectors(cssText: string): string[] {
  const noComments = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors: string[] = [];

  const collectFromBlock = (source: string) => {
    let i = 0;
    const len = source.length;
    while (i < len) {
      while (i < len && /\s/.test(source[i])) i++;
      if (i >= len) break;

      const braceStart = source.indexOf("{", i);
      if (braceStart === -1) break;
      const prelude = source.slice(i, braceStart).trim();

      // 寻找配对右花括号
      let depth = 1;
      let cursor = braceStart + 1;
      while (cursor < len && depth > 0) {
        if (source[cursor] === "{") depth++;
        else if (source[cursor] === "}") depth--;
        cursor++;
      }
      const inner = source.slice(braceStart + 1, cursor - 1);

      if (prelude.startsWith("@keyframes")) {
        // 跳过动画关键帧
      } else if (prelude.startsWith("@media") || prelude.startsWith("@supports")) {
        collectFromBlock(inner);
      } else if (prelude && !prelude.startsWith("@")) {
        for (const part of prelude.split(",")) {
          const trimmed = part.trim();
          if (trimmed) selectors.push(trimmed);
        }
      }
      i = cursor;
    }
  };

  collectFromBlock(noComments);
  return selectors;
}

function finishCalendarExit(popup: Element) {
  // jsdom 29 没有 AnimationEvent，但暴露 WebkitAnimation，React 因此监听带前缀的事件。
  const eventName = !("AnimationEvent" in window) && "WebkitAnimation" in document.documentElement.style
    ? "webkitAnimationEnd"
    : "animationend";
  fireEvent(popup, new Event(eventName, { bubbles: true }));
  expect(popup.isConnected).toBe(false);
}

const SAMPLE_SECTIONS: OmniFormSectionDef[] = [
  { id: "sec-identity", index: "01", title: "主体与登记信息" },
  { id: "sec-contacts", index: "02", title: "联系人" },
  { id: "sec-business", index: "03", title: "经营资料" },
];

const LOOKUP_CANDIDATES: OmniLookupCandidate[] = [
  {
    id: "91000000TEST00011K",
    title: "华东精密装备制造有限公司",
    code: "91000000TEST00011K",
    subItems: ["法定代表人：张明远", "注册资本：5,000 万元人民币"],
    statusText: "存续",
    statusTone: "active",
  },
  {
    id: "91000000TEST00012M",
    title: "深圳南山精工自动化有限公司",
    code: "91000000TEST00012M",
    subItems: ["法定代表人：李思远", "注册资本：3,200 万元人民币"],
    statusText: "在业",
    statusTone: "active",
  },
  {
    id: "91000000TEST00015A",
    title: "苏州吴中旧厂制造有限公司",
    code: "91000000TEST00015A",
    subItems: ["法定代表人：王德福"],
    statusText: "注销",
    statusTone: "closed",
    disabled: true,
  },
];

const DETAIL_FIELDS: OmniLookupDetailField[] = [
  { label: "登记主体名称", value: "华东精密装备制造有限公司" },
  { label: "法定代表人", value: "张明远" },
  { label: "统一社会信用代码", value: "91000000TEST00011K", mono: true },
  { label: "注册资本", value: "5,000 万元人民币" },
  {
    label: "注册地址",
    value: "江苏省苏州市工业园区兴浦路 188 号 3 号厂房",
    wide: true,
  },
];

describe("omni-form-suite 四层防污染装甲与交互契约测试", () => {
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

  it("静态契约：oui-form.css 全部选择器严格双锁于 .oui-root[data-oui=\"1\"] 或 .oui-portal[data-oui-portal=\"1\"]，令牌自带回退值", () => {
    const formCssPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "../styles/oui-form.css",
    );
    const formCss = readFileSync(formCssPath, "utf8");
    const selectors = extractCssSelectors(formCss);
    expect(selectors.length).toBeGreaterThan(40);

    const unlocked = selectors.filter(
      (sel) =>
        !sel.startsWith('.oui-root[data-oui="1"]') &&
        !sel.startsWith('.oui-portal[data-oui-portal="1"]'),
    );
    expect(unlocked).toEqual([]);

    // 所有 var(--oui-*) 引用均须携带默认回退值，确保脱离 oui-tokens.css 亦不崩溃
    const varRefs = Array.from(formCss.matchAll(/var\((--oui-[\w-]+)([^)]*)\)/g));
    expect(varRefs.length).toBeGreaterThan(20);
    const missingFallback = varRefs
      .filter((match) => !match[2].includes(","))
      .map((match) => match[0]);
    expect(missingFallback).toEqual([]);
  });

  it("OmniFormPage 恶劣宿主污染免疫、吸顶不遮挡右侧目录（rail-wrap sticky / rail-toc static）与零反向污染", () => {
    const { container } = render(
      <div>
        <button type="button" className="host-native-btn">
          宿主原生按钮
        </button>

        <OmniFormPage
          title="新建合作企业"
          codeBadge={
            <>
              KH-20261218-0026 <em>保存后自动发号</em>
            </>
          }
          sections={SAMPLE_SECTIONS}
          tipsTitle="建档规范"
          tips={[
            "填写企业名称后可一键检索登记主体并回填统一社会信用代码。",
            "本页目录与规范提示整体固定跟随，永不互相覆盖。",
          ]}
          draftBanner={{
            savedAt: "12:18",
            description: "上次编辑内容尚未提交，可一键恢复或丢弃。",
            onRestore: vi.fn(),
            onDiscard: vi.fn(),
          }}
          onCancel={vi.fn()}
          onSubmit={vi.fn()}
        >
          <OmniFormSection
            id="sec-identity"
            index="01"
            title="主体与登记信息"
            description="企业主体检索与基础档案"
          >
            <div id="field-company-name" className="is-span-2">
              <OmniInput label="企业名称" required defaultValue="星云精密设备有限公司" />
            </div>
          </OmniFormSection>

          <OmniFormSection
            id="sec-contacts"
            index="02"
            title="联系人"
            badge="多行明细"
          >
            <OmniRepeatableCardGroup
              items={[{ id: "c1", name: "赵志刚" }]}
              getItemKey={(item) => item.id}
              renderItem={(item) => (
                <OmniInput label="姓名" defaultValue={item.name} />
              )}
              onAdd={vi.fn()}
              addLabel="添加联系人"
            />
          </OmniFormSection>

          <OmniFormSection
            id="sec-business"
            index="03"
            title="经营资料"
            columns={3}
          >
            <OmniInput label="年销售额" defaultValue="6800" />
            <OmniInput label="员工规模" defaultValue="320" />
            <OmniInput label="行业分类" defaultValue="工业自动化" />
          </OmniFormSection>
        </OmniFormPage>
      </div>,
    );

    const pageRoot = container.querySelector(".oui-root.oui-form-page");
    expect(pageRoot).not.toBeNull();
    expect(pageRoot!.getAttribute("data-oui")).toBe("1");
    expect(pageRoot!.getAttribute("data-oui-size")).toBe("md");
    expect(pageRoot!.getAttribute("data-oui-slot")).toBe("clean");
    expect(pageRoot!.getAttribute("data-oui-align")).toBe("auto");

    const pageStyle = getComputedStyle(pageRoot!);
    expect(pageStyle.maxWidth).toBe("none");
    expect(pageStyle.fontStyle).toBe("normal");
    expect(["0", "0px"]).toContain(pageStyle.letterSpacing);
    expect(resolveCssValue(pageRoot!, "font-size")).toBe("12px");

    const layoutEl = pageRoot!.querySelector(".oui-form-layout");
    expect(layoutEl).not.toBeNull();
    expect(getComputedStyle(layoutEl!).gridTemplateColumns).toBe(
      "minmax(0, 1fr) 204px",
    );

    // 吸顶堆叠容器位于 .oui-form-main 左主列顶部，且 sticky top: 10px
    const mainCol = pageRoot!.querySelector(".oui-form-main");
    const floatingStack = mainCol?.querySelector(".oui-floating-stack");
    expect(floatingStack).not.toBeNull();
    expect(getComputedStyle(floatingStack!).position).toBe("sticky");
    expect(getComputedStyle(floatingStack!).top).toBe("10px");

    // 右侧目录与规范贴士同包在 .oui-rail-wrap（sticky top: 14px），内部 .oui-rail-toc 为 static
    const railWrap = pageRoot!.querySelector(".oui-rail-wrap");
    const railToc = railWrap?.querySelector(".oui-rail-toc");
    const railTips = railWrap?.querySelector(".oui-rail-tips");
    expect(railWrap).not.toBeNull();
    expect(railToc).not.toBeNull();
    expect(railTips).not.toBeNull();
    expect(getComputedStyle(railWrap!).position).toBe("sticky");
    expect(getComputedStyle(railWrap!).top).toBe("14px");
    expect(getComputedStyle(railWrap!).alignSelf).toBe("start");
    expect(getComputedStyle(railToc!).position).toBe("static");

    // 表单按钮锁定 2px 微圆角与 32px 高度，稳压宿主 22px 圆角污染
    const submitBtn = screen.getByRole("button", { name: "保存" });
    expect(resolveCssValue(submitBtn, "border-radius")).toBe("2px");
    expect(getComputedStyle(submitBtn).height).toBe("32px");

    // 三列分区栅格类生效
    const secBusiness = pageRoot!.querySelector("#sec-business .oui-axis-fields");
    expect(secBusiness?.classList.contains("is-cols-3")).toBe(true);

    // 零违禁裸字符
    for (const btn of Array.from(pageRoot!.querySelectorAll("button"))) {
      expect(btn.textContent).not.toMatch(/[×▾✓]/);
    }

    // 对照组：宿主原生按钮保留宿主样式，零反向污染
    const hostBtn = container.querySelector(".host-native-btn");
    expect(hostBtn).not.toBeNull();
    expect(getComputedStyle(hostBtn!).borderRadius).toBe("22px");
    expect(getComputedStyle(hostBtn!).paddingTop).toBe("14px");
  });

  it("OmniFormPage wideDetail 破栏宽表与 focusDetail 纯 CSS 专注态不卸载节点且支持退出", () => {
    function WideFormDemo() {
      const [focus, setFocus] = useState(false);
      return (
        <OmniFormPage
          title="新建宽表业务单"
          wideDetail
          focusDetail={focus}
          focusBadge="专注明细模式"
          focusSummary={<span>单据：<strong>测试宽单</strong></span>}
          onExitFocusDetail={() => setFocus(false)}
          sections={[
            { id: "sec-head", index: "01", title: "基础资料" },
            { id: "sec-lines", index: "02", title: "产品明细" },
            { id: "sec-eval", index: "03", title: "综合评估" },
          ]}
        >
          <div className="oui-wide-upper">
            <OmniFormSection id="sec-head" index="01" title="基础资料" columns={3}>
              <OmniInput label="单据标题" defaultValue="初始标题" />
            </OmniFormSection>
          </div>
          <OmniFormSection
            id="sec-lines"
            index="02"
            title="产品明细"
            badge="宽表模式"
            columns={1}
            fullBleed
            focusTarget
          >
            <button type="button" onClick={() => setFocus(true)}>
              进入专注
            </button>
          </OmniFormSection>
          <OmniFormSection id="sec-eval" index="03" title="综合评估" columns={1} fullBleed>
            <div>评估摘要</div>
          </OmniFormSection>
        </OmniFormPage>
      );
    }

    const { container } = render(<WideFormDemo />);
    const pageRoot = container.querySelector(".oui-root.oui-form-page")!;
    expect(pageRoot.classList.contains("is-wide-detail")).toBe(true);
    expect(pageRoot.classList.contains("is-focus-detail")).toBe(false);

    const railWrap = pageRoot.querySelector(".oui-rail-wrap")!;
    expect(getComputedStyle(railWrap).position).toBe("static");

    const linesSec = pageRoot.querySelector("#sec-lines")!;
    const evalSec = pageRoot.querySelector("#sec-eval")!;
    expect(linesSec.classList.contains("is-full-bleed")).toBe(true);
    expect(linesSec.classList.contains("is-focus-target")).toBe(true);
    expect(evalSec.classList.contains("is-full-bleed")).toBe(true);
    expect(getComputedStyle(linesSec).gridColumn).toBe("1 / -1");

    // 切换专注态：顶部渲染摘要条，上半区与非目标破栏区通过 CSS 隐藏但不卸载 DOM 输入值
    fireEvent.click(screen.getByRole("button", { name: "进入专注" }));
    expect(pageRoot.classList.contains("is-focus-detail")).toBe(true);
    expect(
      screen.getByRole("region", { name: "专注明细模式上下文" }).textContent,
    ).toContain("测试宽单");
    expect(getComputedStyle(pageRoot.querySelector(".oui-wide-upper")!).display).toBe("none");
    expect(getComputedStyle(evalSec).display).toBe("none");
    expect((screen.getByDisplayValue("初始标题") as HTMLInputElement).value).toBe("初始标题");

    // 点击「退出专注」恢复常规宽表视图
    fireEvent.click(screen.getByRole("button", { name: "退出专注" }));
    expect(pageRoot.classList.contains("is-focus-detail")).toBe(false);
    expect(screen.queryByRole("region", { name: "专注明细模式上下文" })).toBeNull();
  });

  it("OmniFormPage 滚动到底保留点击的分区，手动滚动恢复联动，错误定位扣除吸顶条", () => {
    const { container } = render(
      <div style={{ overflowY: "auto" }}>
        <OmniFormPage title="新建客户" sections={SAMPLE_SECTIONS} errorBanner={{ errors: [
          { label: "手机号", message: "格式错误", fieldId: "phone", sectionId: "sec-contacts" },
        ] }}>
          <OmniFormSection {...SAMPLE_SECTIONS[0]} />
          <OmniFormSection {...SAMPLE_SECTIONS[1]}>
            <div id="phone"><OmniInput label="手机号" /></div>
          </OmniFormSection>
          <OmniFormSection {...SAMPLE_SECTIONS[2]} />
        </OmniFormPage>
      </div>,
    );
    const host = container.firstElementChild as HTMLElement;
    const scrollTo = vi.fn();
    host.scrollTo = scrollTo;
    Object.defineProperties(host, { clientHeight: { value: 400 }, scrollHeight: { value: 1000 } });
    Object.defineProperty(host.querySelector(".oui-form-page")!, "currentCSSZoom", { value: 1.28 });
    Object.defineProperty(host.querySelector(".oui-floating-stack")!, "offsetHeight", { value: 72 });
    for (const [id, top] of Object.entries({ "sec-identity": 0, "sec-contacts": 500, phone: 550, "sec-business": 840 })) {
      host.querySelector(`#${id}`)!.getBoundingClientRect = () => new DOMRect(0, (top - host.scrollTop) * 1.28);
    }

    const business = host.querySelector('[data-target="sec-business"]')!;
    fireEvent.click(business);
    expect(scrollTo).toHaveBeenCalledWith({ top: 600, behavior: "smooth" });
    host.scrollTop = 300;
    fireEvent.scroll(host);
    expect(business.getAttribute("aria-current")).toBe("location");
    host.scrollTop = 600;
    fireEvent.scroll(host);
    fireEvent(host, new Event("scrollend"));
    expect(business.getAttribute("aria-current")).toBe("location");

    host.scrollTop = 480;
    fireEvent.scroll(host);
    expect(host.querySelector('[aria-current="location"]')?.getAttribute("data-target")).toBe("sec-contacts");

    const focus = vi.spyOn(screen.getByRole("textbox", { name: "手机号" }), "focus");
    fireEvent.click(screen.getByRole("button", { name: "手机号：格式错误" }));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 450, behavior: "smooth" });
  });

  it("OmniFormPage 目录切换、草稿恢复/丢弃、报错芯片跳转脉冲、多行明细卡与脏状态未保存守卫闭环", () => {
    const onRestore = vi.fn();
    const onDiscard = vi.fn();
    const onJumpToField = vi.fn();
    const onCloseErr = vi.fn();
    const onAddContact = vi.fn();
    const onCancel = vi.fn();
    const onSaveDraft = vi.fn();
    const onSubmit = vi.fn();

    const errors: OmniFormErrorItem[] = [
      {
        key: "company",
        label: "企业名称",
        message: "请先检索并选择登记主体",
        fieldId: "field-company-name",
        sectionId: "sec-identity",
      },
      {
        key: "contact-0",
        label: "联系人 1",
        message: "手机号格式不正确",
        fieldId: "field-contact-0",
        sectionId: "sec-contacts",
      },
    ];

    const { container, rerender } = render(
      <OmniFormPage
        title="新建客户档案"
        sections={SAMPLE_SECTIONS}
        dirty
        draftBanner={{
          savedAt: "14:20",
          description: "草稿含 2 处未提交修改",
          baseChangedWarning: "远端基础记录在 14:15 已被其他成员更新",
          onRestore,
          onDiscard,
        }}
        errorBanner={{
          errors,
          onJumpToField,
          onClose: onCloseErr,
        }}
        onCancel={onCancel}
        onSaveDraft={onSaveDraft}
        onSubmit={onSubmit}
      >
        <OmniFormSection id="sec-identity" index="01" title="主体与登记信息">
          <div id="field-company-name">
            <OmniInput label="企业名称" required error="请先检索并选择登记主体" />
          </div>
        </OmniFormSection>
        <OmniFormSection id="sec-contacts" index="02" title="联系人">
          <OmniRepeatableCardGroup
            items={[{ id: "r1", name: "赵志刚" }]}
            getItemKey={(it) => it.id}
            getItemId={() => "field-contact-0"}
            isItemError={() => true}
            renderCardHeader={(_, idx) => <strong>{`联系人 ${idx + 1}`}</strong>}
            renderItem={(it) => <OmniInput label="姓名" defaultValue={it.name} />}
            onAdd={onAddContact}
            addLabel="添加联系人"
            hint="支持添加多位业务对接人"
          />
        </OmniFormSection>
      </OmniFormPage>,
    );

    // 1. 草稿提示卡含保存时间与远端变更警告，操作回调正确
    expect(screen.getByText("保存于 14:20")).not.toBeNull();
    expect(
      screen.getByText("远端基础记录在 14:15 已被其他成员更新"),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "恢复草稿" }));
    fireEvent.click(screen.getByRole("button", { name: "丢弃草稿" }));
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);

    // 2. 右侧目录自动点亮含错分区的红点（.has-err）
    const identityToc = container.querySelector('.oui-toc-link[data-target="sec-identity"]');
    const contactsToc = container.querySelector('.oui-toc-link[data-target="sec-contacts"]');
    const businessToc = container.querySelector('.oui-toc-link[data-target="sec-business"]');
    expect(identityToc?.classList.contains("has-err")).toBe(true);
    expect(contactsToc?.classList.contains("has-err")).toBe(true);
    expect(businessToc?.classList.contains("has-err")).toBe(false);

    // 点击目录切换激活态
    fireEvent.click(businessToc!);
    expect(businessToc?.classList.contains("is-active")).toBe(true);
    expect(identityToc?.classList.contains("is-active")).toBe(false);

    // 3. 点击报错芯片触发 onJumpToField、切回目标目录并为目标字段挂载 .is-pulse
    const chip = screen.getByRole("button", {
      name: "企业名称：请先检索并选择登记主体",
    });
    fireEvent.click(chip);
    expect(onJumpToField).toHaveBeenCalledWith(errors[0]);
    expect(identityToc?.classList.contains("is-active")).toBe(true);
    const pulsedField = container.querySelector("#field-company-name .oui-field");
    expect(pulsedField?.classList.contains("is-pulse")).toBe(true);

    // 关闭报错条
    fireEvent.click(screen.getByRole("button", { name: "关闭报错提示" }));
    expect(onCloseErr).toHaveBeenCalledTimes(1);

    // 4. 多行明细卡错误红框与新增按钮
    expect(container.querySelector("#field-contact-0.oui-contact-card.is-err-card")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "添加联系人" }));
    expect(onAddContact).toHaveBeenCalledTimes(1);

    // 5. 脏态圆点 + 点击取消拦截弹出未保存守卫（ESC 留在当前，Enter 不误丢弃，点放弃修改才触发 onCancel）
    expect(container.querySelector(".oui-status-dot.is-dirty")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).not.toBeNull();
    expect(screen.getByText("存在未保存的修改")).not.toBeNull();

    // 按 Enter 绝不误触发放弃
    fireEvent.keyDown(document, { key: "Enter" });
    expect(onCancel).not.toHaveBeenCalled();

    // 按 ESC 安全回到编辑态
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();

    // 再次点取消并确认「放弃修改」
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fireEvent.click(screen.getByRole("button", { name: "放弃修改" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    // 6. 非脏态下点击取消直接调用 onCancel，不弹出守卫
    onCancel.mockClear();
    rerender(
      <OmniFormPage
        title="新建客户档案"
        sections={SAMPLE_SECTIONS}
        dirty={false}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("OmniFormErrorBanner 纯 message 兜底模式与 OmniUnsavedGuardModal 独立使用", () => {
    const onStay = vi.fn();
    const onDiscard = vi.fn();

    render(
      <div className="oui-root" data-oui="1">
        <OmniFormErrorBanner message="服务端保存超时，请稍后重试" />
        <OmniUnsavedGuardModal open onStay={onStay} onDiscard={onDiscard} />
      </div>,
    );

    expect(screen.getByText("服务端保存超时，请稍后重试")).not.toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("抽屉和未保存守卫逐层循环焦点，继续编辑归还来源，放弃后归还外部按钮", () => {
    function Editor() {
      const [open, setOpen] = useState(false);
      const [value, setValue] = useState("");
      return (
        <>
          <button onClick={() => setOpen(true)}>编辑记录</button>
          <OmniDrawerForm open={open} title="编辑" dirty={Boolean(value)} onClose={() => setOpen(false)}>
            <input disabled />
            <div style={{ display: "none" }}><input /></div>
            <input aria-label="主题" value={value} onChange={e => setValue(e.target.value)} />
          </OmniDrawerForm>
          <button>背景按钮</button>
        </>
      );
    }
    render(<StrictMode><Editor /></StrictMode>);
    const trigger = screen.getByText("编辑记录");
    trigger.focus();
    fireEvent.click(trigger);
    const field = screen.getByLabelText("主题");
    const close = screen.getByLabelText("关闭抽屉");
    const cancel = screen.getByText("取消");
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "询价" } });
    screen.getByText("背景按钮").focus();
    expect(document.activeElement).toBe(field);
    close.focus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    field.focus();
    fireEvent.keyDown(field, { key: "Escape", isComposing: true });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    fireEvent.keyDown(field, { key: "Escape" });
    const stay = screen.getByText("继续编辑");
    const discard = screen.getByText("放弃修改");
    expect(document.activeElement).toBe(stay);
    fireEvent.keyDown(stay, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(discard);
    trigger.focus();
    expect(document.activeElement).toBe(discard);
    fireEvent.keyDown(discard, { key: "Tab" });
    expect(document.activeElement).toBe(stay);
    fireEvent.keyDown(stay, { key: "Escape" });
    expect(document.activeElement).toBe(field);
    expect(screen.getByDisplayValue("询价")).toBe(field);

    cancel.focus();
    fireEvent.click(cancel);
    fireEvent.click(screen.getByText("继续编辑"));
    expect(document.activeElement).toBe(cancel);
    fireEvent.click(cancel);
    fireEvent.click(screen.getByText("放弃修改"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("保留子字段 autoFocus，抽屉直接卸载也能归还焦点", () => {
    render(<button>新建记录</button>);
    const trigger = screen.getByText("新建记录");
    trigger.focus();
    const drawer = render(
      <OmniDrawerForm open title="新建" onClose={vi.fn()}>
        <input aria-label="名称" />
        <input aria-label="编号" autoFocus />
      </OmniDrawerForm>,
    );
    expect(document.activeElement).toBe(screen.getByLabelText("编号"));
    drawer.unmount();
    expect(document.activeElement).toBe(trigger);
  });

  it("独立守卫重新渲染不重置焦点，卸载时归还原按钮", () => {
    render(<button>退出页面</button>);
    const trigger = screen.getByText("退出页面");
    trigger.focus();
    const guard = () => <OmniUnsavedGuardModal open onStay={vi.fn()} onDiscard={vi.fn()} />;
    const view = render(<StrictMode>{guard()}</StrictMode>);
    expect(document.activeElement).toBe(screen.getByText("继续编辑"));
    const discard = screen.getByText("放弃修改");
    discard.focus();
    view.rerender(<StrictMode>{guard()}</StrictMode>);
    expect(document.activeElement).toBe(discard);
    view.unmount();
    expect(document.activeElement).toBe(trigger);
  });

  it("抽屉只接纳自身多选和日期浮层，Esc 优先交给浮层与更高的 Modal", () => {
    const onClose = vi.fn();
    render(
      <>
        <OmniDrawerForm open title="编辑" onClose={onClose}>
          <OmniMultiSelect label="产品" options={[{ value: "motor", label: "电机" }]} />
          <button data-popupid="calendar" aria-expanded="true">日期</button>
        </OmniDrawerForm>
        <div id="calendar" role="dialog"><button>今天</button></div>
        <div className="oui-portal" data-oui-portal="1" role="dialog"><button>其他页签菜单</button></div>
      </>,
    );
    const picker = screen.getByRole("combobox");
    picker.focus();
    fireEvent.keyDown(picker, { key: "Enter" });
    const search = screen.getByRole("searchbox");
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: "Escape" });
    expect(document.activeElement).toBe(picker);
    expect(onClose).not.toHaveBeenCalled();
    screen.getByText("其他页签菜单").focus();
    expect(document.activeElement).toBe(picker);

    const today = screen.getByText("今天");
    today.focus();
    expect(document.activeElement).toBe(today);
    expect(fireEvent.keyDown(today, { key: "Escape" })).toBe(true);
    const modal = render(<div role="dialog" aria-modal="true"><button>审批详情</button></div>);
    const higher = screen.getByText("审批详情");
    higher.focus();
    expect(document.activeElement).toBe(higher);
    expect(fireEvent.keyDown(higher, { key: "Escape" })).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    modal.unmount();
    picker.focus();
    fireEvent.keyDown(picker, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("单日期点击展开，Esc 仅收起日历并保留值，再按才退出抽屉", async () => {
    const onClose = vi.fn();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <OmniDrawerForm open title="编辑" onClose={onClose}>
        <OmniDatePicker label="计划日期" value="2026-12-15" format="yyyy-MM-dd"
          onChange={onChange} onOpenChange={onOpenChange} />
      </OmniDrawerForm>,
    );
    const input = screen.getByLabelText("计划日期");
    const trigger = input.closest('[role="combobox"]')!;
    input.focus();
    fireEvent.click(input);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    expect(screen.getByRole("grid")).not.toBeNull();
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("2026-12-15")).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("点击日历选定日期后焦点回到输入框，外部按下鼠标关闭时不抢焦点", async () => {
    const onClose = vi.fn();
    render(
      <OmniDrawerForm open title="跟进" onClose={onClose}>
        <input aria-label="主题" />
        <OmniDatePicker label="计划日期" defaultValue="2026-12-15" format="yyyy-MM-dd" />
      </OmniDrawerForm>,
    );
    const input = screen.getByLabelText("计划日期");
    const trigger = input.closest('[role="combobox"]')!;
    const subject = screen.getByLabelText("主题");
    input.focus();
    fireEvent.keyDown(input, { key: "ArrowDown", altKey: true });
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    const day = screen.getByRole("gridcell", { name: "2026-12-23" });
    const popup = day.closest('[role="dialog"]')!;
    fireEvent.mouseDown(day);
    act(() => day.focus());
    expect(document.activeElement).toBe(day);
    fireEvent.click(day);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    finishCalendarExit(popup);
    expect(screen.getByDisplayValue("2026-12-23")).toBe(input);
    expect(document.activeElement).toBe(input);

    fireEvent.click(input);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    const selected = screen.getByRole("gridcell", { name: "2026-12-23" });
    act(() => selected.focus());
    fireEvent.mouseDown(subject);
    expect(document.activeElement).not.toBe(input);
    act(() => subject.focus());
    expect(document.activeElement).toBe(subject);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("脏抽屉从日期 Tab 到取消后收起日历，Esc 只打开未保存守卫", async () => {
    const onClose = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <OmniDrawerForm open dirty title="编辑" onClose={onClose}>
        <OmniDatePicker label="计划日期" onOpenChange={onOpenChange} />
      </OmniDrawerForm>,
    );
    const input = screen.getByLabelText("计划日期");
    const trigger = input.closest('[role="combobox"]')!;
    const cancel = screen.getByText("取消");
    input.focus();
    fireEvent.click(input);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    const popup = screen.getByRole("grid").closest('[role="dialog"]')!;
    // jsdom 不执行原生 Tab 移焦和 CSS 动画，分别交付焦点和离场完成事件。
    expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(true);
    act(() => cancel.focus());
    expect(document.activeElement).toBe(cancel);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    finishCalendarExit(popup);
    fireEvent.keyDown(cancel, { key: "Escape" });
    expect(screen.queryByRole("grid")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("继续编辑"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Shift+Tab 离开日期控件后焦点留在前一字段", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <input aria-label="主题" />
        <OmniDatePicker label="计划日期" onOpenChange={onOpenChange} />
      </>,
    );
    const input = screen.getByLabelText("计划日期");
    const trigger = input.closest<HTMLElement>('[role="combobox"]')!;
    const previous = screen.getByLabelText("主题");
    input.focus();
    fireEvent.click(input);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.keyDown(input, { key: "Tab", shiftKey: true });
    act(() => trigger.focus());
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    fireEvent.keyDown(trigger, { key: "Tab", shiftKey: true });
    act(() => previous.focus());
    expect(document.activeElement).toBe(previous);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("范围日期 Alt+下键展开，Portal 内 Esc 归还结束日期且不提交或关闭抽屉", async () => {
    const onClose = vi.fn();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    const stage = render(<div data-testid="date-stage" />).getByTestId("date-stage");
    render(
      <OmniDrawerForm open title="编辑" onClose={onClose}>
        <OmniDateRangePicker label="有效期" defaultValue={["2026-12-15", "2026-12-18"]}
          format="yyyy-MM-dd" onChange={onChange} onOpenChange={onOpenChange}
          getPopupContainer={() => stage} />
      </OmniDrawerForm>,
    );
    const end = screen.getByPlaceholderText("结束日期");
    const trigger = end.closest('[role="combobox"]')!;
    act(() => end.focus());
    fireEvent.keyDown(end, { key: "ArrowDown" });
    fireEvent.keyDown(end, { key: "ArrowDown", altKey: true, keyCode: 229 });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(end, { key: "ArrowDown", altKey: true });
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    const start = screen.getByPlaceholderText("开始日期");
    fireEvent.keyDown(end, { key: "Tab", shiftKey: true });
    act(() => start.focus());
    fireEvent.keyDown(start, { key: "Tab" });
    act(() => end.focus());
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    const cell = stage.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!;
    fireEvent.keyDown(end, { key: "Tab" });
    act(() => cell.focus());
    expect(document.activeElement).toBe(cell);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    fireEvent.keyDown(cell, { key: "Escape" });
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
    expect(document.activeElement).toBe(end);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("2026-12-18")).toBe(end);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(end, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("日期面板刚打开即按 Esc，抽屉不在 Semi 定位完成前抢先关闭", () => {
    const onClose = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <OmniDrawerForm open title="编辑" onClose={onClose}>
        <OmniDatePicker label="日期" onOpenChange={onOpenChange} />
      </OmniDrawerForm>,
    );
    const input = screen.getByLabelText("日期");
    input.focus();
    fireEvent.keyDown(input, { key: "ArrowDown", altKey: true });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("提交中无可用控件时聚焦面板，隐藏页签不抢焦点和 Esc", () => {
    const onClose = vi.fn();
    const hiddenClose = vi.fn();
    const view = (busy: boolean) => (
      <>
        <OmniDrawerForm open title="编辑" submitting={busy} onClose={onClose}>
          <input aria-label="金额" />
        </OmniDrawerForm>
        <div hidden><OmniDrawerForm open title="保活" onClose={hiddenClose} /></div>
      </>
    );
    const { rerender } = render(view(true));
    const panel = screen.getByRole("dialog", { name: "编辑" });
    expect(document.activeElement).toBe(panel);
    expect(fireEvent.keyDown(panel, { key: "Tab" })).toBe(false);
    expect(document.activeElement).toBe(panel);
    fireEvent.keyDown(panel, { key: "Escape" });
    fireEvent.click(screen.getAllByTestId("oui-drawer-mask")[0]);
    expect(onClose).not.toHaveBeenCalled();
    rerender(view(false));
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(hiddenClose).not.toHaveBeenCalled();
  });

  it("OmniDrawerForm：560px 默认宽度 / lg 34px 控件尺寸 / #f3f5f8 头部与脏态遮罩锁定防误关", () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const onMaskBlocked = vi.fn();

    const { container, rerender } = render(
      <div style={{ position: "relative", width: 960, height: 700 }}>
        <OmniDrawerForm
          open
          title="快速写跟进"
          subtitleBadge="560px 页签内抽屉"
          description="补充拜访纪要与下次回访计划，提交后同步客户动态"
          dirty={false}
          onClose={onClose}
          onSubmit={onSubmit}
          floatingBanner={<OmniFormErrorBanner message="请补齐必填项" />}
        >
          <OmniDrawerSection index="01" title="跟进记录" description="填写本次沟通要点">
            <OmniInput label="跟进主题" size="lg" defaultValue="样品温升评审" />
          </OmniDrawerSection>
        </OmniDrawerForm>
      </div>,
    );

    const layer = container.querySelector(".oui-root.oui-drawer-layer");
    const panel = container.querySelector(".oui-root.oui-drawer-panel");
    const head = panel?.querySelector(".oui-drawer-head");
    const titleEl = panel?.querySelector(".oui-drawer-title");
    const submitBtn = screen.getByRole("button", { name: "保存" });

    expect(layer).not.toBeNull();
    expect(layer!.getAttribute("data-oui")).toBe("1");
    expect(getComputedStyle(layer!).position).toBe("absolute");

    expect(panel).not.toBeNull();
    expect(panel!.getAttribute("data-oui")).toBe("1");
    expect(panel!.getAttribute("data-oui-size")).toBe("lg");
    expect(resolveCssValue(panel!, "width")).toBe("560px");
    expect(resolveCssValue(panel!, "--oui-height")).toBe("34px");

    // Header 规格：#f3f5f8 背景 + 16px / 600 标题
    expect(getComputedStyle(head!).backgroundColor).toBe("rgb(243, 245, 248)");
    expect(getComputedStyle(titleEl!).fontSize).toBe("16px");
    expect(getComputedStyle(titleEl!).fontWeight).toBe("600");

    // lg 档位按钮 34px 高 + 2px 微圆角
    expect(getComputedStyle(submitBtn).height).toBe("34px");
    expect(resolveCssValue(submitBtn, "border-radius")).toBe("2px");

    // 1. 非脏态点击遮罩直接关闭
    fireEvent.click(screen.getByTestId("oui-drawer-mask"));
    expect(onClose).toHaveBeenCalledTimes(1);

    // 2. 脏态 + 传入 onMaskBlocked：点击遮罩严禁直接关闭，回调 onMaskBlocked
    onClose.mockClear();
    rerender(
      <div style={{ position: "relative", width: 960, height: 700 }}>
        <OmniDrawerForm
          open
          title="快速写跟进"
          dirty
          onClose={onClose}
          onSubmit={onSubmit}
          onMaskBlocked={onMaskBlocked}
        >
          <OmniDrawerSection index="01" title="跟进记录" columns={1}>
            <OmniInput label="跟进主题" size="lg" />
          </OmniDrawerSection>
        </OmniDrawerForm>
      </div>,
    );

    fireEvent.click(screen.getByTestId("oui-drawer-mask"));
    expect(onClose).not.toHaveBeenCalled();
    expect(onMaskBlocked).toHaveBeenCalledTimes(1);

    // 3. 脏态 + 未传 onMaskBlocked（默认 guardOnClose=true）：点击遮罩弹出内置未保存守卫，确认放弃后才关闭
    rerender(
      <div style={{ position: "relative", width: 960, height: 700 }}>
        <OmniDrawerForm
          open
          title="快速写跟进"
          dirty
          onClose={onClose}
          onSubmit={onSubmit}
        >
          <OmniDrawerSection index="01" title="跟进记录">
            <OmniInput label="跟进主题" size="lg" />
          </OmniDrawerSection>
        </OmniDrawerForm>
      </div>,
    );

    fireEvent.click(screen.getByTestId("oui-drawer-mask"));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "放弃修改" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("OmniLookupInput 主体检索回填：候选列表选择、禁用项拦截、未核验虚线态与详情网格 Popover 展开", () => {
    const onSearch = vi.fn();
    const onSelectCandidate = vi.fn();
    const onRefreshDetail = vi.fn();
    const onClearVerification = vi.fn();

    const { container, rerender } = render(
      <OmniLookupInput
        label="企业名称"
        required
        value="华东精密"
        actionLabel="检索工商"
        candidates={LOOKUP_CANDIDATES}
        selectedCandidateId="91000000TEST00011K"
        onSearch={onSearch}
        onSelectCandidate={onSelectCandidate}
        verifiedSummary={null}
        unverifiedHint="暂未关联工商主体，请点击右侧检索"
        emptyActionLabel="立即检索"
      />,
    );

    // 1. 未核验虚线摘要条
    const emptyBar = container.querySelector(".oui-reg-bar.is-empty");
    expect(emptyBar).not.toBeNull();
    expect(emptyBar!.textContent).toContain("暂未关联工商主体，请点击右侧检索");

    // 2. 点击融合后缀动作按钮「检索工商」触发 onSearch 并展开带双锁的候选 Popover
    fireEvent.click(screen.getByRole("button", { name: "检索工商" }));
    expect(onSearch).toHaveBeenCalledWith("华东精密");

    const portal = document.querySelector('.oui-portal[data-oui-portal="1"].oui-reg-portal');
    expect(portal).not.toBeNull();
    const options = Array.from(portal!.querySelectorAll<HTMLButtonElement>(".oui-reg-opt"));
    expect(options).toHaveLength(3);

    // 禁用项（已注销）不可选中
    expect(options[2].disabled).toBe(true);
    fireEvent.click(options[2]);
    expect(onSelectCandidate).not.toHaveBeenCalled();

    // 点击正常候选回填并触发回调
    fireEvent.click(options[1]);
    expect(onSelectCandidate).toHaveBeenCalledTimes(1);
    expect(onSelectCandidate).toHaveBeenCalledWith(LOOKUP_CANDIDATES[1]);

    // 3. 切换为已核验摘要态并展开详情 Popover（校验 dt 124px 不换行与 wide/mono 标记）
    rerender(
      <OmniLookupInput
        label="企业名称"
        required
        value="华东精密装备制造有限公司"
        actionLabel="检索工商"
        candidates={LOOKUP_CANDIDATES}
        selectedCandidateId="91000000TEST00011K"
        onSearch={onSearch}
        onSelectCandidate={onSelectCandidate}
        verifiedSummary={{
          badgeText: "已选择登记主体",
          statusText: "存续",
          statusTone: "active",
          codeText: "91000000TEST00011K",
          factsText: "法人：张明远 · 注册资本：5,000 万元",
          detailTitle: "主体登记信息",
          detailFields: DETAIL_FIELDS,
          onRefreshDetail,
          onClearVerification,
        }}
      />,
    );

    const verifiedBar = container.querySelector(".oui-reg-bar:not(.is-empty)");
    expect(verifiedBar).not.toBeNull();
    expect(verifiedBar!.textContent).toContain("已选择登记主体");
    expect(verifiedBar!.textContent).toContain("91000000TEST00011K");

    // 展开详情 Popover
    fireEvent.click(screen.getByRole("button", { name: "查看详情" }));
    const detailPortal = document.querySelector(
      '.oui-portal[data-oui-portal="1"].oui-reg-detail-portal',
    );
    expect(detailPortal).not.toBeNull();
    expect(detailPortal!.textContent).toContain("主体登记信息");

    const dtEl = detailPortal!.querySelector(".oui-reg-dl dt");
    expect(dtEl).not.toBeNull();
    expect(getComputedStyle(dtEl!).whiteSpace).toBe("nowrap");

    const wideRow = detailPortal!.querySelector(".oui-reg-dl-row.is-wide");
    expect(wideRow).not.toBeNull();
    expect(wideRow!.textContent).toContain("注册地址");

    const monoDd = detailPortal!.querySelector(".oui-reg-dl dd.is-mono");
    expect(monoDd?.textContent).toBe("91000000TEST00011K");

    // 详情内刷新与摘要条清除回调
    fireEvent.click(screen.getByRole("button", { name: "刷新信息" }));
    expect(onRefreshDetail).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "清除" }));
    expect(onClearVerification).toHaveBeenCalledTimes(1);
  });

  it("OmniUpload 上传家族在恶劣宿主污染下视觉隐藏原生 file input、锁定 14px/700ms 清晰入场、支持真实平滑进度且无假百分比", () => {
    const onSelectFiles = vi.fn();
    const onRemove = vi.fn();
    const onSelectImage = vi.fn();
    const onMove = vi.fn();
    const onWallRemove = vi.fn();

    const { container, rerender } = render(
      <div>
        <OmniFileUpload
          label="付款凭证"
          required
          hint="支持 PNG、JPG、PDF，最大 100MB"
          inputAriaLabel="上传付款凭证"
          uploading
          progress={null}
          items={[]}
          onSelectFiles={onSelectFiles}
          onRemove={onRemove}
        />
        <OmniImageUpload
          value="https://cdn.example.com/logo.png"
          label="品牌图标"
          previewAlt="品牌图标预览"
          fileInputLabel="选择品牌图标"
          onSelectFile={onSelectImage}
        />
        <OmniImageWallUpload
          items={[
            { key: "img-1", url: "https://cdn.example.com/p1.png", alt: "主图 1" },
            { key: "img-2", url: "https://cdn.example.com/p2.png", alt: "附图 2" },
          ]}
          maxCount={5}
          inputAriaLabel="上传产品图片"
          onSelectFiles={onSelectFiles}
          onMove={onMove}
          onRemove={onWallRemove}
        />
      </div>,
    );

    // 1. 严禁裸露原生 file input：稳压宿主 input { width: 100%; height: 48px } 污染
    const nativeInput = screen.getByLabelText("上传付款凭证") as HTMLInputElement;
    expect(getComputedStyle(nativeInput).width).toBe("1px");
    expect(getComputedStyle(nativeInput).height).toBe("1px");

    // 2. 无真实进度时不编造假百分比，仅渲染不确定态进度轨
    const indeterminateFill = container.querySelector(".oui-upload-progress-fill.is-indeterminate");
    expect(indeterminateFill).not.toBeNull();
    expect(screen.getByRole("status").textContent).toBe("上传中…");

    // 3. 传入真实进度后展示精确百分比且不跳格（有 width transition）
    rerender(
      <div>
        <OmniFileUpload
          label="付款凭证"
          required
          hint="支持 PNG、JPG、PDF，最大 100MB"
          inputAriaLabel="上传付款凭证"
          uploading
          progress={64}
          items={[
            {
              key: "f1",
              name: "转账回单.pdf",
              url: "https://cdn.example.com/receipt.pdf",
              size: 204800,
              ext: "pdf",
            },
          ]}
          onSelectFiles={onSelectFiles}
          onRemove={onRemove}
          removeAriaLabel="清除付款凭证"
        />
        <OmniImageUpload
          value="https://cdn.example.com/logo.png"
          label="品牌图标"
          previewAlt="品牌图标预览"
          fileInputLabel="选择品牌图标"
          onSelectFile={onSelectImage}
        />
        <OmniImageWallUpload
          items={[
            { key: "img-1", url: "https://cdn.example.com/p1.png", alt: "主图 1" },
            { key: "img-2", url: "https://cdn.example.com/p2.png", alt: "附图 2" },
          ]}
          maxCount={5}
          inputAriaLabel="上传产品图片"
          onSelectFiles={onSelectFiles}
          onMove={onMove}
          onRemove={onWallRemove}
        />
      </div>,
    );

    const progressFill = container.querySelector(".oui-upload-progress-fill") as HTMLElement;
    expect(progressFill.classList.contains("is-indeterminate")).toBe(false);
    expect(progressFill.style.width).toBe("64%");
    expect(screen.getByRole("status").textContent).toBe("上传中… 64%");

    // 4. 图片入场锁定 14px 初始模糊 + 700ms 过渡
    const previewImg = screen.getByRole("img", { name: "品牌图标预览" });
    expect(previewImg.classList.contains("is-blur-enter")).toBe(true);
    expect(getComputedStyle(previewImg).filter).toContain("blur(14px)");
    expect(getComputedStyle(previewImg).transition).toContain("700ms");

    // 5. 多图主图墙主图徽标与纯文字操作按钮受护盾保护（非宿主 22px 圆角）
    expect(screen.getByText("主图")).not.toBeNull();
    const moveNextBtn = screen.getByRole("button", { name: "图片 1 后移" });
    expect(getComputedStyle(moveNextBtn).borderRadius).toBe("2px");
    fireEvent.click(moveNextBtn);
    expect(onMove).toHaveBeenCalledWith(0, 1);

    fireEvent.click(screen.getByRole("button", { name: "删除图片 2" }));
    expect(onWallRemove).toHaveBeenCalledWith(1);

    // 6. 选文件与清除回调正常
    const sampleFile = new File(["pdf"], "voucher.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("上传付款凭证"), {
      target: { files: [sampleFile] },
    });
    expect(onSelectFiles).toHaveBeenCalledWith([sampleFile]);
  });

  it("OmniCategorizedUpload 分类直传窄槽在恶劣宿主污染下保持 3 列窄槽、零裸字符、按槽直传、贴底换类浮层、跨栏拖拽、就地改名与移除", () => {
    type Cat = "REQUIREMENT" | "SOLUTION" | "REVIEW";
    const categories: OmniUploadCategoryDef<Cat>[] = [
      { key: "REQUIREMENT", label: "需求附件", hint: "需求、BOM、工况图", tone: "blue" },
      { key: "SOLUTION", label: "方案说明", hint: "选型书、对比表、CAD", tone: "cyan" },
      { key: "REVIEW", label: "评审资料", hint: "评审记录、测试报告", tone: "amber" },
    ];
    const items: OmniCategorizedUploadItem<Cat>[] = [
      {
        key: "att-1",
        category: "SOLUTION",
        title: "sample-solution-spec.pdf",
        fileName: "sample-solution-spec.pdf",
        size: 594,
        mimeType: "application/pdf",
      },
    ];

    const onSelectFiles = vi.fn();
    const onChangeCategory = vi.fn();
    const onRename = vi.fn();
    const onPreview = vi.fn();
    const onRemove = vi.fn();

    const { container } = render(
      <OmniCategorizedUpload<Cat>
        label="方案附件资料"
        description="按分类直接拖入对应槽位"
        hint="PDF / 图片 / CAD / Office ≤ 20MB"
        maxCount={100}
        categories={categories}
        items={items}
        uploading="REQUIREMENT"
        progress={48}
        onSelectFiles={onSelectFiles}
        onChangeCategory={onChangeCategory}
        onRename={onRename}
        onPreview={onPreview}
        onRemove={onRemove}
      />,
    );

    const root = container.querySelector('.oui-root[data-oui="1"].oui-cat-upload');
    expect(root).not.toBeNull();

    // 1. 默认按 3 类生成 3 列并排网格，严禁裸露原生 file input，按钮无违禁裸符号
    const grid = root!.querySelector(".oui-cat-upload-grid.is-cols-3");
    expect(grid).not.toBeNull();
    expect(root!.querySelectorAll(".oui-cat-slot")).toHaveLength(3);

    const reqInput = screen.getByLabelText("上传需求附件", { selector: "input[type='file']" });
    expect(getComputedStyle(reqInput).width).toBe("1px");
    expect(getComputedStyle(reqInput).height).toBe("1px");

    for (const btn of Array.from(root!.querySelectorAll("button"))) {
      expect(btn.textContent).not.toMatch(/[×▾✓✎⌄]/);
    }

    // 2. 槽位级真实进度条渲染在目标分类槽内
    const reqSlot = root!.querySelector('.oui-cat-slot[data-category="REQUIREMENT"]')!;
    expect(reqSlot.querySelector(".oui-cat-slot-progress")).not.toBeNull();
    expect(reqSlot.textContent).toContain("48%");

    // 3. 重新渲染为非上传态，验证按槽选文件、就地改名、预览、贴底换类浮层、跨栏拖拽与移除
    cleanup();
    const { container: c2 } = render(
      <OmniCategorizedUpload<Cat>
        label="方案附件资料"
        maxCount={100}
        categories={categories}
        items={items}
        onSelectFiles={onSelectFiles}
        onChangeCategory={onChangeCategory}
        onRename={onRename}
        onPreview={onPreview}
        onRemove={onRemove}
      />,
    );

    // 按槽上传文件
    const pdf = new File(["pdf"], "bom.pdf", { type: "application/pdf" });
    fireEvent.change(
      screen.getByLabelText("上传需求附件", { selector: "input[type='file']" }),
      { target: { files: [pdf] } },
    );
    expect(onSelectFiles).toHaveBeenCalledWith("REQUIREMENT", [pdf]);

    // 点击「预览」
    fireEvent.click(screen.getByRole("button", { name: "预览" }));
    expect(onPreview).toHaveBeenCalledWith(items[0]);

    // 点击「换类」展开双锁 .oui-portal[data-oui-portal="1"] 贴底菜单并切换至评审资料
    fireEvent.click(screen.getByRole("button", { name: "更换「sample-solution-spec.pdf」的分类" }));
    const portalMenu = document.querySelector('.oui-portal[data-oui-portal="1"].oui-cat-menu');
    expect(portalMenu).not.toBeNull();
    expect(getComputedStyle(portalMenu!.closest(".semi-popover-wrapper")!).pointerEvents).toBe("auto");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "评审资料" }));
    expect(onChangeCategory).toHaveBeenCalledWith(items[0], "REVIEW");

    // 跨栏拖拽换分类
    const dragItem = c2.querySelector(".oui-cat-item")!;
    const targetSlot = c2.querySelector('.oui-cat-slot[data-category="REQUIREMENT"]')!;
    const dt = {
      effectAllowed: "move",
      setData: vi.fn(),
      getData: vi.fn(() => "att-1"),
      files: [],
    };
    fireEvent.dragStart(dragItem, { dataTransfer: dt });
    fireEvent.dragOver(targetSlot, { dataTransfer: dt });
    fireEvent.drop(targetSlot, { dataTransfer: dt });
    expect(onChangeCategory).toHaveBeenCalledWith(items[0], "REQUIREMENT");

    // 就地重命名（Enter 提交）
    fireEvent.click(screen.getByRole("button", { name: "重命名 sample-solution-spec.pdf" }));
    const renameInput = screen.getByLabelText("编辑附件名称 sample-solution-spec.pdf");
    fireEvent.change(renameInput, { target: { value: "M12连接器推荐方案书.pdf" } });
    fireEvent.keyDown(renameInput, { key: "Enter" });
    expect(onRename).toHaveBeenCalledWith(items[0], "M12连接器推荐方案书.pdf");

    // 移除附件
    fireEvent.click(screen.getByRole("button", { name: "移除 sample-solution-spec.pdf" }));
    expect(onRemove).toHaveBeenCalledWith(items[0]);
  });
});
