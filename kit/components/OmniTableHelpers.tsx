import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClear,
  IconClose,
  IconEyeClosed,
  IconEyeOpened,
  IconFilter,
  IconFixedStroked,
  IconHandle,
  IconLock,
  IconSearch,
  IconTick,
  IconUnlock,
} from "@douyinfe/semi-icons";
import { Popover, Select } from "@douyinfe/semi-ui";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  type UIEvent,
} from "react";
import { renderHighlightedText } from "./OmniFieldShell";
import { useDialogFocus } from "./useDialogFocus";
import { focusPickerItem, usePickerKeyboard } from "./usePickerKeyboard";
import type {
  OmniColumnPref,
  OmniRowAction,
  OmniStatusTone,
  OmniTableColumn,
  OmniTableColumnFilterConfig,
  OmniTableFilterCondition,
  OmniTableFilterOperator,
  OmniTableSegmentTab,
} from "./OmniDataTable.types";
import type {
  OmniAvatarTone,
  OmniOrgDepartment,
  OmniOrgMember,
  OmniSelectOption,
} from "./types";

type SemiPopoverStyle = ComponentProps<typeof Popover>["style"];

const CLEAN_POPOVER_STYLE: SemiPopoverStyle = {
  padding: 0,
  borderRadius: 8,
  background: "transparent",
  boxShadow: "none",
  border: "none",
};

function resolveRowFlag<Row extends object>(
  flag: boolean | ((row: Row) => boolean) | undefined,
  row: Row,
): boolean {
  if (typeof flag === "function") return Boolean(flag(row));
  return Boolean(flag);
}

function getAvatarClassName(tone?: OmniAvatarTone): string {
  if (!tone || tone === "brand") return "oui-avatar";
  return `oui-avatar tone-${tone}`;
}

/* ============================================================================
 * 1. OmniSegmentTabs · 全局统一分段状态 Tab（.oui-segment-track）
 * ============================================================================ */

