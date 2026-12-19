import {
  IconClear,
  IconClose,
  IconLoading,
  IconSearch,
  IconTick,
} from "@douyinfe/semi-icons";
import { Input, Popover } from "@douyinfe/semi-ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { OmniFieldShell, renderHighlightedText } from "./OmniFieldShell";
import type {
  OmniDrawerFormProps,
  OmniDrawerSectionProps,
  OmniLookupCandidate,
  OmniLookupInputProps,
} from "./OmniForm.types";
import {
  OmniFormConfigContext,
  OmniFormFloatingStack,
  OmniUnsavedGuardModal,
  useOmniFormConfig,
} from "./OmniFormBanners";

type SemiPopoverStyle = ComponentProps<typeof Popover>["style"];

const CLEAN_POPOVER_STYLE: SemiPopoverStyle = {
  padding: 0,
  background: "transparent",
  boxShadow: "none",
  border: "none",
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ============================================================================
 * 1. OmniDrawerForm · 560px 页签内右滑表单抽屉（默认 lg 34px）
 *    - 严格使用 position: absolute; inset: 0 挂载于页签舞台内，不遮挡顶栏页签
 *    - dirty=true 时点击遮罩严禁直接关闭（优先触发 onMaskBlocked 或弹出未保存守卫）
 *    - 非脏态点击遮罩直接调用 onClose
 * ============================================================================ */

export function OmniDrawerForm({
  open,
  title,
  subtitleBadge,
  description,
  width = 560,
  size = "lg",
  slotVariant = "clean",
  labelAlign = "auto",
  dirty = false,
  dirtyText,
  cleanText,
  submitting = false,
  submitDisabled = false,
  submitLabel = "保存",
  submitAriaLabel,
  cancelLabel = "取消",
  cancelAriaLabel,
  cancelDisabled = false,
  dialogAriaLabel,
  onClose,
  onSubmit,
  floatingBanner,
  guardOnClose = true,
  maskClosable = true,
  onMaskBlocked,
  guardDescription,
  footerExtra,
  hideFooter = false,
  children,
  className,
  style,
}: OmniDrawerFormProps) {
  const [guardOpen, setGuardOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setGuardOpen(false);
    }
  }, [open]);

  const handleAttemptClose = useCallback(() => {
    if (submitting || cancelDisabled) return;
    if (dirty && guardOnClose) {
      setGuardOpen(true);
      return;
    }
    onClose();
  }, [cancelDisabled, dirty, guardOnClose, onClose, submitting]);

  const handleMaskClick = useCallback(() => {
    if (submitting || cancelDisabled) return;
    if (!maskClosable) {
      if (dirty && onMaskBlocked) {
        onMaskBlocked();
      }
      return;
    }
    if (dirty) {
      if (onMaskBlocked) {
        onMaskBlocked();
      } else if (guardOnClose) {
        setGuardOpen(true);
      }
      return;
    }
    onClose();
  }, [cancelDisabled, dirty, guardOnClose, maskClosable, onClose, onMaskBlocked, submitting]);

  const handleGuardDiscard = useCallback(() => {
    setGuardOpen(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open || guardOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || submitting) return;
      const target = event.target as HTMLElement | null;
      const panel = panelRef.current;
      // 若焦点位于上层叠加弹窗（如确认 Modal / 守卫 AlertDialog），交由上层弹窗处理
      if (
        target &&
        panel &&
        !panel.contains(target) &&
        target.closest?.('[role="dialog"], [role="alertdialog"], .semi-modal, .oui-guard-layer')
      ) {
        return;
      }
      // 若页面中存在打开的守卫弹窗，交由守卫弹窗处理
      if (document.querySelector(".oui-guard-layer.is-open")) {
        return;
      }
      // 若焦点位于弹层内，或抽屉内存在展开态下拉/日历/选人浮层，优先让子浮层关闭
      if (
        target?.closest?.(
          '.oui-portal, [role="listbox"], [role="menu"], [aria-expanded="true"], .semi-select-dropdown, .semi-datepicker-dropdown, .semi-popover-wrapper',
        ) ||
        panel?.querySelector('[aria-expanded="true"]')
      ) {
        return;
      }
      event.preventDefault();
      handleAttemptClose();
    };

    // 使用捕获阶段监听，防止 Semi Popover 在关闭态触发器上对 Escape 调用 stopPropagation() 吞掉抽屉关闭快捷键
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [guardOpen, handleAttemptClose, open, submitting]);

  const formConfig = useMemo(
    () => ({ size, slotVariant, labelAlign }),
    [labelAlign, size, slotVariant],
  );

  if (!open) {
    return null;
  }

  const resolvedWidth = typeof width === "number" ? `${width}px` : width;
  const panelStyle: CSSProperties = {
    ...(style ?? {}),
    ["--oui-drawer-width" as string]: resolvedWidth,
  };

  return (
    <OmniFormConfigContext.Provider value={formConfig}>
      <div
        className="oui-root oui-drawer-layer is-open"
        data-oui="1"
        data-oui-size={size}
        data-oui-slot={slotVariant}
        data-oui-align={labelAlign}
      >
        <div
          className="oui-drawer-mask"
          data-testid="oui-drawer-mask"
          aria-hidden="true"
          onClick={handleMaskClick}
        />
        <div
          ref={panelRef}
          className={["oui-root", "oui-drawer-panel", className ?? ""]
            .filter(Boolean)
            .join(" ")}
          data-oui="1"
          data-oui-size={size}
          data-oui-slot={slotVariant}
          data-oui-align={labelAlign}
          role="dialog"
          aria-modal="true"
          aria-label={dialogAriaLabel ?? (typeof title === "string" ? title : "抽屉表单")}
          style={panelStyle}
        >
          <div className="oui-drawer-head">
            <div className="oui-drawer-head-main">
              <div className="oui-drawer-head-left">
                <h2 className="oui-drawer-title">{title}</h2>
                {subtitleBadge !== undefined && subtitleBadge !== null && (
                  <span className="oui-code-pill">{subtitleBadge}</span>
                )}
              </div>
              {description !== undefined && description !== null && (
                <div className="oui-drawer-desc">{description}</div>
              )}
            </div>
            <button
              type="button"
              className="oui-drawer-close"
              aria-label="关闭抽屉"
              disabled={submitting || cancelDisabled}
              onClick={handleAttemptClose}
            >
              <span aria-hidden="true" style={{ display: "inline-flex" }}>
                <IconClose size="default" />
              </span>
            </button>
          </div>

          <div className="oui-drawer-body" inert={submitting || undefined}>
            {floatingBanner && (
              <OmniFormFloatingStack>{floatingBanner}</OmniFormFloatingStack>
            )}
            {children}
          </div>

          {!hideFooter && (
            <div className="oui-drawer-foot">
              <div className="oui-drawer-hint">
                <span
                  className={`oui-status-dot${dirty ? " is-dirty" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {dirty
                    ? (dirtyText ?? "有未保存改动 · 点击遮罩已锁定防误关")
                    : (cleanText ?? (maskClosable ? "未改动 · 点击遮罩可直接关闭" : "未改动 · 请通过取消或右上角关闭"))}
                </span>
              </div>
              <div className="oui-footer-actions">
                {footerExtra}
                <button
                  type="button"
                  className="oui-btn"
                  aria-label={cancelAriaLabel}
                  disabled={submitting || cancelDisabled}
                  onClick={handleAttemptClose}
                >
                  {cancelLabel}
                </button>
                {onSubmit && (
                  <button
                    type="button"
                    className="oui-btn is-primary"
                    aria-label={submitAriaLabel}
                    disabled={submitting || submitDisabled}
                    onClick={onSubmit}
                  >
                    {submitting && (
                      <span aria-hidden="true" style={{ display: "inline-flex" }}>
                        <IconLoading spin size="small" />
                      </span>
                    )}
                    <span>{submitLabel}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <OmniUnsavedGuardModal
          open={guardOpen}
          description={
            guardDescription ??
            "当前抽屉表单存在未保存的编辑内容，确认放弃并关闭抽屉？"
          }
          size={size}
          onStay={() => setGuardOpen(false)}
          onDiscard={handleGuardDiscard}
        />
      </div>
    </OmniFormConfigContext.Provider>
  );
}

/* ============================================================================
 * 2. OmniDrawerSection · 抽屉内编号分区（1 / 2 列栅格）
 * ============================================================================ */

export function OmniDrawerSection({
  index,
  title,
  description,
  extra,
  columns = 2,
  children,
  className,
  style,
}: OmniDrawerSectionProps) {
  return (
    <div
      className={["oui-drawer-section", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      <div className="oui-drawer-sec-head">
        {index && <span className="oui-axis-idx">{index}</span>}
        <strong>{title}</strong>
        {extra && <span className="oui-drawer-sec-extra">{extra}</span>}
      </div>
      {description !== undefined && description !== null && (
        <div className="oui-drawer-sec-desc">{description}</div>
      )}
      <div
        className={`oui-drawer-grid${columns === 1 ? " is-cols-1" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. OmniLookupInput · 主体检索回填复合范式
 *    - 框内前置标签输入 + 右侧融合动作按钮「检索」
 *    - 1:1 等宽贴底候选浮层（Semi Popover + .oui-portal[data-oui-portal="1"]）
 *    - 单行主体核验摘要条 + 1:1 等宽主体详情网格 Popover（dt 124px 不换行）
 * ============================================================================ */

export function OmniLookupInput(props: OmniLookupInputProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required = false,
    size = formConfig.size ?? "md",
    slotVariant = formConfig.slotVariant ?? "clean",
    labelAlign = formConfig.labelAlign ?? "auto",
    error,
    help,
    disabled = false,
    readOnly = false,
    className,
    style,
    "aria-label": ariaLabel,
    getPopupContainer,
    value,
    defaultValue = "",
    onChange,
    placeholder = "请输入主体名称或编码并检索",
    actionLabel = "检索",
    actionDisabled = false,
    loading = false,
    candidates = [],
    selectedCandidateId,
    candidateHint = "点击回填名称并关联核验主体",
    candidateCountText,
    emptyCandidateText = "未检索到匹配主体，请调整关键词后重试",
    onSearch,
    onSelectCandidate,
    clearable = true,
    onClear,
    verifiedSummary,
    candidatesAriaLabel = "主体候选列表",
    unverifiedHint,
    unverifiedExtra,
    emptyActionLabel,
    id,
    name,
    candidatesOpen: controlledCandidatesOpen,
    onCandidatesOpenChange,
  } = props;

  const isValueControlled = "value" in props;
  const isCandidatesControlled = controlledCandidatesOpen !== undefined;
  const isDisabled = disabled || readOnly;

  const [innerValue, setInnerValue] = useState<string>(defaultValue);
  const [innerCandidatesOpen, setInnerCandidatesOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [candidateWidth, setCandidateWidth] = useState<number>(360);
  const [detailWidth, setDetailWidth] = useState<number>(520);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const regBarRef = useRef<HTMLDivElement | null>(null);

  const currentValue = isValueControlled ? (value ?? "") : innerValue;
  const isCandidatesOpen = isCandidatesControlled
    ? controlledCandidatesOpen
    : innerCandidatesOpen;

  const setCandidatesOpen = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && isDisabled) return;
      if (!isCandidatesControlled) {
        setInnerCandidatesOpen(nextOpen);
      }
      onCandidatesOpenChange?.(nextOpen);
    },
    [isCandidatesControlled, isDisabled, onCandidatesOpenChange],
  );

  const measureCandidateWidth = useCallback(() => {
    const el = shellRef.current;
    if (!el) return;
    const width =
      el.offsetWidth || el.clientWidth || Math.round(el.getBoundingClientRect().width);
    if (width > 0) {
      setCandidateWidth(width);
    }
  }, []);

  const measureDetailWidth = useCallback(() => {
    const el = regBarRef.current ?? shellRef.current;
    if (!el) return;
    const width =
      el.offsetWidth || el.clientWidth || Math.round(el.getBoundingClientRect().width);
    if (width > 0) {
      setDetailWidth(width);
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (isCandidatesOpen) {
      measureCandidateWidth();
    }
  }, [isCandidatesOpen, measureCandidateWidth]);

  useIsomorphicLayoutEffect(() => {
    if (detailOpen) {
      measureDetailWidth();
    }
  }, [detailOpen, measureDetailWidth]);

  useEffect(() => {
    if (!isCandidatesOpen && !detailOpen) return;
    const handleResize = () => {
      if (isCandidatesOpen) measureCandidateWidth();
      if (detailOpen) measureDetailWidth();
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [detailOpen, isCandidatesOpen, measureCandidateWidth, measureDetailWidth]);

  useEffect(() => {
    if (!verifiedSummary) {
      setDetailOpen(false);
    }
  }, [verifiedSummary]);

  const resolvePopupContainer = useCallback(
    () => (getPopupContainer ? getPopupContainer() : document.body),
    [getPopupContainer],
  );

  const handleInputChange = useCallback(
    (nextVal: string) => {
      if (!isValueControlled) {
        setInnerValue(nextVal);
      }
      onChange?.(nextVal);
    },
    [isValueControlled, onChange],
  );

  const handleTriggerSearch = useCallback(() => {
    if (isDisabled || actionDisabled || loading) return;
    setDetailOpen(false);
    measureCandidateWidth();
    setCandidatesOpen(true);
    onSearch?.(currentValue.trim());
  }, [
    actionDisabled,
    currentValue,
    isDisabled,
    loading,
    measureCandidateWidth,
    onSearch,
    setCandidatesOpen,
  ]);

  const handlePickCandidate = useCallback(
    (candidate: OmniLookupCandidate) => {
      if (candidate.disabled) return;
      if (!isValueControlled) {
        setInnerValue(candidate.title);
      }
      setCandidatesOpen(false);
      onSelectCandidate?.(candidate);
    },
    [isValueControlled, onSelectCandidate, setCandidatesOpen],
  );

  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined);

  const highlightKeyword = currentValue.trim();

  const candidatePanel = (
    <div
      className="oui-portal oui-reg-portal"
      data-oui-portal="1"
      data-oui-size={size}
      style={{ width: candidateWidth }}
    >
      <div className="oui-panel oui-reg-panel">
        <div className="oui-reg-cap">
          <span>{candidateHint}</span>
          <span>
            {candidateCountText ??
              (loading ? "正在检索..." : `匹配 ${candidates.length} 条`)}
          </span>
        </div>
        <div className="oui-reg-list" role="listbox" aria-label={candidatesAriaLabel}>
          {loading ? (
            <div className="oui-reg-empty">
              <IconLoading spin size="small" />
              <span>正在检索候选主体...</span>
            </div>
          ) : candidates.length === 0 ? (
            <div className="oui-reg-empty">{emptyCandidateText}</div>
          ) : (
            candidates.map((item) => {
              const isSelected =
                selectedCandidateId !== undefined &&
                selectedCandidateId !== null &&
                selectedCandidateId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={item.disabled}
                  className={`oui-reg-opt${isSelected ? " is-selected" : ""}${item.disabled ? " is-disabled" : ""}`}
                  onClick={() => handlePickCandidate(item)}
                >
                  <div className="oui-reg-opt-main">
                    <div className="oui-reg-opt-title">
                      {renderHighlightedText(item.title, highlightKeyword)}
                    </div>
                    {(item.code ||
                      (item.subItems && item.subItems.length > 0)) && (
                      <div className="oui-reg-opt-sub">
                        {item.code && (
                          <span className="oui-reg-opt-code">
                            {renderHighlightedText(item.code, highlightKeyword)}
                          </span>
                        )}
                        {item.subItems?.map((sub, idx) => (
                          <span key={idx}>
                            {renderHighlightedText(sub, highlightKeyword)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="oui-reg-opt-right">
                    {item.statusText && (
                      <span
                        className={`oui-reg-st${item.statusTone === "closed" || item.disabled ? " is-closed" : ""}`}
                      >
                        {item.statusText}
                      </span>
                    )}
                    {isSelected && (
                      <span className="oui-reg-opt-check" aria-hidden="true">
                        <IconTick size="small" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  const detailFields = verifiedSummary?.detailFields ?? [];
  const hasDetailPopover = Boolean(
    verifiedSummary &&
      (detailFields.length > 0 ||
        verifiedSummary.detailFooter ||
        verifiedSummary.onRefreshDetail),
  );

  const detailPanel = hasDetailPopover && verifiedSummary ? (
    <div
      className="oui-portal oui-reg-detail-portal"
      data-oui-portal="1"
      data-oui-size={size}
      style={{ width: detailWidth }}
    >
      <div className="oui-panel oui-reg-panel">
        <div className="oui-reg-pop-head">
          <div className="oui-reg-pop-title">
            <span>{verifiedSummary.detailTitle ?? "主体登记信息"}</span>
            {verifiedSummary.statusText && (
              <span
                className={`oui-reg-st${verifiedSummary.statusTone === "closed" ? " is-closed" : ""}`}
              >
                {verifiedSummary.statusText}
              </span>
            )}
          </div>
          <div className="oui-reg-pop-actions">
            {verifiedSummary.onRefreshDetail && (
              <button
                type="button"
                className="oui-reg-link-btn"
                onClick={() => verifiedSummary.onRefreshDetail?.()}
              >
                {verifiedSummary.refreshDetailLabel ?? "刷新信息"}
              </button>
            )}
            <button
              type="button"
              className="oui-reg-link-btn is-muted"
              onClick={() => setDetailOpen(false)}
            >
              {verifiedSummary.closeDetailLabel ?? "关闭"}
            </button>
          </div>
        </div>
        <div className="oui-reg-pop-body">
          {detailFields.length > 0 && (
            <dl className="oui-reg-dl">
              {detailFields.map((field, idx) => (
                <div
                  key={`${field.label}-${idx}`}
                  className={`oui-reg-dl-row${field.wide ? " is-wide" : ""}`}
                >
                  <dt>{field.label}</dt>
                  <dd className={field.mono ? "is-mono" : undefined}>
                    {field.value ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {verifiedSummary.detailFooter}
        </div>
      </div>
    </div>
  ) : null;

  const verifiedBarNode =
    verifiedSummary === undefined ? null : verifiedSummary ? (
      <div ref={regBarRef} className="oui-reg-bar">
        <div className="oui-reg-bar-left">
          <span className="oui-reg-verified">
            <span aria-hidden="true" style={{ display: "inline-flex" }}>
              <IconTick size="extra-small" />
            </span>
            <span>{verifiedSummary.badgeText ?? "已选择核验主体"}</span>
          </span>
          {verifiedSummary.statusText && (
            <span
              className={`oui-reg-status-tag${verifiedSummary.statusTone === "closed" ? " is-closed" : ""}`}
            >
              {verifiedSummary.statusText}
            </span>
          )}
          {verifiedSummary.codeText && (
            <span className="oui-reg-code-mono">
              {verifiedSummary.codeText}
            </span>
          )}
          {verifiedSummary.factsText && (
            <span className="oui-reg-facts">{verifiedSummary.factsText}</span>
          )}
        </div>
        <div className="oui-reg-bar-actions">
          {hasDetailPopover && (
            <button
              type="button"
              className="oui-reg-link"
              onClick={(e) => {
                e.stopPropagation();
                setCandidatesOpen(false);
                measureDetailWidth();
                setDetailOpen((prev) => !prev);
              }}
            >
              {verifiedSummary.viewDetailLabel ?? "查看详情"}
            </button>
          )}
          <button
            type="button"
            className="oui-reg-link"
            disabled={isDisabled || actionDisabled || loading}
            onClick={(e) => {
              e.stopPropagation();
              handleTriggerSearch();
            }}
          >
            {verifiedSummary.reselectLabel ?? "重选候选"}
          </button>
          {verifiedSummary.onClearVerification && (
            <button
              type="button"
              className="oui-reg-link is-muted"
              disabled={isDisabled}
              onClick={(e) => {
                e.stopPropagation();
                setDetailOpen(false);
                verifiedSummary.onClearVerification?.();
              }}
            >
              {verifiedSummary.clearLabel ?? "清除"}
            </button>
          )}
        </div>
      </div>
    ) : (
      <div ref={regBarRef} className="oui-reg-bar is-empty">
        <div className="oui-reg-bar-left">
          <span>
            {unverifiedHint ??
              `暂未关联核验主体 · 输入关键词并点击「${actionLabel}」可自动回填关联信息`}
          </span>
        </div>
        <div className="oui-reg-bar-actions">
          {unverifiedExtra}
          <button
            type="button"
            className="oui-reg-link"
            disabled={isDisabled || actionDisabled || loading}
            onClick={(e) => {
              e.stopPropagation();
              handleTriggerSearch();
            }}
          >
            {emptyActionLabel ?? actionLabel}
          </button>
        </div>
      </div>
    );

  return (
    <div
      className={[
        "oui-root",
        "oui-lookup-wrap",
        error ? "is-error" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
    >
      <Popover
        trigger="custom"
        visible={isCandidatesOpen}
        onClickOutSide={() => setCandidatesOpen(false)}
        position="bottomLeft"
        spacing={4}
        autoAdjustOverflow
        showArrow={false}
        closeOnEsc
        onEscKeyDown={() => setCandidatesOpen(false)}
        rePosKey={`${candidates.length}:${candidateWidth}:${loading}`}
        getPopupContainer={resolvePopupContainer}
        style={CLEAN_POPOVER_STYLE}
        content={candidatePanel}
      >
        <div style={{ width: "100%", minWidth: 0 }}>
          <OmniFieldShell
            label={label}
            required={required}
            size={size}
            slotVariant={slotVariant}
            labelAlign={labelAlign}
            error={error}
            help={help}
            disabled={disabled}
            readOnly={readOnly}
            open={isCandidatesOpen}
            shellRef={shellRef}
          >
            <div className="oui-shell-control">
              <Input
                id={id}
                name={name}
                value={currentValue}
                placeholder={placeholder}
                disabled={disabled}
                readonly={readOnly}
                showClear={clearable && !isDisabled}
                clearIcon={<IconClear size="small" />}
                aria-label={resolvedAriaLabel}
                aria-invalid={error ? true : undefined}
                onChange={(val) => handleInputChange(val)}
                onEnterPress={(e) => {
                  e.preventDefault();
                  handleTriggerSearch();
                }}
                onClear={() => {
                  handleInputChange("");
                  setCandidatesOpen(false);
                  onClear?.();
                }}
              />
            </div>
            <button
              type="button"
              className="oui-suffix-action"
              disabled={isDisabled || actionDisabled || loading}
              onClick={(e) => {
                e.stopPropagation();
                handleTriggerSearch();
              }}
            >
              <span aria-hidden="true" style={{ display: "inline-flex" }}>
                {loading ? (
                  <IconLoading spin size="small" />
                ) : (
                  <IconSearch size="small" />
                )}
              </span>
              <span>{actionLabel}</span>
            </button>
          </OmniFieldShell>
        </div>
      </Popover>

      {verifiedBarNode &&
        (hasDetailPopover ? (
          <Popover
            trigger="custom"
            visible={detailOpen}
            onClickOutSide={() => setDetailOpen(false)}
            position="bottomLeft"
            spacing={4}
            autoAdjustOverflow
            showArrow={false}
            closeOnEsc
            onEscKeyDown={() => setDetailOpen(false)}
            rePosKey={`${detailFields.length}:${detailWidth}`}
            getPopupContainer={resolvePopupContainer}
            style={CLEAN_POPOVER_STYLE}
            content={detailPanel}
          >
            <div style={{ width: "100%", minWidth: 0 }}>{verifiedBarNode}</div>
          </Popover>
        ) : (
          verifiedBarNode
        ))}
    </div>
  );
}
