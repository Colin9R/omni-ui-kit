import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import type { OmniLabelAlign, OmniSize, OmniSlotVariant } from "./types";

export interface OmniSvgDimensions {
  /** 容器实际布局宽度（px，已免疫 html { zoom }） */
  width: number;
  /** SVG 实际布局高度（px） */
  height: number;
  /** 横向视觉缩放比（rect.width / clientWidth） */
  scaleX: number;
  /** 纵向视觉缩放比（rect.height / clientHeight） */
  scaleY: number;
}

export interface OmniLayoutPoint {
  /** 相对 stage 左上角的布局 X 坐标（px，已逆算 zoom 缩放） */
  x: number;
  /** 相对 stage 左上角的布局 Y 坐标（px，已逆算 zoom 缩放） */
  y: number;
  /** 横向视觉缩放比 */
  scaleX: number;
  /** 纵向视觉缩放比 */
  scaleY: number;
  /** stage 实际布局宽度 */
  width: number;
  /** stage 实际布局高度 */
  height: number;
}

export interface OmniResponsiveSvgProps {
  /** 固定高度（px）；若不传则结合 aspectRatio 或 defaultHeight 计算 */
  height?: number;
  /** 宽高比（width / height），未显式传入 height 时生效 */
  aspectRatio?: number;
  /** 最小宽度兜底，默认 120 */
  minWidth?: number;
  /** 最小高度兜底，默认 60 */
  minHeight?: number;
  /** 最大高度限制（仅 aspectRatio 模式生效） */
  maxHeight?: number;
  /** 首次挂载前默认宽度，默认 400 */
  defaultWidth?: number;
  /** 首次挂载前默认高度，默认 200 */
  defaultHeight?: number;
  /** 容器额外类名 */
  className?: string;
  /** 容器内联样式 */
  style?: CSSProperties;
  /** SVG 节点额外类名 */
  svgClassName?: string;
  /** SVG 节点内联样式 */
  svgStyle?: CSSProperties;
  /** SVG 元素引用 */
  svgRef?: Ref<SVGSVGElement>;
  /** 尺寸档位标记（四层双锁属性），默认 "md" */
  size?: OmniSize;
  /** 标签槽标记（四层双锁属性），默认 "clean" */
  slotVariant?: OmniSlotVariant;
  /** 标签对齐标记（四层双锁属性），默认 "auto" */
  labelAlign?: OmniLabelAlign;
  /** 无障碍角色，默认 "img" */
  role?: string;
  /** 无障碍名称 */
  "aria-label"?: string;
  /** 渲染在 stage 容器内、SVG 之上的浮层元素（如 Tooltip） */
  overlay?: ReactNode;
  /** 1:1 等比坐标绘制函数 */
  children: (dims: OmniSvgDimensions) => ReactNode;
}

/**
 * 缩放态（含 `html { zoom }`）指针/Tooltip 坐标逆算工具。
 * 基于 `rect.width / el.clientWidth` 逆向换算，消除缩放引发的悬停漂移。
 */
export function toLayoutPoint(
  stageEl: HTMLElement | SVGSVGElement | null,
  clientX: number,
  clientY: number,
): OmniLayoutPoint {
  if (!stageEl) {
    return { x: 0, y: 0, scaleX: 1, scaleY: 1, width: 0, height: 0 };
  }

  const rect = stageEl.getBoundingClientRect();
  let layoutWidth = rect.width;
  let layoutHeight = rect.height;

  if (stageEl instanceof HTMLElement) {
    if (stageEl.clientWidth > 0) {
      layoutWidth = stageEl.clientWidth;
    }
    if (stageEl.clientHeight > 0) {
      layoutHeight = stageEl.clientHeight;
    }
  } else {
    const svgWidth = stageEl.width?.baseVal?.value ?? 0;
    const svgHeight = stageEl.height?.baseVal?.value ?? 0;
    if (svgWidth > 0) {
      layoutWidth = svgWidth;
    }
    if (svgHeight > 0) {
      layoutHeight = svgHeight;
    }
  }

  const scaleX = layoutWidth > 0 && rect.width > 0 ? rect.width / layoutWidth : 1;
  const scaleY =
    layoutHeight > 0 && rect.height > 0 ? rect.height / layoutHeight : 1;

  return {
    x: (clientX - rect.left) / scaleX,
    y: (clientY - rect.top) / scaleY,
    scaleX,
    scaleY,
    width: layoutWidth,
    height: layoutHeight,
  };
}

