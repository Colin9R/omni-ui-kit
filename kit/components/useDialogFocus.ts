import { useEffect, useLayoutEffect, useRef, type FocusEvent } from "react";

const dialogs: { panel: HTMLElement; last: HTMLElement | null }[] = [];
const modalSelector = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], dialog[open]';

function visible(node: HTMLElement) {
  if (!node.isConnected || node.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  if (node.checkVisibility) return node.checkVisibility({ visibilityProperty: true });
  for (let el: HTMLElement | null = node; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false;
  }
  return true;
}

function available(node: HTMLElement) {
  return !node.matches(':disabled, [aria-disabled="true"], input[type="hidden"]') && visible(node);
}

function tabStops(panel: HTMLElement) {
  const nodes = panel.querySelectorAll<HTMLElement>(
    'button, input, textarea, select, a[href], [tabindex], [contenteditable="true"]',
  );
  return Array.from(nodes)
    .filter(node => node.tabIndex >= 0 && available(node))
    .sort((a, b) => (a.tabIndex || Number.MAX_SAFE_INTEGER) - (b.tabIndex || Number.MAX_SAFE_INTEGER));
}

// Semi 的 Popover 也用 role="dialog"。只接纳本层触发器实际关联的浮层。
function ownsPopup(panel: HTMLElement, target: HTMLElement) {
  const ids = new Set<string>();
  for (const trigger of panel.querySelectorAll('[aria-controls], [data-popupid]')) {
    if (trigger.getAttribute("aria-expanded") === "false" || trigger.closest("[hidden], [inert]")) continue;
    const popupId = trigger.getAttribute("data-popupid");
    if (popupId) ids.add(popupId);
    for (const id of trigger.getAttribute("aria-controls")?.split(/\s+/) ?? []) ids.add(id);
  }
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (node.id && ids.has(node.id)) return true;
  }
  return false;
}

export function useDialogFocus(open: boolean, onEscape: () => void, preferred: string) {
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const escape = useRef(onEscape);

  useLayoutEffect(() => {
    escape.current = onEscape;
  }, [onEscape]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const doc = panel.ownerDocument;
    const before = doc.activeElement;
    const layer = { panel, last: before instanceof HTMLElement && panel.contains(before) ? before : null };
    const entering = !layer.last && visible(panel);
    if (entering && before instanceof HTMLElement) {
      // 父抽屉切为 inert 时浏览器可能已将焦点移到 body。
      opener.current = before === doc.body
        ? dialogs.find(item => item.panel.parentElement?.contains(panel))?.last ?? null
        : before;
    }
    dialogs.push(layer);

    const isTop = (target: HTMLElement) => {
      // 保活页签中的隐藏层不监听当前页，也不拦截后打开的宿主 Modal。
      const top = [...dialogs].reverse().find(item => item.panel.ownerDocument === doc && visible(item.panel));
      if (top !== layer) return false;
      const modal = target.closest<HTMLElement>(modalSelector);
      return !modal || modal.contains(panel) || dialogs.some(item => item.panel === modal);
    };

    const initial = () => {
      const stops = tabStops(panel);
      return stops.find(node => node.matches(preferred)) ?? stops[0] ?? panel;
    };

    const onFocus = () => {
      const target = doc.activeElement;
      if (!(target instanceof HTMLElement) || !isTop(target)) return;
      if (panel.contains(target)) {
        layer.last = target;
      } else if (!ownsPopup(panel, target)) {
        const { last } = layer;
        (last && available(last) ? last : initial()).focus({ preventScroll: true });
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (event.key !== "Escape" && event.key !== "Tab") return;
      const target = event.target instanceof HTMLElement ? event.target : doc.activeElement;
      if (!(target instanceof HTMLElement) || !isTop(target)) return;
      if (ownsPopup(panel, target)) return;

      if (event.key === "Escape") {
        const trigger = target.closest("[aria-controls], [data-popupid]");
        // Semi 在 Portal 定位后才更新 aria-expanded，期间也应交给已打开的字段。
        if (trigger?.getAttribute("aria-expanded") === "true" || trigger?.closest(".oui-shell.is-open")) return;
        event.preventDefault();
        event.stopPropagation();
        escape.current();
        return;
      }

      const stops = tabStops(panel);
      const first = stops[0] ?? panel;
      const end = stops.at(-1) ?? panel;
      if (!stops.includes(target) || target === (event.shiftKey ? first : end)) {
        event.preventDefault();
        (event.shiftKey ? end : first).focus();
      }
    };

    doc.addEventListener("focusin", onFocus, true);
    doc.addEventListener("keydown", onKeyDown, true);
    if (entering) initial().focus({ preventScroll: true });
    return () => {
      dialogs.splice(dialogs.indexOf(layer), 1);
      doc.removeEventListener("focusin", onFocus, true);
      doc.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, preferred]);

  // 等本次提交移除 DOM 后再归还焦点，放弃修改时不会先聚焦即将卸载的抽屉字段。
  useEffect(() => {
    if (!open) return;
    const source = opener.current;
    const panel = panelRef.current;
    return () => {
      opener.current = null;
      if (!source || !available(source)) return;
      const doc = source.ownerDocument;
      if (doc.activeElement === doc.body || panel?.contains(doc.activeElement)) {
        source.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return {
    ref: panelRef,
    tabIndex: -1,
    // 子字段 autoFocus 先于父级 ref 和布局效应执行。
    onFocusCapture(event: FocusEvent<HTMLDivElement>) {
      if (!panelRef.current && event.relatedTarget instanceof HTMLElement) opener.current = event.relatedTarget;
    },
  };
}
