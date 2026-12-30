import {
  IconAlertCircle,
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
} from "@douyinfe/semi-icons";
import { Tooltip } from "@douyinfe/semi-ui";
import {
  isValidElement,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type {
  OmniDetailErrorBannerProps,
  OmniDetailHeaderProps,
  OmniDetailPageProps,
  OmniDetailRightRailProps,
  OmniDetailSubTabsProps,
  OmniDetailTabBarProps,
} from "./OmniDetail.types";

type ScrollPos = "fit" | "start" | "middle" | "end";

function isHeaderProps(
  header: OmniDetailPageProps["header"],
): header is OmniDetailHeaderProps {
  return (
    Boolean(header) &&
    typeof header === "object" &&
    !isValidElement(header) &&
    "title" in (header as object)
  );
}

/* ============================================================================
 * 1. OmniDetailHeader · 详情通栏顶栏（含无边框返回箭头 + 1×16 细竖线）
 * ============================================================================ */

export function OmniDetailHeader({
  title,
  avatar,
  titleExtra,
  tags,
  summary,
  actions,
  onBack,
  backTooltip = "返回列表",
  getPopupContainer,
  className,
  style,
}: OmniDetailHeaderProps) {
  return (
    <header
      className={className ? `oui-detail-header ${className}` : "oui-detail-header"}
      style={style}
    >
      <div className="oui-detail-header-left">
        {onBack && (
          <div className="oui-detail-back-wrap">
            <Tooltip
              content={backTooltip}
              position="bottomLeft"
              getPopupContainer={getPopupContainer}
            >
              <button
                type="button"
                className="oui-detail-back-btn"
                aria-label={backTooltip}
                onClick={onBack}
              >
                <IconArrowLeft size="default" aria-hidden="true" />
              </button>
            </Tooltip>
            <span className="oui-detail-back-divider" aria-hidden="true" />
          </div>
        )}
        {avatar != null && (
          <div className="oui-detail-avatar" aria-hidden="true">
            {avatar}
          </div>
        )}
        <div className="oui-detail-heading-copy">
          <div className="oui-detail-title-row">
            <h1 className="oui-detail-title">
              <span>{title}</span>
              {titleExtra}
            </h1>
            {tags && <div className="oui-detail-heading-tags">{tags}</div>}
          </div>
          {summary && <div className="oui-detail-summary">{summary}</div>}
        </div>
      </div>
      {actions && <div className="oui-detail-header-actions">{actions}</div>}
    </header>
  );
}

/* ============================================================================
 * 2. OmniDetailErrorBanner · 同页多请求聚合错误提示条（单条汇总 + 单一重试）
 * ============================================================================ */

export function OmniDetailErrorBanner({
  errors,
  onRetry,
  retrying = false,
  retryLabel = "重试失败项",
  title,
  className,
}: OmniDetailErrorBannerProps) {
  if (!errors.length) return null;
  const heading =
    title ?? (errors.length === 1 ? `${errors[0].label}加载失败` : `${errors.length} 项数据加载失败`);

  return (
    <div
      role="alert"
      className={
        className
          ? `oui-detail-error-banner ${className}`
          : "oui-detail-error-banner"
      }
    >
      <div className="oui-detail-error-copy">
        <div className="oui-detail-error-title">
          <IconAlertCircle size="small" aria-hidden="true" />
          <span>{heading}</span>
        </div>
        {errors.length === 1 ? (
          <div>{errors[0].message}</div>
        ) : (
          <ul className="oui-detail-error-list">
            {errors.map((item, idx) => (
              <li key={`${item.label}-${idx}`}>
                <strong>{item.label}</strong>：{item.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          className="oui-detail-btn"
          disabled={retrying}
          onClick={onRetry}
        >
          {retrying ? "重试中…" : retryLabel}
        </button>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. OmniDetailTabBar · 42px 恒高可滚动一级详情页签栏（自动测量溢出）
 * ============================================================================ */

export function OmniDetailTabBar({
  tabs,
  activeKey,
  onChange,
  extra,
  ariaLabel = "详情页签",
  className,
}: OmniDetailTabBarProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const viewportId = useId();
  const [scrollPos, setScrollPos] = useState<ScrollPos>("fit");
  const overflow = scrollPos !== "fit";

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const list = listRef.current;
    if (!viewport || !list) return;
    const vw = viewport.clientWidth;
    if (!vw || list.scrollWidth <= vw + 1) {
      setScrollPos("fit");
      return;
    }
    if (viewport.scrollLeft <= 1) {
      setScrollPos("start");
    } else if (viewport.scrollWidth - vw - viewport.scrollLeft <= 1) {
      setScrollPos("end");
    } else {
      setScrollPos("middle");
    }
  }, []);

  const revealActive = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const activeEl = viewport.querySelector<HTMLElement>(
      '[role="tab"][aria-selected="true"]',
    );
    if (activeEl && viewport.clientWidth) {
      const left = activeEl.offsetLeft;
      const right = left + activeEl.offsetWidth;
      if (left < viewport.scrollLeft) {
        viewport.scrollLeft = left;
      } else if (right > viewport.scrollLeft + viewport.clientWidth) {
        viewport.scrollLeft = right - viewport.clientWidth;
      }
    }
    measure();
  }, [measure]);

  useLayoutEffect(revealActive, [activeKey, tabs.length, revealActive]);

  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const frame = frameRef.current;
    const list = listRef.current;
    if (!frame || !list) return;
    const ro = new ResizeObserver(revealActive);
    ro.observe(frame);
    ro.observe(list);
    return () => ro.disconnect();
  }, [revealActive]);

  const pageTabs = (dir: -1 | 1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const left = viewport.scrollLeft;
    const right = left + viewport.clientWidth;
    const tabEls = Array.from(
      viewport.querySelectorAll<HTMLElement>('[role="tab"]'),
    );
    const target =
      dir === 1
        ? tabEls.find((el) => el.offsetLeft + el.offsetWidth > right + 1)
        : [...tabEls].reverse().find((el) => el.offsetLeft < left - 1);
    viewport.scrollLeft = target
      ? dir === 1
        ? target.offsetLeft
        : target.offsetLeft + target.offsetWidth - viewport.clientWidth
      : left + dir * viewport.clientWidth;
    measure();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const enabled = tabs
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => !item.disabled);
    const pos = enabled.findIndex(({ i }) => i === idx);
    if (pos === -1) return;
    let nextPos: number | null = null;
    if (event.key === "ArrowRight") nextPos = (pos + 1) % enabled.length;
    else if (event.key === "ArrowLeft")
      nextPos = (pos - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") nextPos = 0;
    else if (event.key === "End") nextPos = enabled.length - 1;
    if (nextPos == null) return;
    event.preventDefault();
    const target = enabled[nextPos];
    onChange(target.item.key);
    const btn = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[
      target.i
    ];
    btn?.focus();
  };

  return (
    <div
      ref={frameRef}
      className={
        className ? `oui-detail-tab-strip ${className}` : "oui-detail-tab-strip"
      }
    >
      {overflow && (
        <button
          type="button"
          className="oui-detail-tab-nav-btn"
          aria-label="向左滚动页签"
          aria-controls={viewportId}
          disabled={scrollPos === "start"}
          onClick={() => pageTabs(-1)}
        >
          <IconChevronLeft size="small" aria-hidden="true" />
        </button>
      )}
      <div
        ref={viewportRef}
        id={viewportId}
        className="oui-detail-tab-viewport"
        onScroll={measure}
      >
        <div
          ref={listRef}
          className="oui-detail-tab-list"
          role="tablist"
          aria-label={ariaLabel}
        >
          {tabs.map((tab, idx) => {
            const selected = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                className="oui-detail-tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                disabled={tab.disabled}
                onClick={() => onChange(tab.key)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                <span>{tab.label}</span>
                {tab.count != null && (
                  <span className="oui-detail-count-pill">{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {overflow && (
        <button
          type="button"
          className="oui-detail-tab-nav-btn"
          aria-label="向右滚动页签"
          aria-controls={viewportId}
          disabled={scrollPos === "end"}
          onClick={() => pageTabs(1)}
        >
          <IconChevronRight size="small" aria-hidden="true" />
        </button>
      )}
      {extra && <div className="oui-detail-tab-extra">{extra}</div>}
    </div>
  );
}

/* ============================================================================
 * 4. OmniDetailSubTabs · 详情页轻量二级子页签（如外勤/来访/联络收口）
 * ============================================================================ */

export function OmniDetailSubTabs({
  items,
  activeKey,
  onChange,
  bleed = false,
  extra,
  ariaLabel = "子视图切换",
  panelId,
  className,
}: OmniDetailSubTabsProps) {
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const enabled = items
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => !item.disabled);
    const pos = enabled.findIndex(({ i }) => i === idx);
    if (pos === -1) return;
    let nextPos: number | null = null;
    if (event.key === "ArrowRight") nextPos = (pos + 1) % enabled.length;
    else if (event.key === "ArrowLeft")
      nextPos = (pos - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") nextPos = 0;
    else if (event.key === "End") nextPos = enabled.length - 1;
    if (nextPos == null) return;
    event.preventDefault();
    const target = enabled[nextPos];
    onChange(target.item.key);
    listRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [target.i]?.focus();
  };

  const rootClass = [
    "oui-detail-subtabs",
    bleed ? "is-bleed" : "",
    extra ? "has-extra" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const tabButtons = items.map((item, idx) => {
    const selected = item.key === activeKey;
    return (
      <button
        key={item.key}
        id={`${baseId}-${item.key}`}
        type="button"
        role="tab"
        className="oui-detail-subtab"
        aria-selected={selected}
        aria-controls={panelId}
        tabIndex={selected ? 0 : -1}
        disabled={item.disabled}
        onClick={() => onChange(item.key)}
        onKeyDown={(e) => handleKeyDown(e, idx)}
      >
        <span>{item.label}</span>
        {item.count != null && (
          <span className="oui-detail-count-pill">{item.count}</span>
        )}
      </button>
    );
  });

  if (extra) {
    return (
      <div className={rootClass}>
        <div
          ref={listRef}
          role="tablist"
          aria-label={ariaLabel}
          className="oui-detail-subtabs-list"
        >
          {tabButtons}
        </div>
        <div className="oui-detail-subtabs-extra">{extra}</div>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={rootClass}
    >
      {tabButtons}
    </div>
  );
}

/* ============================================================================
 * 5. OmniDetailRightRail · 按需挂载的可收折右侧辅助栏（审批 + 跟进双槽）
 * ============================================================================ */

export function OmniDetailRightRail({
  approval,
  followup,
  children,
  collapsed: controlledCollapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  ariaLabel = "详情辅助栏",
  getPopupContainer,
  className,
  style,
}: OmniDetailRightRailProps) {
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const bodyId = useId();
  const isControlled = controlledCollapsed !== undefined;
  const collapsed = isControlled ? controlledCollapsed : innerCollapsed;

  const hasApproval = approval != null && approval !== false;
  const hasFollowup = followup != null && followup !== false;
  const hasChildren = children != null && children !== false;

  if (!hasApproval && !hasFollowup && !hasChildren) {
    return null;
  }

  const label = collapsed ? "展开右侧边栏" : "收起右侧边栏";
  const toggle = () => {
    const next = !collapsed;
    if (!isControlled) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  };

  return (
    <aside
      className={
        className
          ? `oui-detail-right-rail ${className}`
          : "oui-detail-right-rail"
      }
      aria-label={ariaLabel}
      data-collapsed={collapsed ? "true" : "false"}
      style={style}
    >
      <div className="oui-detail-rail-divider">
        <Tooltip
          content={label}
          position="bottom"
          getPopupContainer={getPopupContainer}
        >
          <button
            type="button"
            className="oui-detail-rail-toggle"
            aria-label={label}
            aria-expanded={!collapsed}
            aria-controls={bodyId}
            onClick={toggle}
          >
            {collapsed ? (
              <IconChevronLeft size="small" aria-hidden="true" />
            ) : (
              <IconChevronRight size="small" aria-hidden="true" />
            )}
          </button>
        </Tooltip>
      </div>
      <div className="oui-detail-rail-body" id={bodyId} hidden={collapsed}>
        {hasApproval && (
          <div
            className={
              hasFollowup || hasChildren
                ? "oui-detail-rail-slot is-approval-capped"
                : "oui-detail-rail-slot"
            }
            data-rail-slot="approval"
          >
            {approval}
          </div>
        )}
        {hasFollowup && (
          <div className="oui-detail-rail-slot" data-rail-slot="followup">
            {followup}
          </div>
        )}
        {hasChildren && (
          <div className="oui-detail-rail-slot" data-rail-slot="custom">
            {children}
          </div>
        )}
      </div>
    </aside>
  );
}

/* ============================================================================
 * 6. OmniDetailPage · 全站高密度详情页统一容器壳
 *    - 双锁防污染根（.oui-root[data-oui="1"]）
 *    - 概览页默认隐藏右侧辅助栏（释放全宽平面视图），其余子页签按需挂载可收折右栏
 *    - 一级 TabPane 自动注入标准留白；fullBleed 页签（如概览）自动退让为 0
 * ============================================================================ */

const DEFAULT_HIDE_RAIL_TABS: ReadonlyArray<string> = [
  "overview",
  "workbench",
  "handling",
];

export function OmniDetailPage({
  header,
  banner,
  tabs,
  activeTabKey,
  defaultActiveTabKey,
  onTabChange,
  tabBarExtra,
  hideRightRailTabs = DEFAULT_HIDE_RAIL_TABS,
  rightRail,
  children,
  fullBleed = false,
  ariaLabel = "详情工作区",
  className,
  style,
}: OmniDetailPageProps) {
  const firstTabKey = tabs?.[0]?.key ?? "";
  const [innerTab, setInnerTab] = useState(defaultActiveTabKey ?? firstTabKey);
  const currentTabKey = activeTabKey ?? innerTab;
  const activeTab = useMemo(
    () => tabs?.find((item) => item.key === currentTabKey) ?? tabs?.[0],
    [tabs, currentTabKey],
  );

  const [railCollapsed, setRailCollapsed] = useState(
    rightRail?.defaultCollapsed ?? false,
  );
  const effectiveRailCollapsed =
    rightRail?.collapsed !== undefined ? rightRail.collapsed : railCollapsed;

  const hasRailContent = Boolean(
    rightRail &&
      ((rightRail.approval != null && rightRail.approval !== false) ||
        (rightRail.followup != null && rightRail.followup !== false) ||
        (rightRail.children != null && rightRail.children !== false)),
  );

  const railHiddenByTab = activeTab
    ? activeTab.hideRightRail !== undefined
      ? activeTab.hideRightRail
      : hideRightRailTabs.includes(activeTab.key)
    : false;

  const showRightRail = hasRailContent && !railHiddenByTab;

  const handleTabChange = (nextKey: string) => {
    if (activeTabKey === undefined) setInnerTab(nextKey);
    onTabChange?.(nextKey);
  };

  const handleRailCollapsedChange = (next: boolean) => {
    if (rightRail?.collapsed === undefined) setRailCollapsed(next);
    rightRail?.onCollapsedChange?.(next);
  };

  let headerNode: ReactNode = null;
  if (isHeaderProps(header)) {
    headerNode = <OmniDetailHeader {...header} />;
  } else if (header) {
    headerNode = header;
  }

  const workspaceClass = [
    "oui-detail-workspace",
    showRightRail ? "has-right-rail" : "is-full-width",
    showRightRail && effectiveRailCollapsed ? "is-rail-collapsed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={
        className
          ? `oui-root oui-detail-page ${className}`
          : "oui-root oui-detail-page"
      }
      data-oui="1"
      data-oui-detail="1"
      aria-label={ariaLabel}
      style={style}
    >
      {headerNode}
      {banner && <div className="oui-detail-banner-slot">{banner}</div>}
      <div className={workspaceClass}>
        <div className="oui-detail-main">
          {tabs && tabs.length > 0 ? (
            <>
              <OmniDetailTabBar
                tabs={tabs}
                activeKey={activeTab?.key ?? ""}
                onChange={handleTabChange}
                extra={tabBarExtra}
              />
              {activeTab && (
                <div
                  role="tabpanel"
                  className={
                    activeTab.fullBleed
                      ? "oui-detail-pane is-full-bleed"
                      : "oui-detail-pane"
                  }
                  data-tab-key={activeTab.key}
                >
                  {activeTab.content}
                </div>
              )}
            </>
          ) : (
            <div
              className={
                fullBleed ? "oui-detail-pane is-full-bleed" : "oui-detail-pane"
              }
            >
              {children}
            </div>
          )}
        </div>
        {showRightRail && rightRail && (
          <OmniDetailRightRail
            {...rightRail}
            collapsed={effectiveRailCollapsed}
            onCollapsedChange={handleRailCollapsedChange}
          />
        )}
      </div>
    </div>
  );
}
