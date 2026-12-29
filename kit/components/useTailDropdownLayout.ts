import { useLayoutEffect, useState, type RefObject } from "react";

interface TailDropdownOptions {
  open: boolean;
  minTailWidth: number;
  fallbackMinWidth?: number;
}

/** 以布局像素测量，交给 Semi 锚定右缘。浮层本身不占用前置标签下方的点击区域。 */
export function useTailDropdownLayout(
  triggerRef: RefObject<HTMLElement | null>,
  { open, minTailWidth, fallbackMinWidth = minTailWidth }: TailDropdownOptions,
) {
  const [{ triggerWidth, prefixWidth }, setWidths] = useState({ triggerWidth: 0, prefixWidth: 0 });

  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!open || !trigger) return;
    const prefix = trigger.querySelector<HTMLElement>(".oui-prefix");
    const measure = () => {
      const triggerWidth = trigger.offsetWidth;
      const prefixWidth = prefix?.offsetWidth ?? 0;
      setWidths(prev => prev.triggerWidth === triggerWidth && prev.prefixWidth === prefixWidth
        ? prev
        : { triggerWidth, prefixWidth });
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(trigger);
    if (prefix) observer.observe(prefix);
    return () => observer.disconnect();
  }, [open, triggerRef]);

  const tailWidth = triggerWidth - prefixWidth;
  const alignTail = prefixWidth > 0 && tailWidth >= minTailWidth;
  const panelWidth = alignTail ? tailWidth : Math.max(triggerWidth, fallbackMinWidth);
  return {
    triggerWidth,
    panelWidth,
    position: alignTail ? "bottomRight" as const : "bottomLeft" as const,
    rePosKey: `${triggerWidth}:${panelWidth}`,
  };
}
