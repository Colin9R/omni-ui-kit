import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OmniCascader, OmniDrawerForm, OmniMultiSelect, OmniOrgMemberPicker, OmniTreeSelect } from "../components";

afterEach(cleanup);

function press(key: string) {
  return fireEvent.keyDown(document.activeElement!, { key });
}

function openPicker(key = "Enter", width = 320) {
  const trigger = screen.getByRole("combobox");
  Object.defineProperty(trigger, "offsetWidth", { value: width });
  trigger.focus();
  press(key);
  const panel = document.getElementById(trigger.getAttribute("aria-controls")!)!;
  expect(panel.contains(document.activeElement)).toBe(true);
  return { trigger, panel };
}

describe("自写选择器键盘操作", () => {
  it.each([
    ["产品", <OmniMultiSelect label="产品" options={[{ value: "a", label: "甲" }]} />],
    ["地区", <OmniCascader label="地区" options={[{ value: "a", label: "甲" }]} />],
    ["成员", <OmniOrgMemberPicker label="成员" displayMode="modal"
      departments={[{ id: "a", name: "甲组", members: [{ id: "1", name: "甲" }] }]} />],
  ] as const)("StrictMode 重挂后抽屉中的%s可导航、关闭、再打开", async (label, picker) => {
    const close = vi.fn();
    render(
      <StrictMode>
        <OmniDrawerForm open title="编辑" onClose={close}>{picker}</OmniDrawerForm>
      </StrictMode>,
    );
    const trigger = screen.getByRole("combobox", { name: label });
    const drawer = screen.getByRole("dialog", { name: "编辑" });
    trigger.focus();
    for (let attempt = 0; attempt < 2; attempt++) {
      press("Enter");
      const panel = screen.getByRole("dialog", { name: label });
      expect(panel.id).toBe(trigger.getAttribute("aria-controls"));
      expect(screen.getAllByRole("dialog")).toHaveLength(2);
      expect(drawer.getAttribute("aria-label")).toBe("编辑");
      const search = within(panel).getByRole("searchbox");
      await waitFor(() => expect(document.activeElement).toBe(search));
      press("ArrowDown");
      expect(document.activeElement).toBe(within(panel).getByRole("option"));
      press("Escape");
      expect(close).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(trigger);
      expect(!panel.isConnected || panel.hasAttribute("inert")).toBe(true);
    }
  });

  it("多选按实际分组顺序跳过禁用项，保留输入法和文本编辑，Esc 只关闭本层", () => {
    const change = vi.fn();
    const outerKey = vi.fn();
    render(
      <div onKeyDown={outerKey}>
        <OmniMultiSelect label="产品" onChange={change} options={[
          { value: "a", label: "甲", group: "材料" },
          { value: "b", label: "乙", group: "设备" },
          { value: "c", label: "丙", group: "材料", disabled: true },
          { value: "d", label: "丁", group: "材料" },
        ]} />
      </div>,
    );
    const { panel, trigger } = openPicker("ArrowDown");
    expect(trigger.parentElement!.closest('[tabindex="0"]')).toBeNull();
    expect(panel.style.width).toBe("320px");
    const input = within(panel).getByRole("searchbox");
    expect(document.activeElement).toBe(input);
    expect(press(" ")).toBe(true);
    expect(press("ArrowLeft")).toBe(true);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Escape", keyCode: 229 });
    expect(change).not.toHaveBeenCalled();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    press("ArrowDown");
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("丁");
    press(" ");
    expect(change).toHaveBeenLastCalledWith(["d"], [expect.objectContaining({ value: "d" })]);
    outerKey.mockClear();
    press("Escape");
    expect(outerKey).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    press("Enter");
    expect(document.activeElement?.getAttribute("role")).toBe("searchbox");
    press("Escape");
    const remove = within(trigger).getByRole("button", { name: "移除 丁" });
    expect(fireEvent.keyDown(remove, { key: "Enter" })).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const clear = within(trigger).getByRole("button", { name: "清空已选项" });
    clear.focus();
    expect(press(" ")).toBe(true);
    fireEvent.click(clear);
    expect(document.activeElement).toBe(trigger);
    expect(change).toHaveBeenLastCalledWith([], []);
  });

  it("无搜索树支持展开、回父级、半选和父子联动，禁用叶子不参与", () => {
    const change = vi.fn();
    render(
      <OmniTreeSelect label="区域" multiple searchable={false} defaultExpandedIds={[]}
        nodes={[{ id: "r", label: "华南", children: [
          { id: "a", label: "甲", disabled: true },
          { id: "b", label: "乙" },
          { id: "c", label: "丙" },
        ] }]} onChange={change} />,
    );
    const { panel } = openPicker(" ", 200);
    expect(panel.style.width).toBe("280px");
    const parent = within(panel).getByRole("treeitem", { name: "华南" });
    expect(document.activeElement).toBe(parent);
    press("ArrowRight");
    expect(parent.getAttribute("aria-expanded")).toBe("true");
    press("ArrowRight");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("乙");
    press(" ");
    expect(parent.getAttribute("aria-checked")).toBe("mixed");
    press("ArrowLeft");
    expect(document.activeElement).toBe(parent);
    press("Enter");
    expect(change).toHaveBeenLastCalledWith(["b", "c"], expect.any(Array));
    press("ArrowLeft");
    expect(parent.getAttribute("aria-expanded")).toBe("false");
  });

  it("树搜索直接选中命中节点，受控值仍由调用方决定", () => {
    const change = vi.fn();
    render(
      <OmniTreeSelect label="区域" value="a" onChange={change} nodes={[
        { id: "r", label: "华南", children: [{ id: "a", label: "深圳" }, { id: "b", label: "广州" }] },
      ]} />,
    );
    const { trigger } = openPicker();
    fireEvent.change(document.activeElement!, { target: { value: "广州" } });
    press("Enter");
    expect(change).toHaveBeenCalledWith("b", expect.objectContaining({ id: "b" }), expect.any(Array));
    expect(trigger.textContent).toContain("深圳");
    expect(document.activeElement).toBe(trigger);
  });

  it("级联窄框等宽，换列只浏览，确认后回填完整路径", () => {
    const change = vi.fn();
    render(
      <OmniCascader label="地区" changeOnSelect onChange={change} options={[
        { value: "x", label: "禁用", disabled: true },
        { value: "gd", label: "广东", children: [
          { value: "x", label: "禁用", disabled: true },
          { value: "gz", label: "广州" }, { value: "sz", label: "深圳" },
        ] },
      ]} />,
    );
    const { trigger, panel } = openPicker();
    expect(panel.style.width).toBe("320px");
    press("ArrowDown");
    press("ArrowRight");
    expect(document.activeElement?.textContent).toBe("广州");
    press("ArrowLeft");
    expect(document.activeElement?.textContent).toBe("广东");
    expect(change).not.toHaveBeenCalled();
    press("ArrowRight");
    press("ArrowDown");
    press("Enter");
    expect(change).toHaveBeenCalledWith(["gd", "sz"]);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.textContent).toContain("广东 / 深圳");
    press("Enter");
    const search = document.activeElement!;
    fireEvent.change(search, { target: { value: "广州" } });
    fireEvent.click(screen.getByRole("button", { name: "清空搜索" }));
    expect(document.activeElement).toBe(search);
    press("ArrowDown");
    press("ArrowRight");
    expect(document.activeElement?.textContent).toBe("深圳");
  });

  it.each(["popover", "modal"] as const)("选人 %s 支持切换部门、勾选、取消与确认", displayMode => {
    const change = vi.fn();
    render(
      <OmniOrgMemberPicker label="协作" displayMode={displayMode} selectionMode="dept-and-user"
        departments={[
          { id: "a", name: "甲组", members: [{ id: "1", name: "甲" }] },
          { id: "b", name: "乙组", members: [{ id: "2", name: "乙" }] },
        ]} onChange={change} />,
    );
    const { trigger } = openPicker();
    press("ArrowDown");
    press(" ");
    press("Escape");
    expect(document.activeElement).toBe(trigger);
    expect(change).not.toHaveBeenCalled();
    press("Enter");
    press("ArrowDown");
    press("ArrowLeft");
    press("ArrowDown");
    press(" ");
    press("ArrowRight");
    expect(document.activeElement?.getAttribute("role")).toBe("option");
    press("Enter");
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(change).toHaveBeenCalledWith({ departmentIds: ["b"], memberIds: ["2"] });
    expect(document.activeElement).toBe(trigger);
  });
});
