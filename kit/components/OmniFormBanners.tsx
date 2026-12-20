import {
  IconAlertCircle,
  IconAlertTriangle,
  IconClose,
} from "@douyinfe/semi-icons";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react";
import type {
  OmniFormDraftBannerProps,
  OmniFormErrorBannerProps,
  OmniFormFloatingStackProps,
  OmniUnsavedGuardModalProps,
} from "./OmniForm.types";
import type { OmniLabelAlign, OmniSize, OmniSlotVariant } from "./types";

/* ============================================================================
 * 表单级外观上下文（供 OmniFormPage / OmniDrawerForm 向下传递默认尺寸与槽位风格）
 * ============================================================================ */

export interface OmniFormConfigContextValue {
  size?: OmniSize;
  slotVariant?: OmniSlotVariant;
  labelAlign?: OmniLabelAlign;
}

export const OmniFormConfigContext = createContext<OmniFormConfigContextValue>(
  {},
);

export function useOmniFormConfig(): OmniFormConfigContextValue {
  return useContext(OmniFormConfigContext);
}

/* ============================================================================
 * 1. OmniFormFloatingStack · 吸顶垂直堆叠容器（收束于左主列顶，不遮挡右侧目录）
 * ============================================================================ */

export function OmniFormFloatingStack({
  children,
  className,
  style,
}: OmniFormFloatingStackProps) {
  return (
    <div
      className={["oui-floating-stack", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      {children}
    </div>
  );
}

/* ============================================================================
 * 2. OmniFormDraftBanner · 本地草稿恢复提示卡
 * ============================================================================ */

export function OmniFormDraftBanner({
  title = "发现未提交的本地草稿",
  savedAt,
  description,
  baseChangedWarning,
  restoreLabel = "恢复草稿",
  discardLabel = "丢弃草稿",
  onRestore,
  onDiscard,
  disabled = false,
  className,
  style,
}: OmniFormDraftBannerProps) {
  const formattedTime = savedAt
    ? savedAt.startsWith("保存于")
      ? savedAt
      : `保存于 ${savedAt}`
    : null;

  return (
    <div
      className={["oui-banner", "is-draft", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="status"
    >
      <div className="oui-banner-main">
        <span className="oui-banner-icon" aria-hidden="true">
          <IconAlertTriangle size="default" />
        </span>
        <div className="oui-banner-body">
          <div className="oui-banner-headline">
            <span className="oui-banner-title">{title}</span>
            {formattedTime && (
              <span className="oui-banner-time">{formattedTime}</span>
            )}
          </div>
          {description && <div className="oui-banner-desc">{description}</div>}
          {baseChangedWarning && (
            <div className="oui-banner-warn-note" role="note">
              {baseChangedWarning}
            </div>
          )}
        </div>
      </div>

      {(onRestore || onDiscard) && (
        <div className="oui-banner-actions">
          {onRestore && (
            <button
              type="button"
              className="oui-draft-restore"
              disabled={disabled}
              onClick={onRestore}
            >
              {restoreLabel}
            </button>
          )}
          {onDiscard && (
            <button
              type="button"
              className="oui-draft-discard"
              disabled={disabled}
              onClick={onDiscard}
            >
              {discardLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. OmniFormErrorBanner · 表单校验报错汇总条（支持可点击跳转芯片与文案兜底）
 * ============================================================================ */

export function OmniFormErrorBanner({
  title,
  errors,
  message,
  onJumpToField,
  onClose,
  className,
  style,
}: OmniFormErrorBannerProps) {
  const errorList = errors ?? [];
  const hasErrors = errorList.length > 0;
  const hasMessage =
    message !== undefined && message !== null && message !== "";

  if (!hasErrors && !hasMessage) {
    return null;
  }

  const resolvedTitle =
    title ??
    (hasErrors
      ? `保存失败：请先修正以下 ${errorList.length} 项必填或规则校验问题`
      : "表单校验未通过");

  return (
    <div
      className={["oui-banner", "is-error", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="alert"
    >
      <div className="oui-banner-main">
        <span className="oui-banner-icon" aria-hidden="true">
          <IconAlertCircle size="default" />
        </span>
        <div className="oui-banner-body">
          <div className="oui-banner-headline">
            <span className="oui-banner-title">{resolvedTitle}</span>
          </div>
          {hasMessage && <div className="oui-banner-desc">{message}</div>}
          {hasErrors && (
            <div className="oui-err-jump-list">
              {errorList.map((item, idx) => {
                const chipKey =
                  item.key ??
                  item.fieldId ??
                  `${item.sectionId ?? "err"}-${item.label}-${idx}`;
                return (
                  <button
                    key={chipKey}
                    type="button"
                    className="oui-err-chip"
                    onClick={() => onJumpToField?.(item)}
                  >
                    {`${item.label}：${item.message}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {onClose && (
        <button
          type="button"
          className="oui-banner-close"
          aria-label="关闭报错提示"
          onClick={onClose}
        >
          <span aria-hidden="true" style={{ display: "inline-flex" }}>
            <IconClose size="small" />
          </span>
        </button>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. OmniUnsavedGuardModal · 页签内居中未保存关闭守卫
 *    ESC 安全回调 onStay；严禁绑定 Enter 误触发放弃，打开时默认聚焦「继续编辑」。
 * ============================================================================ */

export function OmniUnsavedGuardModal({
  open,
  title = "存在未保存的修改",
  description = "当前表单有尚未提交的编辑内容。放弃后将清除本次改动，是否确认退出？",
  stayLabel = "继续编辑",
  discardLabel = "放弃修改",
  onStay,
  onDiscard,
  size = "md",
  className,
  style,
}: OmniUnsavedGuardModalProps) {
  const titleId = useId();
  const descId = useId();
  const stayButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    stayButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onStay();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, onStay]);

  if (!open) {
    return null;
  }

  return (
    <div
      className={["oui-root", "oui-guard-layer", "is-open", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
      data-oui-size={size}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="oui-root oui-guard-modal"
        data-oui="1"
        data-oui-size={size}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <div className="oui-guard-body">
          <div className="oui-guard-icon" aria-hidden="true">
            <IconAlertTriangle size="large" />
          </div>
          <div className="oui-guard-content">
            <h3 id={titleId} className="oui-guard-title">
              {title}
            </h3>
            <p id={descId} className="oui-guard-desc">
              {description}
            </p>
          </div>
        </div>
        <div className="oui-guard-foot">
          <button
            ref={stayButtonRef}
            type="button"
            className="oui-btn"
            onClick={onStay}
          >
            {stayLabel}
          </button>
          <button
            type="button"
            className="oui-btn is-danger"
            onClick={onDiscard}
          >
            {discardLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
