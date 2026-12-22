import { IconLoading, IconMinimize, IconPlus } from "@douyinfe/semi-icons";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  OmniFormErrorItem,
  OmniFormPageProps,
  OmniFormSectionProps,
  OmniRepeatableCardGroupProps,
} from "./OmniForm.types";
import {
  OmniFormConfigContext,
  OmniFormDraftBanner,
  OmniFormErrorBanner,
  OmniFormFloatingStack,
  OmniUnsavedGuardModal,
} from "./OmniFormBanners";

function findScrollHost(node: HTMLElement | null): HTMLElement | null {
  let cur = node?.parentElement ?? null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const overflowY = getComputedStyle(cur).overflowY;
    if (
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "overlay"
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function findLocalById(
  root: HTMLElement | null,
  id: string,
): HTMLElement | null {
  if (root) {
    const escaped = id.replace(/["\\]/g, "\\$&");
    const local = root.querySelector<HTMLElement>(`[id="${escaped}"]`);
    if (local) return local;
  }
  return document.getElementById(id);
}

function getEffectiveZoom(el: HTMLElement | null): number {
  if (!el || typeof window === "undefined") return 1;
  if (el.currentCSSZoom) return el.currentCSSZoom;
  const raw = parseFloat(getComputedStyle(document.documentElement).zoom || "1");
  return Number.isFinite(raw) && raw > 0 ? raw : 1;
}

function floatingHeight(page: HTMLElement | null) {
  return page?.querySelector<HTMLElement>(".oui-floating-stack")?.offsetHeight ?? 0;
}

function smoothScrollToElement(
  pageEl: HTMLElement | null,
  targetEl: HTMLElement,
  topOffset: number,
): { top: number; previous: number } | null {
  const scrollHost = findScrollHost(pageEl);
  const target = scrollHost ?? window;
  if (typeof target.scrollTo !== "function") {
    targetEl.scrollIntoView?.({ behavior: "smooth", block: "center" });
    return null;
  }
  const scroller = scrollHost ?? document.documentElement;
  const previous = scrollHost?.scrollTop ?? window.scrollY;
  const distance = targetEl.getBoundingClientRect().top - (scrollHost?.getBoundingClientRect().top ?? 0);
  const desired = previous + distance / getEffectiveZoom(pageEl) - floatingHeight(pageEl) - topOffset;
  const top = Math.max(0, Math.min(desired, scroller.scrollHeight - scroller.clientHeight));
  target.scrollTo({ top, behavior: "smooth" });
  return top === previous ? null : { top, previous };
}

/* ============================================================================
 * 1. OmniFormPage · 全页去套框左轴通栏表单容器
 *    - 默认 md (32px)、clean 白底细竖线、auto 按字贴合
 *    - 吸顶草稿与报错堆叠区收束于左主列内，绝不遮挡右侧目录
 *    - 右侧目录（static）与规范贴士同包在 .oui-rail-wrap（sticky）整体跟随
 *    - 底部吸底保存栏 + 内置未保存取消守卫
 * ============================================================================ */

export function OmniFormPage({
  title,
  codeBadge,
  headerExtra,
  sections = [],
  activeSectionId,
  onActiveSectionChange,
  errorSectionIds = [],
  tocTitle = "本页目录",
  tocMeta = "整体固定",
  tipsTitle = "填报规范",
  tips,
  railExtra,
  draftBanner = null,
  errorBanner = null,
  floatingExtra,
  dirty = false,
  dirtyText,
  cleanText,
  submitting = false,
  submitDisabled = false,
  submitLabel = "保存",
  cancelLabel = "取消",
  saveDraftLabel = "暂存草稿",
  onSubmit,
  onCancel,
  onSaveDraft,
  footerExtra,
  hideHeader = false,
  hideFooter = false,
  wideDetail = false,
  focusDetail = false,
  focusBadge = "专注明细模式",
  focusSummary,
  exitFocusLabel = "退出专注",
  onExitFocusDetail,
  slotVariant = "clean",
  labelAlign = "auto",
  size = "md",
  guardOnCancel = true,
  guardDescription,
  children,
  className,
  style,
}: OmniFormPageProps) {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const navigation = useRef<{ top: number; previous: number } | null>(null);

  const isActiveControlled = activeSectionId !== undefined;
  const [innerActiveSectionId, setInnerActiveSectionId] = useState<string>(
    () => sections[0]?.id ?? "",
  );
  const [guardOpen, setGuardOpen] = useState(false);

  useEffect(() => {
    if (isActiveControlled) return;
    if (sections.length === 0) {
      setInnerActiveSectionId("");
      return;
    }
    setInnerActiveSectionId((prev) =>
      sections.some((s) => s.id === prev) ? prev : sections[0].id,
    );
  }, [isActiveControlled, sections]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const currentActiveId = isActiveControlled
    ? activeSectionId
    : innerActiveSectionId;

  const errorSectionSet = useMemo(() => {
    const next = new Set<string>(errorSectionIds);
    for (const err of errorBanner?.errors ?? []) {
      if (err.sectionId) {
        next.add(err.sectionId);
      }
    }
    return next;
  }, [errorBanner?.errors, errorSectionIds]);

  // 滚动自动联动高亮右侧目录
  useEffect(() => {
    if (sections.length === 0 || typeof window === "undefined") return;
    const pageEl = pageRef.current;
    const scrollHost = findScrollHost(pageEl);
    const target: EventTarget = scrollHost ?? window;

    const updateActiveSection = () => {
      const topBoundary = scrollHost
        ? scrollHost.getBoundingClientRect().top
        : 0;
      const threshold = Math.max(96, floatingHeight(pageEl) + 28) * getEffectiveZoom(pageEl);
      let nextId = sections[0]?.id ?? "";
      for (const sec of sections) {
        const el = findLocalById(pageEl, sec.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - topBoundary <= threshold) {
          nextId = sec.id;
        }
      }
      if (!nextId) return;
      if (!isActiveControlled) {
        setInnerActiveSectionId((prev) => {
          if (prev !== nextId) {
            onActiveSectionChange?.(nextId);
          }
          return nextId;
        });
      } else if (nextId !== activeSectionId) {
        onActiveSectionChange?.(nextId);
      }
    };

    // 多个末尾分区可能共用同一滚动终点。只在向目标移动期间保留点击的目录项。
    const handleScroll = () => {
      const goal = navigation.current;
      if (goal) {
        const top = scrollHost?.scrollTop ?? window.scrollY;
        const approaching = goal.top > goal.previous
          ? top > goal.previous && top < goal.top
          : top < goal.previous && top > goal.top;
        if (approaching || Math.abs(goal.top - top) <= 1) {
          goal.previous = top;
          return;
        }
        navigation.current = null;
      }
      updateActiveSection();
    };
    const handleScrollEnd = () => {
      const goal = navigation.current;
      navigation.current = null;
      if (goal && Math.abs(goal.top - (scrollHost?.scrollTop ?? window.scrollY)) > 1) {
        updateActiveSection();
      }
    };

    target.addEventListener("scroll", handleScroll, { passive: true });
    target.addEventListener("scrollend", handleScrollEnd);
    return () => {
      target.removeEventListener("scroll", handleScroll);
      target.removeEventListener("scrollend", handleScrollEnd);
    };
  }, [
    activeSectionId,
    isActiveControlled,
    onActiveSectionChange,
    sections,
  ]);

  const handleTocClick = useCallback(
    (sectionId: string) => {
      if (!isActiveControlled) {
        setInnerActiveSectionId(sectionId);
      }
      onActiveSectionChange?.(sectionId);
      const secEl = findLocalById(pageRef.current, sectionId);
      navigation.current = secEl ? smoothScrollToElement(pageRef.current, secEl, 20) : null;
    },
    [isActiveControlled, onActiveSectionChange],
  );

  const handleJumpToField = useCallback(
    (item: OmniFormErrorItem) => {
      if (item.sectionId) {
        if (!isActiveControlled) {
          setInnerActiveSectionId(item.sectionId);
        }
        onActiveSectionChange?.(item.sectionId);
      }

      const target =
        (item.fieldId ? findLocalById(pageRef.current, item.fieldId) : null) ??
        (item.sectionId ? findLocalById(pageRef.current, item.sectionId) : null);

      if (target) {
        navigation.current = smoothScrollToElement(pageRef.current, target, 28);

        const fieldEl =
          target.classList.contains("oui-field")
            ? target
            : (target.querySelector<HTMLElement>(".oui-field") ?? target);
        fieldEl.classList.remove("is-pulse");
        void fieldEl.offsetWidth;
        fieldEl.classList.add("is-pulse");

        if (typeof window !== "undefined") {
          if (pulseTimerRef.current !== null) {
            window.clearTimeout(pulseTimerRef.current);
          }
          pulseTimerRef.current = window.setTimeout(() => {
            fieldEl.classList.remove("is-pulse");
          }, 1200);
        }

        const focusable =
          target.querySelector<HTMLElement>(
            'input:not(:disabled):not([type="hidden"]), textarea:not(:disabled)',
          ) ??
          target.querySelector<HTMLElement>(
            '[role="combobox"]:not([aria-disabled="true"]), [tabindex="0"]',
          );
        if (focusable && typeof focusable.focus === "function") {
          focusable.focus({ preventScroll: true });
        }
      }

      errorBanner?.onJumpToField?.(item);
    },
    [errorBanner, isActiveControlled, onActiveSectionChange],
  );

  const handleCancelClick = useCallback(() => {
    if (!onCancel) return;
    if (dirty && guardOnCancel) {
      setGuardOpen(true);
      return;
    }
    onCancel();
  }, [dirty, guardOnCancel, onCancel]);

  const handleGuardDiscard = useCallback(() => {
    setGuardOpen(false);
    onCancel?.();
  }, [onCancel]);

  const isFocusActive = Boolean(wideDetail && focusDetail);
  const prevFocusRef = useRef(false);

  useEffect(() => {
    if (isFocusActive && !prevFocusRef.current) {
      const scrollHost = findScrollHost(pageRef.current);
      if (scrollHost) scrollHost.scrollTop = 0;
    }
    prevFocusRef.current = isFocusActive;
  }, [isFocusActive]);

  const hasToc = sections.length > 0;
  const hasTips = Boolean(tips && tips.length > 0);
  const hasRail = hasToc || hasTips || Boolean(railExtra);

  const formConfig = useMemo(
    () => ({ size, slotVariant, labelAlign }),
    [labelAlign, size, slotVariant],
  );

  const hasFloatingContent = Boolean(
    isFocusActive ||
      draftBanner ||
      (errorBanner &&
        ((errorBanner.errors && errorBanner.errors.length > 0) ||
          (errorBanner.message !== undefined &&
            errorBanner.message !== null &&
            errorBanner.message !== ""))) ||
      floatingExtra,
  );

  return (
    <OmniFormConfigContext.Provider value={formConfig}>
      <div
        ref={pageRef}
        className={[
          "oui-root",
          "oui-form-page",
          wideDetail ? "is-wide-detail" : "",
          isFocusActive ? "is-focus-detail" : "",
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
        {!hideHeader && (
          <header className="oui-form-header">
            <div className="oui-form-header-left">
              <h1 className="oui-form-title">{title}</h1>
              {codeBadge !== undefined && codeBadge !== null && (
                <span className="oui-code-pill">{codeBadge}</span>
              )}
            </div>
            {headerExtra && (
              <div className="oui-form-header-right">{headerExtra}</div>
            )}
          </header>
        )}

        <div
          className={`oui-form-layout${hasRail ? "" : " is-single-col"}`}
        >
          <div className="oui-form-main">
            {hasFloatingContent && (
              <OmniFormFloatingStack>
                {isFocusActive && (
                  <div
                    className="oui-focus-detail-banner"
                    role="region"
                    aria-label="专注明细模式上下文"
                  >
                    <div className="oui-focus-detail-left">
                      <span className="oui-focus-detail-badge">{focusBadge}</span>
                      {focusSummary && (
                        <div className="oui-focus-detail-meta">{focusSummary}</div>
                      )}
                    </div>
                    {onExitFocusDetail && (
                      <button
                        type="button"
                        className="oui-grid-preset-btn is-active oui-focus-toggle-btn"
                        onClick={onExitFocusDetail}
                      >
                        <IconMinimize size="small" aria-hidden="true" />
                        <span>{exitFocusLabel}</span>
                      </button>
                    )}
                  </div>
                )}
                {errorBanner && (
                  <OmniFormErrorBanner
                    {...errorBanner}
                    onJumpToField={handleJumpToField}
                  />
                )}
                {draftBanner && <OmniFormDraftBanner {...draftBanner} />}
                {floatingExtra}
              </OmniFormFloatingStack>
            )}
            {children}
          </div>

          {hasRail && (
            <aside className="oui-rail-wrap" aria-label="本页锚点目录与规范提示">
              {hasToc && (
                <div className="oui-rail-toc">
                  <div className="oui-rail-title">
                    <span>{tocTitle}</span>
                    {tocMeta && <span className="oui-rail-meta">{tocMeta}</span>}
                  </div>
                  <nav className="oui-toc-list" aria-label="本页目录">
                    {sections.map((sec) => {
                      const isActive = currentActiveId === sec.id;
                      const hasErr = errorSectionSet.has(sec.id);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          className={`oui-toc-link${isActive ? " is-active" : ""}${hasErr ? " has-err" : ""}`}
                          data-target={sec.id}
                          aria-current={isActive ? "location" : undefined}
                          onClick={() => handleTocClick(sec.id)}
                        >
                          <span className="oui-toc-left">
                            {sec.index && (
                              <span className="oui-toc-num">{sec.index}</span>
                            )}
                            <span>{sec.title}</span>
                          </span>
                          <span
                            className="oui-toc-err-dot"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </nav>
                </div>
              )}

              {hasTips && tips && (
                <div className="oui-rail-tips">
                  <div className="oui-rail-title">
                    <span>{tipsTitle}</span>
                  </div>
                  <ul className="oui-tips-list">
                    {tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {railExtra}
            </aside>
          )}
        </div>

        {!hideFooter && (
          <footer className="oui-form-footer">
            <div className="oui-dirty-status">
              <span
                className={`oui-status-dot${dirty ? " is-dirty" : ""}`}
                aria-hidden="true"
              />
              <span>
                {dirty
                  ? (dirtyText ?? "有未保存修改 · 请及时提交或暂存草稿")
                  : (cleanText ?? "所有修改已同步")}
              </span>
            </div>
            <div className="oui-footer-actions">
              {footerExtra}
              {onCancel && (
                <button
                  type="button"
                  className="oui-btn"
                  disabled={submitting}
                  onClick={handleCancelClick}
                >
                  {cancelLabel}
                </button>
              )}
              {onSaveDraft && (
                <button
                  type="button"
                  className="oui-btn"
                  disabled={submitting || submitDisabled}
                  onClick={onSaveDraft}
                >
                  {saveDraftLabel}
                </button>
              )}
              {onSubmit && (
                <button
                  type="button"
                  className="oui-btn is-primary"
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
          </footer>
        )}

        <OmniUnsavedGuardModal
          open={guardOpen}
          description={guardDescription}
          size={size}
          onStay={() => setGuardOpen(false)}
          onDiscard={handleGuardDiscard}
        />
      </div>
    </OmniFormConfigContext.Provider>
  );
}

/* ============================================================================
 * 2. OmniFormSection · 去套框左轴分区（140px 左标题轴 + 1px 底分隔线 + 右字段栅格）
 * ============================================================================ */

export function OmniFormSection({
  id,
  index,
  title,
  description,
  badge,
  columns = 2,
  fullBleed = false,
  focusTarget = false,
  children,
  className,
  style,
}: OmniFormSectionProps) {
  const fieldsClass = [
    "oui-axis-fields",
    columns === 1 ? "is-cols-1" : columns === 3 ? "is-cols-3" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      id={id}
      data-sec={id}
      className={[
        "oui-axis-row",
        fullBleed ? "is-full-bleed" : "",
        focusTarget ? "is-focus-target" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      <div className="oui-axis-meta">
        {(index || badge) && (
          <span className="oui-axis-idx">
            {index}
            {badge && <span className="oui-axis-exempt">{badge}</span>}
          </span>
        )}
        <h2 className="oui-axis-title">{title}</h2>
        {description && <p className="oui-axis-desc">{description}</p>}
      </div>
      <div className={fieldsClass}>{children}</div>
    </section>
  );
}

/* ============================================================================
 * 3. OmniRepeatableCardGroup · 通用多行明细紧凑分组卡容器
 * ============================================================================ */

export function OmniRepeatableCardGroup<Item>({
  items,
  getItemKey,
  renderItem,
  renderCardHeader,
  isItemError,
  getItemId,
  onAdd,
  addLabel = "添加一项",
  hint,
  cardColumns = 2,
  wrapCard = true,
  readOnly = false,
  disabled = false,
  empty,
  className,
  style,
}: OmniRepeatableCardGroupProps<Item>) {
  return (
    <div
      className={["oui-contacts-stack", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      {items.length === 0 && empty ? empty : null}

      {items.map((item, index) => {
        const key = getItemKey ? getItemKey(item, index) : index;
        if (!wrapCard) {
          return <Fragment key={key}>{renderItem(item, index)}</Fragment>;
        }
        const hasErr = Boolean(isItemError?.(item, index));
        return (
          <div
            key={key}
            id={getItemId?.(item, index)}
            className={`oui-contact-card${hasErr ? " is-err-card" : ""}`}
          >
            {renderCardHeader ? (
              <>
                <div className="oui-contact-head">
                  {renderCardHeader(item, index)}
                </div>
                <div
                  className={`oui-contact-grid${cardColumns === 1 ? " is-cols-1" : ""}`}
                >
                  {renderItem(item, index)}
                </div>
              </>
            ) : (
              renderItem(item, index)
            )}
          </div>
        );
      })}

      {((onAdd && !readOnly) || hint) && (
        <div className="oui-contact-add-row">
          {onAdd && !readOnly ? (
            <button
              type="button"
              className="oui-btn is-sm"
              disabled={disabled}
              onClick={onAdd}
            >
              <span aria-hidden="true" style={{ display: "inline-flex" }}>
                <IconPlus size="small" />
              </span>
              <span>{addLabel}</span>
            </button>
          ) : (
            <span />
          )}
          {hint && <span className="oui-contact-hint">{hint}</span>}
        </div>
      )}
    </div>
  );
}