export interface OmniSegmentTabsProps {
  tabs: readonly OmniTableSegmentTab[];
  activeKey?: string;
  onChange?: (key: string) => void;
  extra?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function OmniSegmentTabs({
  tabs,
  activeKey,
  onChange,
  extra,
  ariaLabel = "状态分段筛选",
  className,
}: OmniSegmentTabsProps) {
  if (tabs.length === 0) return null;

  return (
    <div
      className={["oui-segment-row", className ?? ""].filter(Boolean).join(" ")}
    >
      <div className="oui-segment-track" role="tablist" aria-label={ariaLabel}>
        {tabs.map((tab) => {
          const isSelected = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={tab.disabled}
              className="oui-segment-tab"
              onClick={() => {
                if (!tab.disabled && tab.key !== activeKey) {
                  onChange?.(tab.key);
                }
              }}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="oui-segment-count">
                  {tab.count.toLocaleString("zh-CN")}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {extra ? (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 11.5,
            color: "var(--oui-subtle)",
          }}
        >
          {extra}
        </div>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * 2. OmniStatusTag · 内敛省略语义状态标签（配合 td.is-tag-cell 杜绝框外孤儿 ...）
 * ============================================================================ */

export interface OmniStatusTagProps {
  tone?: OmniStatusTone;
  dot?: boolean;
  title?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function OmniStatusTag({
  tone = "grey",
  dot = false,
  title,
  className,
  style,
  children,
}: OmniStatusTagProps) {
  const resolvedTitle =
    title ??
    (typeof children === "string" || typeof children === "number"
      ? String(children)
      : undefined);

  return (
    <span
      className={["oui-status-tag", `tone-${tone}`, className ?? ""]
        .filter(Boolean)
        .join(" ")}
      title={resolvedTitle}
      style={style}
    >
      {dot && <span className="oui-tag-dot" aria-hidden="true" />}
      <span className="oui-tag-text">{children}</span>
    </span>
  );
}

/* ============================================================================
 * 3. OmniRowActions · 方案 A 极简无底色文字 + 1px×12px 细竖线 +「更多 ⌄」收口
 * ============================================================================ */

export interface OmniRowActionsProps<Row extends object> {
  row: Row;
  actions: readonly OmniRowAction<Row>[];
  visibleCount?: number;
  moreLabel?: string;
  getPopupContainer?: () => HTMLElement;
  className?: string;
}

export function OmniRowActions<Row extends object>({
  row,
  actions,
  visibleCount = 1,
  moreLabel = "更多",
  getPopupContainer,
  className,
}: OmniRowActionsProps<Row>) {
  const [moreOpen, setMoreOpen] = useState(false);

  const visibleActions = useMemo(
    () => actions.filter((act) => !resolveRowFlag(act.hidden, row)),
    [actions, row],
  );

  if (visibleActions.length === 0) return null;

  const clampedCount = Math.max(0, visibleCount);
  const primaryActions = visibleActions.slice(0, clampedCount);
  const overflowActions = visibleActions.slice(clampedCount);
  const normalOverflow = overflowActions.filter((a) => !a.danger);
  const dangerOverflow = overflowActions.filter((a) => Boolean(a.danger));

  return (
    <div
      className={["oui-row-actions", className ?? ""].filter(Boolean).join(" ")}
    >
      {primaryActions.map((act, idx) => {
        const isDisabled = resolveRowFlag(act.disabled, row);
        return (
          <span
            key={act.key}
            style={{ display: "inline-flex", alignItems: "center", gap: 2 }}
          >
            {idx > 0 && <span className="oui-act-sep" aria-hidden="true" />}
            <button
              type="button"
              disabled={isDisabled}
              className={`oui-act-btn${act.danger ? " is-danger" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!isDisabled) act.onClick(row);
              }}
            >
              {act.label}
            </button>
          </span>
        );
      })}

      {overflowActions.length > 0 && (
        <>
          {primaryActions.length > 0 && (
            <span className="oui-act-sep" aria-hidden="true" />
          )}
          <Popover
            trigger="custom"
            visible={moreOpen}
            onClickOutSide={() => setMoreOpen(false)}
            onEscKeyDown={() => setMoreOpen(false)}
            position="bottomRight"
            spacing={4}
            autoAdjustOverflow
            getPopupContainer={getPopupContainer}
            style={CLEAN_POPOVER_STYLE}
            content={
              <div
                className="oui-portal"
                data-oui-portal="1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="oui-panel">
                  <div className="oui-more-menu" role="menu">
                    {normalOverflow.map((act) => {
                      const isDisabled = resolveRowFlag(act.disabled, row);
                      return (
                        <button
                          key={act.key}
                          type="button"
                          role="menuitem"
                          disabled={isDisabled}
                          className="oui-more-item"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isDisabled) return;
                            setMoreOpen(false);
                            act.onClick(row);
                          }}
                        >
                          {act.label}
                        </button>
                      );
                    })}
                    {normalOverflow.length > 0 && dangerOverflow.length > 0 && (
                      <div className="oui-more-divider" role="separator" />
                    )}
                    {dangerOverflow.map((act) => {
                      const isDisabled = resolveRowFlag(act.disabled, row);
                      return (
                        <button
                          key={act.key}
                          type="button"
                          role="menuitem"
                          disabled={isDisabled}
                          className="oui-more-item is-danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isDisabled) return;
                            setMoreOpen(false);
                            act.onClick(row);
                          }}
                        >
                          {act.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            }
          >
            <button
              type="button"
              className={`oui-act-btn${moreOpen ? " is-open" : ""}`}
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMoreOpen((v) => !v);
              }}
            >
              <span>{moreLabel}</span>
              <IconChevronDown aria-hidden="true" style={{ fontSize: 12 }} />
            </button>
          </Popover>
        </>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. OmniTablePagination · 中间手输页码 + Semi Select 每页条数（自动适配十万级）
 * ============================================================================ */

export interface OmniTablePaginationProps {
  total: number;
  page: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  onChange: (page: number, pageSize: number) => void;
  getPopupContainer?: () => HTMLElement;
  className?: string;
}

const DEFAULT_PAGE_SIZE_OPTIONS: readonly number[] = [10, 20, 50, 100];

export function OmniTablePagination({
  total,
  page,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onChange,
  getPopupContainer,
  className,
}: OmniTablePaginationProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, total) / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));

  const [draftPage, setDraftPage] = useState<string>(() => String(safePage));

  useEffect(() => {
    setDraftPage(String(safePage));
  }, [safePage]);

  const resolvedSizeOptions = useMemo(() => {
    const set = new Set<number>(pageSizeOptions);
    set.add(safePageSize);
    return Array.from(set).sort((a, b) => a - b);
  }, [pageSizeOptions, safePageSize]);

  const commitPage = useCallback(() => {
    const cleaned = draftPage.replace(/[^\d]/g, "");
    const parsed = Number.parseInt(cleaned, 10);
    if (!Number.isFinite(parsed)) {
      setDraftPage(String(safePage));
      return;
    }
    const clamped = Math.max(1, Math.min(totalPages, parsed));
    setDraftPage(String(clamped));
    if (clamped !== safePage) {
      onChange(clamped, safePageSize);
    }
  }, [draftPage, onChange, safePage, safePageSize, totalPages]);

  const inputWidthClass =
    totalPages >= 1000
      ? " is-wide-4"
      : totalPages >= 100
        ? " is-wide-3"
        : "";

  return (
    <div
      className={["oui-pagination-wrap", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="oui-total-text">
        共 {Math.max(0, total).toLocaleString("zh-CN")} 条
      </span>

      <div
        style={{
          width: 112,
          flexShrink: 0,
          ["--oui-height" as string]: "26px",
        }}
      >
        <Select<number>
          className="oui-semi-select"
          dropdownClassName="oui-portal oui-select-portal"
          value={safePageSize}
          arrowIcon={<IconChevronDown size="small" />}
          position="topLeft"
          spacing={4}
          dropdownMatchSelectWidth
          getPopupContainer={getPopupContainer}
          aria-label="每页显示条数"
          onChange={(raw) => {
            const nextSize = Number(raw);
            if (Number.isFinite(nextSize) && nextSize > 0 && nextSize !== safePageSize) {
              onChange(1, nextSize);
            }
          }}
        >
          {resolvedSizeOptions.map((n) => (
            <Select.Option key={n} value={n} label={`${n} 条/页`}>
              {n} 条/页
            </Select.Option>
          ))}
        </Select>
      </div>

      <div className="oui-pages">
        <button
          type="button"
          className="oui-page-btn"
          aria-label="上一页"
          title="上一页"
          disabled={safePage <= 1}
          onClick={() => onChange(Math.max(1, safePage - 1), safePageSize)}
        >
          <IconChevronLeft style={{ fontSize: 13 }} />
        </button>

        <div className="oui-page-jumper">
          <input
            type="text"
            inputMode="numeric"
            className={`oui-page-input${inputWidthClass}`}
            value={draftPage}
            aria-label="当前页码，输入后按回车跳转"
            title={`输入 1–${totalPages.toLocaleString("zh-CN")} 后按回车跳转`}
            onChange={(e) => setDraftPage(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={commitPage}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitPage();
              }
            }}
          />
          <span>/</span>
          <span>{totalPages.toLocaleString("zh-CN")} 页</span>
        </div>

        <button
          type="button"
          className="oui-page-btn"
          aria-label="下一页"
          title="下一页"
          disabled={safePage >= totalPages}
          onClick={() =>
            onChange(Math.min(totalPages, safePage + 1), safePageSize)
          }
        >
          <IconChevronRight style={{ fontSize: 13 }} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. OmniColumnSettingsDrawer · 页签内 416px 精密图例字段设置抽屉（方案 A）
 * ============================================================================ */

export interface OmniColumnSettingsDrawerProps<Row extends object> {
  open: boolean;
  columns: readonly OmniTableColumn<Row>[];
  prefs: readonly OmniColumnPref[];
  defaultPrefs: readonly OmniColumnPref[];
  onChange: (nextPrefs: OmniColumnPref[]) => void;
  onReset?: (snapshotBeforeReset: OmniColumnPref[]) => void;
  onClose: () => void;
  getPopupContainer?: () => HTMLElement;
}

export function OmniColumnSettingsDrawer<Row extends object>({
  open,
  columns,
  prefs,
  defaultPrefs,
  onChange,
  onReset,
  onClose,
  getPopupContainer,
}: OmniColumnSettingsDrawerProps<Row>) {
  const [search, setSearch] = useState("");
  const [onlyVisible, setOnlyVisible] = useState(false);
  const [dragFromId, setDragFromId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [editingWidthId, setEditingWidthId] = useState<string | null>(null);
  const [widthDraft, setWidthDraft] = useState("");
  const widthTrigger = useRef<HTMLButtonElement>(null);
  const closeWidthEditor = useCallback(() => {
    setEditingWidthId(null);
    widthTrigger.current?.focus({ preventScroll: true });
  }, []);
  const dialog = useDialogFocus(
    open,
    editingWidthId !== null ? closeWidthEditor : onClose,
    ".oui-col-toolbar input",
  );

  useEffect(() => {
    if (!open) {
      setEditingWidthId(null);
      setDragFromId(null);
      setDragOverId(null);
    }
  }, [open]);

  const colMap = useMemo(() => {
    const map = new Map<string, OmniTableColumn<Row>>();
    for (const c of columns) {
      map.set(c.id, c);
    }
    return map;
  }, [columns]);

  const visibleCount = useMemo(
    () => prefs.filter((p) => p.visible).length,
    [prefs],
  );
  const frozenCount = useMemo(
    () => prefs.filter((p) => p.frozen === "left").length,
    [prefs],
  );
  const lockedCount = useMemo(
    () => prefs.filter((p) => p.locked).length,
    [prefs],
  );

  const updatePref = useCallback(
    (id: string, patch: Partial<OmniColumnPref>) => {
      onChange(prefs.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    [onChange, prefs],
  );

  const movePref = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const fromIdx = prefs.findIndex((p) => p.id === fromId);
      const toIdx = prefs.findIndex((p) => p.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      if (prefs[fromIdx].locked || prefs[toIdx].locked) return;
      const next = prefs.map((p) => ({ ...p }));
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      onChange(next);
    },
    [onChange, prefs],
  );

  const applyCustomWidth = useCallback(
    (id: string, fallbackWidth: number) => {
      const parsed = Number.parseInt(widthDraft.trim(), 10);
      const nextW = Number.isFinite(parsed)
        ? Math.max(64, Math.min(480, parsed))
        : fallbackWidth;
      updatePref(id, { customWidth: nextW });
      closeWidthEditor();
    },
    [closeWidthEditor, updatePref, widthDraft],
  );

  if (!open) return null;

  const trimmedKw = search.trim().toLowerCase();
  const filteredPrefs = prefs.filter((pref) => {
    const col = colMap.get(pref.id);
    if (!col) return false;
    if (onlyVisible && !pref.visible) return false;
    if (trimmedKw && !col.title.toLowerCase().includes(trimmedKw)) return false;
    return true;
  });

  return (
    <div
      className="oui-drawer-mask"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside {...dialog} className="oui-drawer" role="dialog" aria-modal="true" aria-label="字段设置">
        <div className="oui-drawer-head">
          <strong>字段设置</strong>
          <button
            type="button"
            className="oui-drawer-close"
            aria-label="关闭字段设置"
            title="关闭"
            onClick={onClose}
          >
            <IconClose aria-hidden="true" size="small" />
          </button>
        </div>

        <div className="oui-drawer-body">
          <div className="oui-col-toolbar">
            <div
              className="oui-table-search"
              style={{ flex: 1, width: "auto" }}
            >
              <IconSearch
                style={{ fontSize: 12, color: "#94a3b8", flexShrink: 0 }}
              />
              <input
                type="text"
                value={search}
                placeholder="搜索字段名称..."
                aria-label="搜索字段名称"
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="oui-icon-clear"
                  aria-label="清空字段搜索"
                  onClick={() => setSearch("")}
                >
                  <IconClear size="small" />
                </button>
              )}
            </div>
            <button
              type="button"
              className={`oui-btn-tool${onlyVisible ? " is-filter-active" : ""}`}
              onClick={() => setOnlyVisible((v) => !v)}
            >
              仅看已显
            </button>
          </div>

          <div className="oui-col-summary">
            <span>
              已显 <strong>{visibleCount}/{prefs.length}</strong> · 左冻结{" "}
              <strong>{frozenCount}</strong> · 已锁{" "}
              <strong>{lockedCount}</strong>
            </span>
            <span>双击宽度可自定义</span>
          </div>

          <div className="oui-col-panel">
            <div className="oui-col-header">
              <span />
              <span>字段名称</span>
              <span style={{ textAlign: "center" }}>显</span>
              <span style={{ textAlign: "center" }}>锁</span>
              <span style={{ textAlign: "center" }}>冻</span>
              <span style={{ textAlign: "center" }}>宽度</span>
            </div>

            <div>
              {filteredPrefs.length === 0 ? (
                <div
                  style={{
                    padding: "22px 12px",
                    textAlign: "center",
                    fontSize: 12,
                    color: "#94a3b8",
                  }}
                >
                  未找到匹配的字段
                </div>
              ) : (
                filteredPrefs.map((pref) => {
                  const col = colMap.get(pref.id);
                  if (!col) return null;
                  const canHide =
                    col.hideable !== false && !(pref.visible && visibleCount <= 1);
                  const isDragOver = dragOverId === pref.id && !pref.locked;
                  const fallbackW = col.width ?? col.minWidth ?? 140;
                  const openWidthEditor = () => {
                    setWidthDraft(String(pref.customWidth ?? fallbackW));
                    setEditingWidthId(pref.id);
                  };

                  return (
                    <div
                      key={pref.id}
                      className={[
                        "oui-col-row",
                        pref.frozen === "left" ? "is-pinned" : "",
                        !pref.visible ? "is-hidden" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={
                        isDragOver
                          ? { boxShadow: "inset 0 2px 0 var(--oui-brand)" }
                          : undefined
                      }
                      draggable={!pref.locked}
                      onDragStart={() => {
                        if (!pref.locked) setDragFromId(pref.id);
                      }}
                      onDragOver={(e) => {
                        if (!dragFromId || dragFromId === pref.id || pref.locked) {
                          return;
                        }
                        e.preventDefault();
                        setDragOverId(pref.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === pref.id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverId(null);
                        if (dragFromId) movePref(dragFromId, pref.id);
                        setDragFromId(null);
                      }}
                      onDragEnd={() => {
                        setDragFromId(null);
                        setDragOverId(null);
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#94a3b8",
                          opacity: pref.locked ? 0.28 : 1,
                          cursor: pref.locked ? "not-allowed" : "grab",
                        }}
                      >
                        <IconHandle style={{ fontSize: 13 }} />
                      </span>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          minWidth: 0,
                          overflow: "hidden",
                        }}
                      >
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            fontSize: 12,
                            color: "var(--oui-text)",
                          }}
                          title={col.title}
                        >
                          {col.title}
                        </span>
                        {pref.frozen === "left" && (
                          <span
                            className="oui-badge"
                            style={{ height: 16, fontSize: 10 }}
                          >
                            左冻
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className={`oui-col-ctrl${pref.visible ? " is-active" : ""}`}
                        disabled={!canHide}
                        aria-label={
                          pref.visible ? `隐藏 ${col.title}` : `显示 ${col.title}`
                        }
                        title={
                          col.hideable === false
                            ? "核心字段不可隐藏"
                            : pref.visible
                              ? "隐藏列"
                              : "显示列"
                        }
                        onClick={() =>
                          updatePref(pref.id, { visible: !pref.visible })
                        }
                      >
                        {pref.visible ? (
                          <IconEyeOpened style={{ fontSize: 13 }} />
                        ) : (
                          <IconEyeClosed style={{ fontSize: 13 }} />
                        )}
                      </button>

                      <button
                        type="button"
                        className={`oui-col-ctrl${pref.locked ? " is-locked" : ""}`}
                        aria-label={
                          pref.locked ? `解锁 ${col.title}` : `锁定 ${col.title}`
                        }
                        title={
                          pref.locked ? "已锁定位置（点击解锁）" : "锁定列序"
                        }
                        onClick={() =>
                          updatePref(pref.id, { locked: !pref.locked })
                        }
                      >
                        {pref.locked ? (
                          <IconLock style={{ fontSize: 13 }} />
                        ) : (
                          <IconUnlock style={{ fontSize: 13 }} />
                        )}
                      </button>

                      <button
                        type="button"
                        className={`oui-col-ctrl${pref.frozen === "left" ? " is-active" : ""}`}
                        aria-label={
                          pref.frozen === "left"
                            ? `取消冻结 ${col.title}`
                            : `冻结 ${col.title} 到左侧`
                        }
                        title={
                          pref.frozen === "left" ? "取消左冻结" : "冻结到左侧"
                        }
                        onClick={() =>
                          updatePref(pref.id, {
                            frozen: pref.frozen === "left" ? null : "left",
                          })
                        }
                      >
                        <IconFixedStroked style={{ fontSize: 13 }} />
                      </button>

                      <Popover
                        trigger="custom"
                        visible={editingWidthId === pref.id}
                        onClickOutSide={() => setEditingWidthId(null)}
                        onEscKeyDown={closeWidthEditor}
                        position="bottomRight"
                        spacing={4}
                        autoAdjustOverflow
                        getPopupContainer={getPopupContainer}
                        style={CLEAN_POPOVER_STYLE}
                        content={({ initialFocusRef }) => (
                          <div
                            className="oui-portal"
                            data-oui-portal="1"
                            style={{ width: 214 }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="oui-panel">
                              <div className="oui-hf-panel">
                                <div className="oui-hf-head">
                                  <strong>调整「{col.title}」列宽（px）</strong>
                                </div>
                                <div className="oui-search-box">
                                  <input
                                    ref={initialFocusRef as RefObject<HTMLInputElement>}
                                    type="number"
                                    min={64}
                                    max={480}
                                    className="oui-search-input"
                                    value={widthDraft}
                                    aria-label={`${col.title} 自定义像素宽度`}
                                    onChange={(e) => setWidthDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        applyCustomWidth(pref.id, fallbackW);
                                      }
                                    }}
                                  />
                                </div>
                                <div className="oui-hf-foot">
                                  <button
                                    type="button"
                                    className="oui-btn oui-btn-soft"
                                    onClick={() => {
                                      updatePref(pref.id, { customWidth: null });
                                      closeWidthEditor();
                                    }}
                                  >
                                    恢复自适应
                                  </button>
                                  <button
                                    type="button"
                                    className="oui-btn oui-btn-primary"
                                    onClick={() =>
                                      applyCustomWidth(pref.id, fallbackW)
                                    }
                                  >
                                    应用
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      >
                        <button
                          type="button"
                          ref={editingWidthId === pref.id ? widthTrigger : undefined}
                          aria-expanded={editingWidthId === pref.id}
                          className={`oui-col-width-btn${pref.customWidth !== null ? " is-custom" : ""}`}
                          aria-label={`调整 ${col.title} 列宽`}
                          title="双击、回车或空格调整列宽"
                          onKeyDown={(e) => {
                            if (e.key !== "Enter" && e.key !== " ") return;
                            e.preventDefault();
                            e.stopPropagation();
                            openWidthEditor();
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            openWidthEditor();
                          }}
                        >
                          {pref.customWidth !== null
                            ? `${pref.customWidth}px`
                            : "自适应"}
                        </button>
                      </Popover>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <p
            style={{
              margin: "10px 0 0",
              fontSize: 11,
              color: "#8695a8",
              lineHeight: 1.5,
            }}
          >
            提示：拖拽左侧手柄排序（已锁列不参与跨位拖动）；双击右侧「自适应 /
            像素值」标签可精确修改列宽或一键恢复自适应。
          </p>
        </div>

        <div className="oui-drawer-foot">
          <button
            type="button"
            className="oui-btn-tool"
            onClick={() => {
              const snapshot = prefs.map((p) => ({ ...p }));
              onChange(defaultPrefs.map((p) => ({ ...p })));
              onReset?.(snapshot);
            }}
          >
            恢复默认
          </button>
          <button
            type="button"
            className="oui-btn-tool is-primary"
            onClick={onClose}
          >
            完成
          </button>
        </div>
      </aside>
    </div>
  );
}

/* ============================================================================
 * 6. OmniHeaderFilterPopover · 三档量级自适应表头漏斗 + 604px 双栏组织选人
 * ============================================================================ */

interface IndexedOrgMember extends OmniOrgMember {
  deptId: string;
  deptName: string;
}

interface OrgTreeIndex {
  deptMap: Map<string, OmniOrgDepartment>;
  memberMap: Map<string, IndexedOrgMember>;
  allMembers: IndexedOrgMember[];
  allBranchDeptIds: string[];
  deptCountMap: Map<string, number>;
}

const ALL_DEPT_KEY = "__OUI_ALL_DEPT__";
const REMOTE_PAGE_SIZE = 20;
const ORG_BATCH_SIZE = 24;

function buildOrgTreeIndex(
  departments: readonly OmniOrgDepartment[],
): OrgTreeIndex {
  const deptMap = new Map<string, OmniOrgDepartment>();
  const memberMap = new Map<string, IndexedOrgMember>();
  const allMembers: IndexedOrgMember[] = [];
  const allBranchDeptIds: string[] = [];

  const walk = (nodes: readonly OmniOrgDepartment[]) => {
    for (const dept of nodes) {
      deptMap.set(dept.id, dept);
      if (dept.children && dept.children.length > 0) {
        allBranchDeptIds.push(dept.id);
      }
      for (const m of dept.members ?? []) {
        const indexed: IndexedOrgMember = {
          ...m,
          deptId: dept.id,
          deptName: dept.name,
        };
        if (!memberMap.has(m.id)) {
          memberMap.set(m.id, indexed);
          allMembers.push(indexed);
        }
      }
      if (dept.children && dept.children.length > 0) {
        walk(dept.children);
      }
    }
  };
  walk(departments);

  const deptCountMap = new Map<string, number>();
  for (const [id, dept] of deptMap.entries()) {
    deptCountMap.set(id, collectDepartmentMembers(dept, memberMap).length);
  }

  return {
    deptMap,
    memberMap,
    allMembers,
    allBranchDeptIds,
    deptCountMap,
  };
}

function collectDepartmentMembers(
  dept: OmniOrgDepartment | undefined,
  memberMap: Map<string, IndexedOrgMember>,
): IndexedOrgMember[] {
  if (!dept) return [];
  const seen = new Set<string>();
  const result: IndexedOrgMember[] = [];
  const walk = (node: OmniOrgDepartment) => {
    for (const m of node.members ?? []) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        result.push(
          memberMap.get(m.id) ?? {
            ...m,
            deptId: node.id,
            deptName: node.name,
          },
        );
      }
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(dept);
  return result;
}

export interface OmniHeaderFilterPopoverProps {
  columnId: string;
  columnTitle: string;
  filter: OmniTableColumnFilterConfig;
  value?: OmniTableFilterCondition;
  onApply: (next: OmniTableFilterCondition | undefined) => void;
  getPopupContainer?: () => HTMLElement;
  children?: ReactNode;
}

export function OmniHeaderFilterPopover({
  columnId,
  columnTitle,
  filter,
  value,
  onApply,
  getPopupContainer,
  children,
}: OmniHeaderFilterPopoverProps) {
  const [open, setOpen] = useState(false);

  // Generic text / number / enum draft states
  const [textDraft, setTextDraft] = useState("");
  const [numOperator, setNumOperator] = useState<OmniTableFilterOperator>("gte");
  const [enumDraft, setEnumDraft] = useState<string[]>([]);
  const [keyword, setKeyword] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);

  // Remote enum states
  const [remoteItems, setRemoteItems] = useState<OmniSelectOption<string>[]>([]);
  const [remoteTotal, setRemoteTotal] = useState(0);
  const [remotePage, setRemotePage] = useState(1);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const remoteSeqRef = useRef(0);
  const remoteLabelCacheRef = useRef<Map<string, OmniSelectOption<string>>>(
    new Map(),
  );

  // Org-member dual-column states
  const departmentsRef = useRef<HTMLDivElement>(null);
  const membersRef = useRef<HTMLDivElement>(null);
  const [activeDeptId, setActiveDeptId] = useState<string>(ALL_DEPT_KEY);
  const [expandedDeptIds, setExpandedDeptIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [draftDeptIds, setDraftDeptIds] = useState<string[]>([]);
  const [draftMemberIds, setDraftMemberIds] = useState<string[]>([]);
  const [orgPageLimit, setOrgPageLimit] = useState<number>(ORG_BATCH_SIZE);

  const isRemote = filter.type === "enum" && Boolean(filter.remoteSearch);
  const localOptions = filter.options ?? [];
  const isMedium =
    filter.type === "enum" && !isRemote && localOptions.length > 8;
  const orgSelectionMode = filter.orgSelectionMode ?? "multi-user";
  const departments = filter.departments ?? [];

  const orgIndex = useMemo(
    () =>
      filter.type === "org-member"
        ? buildOrgTreeIndex(departments)
        : null,
    [departments, filter.type],
  );

  const localOptionMap = useMemo(() => {
    const map = new Map<string, OmniSelectOption<string>>();
    for (const opt of localOptions) {
      map.set(opt.value, opt);
    }
    return map;
  }, [localOptions]);

  const fetchRemotePage = useCallback(
    async (kw: string, page: number, append: boolean) => {
      if (!filter.remoteSearch) return;
      const seq = ++remoteSeqRef.current;
      setRemoteLoading(true);
      try {
        const res = await filter.remoteSearch({
          keyword: kw,
          page,
          pageSize: REMOTE_PAGE_SIZE,
        });
        if (seq !== remoteSeqRef.current) return;
        for (const item of res.items) {
          remoteLabelCacheRef.current.set(item.value, item);
        }
        setRemoteTotal(res.total);
        setRemotePage(page);
        setRemoteItems((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((i) => i.value));
          const merged = [...prev];
          for (const item of res.items) {
            if (!seen.has(item.value)) {
              seen.add(item.value);
              merged.push(item);
            }
          }
          return merged;
        });
      } finally {
        if (seq === remoteSeqRef.current) {
          setRemoteLoading(false);
        }
      }
    },
    [filter],
  );

  // Initialize drafts when popover opens
  const openPopover = useCallback(() => {
    setKeyword("");
    setOnlySelected(false);

    if (filter.type === "text" || filter.type === "number") {
      setTextDraft(
        value && !Array.isArray(value.value) ? String(value.value) : "",
      );
      setNumOperator(
        value?.operator === "lte" || value?.operator === "eq"
          ? value.operator
          : "gte",
      );
    } else if (filter.type === "enum") {
      setEnumDraft(
        value && Array.isArray(value.value) ? [...value.value] : [],
      );
      if (filter.remoteSearch) {
        setRemoteItems([]);
        setRemotePage(1);
        void fetchRemotePage("", 1, false);
      }
    } else if (filter.type === "org-member" && orgIndex) {
      const existingArr =
        value && Array.isArray(value.value) ? value.value : [];
      const nextDeptIds: string[] = [];
      const nextMemberIds: string[] = [];
      for (const id of existingArr) {
        if (orgSelectionMode === "dept-and-user" && orgIndex.deptMap.has(id)) {
          nextDeptIds.push(id);
        } else if (orgIndex.memberMap.has(id)) {
          nextMemberIds.push(id);
        } else {
          // Support matching by member name if caller passed name in value
          const byName = orgIndex.allMembers.find((m) => m.name === id);
          if (byName) nextMemberIds.push(byName.id);
        }
      }
      setDraftDeptIds(Array.from(new Set(nextDeptIds)));
      setDraftMemberIds(Array.from(new Set(nextMemberIds)));
      setActiveDeptId(ALL_DEPT_KEY);
      setExpandedDeptIds(new Set(orgIndex.allBranchDeptIds));
      setOrgPageLimit(ORG_BATCH_SIZE);
    }

    setOpen(true);
  }, [fetchRemotePage, filter, orgIndex, orgSelectionMode, value]);

  // Debounced remote search when keyword changes while open
  const isFirstRemoteKeywordRef = useRef(true);
  useEffect(() => {
    if (!open || !isRemote) {
      isFirstRemoteKeywordRef.current = true;
      return;
    }
    if (isFirstRemoteKeywordRef.current) {
      isFirstRemoteKeywordRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchRemotePage(keyword.trim(), 1, false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchRemotePage, isRemote, keyword, open]);

  const closePopover = useCallback(() => {
    setOpen(false);
  }, []);

  const isPicker = filter.type === "enum" || filter.type === "org-member";
  const triggerRef = useRef<HTMLElement>(null);
  const keyboard = usePickerKeyboard(triggerRef, open && isPicker, false, openPopover, closePopover);
  const { dismiss } = keyboard;
  const pickerTrigger = isPicker ? {
    ref: (node: HTMLElement | null) => { triggerRef.current = node; },
    "aria-controls": keyboard.panelId,
    onKeyDown: keyboard.onTriggerKeyDown,
  } : undefined;

  const hasActiveValue = Boolean(
    value &&
      (Array.isArray(value.value)
        ? value.value.length > 0
        : String(value.value).trim() !== ""),
  );

  // Filtered options for local enum or remote enum
  const trimmedKw = keyword.trim().toLowerCase();
  const enumDraftSet = useMemo(() => new Set(enumDraft), [enumDraft]);

  const displayedEnumItems = useMemo(() => {
    if (isRemote) {
      let src = remoteItems;
      if (onlySelected) {
        const selectedList: OmniSelectOption<string>[] = [];
        for (const v of enumDraft) {
          const cached = remoteLabelCacheRef.current.get(v);
          selectedList.push(cached ?? { value: v, label: v });
        }
        src = selectedList;
        if (trimmedKw) {
          src = src.filter(
            (o) =>
              o.label.toLowerCase().includes(trimmedKw) ||
              (o.sub ?? "").toLowerCase().includes(trimmedKw) ||
              o.value.toLowerCase().includes(trimmedKw),
          );
        }
      }
      return src;
    }

    let src = localOptions;
    if (onlySelected) {
      src = src.filter((o) => enumDraftSet.has(o.value));
    }
    if (trimmedKw) {
      src = src.filter(
        (o) =>
          o.label.toLowerCase().includes(trimmedKw) ||
          (o.sub ?? "").toLowerCase().includes(trimmedKw) ||
          o.value.toLowerCase().includes(trimmedKw),
      );
    }
    return src;
  }, [
    enumDraft,
    enumDraftSet,
    isRemote,
    localOptions,
    onlySelected,
    remoteItems,
    trimmedKw,
  ]);

  const toggleEnumValue = useCallback((val: string) => {
    setEnumDraft((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val],
    );
  }, []);

  const handleEnumConfirm = useCallback(() => {
    if (enumDraft.length === 0) {
      onApply(undefined);
      dismiss();
      return;
    }
    const labels = enumDraft.map((v) => {
      const opt = isRemote
        ? remoteLabelCacheRef.current.get(v)
        : localOptionMap.get(v);
      return opt?.label ?? v;
    });
    onApply({
      columnId,
      operator: "in",
      value: [...enumDraft],
      displayLabel: labels.join(" / "),
    });
    dismiss();
  }, [dismiss, columnId, enumDraft, isRemote, localOptionMap, onApply]);

  const handleRemoteScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      if (!isRemote || onlySelected || remoteLoading) return;
      if (remoteItems.length >= remoteTotal) return;
      const el = e.currentTarget;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
        void fetchRemotePage(keyword.trim(), remotePage + 1, true);
      }
    },
    [
      fetchRemotePage,
      isRemote,
      keyword,
      onlySelected,
      remoteItems.length,
      remoteLoading,
      remotePage,
      remoteTotal,
    ],
  );

  // Org-member computed views
  const draftDeptSet = useMemo(() => new Set(draftDeptIds), [draftDeptIds]);
  const draftMemberSet = useMemo(
    () => new Set(draftMemberIds),
    [draftMemberIds],
  );

  const scopedOrgMembers = useMemo(() => {
    if (!orgIndex) return [];
    if (trimmedKw) {
      return orgIndex.allMembers.filter(
        (m) =>
          m.name.toLowerCase().includes(trimmedKw) ||
          m.deptName.toLowerCase().includes(trimmedKw) ||
          (m.role ?? "").toLowerCase().includes(trimmedKw) ||
          (m.code ?? "").toLowerCase().includes(trimmedKw),
      );
    }
    if (activeDeptId === ALL_DEPT_KEY) {
      return orgIndex.allMembers;
    }
    return collectDepartmentMembers(
      orgIndex.deptMap.get(activeDeptId),
      orgIndex.memberMap,
    );
  }, [activeDeptId, orgIndex, trimmedKw]);

  const toggleExpandDept = useCallback((e: MouseEvent, deptId: string) => {
    e.stopPropagation();
    setExpandedDeptIds((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) next.delete(deptId);
      else next.add(deptId);
      return next;
    });
  }, []);

  const toggleDraftDept = useCallback((e: MouseEvent | KeyboardEvent, deptId: string) => {
    e.stopPropagation();
    setDraftDeptIds((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId],
    );
  }, []);

  const toggleDraftMember = useCallback(
    (memberId: string) => {
      if (orgSelectionMode === "single-user") {
        setDraftMemberIds((prev) => (prev[0] === memberId ? [] : [memberId]));
        return;
      }
      setDraftMemberIds((prev) =>
        prev.includes(memberId)
          ? prev.filter((id) => id !== memberId)
          : [...prev, memberId],
      );
    },
    [orgSelectionMode],
  );

  const handleOrgConfirm = useCallback(() => {
    if (!orgIndex) return;
    const deptPart = orgSelectionMode === "dept-and-user" ? draftDeptIds : [];
    const combined = Array.from(new Set([...deptPart, ...draftMemberIds]));
    if (combined.length === 0) {
      onApply(undefined);
      dismiss();
      return;
    }
    const labels: string[] = [];
    for (const dId of deptPart) {
      const d = orgIndex.deptMap.get(dId);
      if (d) labels.push(`部·${d.name}`);
    }
    for (const mId of draftMemberIds) {
      const m = orgIndex.memberMap.get(mId);
      if (m) labels.push(m.name);
    }
    onApply({
      columnId,
      operator: "in",
      value: combined,
      displayLabel: labels.join(" / "),
    });
    dismiss();
  }, [
    dismiss,
    columnId,
    draftDeptIds,
    draftMemberIds,
    onApply,
    orgIndex,
    orgSelectionMode,
  ]);

  const renderOrgDeptTree = (
    nodes: readonly OmniOrgDepartment[],
    depth: number,
  ): ReactNode[] => {
    if (!orgIndex) return [];
    const result: ReactNode[] = [];
    for (const dept of nodes) {
      const hasChildren = Boolean(dept.children && dept.children.length > 0);
      const isExpanded = expandedDeptIds.has(dept.id);
      const isActive = !trimmedKw && activeDeptId === dept.id;
      const isChecked = draftDeptSet.has(dept.id);
      const memberCount = orgIndex.deptCountMap.get(dept.id) ?? 0;

      result.push(
        <div
          key={dept.id}
          role="treeitem"
          tabIndex={-1}
          aria-label={dept.name}
          aria-level={depth + 1}
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-selected={isActive}
          aria-checked={orgSelectionMode === "dept-and-user" ? isChecked : undefined}
          aria-controls={keyboard.listId}
          onKeyDown={(e) => {
            if (e.key === " " && orgSelectionMode === "dept-and-user") {
              e.preventDefault();
              toggleDraftDept(e, dept.id);
            }
          }}
          className={`oui-tree-row${isActive ? " is-selected" : ""}`}
          style={{ paddingLeft: 8 + depth * 15 }}
          onClick={() => {
            setKeyword("");
            setActiveDeptId(dept.id);
            setOrgPageLimit(ORG_BATCH_SIZE);
            if (hasChildren) {
              setExpandedDeptIds((prev) => {
                const next = new Set(prev);
                next.add(dept.id);
                return next;
              });
            }
          }}
        >
          {Array.from({ length: depth }, (_, i) => (
            <span
              key={i}
              className="oui-tree-guide"
              style={{ left: 8 + i * 15 + 7 }}
              aria-hidden="true"
            />
          ))}
          <span
            className={`oui-tree-caret${isExpanded ? " is-open" : ""}${!hasChildren ? " is-leaf" : ""}`}
            aria-hidden="true"
            onClick={(e) => {
              if (hasChildren) toggleExpandDept(e, dept.id);
            }}
          >
            <IconChevronRight style={{ fontSize: 11 }} />
          </span>
          {orgSelectionMode === "dept-and-user" && (
            <span
              role="checkbox"
              aria-checked={isChecked}
              aria-label={`选择部门 ${dept.name}`}
              className={`oui-checkbox${isChecked ? " is-checked" : ""}`}
              onClick={(e) => toggleDraftDept(e, dept.id)}
            >
              {isChecked && <IconTick style={{ fontSize: 10 }} />}
            </span>
          )}
          <span className="oui-opt-title" style={{ flex: 1 }}>
            {renderHighlightedText(dept.name, keyword)}
          </span>
          <span className="oui-badge is-grey">{memberCount}人</span>
        </div>,
      );

      if (hasChildren && isExpanded && dept.children) {
        result.push(...renderOrgDeptTree(dept.children, depth + 1));
      }
    }
    return result;
  };

  const panelWidth =
    filter.type === "org-member"
      ? 604
      : isRemote
        ? 296
        : isMedium
          ? 276
          : filter.type === "number"
            ? 256
            : 236;

  const renderPanelContent = (): ReactNode => {
    if (filter.type === "custom" && filter.renderPanel) {
      return filter.renderPanel({
        value,
        apply: (next) => {
          onApply(next);
          closePopover();
        },
        close: closePopover,
      });
    }

    if (filter.type === "org-member" && orgIndex) {
      const slicedMembers = scopedOrgMembers.slice(0, orgPageLimit);
      const totalSelected =
        (orgSelectionMode === "dept-and-user" ? draftDeptIds.length : 0) +
        draftMemberIds.length;
      const activeDeptName =
        activeDeptId === ALL_DEPT_KEY
          ? "全部部门"
          : (orgIndex.deptMap.get(activeDeptId)?.name ?? "组织");

      return (
        <>
          <div
            className="oui-hf-head"
            style={{
              padding: "10px 12px 6px",
              background: "var(--oui-surface-soft)",
            }}
          >
            <strong>按「{columnTitle}」筛选</strong>
            <span className="oui-hf-tier">
              组织树联动 · 共 {orgIndex.allMembers.length} 人
            </span>
          </div>

          <div className="oui-panel-search">
            <div className="oui-search-box">
              <IconSearch
                style={{ fontSize: 12, color: "#94a3b8", flexShrink: 0 }}
              />
              <input
                {...keyboard.searchProps}
                type="text"
                className="oui-search-input"
                value={keyword}
                placeholder="跨部门检索姓名、部门、职位或工号..."
                aria-label={`搜索${columnTitle}`}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setOrgPageLimit(ORG_BATCH_SIZE);
                }}
              />
              {keyword && (
                <button
                  type="button"
                  className="oui-icon-clear"
                  aria-label="清空搜索"
                  onClick={() => {
                    setKeyword("");
                    setOrgPageLimit(ORG_BATCH_SIZE);
                  }}
                >
                  <IconClear size="small" />
                </button>
              )}
            </div>
          </div>

          <div className="oui-org-split">
            <div
              ref={departmentsRef}
              className="oui-org-left"
              role="tree"
              aria-label="组织部门"
              onKeyDown={(e) => {
                const row = e.target as HTMLElement;
                if (row.getAttribute("aria-selected") !== "true") return;
                if (e.key === "Enter" || (e.key === "ArrowRight" && !row.hasAttribute("aria-expanded"))) {
                  e.preventDefault();
                  e.stopPropagation();
                  focusPickerItem(membersRef.current?.querySelector<HTMLElement>('[tabindex="0"]'));
                }
              }}
            >
              <div
                role="treeitem"
                tabIndex={-1}
                aria-label="全部部门"
                aria-level={1}
                aria-selected={!trimmedKw && activeDeptId === ALL_DEPT_KEY}
                aria-controls={keyboard.listId}
                className={`oui-tree-row${!trimmedKw && activeDeptId === ALL_DEPT_KEY ? " is-selected" : ""}`}
                style={{ paddingLeft: 10 }}
                onClick={() => {
                  setKeyword("");
                  setActiveDeptId(ALL_DEPT_KEY);
                  setOrgPageLimit(ORG_BATCH_SIZE);
                }}
              >
                <span className="oui-opt-title" style={{ flex: 1 }}>
                  全部部门
                </span>
                <span className="oui-badge is-grey">
                  {orgIndex.allMembers.length}人
                </span>
              </div>
              {renderOrgDeptTree(departments, 0)}
            </div>

            <div className="oui-org-right">
              <div className="oui-org-right-head">
                <span>
                  {trimmedKw
                    ? `跨部门检索「${keyword.trim()}」共 ${scopedOrgMembers.length} 人`
                    : `${activeDeptName} · 共 ${scopedOrgMembers.length} 人`}
                </span>
                {orgSelectionMode !== "single-user" && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <button
                      type="button"
                      className="oui-link-btn"
                      onClick={() => {
                        const set = new Set(draftMemberIds);
                        for (const m of slicedMembers) set.add(m.id);
                        setDraftMemberIds(Array.from(set));
                      }}
                    >
                      {trimmedKw ? "全选命中" : "全选本批"}
                    </button>
                    <button
                      type="button"
                      className="oui-link-btn is-muted"
                      onClick={() => {
                        setDraftDeptIds([]);
                        setDraftMemberIds([]);
                      }}
                    >
                      清空
                    </button>
                  </div>
                )}
              </div>

              <div
                className="oui-org-member-list"
                ref={membersRef}
                id={keyboard.listId}
                role="listbox"
                aria-label={columnTitle}
                aria-multiselectable={orgSelectionMode !== "single-user"}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowLeft") return;
                  e.preventDefault();
                  e.stopPropagation();
                  focusPickerItem(departmentsRef.current?.querySelector<HTMLElement>('[tabindex="0"]'));
                }}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (
                    el.scrollTop + el.clientHeight >= el.scrollHeight - 16 &&
                    orgPageLimit < scopedOrgMembers.length
                  ) {
                    setOrgPageLimit((prev) =>
                      Math.min(scopedOrgMembers.length, prev + ORG_BATCH_SIZE),
                    );
                  }
                }}
              >
                {slicedMembers.length === 0 ? (
                  <div className="oui-empty">
                    未找到匹配成员，请尝试姓名 / 部门 / 工号
                  </div>
                ) : (
                  <>
                    {slicedMembers.map((member) => {
                      const isChecked = draftMemberSet.has(member.id);
                      return (
                        <div
                          key={member.id}
                          role="option"
                          tabIndex={-1}
                          aria-selected={isChecked}
                          className={`oui-member-row${isChecked ? " is-selected" : ""}`}
                          onClick={() => toggleDraftMember(member.id)}
                        >
                          <span
                            className={`oui-checkbox${isChecked ? " is-checked" : ""}`}
                            aria-hidden="true"
                          >
                            {isChecked && <IconTick style={{ fontSize: 10 }} />}
                          </span>
                          <span
                            className={getAvatarClassName(member.avatarTone)}
                            aria-hidden="true"
                          >
                            {member.name.slice(0, 1)}
                          </span>
                          <div className="oui-member-info">
                            <span className="oui-member-name">
                              {renderHighlightedText(member.name, keyword)}
                            </span>
                            {member.role && (
                              <span className="oui-member-role">
                                {renderHighlightedText(member.role, keyword)}
                              </span>
                            )}
                          </div>
                          <span className="oui-badge is-grey">
                            {renderHighlightedText(member.deptName, keyword)}
                          </span>
                        </div>
                      );
                    })}
                    {orgPageLimit < scopedOrgMembers.length && (
                      <div style={{ padding: "4px 10px" }}>
                        <button
                          type="button"
                          className="oui-hf-loadmore"
                          onClick={() =>
                            setOrgPageLimit((prev) =>
                              Math.min(
                                scopedOrgMembers.length,
                                prev + ORG_BATCH_SIZE,
                              ),
                            )
                          }
                        >
                          已加载 {slicedMembers.length} /{" "}
                          {scopedOrgMembers.length} 人 · 点击加载更多
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="oui-org-footer">
            <div className="oui-org-selected-strip">
              {totalSelected === 0 ? (
                <span style={{ fontSize: 11, color: "#94a3b8" }}>
                  暂未勾选成员（可按左侧部门浏览或顶栏跨部门搜索）
                </span>
              ) : (
                <>
                  {orgSelectionMode === "dept-and-user" &&
                    draftDeptIds.map((deptId) => {
                      const dept = orgIndex.deptMap.get(deptId);
                      if (!dept) return null;
                      return (
                        <span
                          key={`hf-dept-${deptId}`}
                          className="oui-tag tone-dept"
                        >
                          <span>部·{dept.name}</span>
                          <button
                            type="button"
                            className="oui-tag-x"
                            aria-label={`移除${dept.name}`}
                            onClick={() =>
                              setDraftDeptIds((prev) =>
                                prev.filter((id) => id !== deptId),
                              )
                            }
                          >
                            <IconClose style={{ fontSize: 10 }} />
                          </button>
                        </span>
                      );
                    })}
                  {draftMemberIds.map((memberId) => {
                    const member = orgIndex.memberMap.get(memberId);
                    if (!member) return null;
                    return (
                      <span
                        key={`hf-user-${memberId}`}
                        className="oui-tag tone-user"
                      >
                        <span>{member.name}</span>
                        <button
                          type="button"
                          className="oui-tag-x"
                          aria-label={`移除${member.name}`}
                          onClick={() =>
                            setDraftMemberIds((prev) =>
                              prev.filter((id) => id !== memberId),
                            )
                          }
                        >
                          <IconClose style={{ fontSize: 10 }} />
                        </button>
                      </span>
                    );
                  })}
                </>
              )}
            </div>

            <div className="oui-org-actions">
              <span style={{ fontSize: 11.5, color: "var(--oui-muted)" }}>
                已选 <strong>{totalSelected}</strong> 项
              </span>
              <div style={{ display: "inline-flex", gap: 6 }}>
                <button
                  type="button"
                  className="oui-btn oui-btn-soft"
                  onClick={() => {
                    onApply(undefined);
                    dismiss();
                  }}
                >
                  重置
                </button>
                <button
                  type="button"
                  className="oui-btn oui-btn-primary"
                  onClick={handleOrgConfirm}
                >
                  {totalSelected > 0 ? `确定 (${totalSelected})` : "确定"}
                </button>
              </div>
            </div>
          </div>
        </>
      );
    }

    if (filter.type === "enum") {
      const showSearchAndBar = isMedium || isRemote;
      return (
        <div className="oui-hf-panel">
          <div className="oui-hf-head">
            <strong>按「{columnTitle}」筛选</strong>
            {isRemote ? (
              <span className="oui-hf-tier is-remote">
                高基数远程{remoteTotal > 0 ? ` · 共 ${remoteTotal} 项` : ""}
              </span>
            ) : isMedium ? (
              <span className="oui-hf-tier">
                中量字典 · {localOptions.length} 项
              </span>
            ) : (
              <span className="oui-hf-tier">
                轻量直选 · {localOptions.length} 项
              </span>
            )}
          </div>

          {showSearchAndBar && (
            <>
              <div className="oui-search-box">
                <IconSearch
                  aria-hidden="true"
                  style={{ fontSize: 12, color: "#94a3b8", flexShrink: 0 }}
                />
                <input
                  {...keyboard.searchProps}
                  type="text"
                  className="oui-search-input"
                  value={keyword}
                  placeholder={
                    isRemote
                      ? `远程检索${columnTitle}...`
                      : `搜索${columnTitle}...`
                  }
                  aria-label={`搜索${columnTitle}筛选项`}
                  onChange={(e) => setKeyword(e.target.value)}
                />
                {keyword && (
                  <button
                    type="button"
                    className="oui-icon-clear"
                    aria-label="清空搜索"
                    onClick={() => setKeyword("")}
                  >
                    <IconClear size="small" />
                  </button>
                )}
              </div>

              <div className="oui-hf-bar">
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <button
                    type="button"
                    className="oui-link-btn"
                    onClick={() => {
                      const set = new Set(enumDraft);
                      for (const opt of displayedEnumItems) {
                        if (!opt.disabled) set.add(opt.value);
                      }
                      setEnumDraft(Array.from(set));
                    }}
                  >
                    全选当前
                  </button>
                  <button
                    type="button"
                    className="oui-link-btn is-muted"
                    onClick={() => {
                      setEnumDraft([]);
                      setOnlySelected(false);
                    }}
                  >
                    清空
                  </button>
                </div>
                <button
                  type="button"
                  className={`oui-link-btn${onlySelected ? " is-active" : ""}`}
                  onClick={() => setOnlySelected((v) => !v)}
                >
                  仅看已选{enumDraft.length > 0 ? `(${enumDraft.length})` : ""}
                </button>
              </div>
            </>
          )}

          <div
            id={keyboard.listId}
            role="listbox"
            aria-label={columnTitle}
            aria-multiselectable="true"
            className="oui-hf-list"
            style={{ position: "relative" }}
            onScroll={handleRemoteScroll}
          >
            {remoteLoading && displayedEnumItems.length === 0 ? (
              <div className="oui-empty">正在检索...</div>
            ) : displayedEnumItems.length === 0 ? (
              <div className="oui-empty">没有匹配的筛选项</div>
            ) : (
              <>
                {displayedEnumItems.map((opt) => {
                  const checked = enumDraftSet.has(opt.value);
                  return (
                    <div
                      key={opt.value}
                      className="oui-hf-item"
                      role="option"
                      tabIndex={opt.disabled ? undefined : -1}
                      aria-disabled={opt.disabled}
                      aria-selected={checked}
                      onClick={() => {
                        if (!opt.disabled) toggleEnumValue(opt.value);
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <span
                          className={`oui-table-cb${checked ? " is-checked" : ""}`}
                          aria-hidden="true"
                        >
                          {checked && <IconTick style={{ fontSize: 10 }} />}
                        </span>
                        {opt.dotColor && (
                          <span
                            className="oui-dot"
                            style={{ backgroundColor: opt.dotColor }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="oui-opt-title">
                          {showSearchAndBar
                            ? renderHighlightedText(opt.label, keyword)
                            : opt.label}
                        </span>
                      </span>
                      {opt.sub && (
                        <span className="oui-opt-sub">
                          {showSearchAndBar
                            ? renderHighlightedText(opt.sub, keyword)
                            : opt.sub}
                        </span>
                      )}
                    </div>
                  );
                })}
                {isRemote && !onlySelected && remoteItems.length < remoteTotal && (
                  <button
                    type="button"
                    className="oui-hf-loadmore"
                    disabled={remoteLoading}
                    onClick={() =>
                      void fetchRemotePage(keyword.trim(), remotePage + 1, true)
                    }
                  >
                    {remoteLoading
                      ? "加载中..."
                      : `已加载 ${remoteItems.length} / ${remoteTotal} 项 · 加载更多`}
                  </button>
                )}
              </>
            )}
          </div>

          <div className="oui-hf-foot">
            <button
              type="button"
              className="oui-btn oui-btn-soft"
              onClick={() => {
                onApply(undefined);
                dismiss();
              }}
            >
              重置
            </button>
            <button
              type="button"
              className="oui-btn oui-btn-primary"
              onClick={handleEnumConfirm}
            >
              {enumDraft.length > 0 ? `确定 (${enumDraft.length})` : "确定"}
            </button>
          </div>
        </div>
      );
    }

    // Text / Number filter
    const isNumber = filter.type === "number";
    const commitSimple = () => {
      const trimmed = textDraft.trim();
      if (!trimmed) {
        onApply(undefined);
        closePopover();
        return;
      }
      if (isNumber) {
        const num = Number(trimmed);
        if (!Number.isFinite(num)) return;
        onApply({
          columnId,
          operator: numOperator,
          value: num,
        });
      } else {
        onApply({
          columnId,
          operator: "contains",
          value: trimmed,
        });
      }
      closePopover();
    };

    return (
      <div className="oui-hf-panel">
        <div className="oui-hf-head">
          <strong>按「{columnTitle}」筛选</strong>
        </div>

        {isNumber && (
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {(
              [
                { op: "gte", label: "大于等于 (≥)" },
                { op: "lte", label: "小于等于 (≤)" },
                { op: "eq", label: "等于 (=)" },
              ] as const
            ).map((item) => (
              <button
                key={item.op}
                type="button"
                className={`oui-link-btn${numOperator === item.op ? " is-active" : " is-muted"}`}
                onClick={() => setNumOperator(item.op)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="oui-search-box">
          <input
            type={isNumber ? "number" : "text"}
            className="oui-search-input"
            value={textDraft}
            placeholder={
              isNumber ? "输入筛选数值..." : `搜索${columnTitle}关键词...`
            }
            aria-label={`输入${columnTitle}筛选值`}
            onChange={(e) => setTextDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitSimple();
              }
            }}
          />
          {textDraft && (
            <button
              type="button"
              className="oui-icon-clear"
              aria-label="清空输入"
              onClick={() => setTextDraft("")}
            >
              <IconClear size="small" />
            </button>
          )}
        </div>

        <div className="oui-hf-foot">
          <button
            type="button"
            className="oui-btn oui-btn-soft"
            onClick={() => {
              onApply(undefined);
              closePopover();
            }}
          >
            重置
          </button>
          <button
            type="button"
            className="oui-btn oui-btn-primary"
            onClick={commitSimple}
          >
            确定
          </button>
        </div>
      </div>
    );
  };

  return (
    <Popover
      trigger="custom"
      visible={open}
      onClickOutSide={closePopover}
      onEscKeyDown={closePopover}
      {...(isPicker && keyboard.popoverProps)}
      position="bottomLeft"
      spacing={4}
      motion={false}
      autoAdjustOverflow
      getPopupContainer={getPopupContainer}
      style={CLEAN_POPOVER_STYLE}
      content={
        <div
          {...(isPicker && keyboard.panelProps)}
          aria-label={isPicker ? `筛选 ${columnTitle}` : undefined}
          className="oui-portal"
          data-oui-portal="1"
          data-oui-filter-col={columnId}
          style={{ width: panelWidth }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="oui-panel">{renderPanelContent()}</div>
        </div>
      }
    >
      {children ? (
        <span
          {...pickerTrigger}
          style={{ display: "inline-flex" }}
          onClick={(e) => {
            e.stopPropagation();
            if (open) closePopover();
            else openPopover();
          }}
        >
          {children}
        </span>
      ) : (
        <button
          {...pickerTrigger}
          type="button"
          className={`oui-th-filter-btn${hasActiveValue ? " is-active" : ""}`}
          aria-label={`筛选 ${columnTitle}`}
          title={`筛选「${columnTitle}」`}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            if (open) closePopover();
            else openPopover();
          }}
        >
          <IconFilter style={{ fontSize: 12 }} />
        </button>
      )}
    </Popover>
  );
}
