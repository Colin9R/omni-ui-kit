import type {
  AriaAttributes,
  CSSProperties,
  KeyboardEventHandler,
  MouseEventHandler,
  ReactNode,
  Ref,
} from "react";
import type { OmniFieldBaseProps } from "./types";

export interface OmniFieldShellProps extends OmniFieldBaseProps {
  /** 壳层内部主控件区域 */
  children: ReactNode;
  /** 是否多行自适应高度（多选 Tag 换行态启用） */
  multiline?: boolean;
  /** 是否为可点击交互壳层（触发光标 pointer） */
  interactive?: boolean;
  /** 弹层是否处于展开态（点亮品牌聚焦环） */
  open?: boolean;
  /** 右侧轻灰后缀单位（如「元」「天」「%」） */
  suffixUnit?: ReactNode;
  /** 右侧内嵌动作按钮或自定义槽位 */
  suffix?: ReactNode;
  /** 是否隐藏左侧前置标签（仅保留统一壳层时使用） */
  hidePrefix?: boolean;
  /** 壳层 DOM 引用（用于测量 triggerWidth） */
  shellRef?: Ref<HTMLDivElement>;
  /** 壳层附加类名 */
  shellClassName?: string;
  /** 壳层附加内联样式 */
  shellStyle?: CSSProperties;
  /** 点击壳层回调 */
  onShellClick?: MouseEventHandler<HTMLDivElement>;
  /** 壳层键盘事件回调 */
  onShellKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  /** 壳层 ARIA 角色 */
  shellRole?: string;
  /** 壳层 tabIndex */
  shellTabIndex?: number;
  /** 壳层 aria-expanded */
  ariaExpanded?: boolean;
  /** 触发器对应的浮层根节点 */
  ariaControls?: string;
  /** 壳层 aria-haspopup */
  ariaHasPopup?: AriaAttributes["aria-haspopup"];
}

function escapeRegExp(source: string): string {
  return source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 关键字高亮渲染辅助函数：命中片段以 `<span className="oui-hl">` 包裹，
 * 忽略大小写并保留原文本大小写与顺序。
 */
export function renderHighlightedText(text: string, keyword: string): ReactNode {
  const trimmed = keyword.trim();
  if (!trimmed || !text) {
    return text;
  }
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const segments = text.split(regex);
  if (segments.length <= 1) {
    return text;
  }
  return segments.map((segment, index) => {
    if (!segment) {
      return null;
    }
    if (index % 2 === 1) {
      return (
        <span key={index} className="oui-hl">
          {segment}
        </span>
      );
    }
    return segment;
  });
}

/**
 * omni-ui-kit 统一框内前置标签壳层（四层防污染双锁结构）。
 * 默认 `size="md"` (32px)、`slotVariant="clean"`（纯白底 + 1px×14px 居中细竖线）、`labelAlign="auto"`。
 */
export function OmniFieldShell({
  label,
  required = false,
  size = "md",
  slotVariant = "clean",
  labelAlign = "auto",
  error,
  help,
  disabled = false,
  readOnly = false,
  className,
  style,
  "aria-label": ariaLabel,
  multiline = false,
  interactive = false,
  open = false,
  suffixUnit,
  suffix,
  hidePrefix = false,
  shellRef,
  shellClassName,
  shellStyle,
  onShellClick,
  onShellKeyDown,
  shellRole,
  shellTabIndex,
  ariaExpanded,
  ariaControls,
  ariaHasPopup,
  children,
}: OmniFieldShellProps) {
  const rootClasses = [
    "oui-root",
    "oui-field",
    error ? "is-error" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const shellClasses = [
    "oui-shell",
    interactive && !disabled && !readOnly ? "is-interactive" : "",
    open && !disabled && !readOnly ? "is-open" : "",
    disabled ? "is-disabled" : "",
    readOnly ? "is-readonly" : "",
    multiline ? "is-multiline" : "",
    shellClassName ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const hasSuffixUnit =
    suffixUnit !== undefined && suffixUnit !== null && suffixUnit !== "";
  const hasSuffix = suffix !== undefined && suffix !== null;

  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined);

  return (
    <div
      className={rootClasses}
      style={style}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
    >
      <div
        ref={shellRef}
        className={shellClasses}
        style={shellStyle}
        role={shellRole}
        tabIndex={shellTabIndex}
        aria-label={shellRole ? resolvedAriaLabel : ariaLabel}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        aria-invalid={error ? true : undefined}
        aria-expanded={ariaExpanded}
        aria-controls={ariaControls}
        aria-haspopup={ariaHasPopup}
        onClick={onShellClick}
        onKeyDown={onShellKeyDown}
      >
        {!hidePrefix && (
          <span className="oui-prefix">
            {required && (
              <span className="oui-req" aria-hidden="true">
                *
              </span>
            )}
            <span>{label}</span>
          </span>
        )}
        {children}
        {hasSuffixUnit && <span className="oui-suffix-unit">{suffixUnit}</span>}
        {hasSuffix && <span className="oui-suffix-slot">{suffix}</span>}
      </div>
      {error ? (
        <div className="oui-error-msg" role="alert">
          {error}
        </div>
      ) : help ? (
        <div className="oui-help-msg">{help}</div>
      ) : null}
    </div>
  );
}
