import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Popover } from "@douyinfe/semi-ui";
import {
  IconChevronDown,
  IconClear,
  IconClose,
  IconSearch,
  IconTick,
} from "@douyinfe/semi-icons";
import { OmniFieldShell, renderHighlightedText } from "./OmniFieldShell";
import type { OmniFieldBaseProps, OmniSelectOption } from "./types";

export interface OmniMultiSelectProps<V extends string | number = string>
  extends OmniFieldBaseProps {
  /** 受控已选值数组 */
  value?: readonly V[];
  /** 非受控默认已选值数组 */
  defaultValue?: readonly V[];
  /** 选中项变化回调（同时返回对应的选项对象列表） */
  onChange?: (values: V[], options: OmniSelectOption<V>[]) => void;
  /** 选项列表（支持 dotColor / badge / sub / group / disabled） */
  options: readonly OmniSelectOption<V>[];
  /** 空值占位文案，默认 "请选择（可多选）" */
  placeholder?: string;
  /** Tag 布局模式：wrap 自动换行（默认）；collapse 单行折叠为 +N */
  tagLayout?: "wrap" | "collapse";
  /** 最多展示的 Tag 个数（collapse 模式默认 2；wrap 模式默认不限制） */
  maxTagCount?: number;
  /** 是否开启面板顶栏搜索，默认 true */
  searchable?: boolean;
  /** 搜索框占位文案，默认 "搜索选项..." */
  searchPlaceholder?: string;
  /** 是否显示 Hover 原位清除按钮，默认 true */
  clearable?: boolean;
  /** 弹层面板最小宽度（实际宽度取 max(触发框宽度, minPanelWidth)），默认 240 */
  minPanelWidth?: number;
  /** 空结果提示文案，默认 "暂无匹配选项" */
  emptyText?: string;
  /** 面板展开/收起回调 */
  onOpenChange?: (open: boolean) => void;
  /** 搜索关键字变化回调 */
  onSearch?: (keyword: string) => void;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function dedupeValues<V extends string | number>(list: readonly V[]): V[] {
  const seen = new Set<V>();
  const result: V[] = [];
  for (const item of list) {
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

/**
 * 框内前置标签多选下拉器（基于 Semi `<Popover>` 贴底浮层与 Popper 自动翻转引擎）。
 * 支持 Tag 换行 / 单行 `+N` 折叠、Hover 原位官方 `IconClear` 清除、
 * 顶栏搜索高亮、快捷「全选当前」「清空」「已选 N 项 · 仅看已选」过滤切换。
 */
export function OmniMultiSelect<V extends string | number = string>(
  props: OmniMultiSelectProps<V>,
) {
  const {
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
    getPopupContainer,
    value,
    defaultValue = [],
    onChange,
    options,
    placeholder = "请选择（可多选）",
    tagLayout = "wrap",
    maxTagCount,
    searchable = true,
    searchPlaceholder = "搜索选项...",
    clearable = true,
    minPanelWidth = 240,
    emptyText = "暂无匹配选项",
    onOpenChange,
    onSearch,
  } = props;

  const isControlled = "value" in props;
  const isDisabled = disabled || readOnly;

  const [innerValues, setInnerValues] = useState<V[]>(() =>
    dedupeValues(defaultValue),
  );
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [panelWidth, setPanelWidth] = useState<number>(minPanelWidth);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedValues = useMemo(
    () => (isControlled ? dedupeValues(value ?? []) : innerValues),
    [innerValues, isControlled, value],
  );

  const selectedSet = useMemo(() => new Set<V>(selectedValues), [selectedValues]);

  const optionMap = useMemo(() => {
    const map = new Map<V, OmniSelectOption<V>>();
    for (const opt of options) {
      map.set(opt.value, opt);
    }
    return map;
  }, [options]);

  const commitValues = useCallback(
    (nextRaw: V[]) => {
      const next = dedupeValues(nextRaw);
      if (!isControlled) {
        setInnerValues(next);
      }
      const matchedOptions = next
        .map((v) => optionMap.get(v))
        .filter((item): item is OmniSelectOption<V> => item !== undefined);
      onChange?.(next, matchedOptions);
    },
    [isControlled, onChange, optionMap],
  );

  const updateOpen = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && isDisabled) {
        return;
      }
      setOpen(nextOpen);
      onOpenChange?.(nextOpen);
      if (!nextOpen) {
        setKeyword("");
        setOnlySelected(false);
      }
    },
    [isDisabled, onOpenChange],
  );

  const closePanel = useCallback(() => {
    updateOpen(false);
  }, [updateOpen]);

  const measurePanelWidth = useCallback(() => {
    const width = triggerRef.current?.clientWidth ?? 0;
    setPanelWidth(Math.max(width, minPanelWidth));
  }, [minPanelWidth]);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      return;
    }
    measurePanelWidth();
    const onResize = () => measurePanelWidth();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measurePanelWidth, open]);

  useEffect(() => {
    if (!open || !searchable) {
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, searchable]);

  const visibleOptions = useMemo(() => {
    const needle = keyword.trim().toLowerCase();
    return options.filter((opt) => {
      if (onlySelected && !selectedSet.has(opt.value)) {
        return false;
      }
      if (!needle) {
        return true;
      }
      if (opt.label.toLowerCase().includes(needle)) return true;
      if (opt.sub && opt.sub.toLowerCase().includes(needle)) return true;
      if (opt.badge && opt.badge.toLowerCase().includes(needle)) return true;
      if (opt.group && opt.group.toLowerCase().includes(needle)) return true;
      return false;
    });
  }, [keyword, onlySelected, options, selectedSet]);

  const selectableVisibleOptions = useMemo(
    () => visibleOptions.filter((opt) => !opt.disabled),
    [visibleOptions],
  );

  const allVisibleSelected =
    selectableVisibleOptions.length > 0 &&
    selectableVisibleOptions.every((opt) => selectedSet.has(opt.value));

  const toggleOption = (opt: OmniSelectOption<V>) => {
    if (opt.disabled || isDisabled) {
      return;
    }
    if (selectedSet.has(opt.value)) {
      commitValues(selectedValues.filter((v) => v !== opt.value));
    } else {
      commitValues([...selectedValues, opt.value]);
    }
  };

  const removeValue = (val: V) => {
    if (isDisabled) {
      return;
    }
    commitValues(selectedValues.filter((v) => v !== val));
  };

  const handleSelectAllCurrent = () => {
    if (isDisabled || selectableVisibleOptions.length === 0) {
      return;
    }
    if (allVisibleSelected) {
      const visibleValSet = new Set<V>(selectableVisibleOptions.map((o) => o.value));
      commitValues(selectedValues.filter((v) => !visibleValSet.has(v)));
    } else {
      commitValues([
        ...selectedValues,
        ...selectableVisibleOptions.map((o) => o.value),
      ]);
    }
  };

  const handleClearAll = () => {
    if (isDisabled || selectedValues.length === 0) {
      return;
    }
    commitValues([]);
  };

  const handleShellKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isDisabled) {
      return;
    }
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        measurePanelWidth();
        updateOpen(true);
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      closePanel();
    }
  };

  const effectiveMaxTags =
    tagLayout === "collapse" ? (maxTagCount ?? 2) : maxTagCount;
  const displayedValues =
    effectiveMaxTags !== undefined && effectiveMaxTags >= 0
      ? selectedValues.slice(0, effectiveMaxTags)
      : selectedValues;
  const restCount = selectedValues.length - displayedValues.length;

  const hasGroups = useMemo(
    () => visibleOptions.some((opt) => Boolean(opt.group)),
    [visibleOptions],
  );

  const groupedVisible = useMemo(() => {
    if (!hasGroups) {
      return [{ group: "", items: visibleOptions }];
    }
    const groups: Array<{ group: string; items: OmniSelectOption<V>[] }> = [];
    const map = new Map<string, { group: string; items: OmniSelectOption<V>[] }>();
    for (const opt of visibleOptions) {
      const key = opt.group ?? "";
      const bucket = map.get(key);
      if (bucket) {
        bucket.items.push(opt);
      } else {
        const created = { group: key, items: [opt] };
        map.set(key, created);
        groups.push(created);
      }
    }
    return groups;
  }, [hasGroups, visibleOptions]);

  const panelContent = (
    <div
      className="oui-portal"
      data-oui-portal="1"
      data-oui-size={size}
      style={{ width: panelWidth }}
    >
      <div className="oui-panel">
        {searchable && (
          <div className="oui-panel-search">
            <div className="oui-search-box">
              <IconSearch
                size="small"
                style={{ color: "var(--oui-subtle)", flexShrink: 0 }}
              />
              <input
                ref={searchInputRef}
                type="text"
                className="oui-search-input"
                value={keyword}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(e) => {
                  const next = e.target.value;
                  setKeyword(next);
                  onSearch?.(next);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    closePanel();
                  }
                }}
              />
              {keyword && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => {
                    setKeyword("");
                    onSearch?.("");
                    searchInputRef.current?.focus();
                  }}
                  style={{
                    border: 0,
                    background: "transparent",
                    padding: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    color: "var(--oui-subtle)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <IconClear size="small" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="oui-panel-toolbar">
          <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <button
              type="button"
              className="oui-link-btn"
              disabled={selectableVisibleOptions.length === 0}
              style={
                selectableVisibleOptions.length === 0
                  ? { opacity: 0.45, cursor: "not-allowed" }
                  : undefined
              }
              onClick={handleSelectAllCurrent}
            >
              {allVisibleSelected ? "取消全选" : "全选当前"}
            </button>
            <button
              type="button"
              className="oui-link-btn is-muted"
              disabled={selectedValues.length === 0}
              style={
                selectedValues.length === 0
                  ? { opacity: 0.45, cursor: "not-allowed" }
                  : undefined
              }
              onClick={handleClearAll}
            >
              清空
            </button>
          </div>

          <button
            type="button"
            className={`oui-link-btn${onlySelected ? " is-active" : " is-muted"}`}
            onClick={() => setOnlySelected((prev) => !prev)}
          >
            已选 {selectedValues.length} 项 · 仅看已选
          </button>
        </div>

        <div className="oui-list" role="listbox" aria-multiselectable="true">
          {visibleOptions.length === 0 ? (
            <div className="oui-empty">{emptyText}</div>
          ) : (
            groupedVisible.map((bucket) => (
              <div key={bucket.group || "__ungrouped__"}>
                {bucket.group && (
                  <div
                    style={{
                      padding: "6px 12px 3px",
                      fontSize: 11,
                      fontWeight: 500,
                      color: "var(--oui-subtle)",
                      userSelect: "none",
                    }}
                  >
                    {bucket.group}
                  </div>
                )}
                {bucket.items.map((opt) => {
                  const checked = selectedSet.has(opt.value);
                  return (
                    <div
                      key={String(opt.value)}
                      role="option"
                      aria-selected={checked}
                      aria-disabled={opt.disabled || undefined}
                      className={`oui-option-row${checked ? " is-selected" : ""}`}
                      style={
                        opt.disabled
                          ? { opacity: 0.5, cursor: "not-allowed" }
                          : undefined
                      }
                      onClick={() => toggleOption(opt)}
                    >
                      <div className="oui-opt-main">
                        <span
                          className={`oui-checkbox${checked ? " is-checked" : ""}`}
                          aria-hidden="true"
                        >
                          {checked && <IconTick size="extra-small" />}
                        </span>
                        {opt.dotColor && (
                          <span
                            className="oui-dot"
                            style={{ backgroundColor: opt.dotColor }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="oui-opt-title">
                          {renderHighlightedText(opt.label, keyword)}
                        </span>
                        {opt.sub && (
                          <span className="oui-opt-sub">
                            {renderHighlightedText(opt.sub, keyword)}
                          </span>
                        )}
                      </div>
                      {opt.badge && (
                        <span className="oui-badge">{opt.badge}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Popover
      trigger="custom"
      visible={open}
      onClickOutSide={closePanel}
      position="bottomLeft"
      spacing={4}
      autoAdjustOverflow
      showArrow={false}
      closeOnEsc
      onEscKeyDown={closePanel}
      rePosKey={`${selectedValues.length}:${tagLayout}`}
      getPopupContainer={getPopupContainer}
      style={{
        padding: 0,
        background: "transparent",
        boxShadow: "none",
        border: "none",
      }}
      content={panelContent}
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
          className={className}
          style={style}
          aria-label={ariaLabel}
          multiline={tagLayout === "wrap" && selectedValues.length > 0}
          interactive={!isDisabled}
          open={open}
          shellRef={triggerRef}
          shellRole="combobox"
          shellTabIndex={isDisabled ? -1 : 0}
          ariaExpanded={open}
          ariaHasPopup="listbox"
          onShellClick={() => {
            if (isDisabled) {
              return;
            }
            if (!open) {
              measurePanelWidth();
            }
            updateOpen(!open);
          }}
          onShellKeyDown={handleShellKeyDown}
        >
          {selectedValues.length === 0 ? (
            <div className="oui-value-area">
              <span className="oui-value-text is-placeholder">
                {placeholder}
              </span>
            </div>
          ) : (
            <div
              className={`oui-tags-flow${tagLayout === "collapse" ? " is-nowrap" : ""}`}
            >
              {displayedValues.map((val) => {
                const opt = optionMap.get(val);
                const text = opt ? opt.label : String(val);
                return (
                  <span key={String(val)} className="oui-tag">
                    {opt?.dotColor && (
                      <span
                        className="oui-dot"
                        style={{ backgroundColor: opt.dotColor }}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {text}
                    </span>
                    {!isDisabled && (
                      <button
                        type="button"
                        className="oui-tag-x"
                        aria-label={`移除 ${text}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeValue(val);
                        }}
                      >
                        <IconClose size="extra-small" />
                      </button>
                    )}
                  </span>
                );
              })}
              {restCount > 0 && (
                <span className="oui-tag tone-count">+{restCount}</span>
              )}
            </div>
          )}

          <span className="oui-trigger-end">
            {clearable && !isDisabled && (
              <button
                type="button"
                className={`oui-clear-btn${selectedValues.length > 0 ? " is-visible" : ""}`}
                aria-label="清空已选项"
                tabIndex={selectedValues.length > 0 ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  handleClearAll();
                }}
              >
                <IconClear size="small" />
              </button>
            )}
            <span className="oui-chevron" aria-hidden="true">
              <IconChevronDown size="small" />
            </span>
          </span>
        </OmniFieldShell>
      </div>
    </Popover>
  );
}