function resolveHeight(
  width: number,
  height: number | undefined,
  aspectRatio: number | undefined,
  minHeight: number,
  maxHeight: number | undefined,
  defaultHeight: number,
): number {
  if (typeof height === "number" && Number.isFinite(height) && height > 0) {
    return Math.max(minHeight, Math.round(height));
  }
  if (
    typeof aspectRatio === "number" &&
    Number.isFinite(aspectRatio) &&
    aspectRatio > 0
  ) {
    const computed = Math.round(width / aspectRatio);
    const clampedMin = Math.max(minHeight, computed);
    return typeof maxHeight === "number" && Number.isFinite(maxHeight)
      ? Math.min(maxHeight, clampedMin)
      : clampedMin;
  }
  return Math.max(minHeight, Math.round(defaultHeight));
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * 1:1 抗形变响应式 SVG 容器：
 * - 通过 ResizeObserver 监听容器实际布局宽度（优先 `el.clientWidth` 免疫 `html { zoom }`）；
 * - 强制 `width` / `height` 与 `viewBox` 保持 1:1 同步，不启用非等比拉伸（默认等比）；
 * - 提供 `scaleX` / `scaleY` 与 `toLayoutPoint` 防止缩放态 Tooltip 坐标漂移。
 */
export function OmniResponsiveSvg({
  height,
  aspectRatio,
  minWidth = 120,
  minHeight = 60,
  maxHeight,
  defaultWidth = 400,
  defaultHeight = 200,
  className,
  style,
  svgClassName,
  svgStyle,
  svgRef,
  size = "md",
  slotVariant = "clean",
  labelAlign = "auto",
  role = "img",
  "aria-label": ariaLabel,
  overlay,
  children,
}: OmniResponsiveSvgProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [dims, setDims] = useState<OmniSvgDimensions>(() => {
    const initialW = Math.max(minWidth, Math.round(defaultWidth));
    const initialH = resolveHeight(
      initialW,
      height,
      aspectRatio,
      minHeight,
      maxHeight,
      defaultHeight,
    );
    return {
      width: initialW,
      height: initialH,
      scaleX: 1,
      scaleY: 1,
    };
  });

  useIsomorphicLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) {
      return;
    }

    const measure = (fallbackWidth?: number) => {
      const clientW = el.clientWidth;
      const rawWidth =
        clientW > 0
          ? clientW
          : typeof fallbackWidth === "number" && fallbackWidth > 0
            ? Math.round(fallbackWidth)
            : defaultWidth;
      const nextWidth = Math.max(minWidth, Math.round(rawWidth));
      const nextHeight = resolveHeight(
        nextWidth,
        height,
        aspectRatio,
        minHeight,
        maxHeight,
        defaultHeight,
      );

      const rect = el.getBoundingClientRect();
      const nextScaleX =
        el.clientWidth > 0 && rect.width > 0
          ? rect.width / el.clientWidth
          : 1;
      const nextScaleY =
        el.clientHeight > 0 && rect.height > 0
          ? rect.height / el.clientHeight
          : nextScaleX;

      setDims((prev) => {
        if (
          prev.width === nextWidth &&
          prev.height === nextHeight &&
          Math.abs(prev.scaleX - nextScaleX) < 0.001 &&
          Math.abs(prev.scaleY - nextScaleY) < 0.001
        ) {
          return prev;
        }
        return {
          width: nextWidth,
          height: nextHeight,
          scaleX: nextScaleX,
          scaleY: nextScaleY,
        };
      });
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      const onResize = () => measure();
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      measure(entry?.contentRect.width);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [aspectRatio, defaultHeight, defaultWidth, height, maxHeight, minHeight, minWidth]);

  const rootClasses = ["oui-root", className ?? ""].filter(Boolean).join(" ");

  return (
    <div
      ref={stageRef}
      className={rootClasses}
      style={{
        position: "relative",
        width: "100%",
        minWidth: 0,
        ...style,
      }}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
    >
      <svg
        ref={svgRef}
        className={svgClassName}
        width={dims.width}
        height={dims.height}
        viewBox={`0 0 ${dims.width} ${dims.height}`}
        role={role}
        aria-label={ariaLabel}
        style={{
          display: "block",
          width: dims.width,
          height: dims.height,
          ...svgStyle,
        }}
      >
        {children(dims)}
      </svg>
      {overlay}
    </div>
  );
}
