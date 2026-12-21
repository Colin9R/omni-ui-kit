import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";

const listSelector = '[role="listbox"], [role="tree"]';
const rowSelector = ':is([role="option"], [role="treeitem"]):not([aria-disabled="true"])';

function entry(list: HTMLElement) {
  return list.querySelector<HTMLElement>(rowSelector + '[data-oui-entry]') ??
    list.querySelector<HTMLElement>(rowSelector + '[aria-selected="true"]') ??
    list.querySelector<HTMLElement>(rowSelector);
}

function setTabStop(list: HTMLElement, row: HTMLElement) {
  const previous = list.querySelector<HTMLElement>('[tabindex="0"]');
  if (previous && previous !== row) previous.tabIndex = -1;
  row.tabIndex = 0;
}

// 只滚动当前列表或级联列，避免牵动抽屉、工作区及外层页面。
function reveal(row: HTMLElement, list: HTMLElement) {
  const top = row.offsetTop;
  const bottom = top + row.offsetHeight;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;

  if (list.classList.contains("oui-cascader-col")) {
    const columns = list.parentElement!;
    const left = list.offsetLeft;
    const right = left + list.offsetWidth;
    if (left < columns.scrollLeft) columns.scrollLeft = left;
    else if (right > columns.scrollLeft + columns.clientWidth) columns.scrollLeft = right - columns.clientWidth;
  }
}

export function focusPickerItem(item?: HTMLElement | null) {
  item?.focus({ preventScroll: true });
}

function consume(event: KeyboardEvent) {
  event.preventDefault();
  event.stopPropagation();
}

export function usePickerKeyboard(
  triggerRef: RefObject<HTMLDivElement | null>,
  open: boolean,
  disabled: boolean,
  show: () => void,
  close: () => void,
) {
  const panelId = useId();
  const listId = panelId + "-list";
  const panelRef = useRef<HTMLDivElement | null>(null);
  const focused = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const dismiss = useCallback(() => {
    close();
    focusPickerItem(triggerRef.current);
  }, [close, triggerRef]);

  useEffect(() => {
    if (!open) {
      panelRef.current = null;
      focused.current = null;
    } else if (disabled) {
      close();
    }
  }, [open, disabled, close]);

  // Semi 的自定义浮层可能晚于触发器挂载。每次列表变更后保留一个 Tab 入口，
  // 仅在首次挂载或「仅看已选」等操作移除了焦点元素时重新落焦。
  const attachPanel = (panel: HTMLDivElement | null) => {
    if (!panel || !open || disabled) return;
    const initial = panelRef.current !== panel;
    panelRef.current = panel;
    if (initial) {
      // 只移除当前选择器显式标记的 Semi 包装语义。由受控面板提供唯一的
      // dialog、简短名称和模态状态，不把整个选项列表读作标题或描述。
      const wrapper = panel.closest(".oui-picker-dialog-shell");
      wrapper?.removeAttribute("role");
      wrapper?.removeAttribute("aria-modal");
      wrapper?.removeAttribute("aria-describedby");
    }
    for (const list of panel.querySelectorAll<HTMLElement>(listSelector)) {
      const current = list.querySelector<HTMLElement>('[tabindex="0"]');
      if (!current || !current.matches(rowSelector)) {
        if (current) current.tabIndex = -1;
        const first = entry(list);
        if (first) first.tabIndex = 0;
      }
    }
    const focusEntry = () => focusPickerItem(searchInputRef.current ?? entry(panel) ?? panel);
    // StrictMode 重挂时，子节点 ref 先于 Semi Portal 的 componentDidMount
    // 执行，此刻同一面板还在文档外。只为这次断连安排一次提交后的焦点恢复。
    if (!panel.isConnected) {
      queueMicrotask(() => {
        const doc = panel.ownerDocument;
        const trigger = triggerRef.current;
        if (
          panelRef.current !== panel || !panel.isConnected || panel.closest("[inert]") ||
          trigger?.getAttribute("aria-controls") !== panelId
        ) return;
        if (doc.activeElement === doc.body || doc.activeElement === trigger) focusEntry();
      });
      return;
    }
    const previous = focused.current;
    if (initial || (previous && (!previous.isConnected || previous.matches(":disabled, [aria-disabled=true]")))) {
      focusEntry();
    }
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const row = event.target;
    focused.current = row;
    if (!row.matches(rowSelector)) return;
    const list = row.closest<HTMLElement>(listSelector)!;
    setTabStop(list, row);
    reveal(row, list);
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "Escape" && open) {
      consume(event);
      dismiss();
    } else if (event.target === event.currentTarget && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
      consume(event);
      if (!open) show();
      else focusPickerItem(searchInputRef.current ?? panelRef.current);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key, nativeEvent, currentTarget: panel } = event;
    if (nativeEvent.isComposing || nativeEvent.keyCode === 229) {
      event.stopPropagation();
      return;
    }
    if (key === "Escape") {
      consume(event);
      dismiss();
      return;
    }
    if (disabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const target = event.target as HTMLElement;
    if (target === searchInputRef.current || target === panel) {
      if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Enter") return;
      consume(event);
      const list = panel.querySelector<HTMLElement>(".oui-cascader-col") ?? panel.ownerDocument.getElementById(listId);
      if (!list) return;
      const next = key === "ArrowUp"
        ? Array.from(list.querySelectorAll<HTMLElement>(rowSelector)).at(-1)
        : entry(list);
      focusPickerItem(next);
      if (key === "Enter") next?.click();
      return;
    }
    if (!target.matches(rowSelector)) return;
    if (key === " " || key === "Enter") {
      consume(event);
      target.click();
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End", "ArrowLeft", "ArrowRight"].includes(key)) return;
    consume(event);
    const list = target.closest<HTMLElement>(listSelector)!;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(rowSelector));
    const index = rows.indexOf(target);
    if (key === "Home") focusPickerItem(rows[0]);
    if (key === "End") focusPickerItem(rows.at(-1));
    if (key === "ArrowDown") focusPickerItem(rows[index + 1]);
    if (key === "ArrowUp") focusPickerItem(rows[index - 1] ?? searchInputRef.current);
    if ((key === "ArrowLeft" || key === "ArrowRight") && list.getAttribute("role") === "tree") {
      const right = key === "ArrowRight";
      const level = Number(target.getAttribute("aria-level"));
      if (target.getAttribute("aria-expanded") === String(!right)) {
        target.querySelector<HTMLElement>(".oui-tree-caret")?.click();
      } else if (right) {
        const child = rows[index + 1];
        if (Number(child?.getAttribute("aria-level")) > level) focusPickerItem(child);
      } else {
        const parent = rows.slice(0, index).reverse().find(row => Number(row.getAttribute("aria-level")) < level);
        focusPickerItem(parent);
      }
    }
  };

  return {
    panelId: open ? panelId : undefined,
    panelProps: { id: panelId, role: "dialog", ref: attachPanel, tabIndex: -1, onFocus, onKeyDown, inert: !open },
    popoverProps: { className: "oui-picker-dialog-shell", closeOnEsc: false, disableArrowKeyDown: true },
    searchProps: { ref: searchInputRef, role: "searchbox", "aria-controls": listId },
    listId,
    onTriggerKeyDown,
    dismiss,
    focusSearch: () => focusPickerItem(searchInputRef.current),
  };
}
