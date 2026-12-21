import {
  IconChevronDown,
  IconChevronRight,
  IconClear,
  IconClose,
  IconSearch,
  IconTick,
} from "@douyinfe/semi-icons";
import { Popover } from "@douyinfe/semi-ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { focusPickerItem, usePickerKeyboard } from "./usePickerKeyboard";
import { useOmniFormConfig } from "./OmniFormBanners";
import type { OmniCascaderNode, OmniFieldBaseProps } from "./types";

export type OmniCascaderTagLayout = "wrap" | "collapse";

export interface OmniCascaderProps extends OmniFieldBaseProps {
  /** 级联树选项数据（纯数据 Props 注入） */
  options: OmniCascaderNode[];
  /** 是否开启多选模式，默认 false */
  multiple?: boolean;
  /** 单选模式受控路径值（如 ["广东省", "深圳市", "南山区"]） */
  value?: string[];
  /** 单选模式非受控初始路径值 */
  defaultValue?: string[];
  /** 多选模式受控路径数组 */
  values?: string[][];
  /** 多选模式非受控初始路径数组 */
  defaultValues?: string[][];
  /** 单选模式变更回调 */
  onChange?: (path: string[] | undefined) => void;
  /** 多选模式变更回调 */
  onMultiChange?: (paths: string[][]) => void;
  /** 占位文案 */
  placeholder?: string;
  /** 搜索框占位文案 */
  searchPlaceholder?: string;
  /** 路径分隔符，默认 " / " */
  separator?: string;
  /** 是否允许一键清空，默认 true */
  clearable?: boolean;
  /** 是否允许选择非叶子节点，默认 false */
  changeOnSelect?: boolean;
  /** 多选模式下的标签布局，默认 "wrap" */
  tagLayout?: OmniCascaderTagLayout;
  /** tagLayout="collapse" 时最多外露标签数 */
  maxTagCount?: number;
  /** 触发框右侧附加静态微标（如「已自动识别」） */
  suffixBadge?: ReactNode;
}

interface FlatCascaderPath {
  key: string;
  valuePath: string[];
  labelPath: string[];
  disabled: boolean;
}

function serializePath(path: string[]): string {
  return JSON.stringify(path);
}

function highlightMatch(text: string, keyword: string): ReactNode {
  const kw = keyword.trim();
  if (!kw) return text;
  const lowerText = text.toLowerCase();
  const lowerKw = kw.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let matchIdx = lowerText.indexOf(lowerKw, cursor);
  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      parts.push(text.slice(cursor, matchIdx));
    }
    parts.push(
      <mark key={`${matchIdx}-${cursor}`} className="oui-hl">
        {text.slice(matchIdx, matchIdx + kw.length)}
      </mark>,
    );
    cursor = matchIdx + kw.length;
    matchIdx = lowerText.indexOf(lowerKw, cursor);
  }
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return parts.length > 0 ? parts : text;
}

function flattenCascaderPaths(
  options: OmniCascaderNode[],
  includeNonLeaf: boolean,
): FlatCascaderPath[] {
  const result: FlatCascaderPath[] = [];
  const walk = (
    nodes: OmniCascaderNode[],
    valTrail: string[],
    lblTrail: string[],
    parentDisabled: boolean,
  ) => {
    for (const node of nodes) {
      const nextVals = [...valTrail, node.value];
      const nextLbls = [...lblTrail, node.label];
      const isDisabled = parentDisabled || Boolean(node.disabled);
      const isLeaf = !node.children || node.children.length === 0;
      if (isLeaf || includeNonLeaf) {
        result.push({
          key: serializePath(nextVals),
          valuePath: nextVals,
          labelPath: nextLbls,
          disabled: isDisabled,
        });
      }
      if (!isLeaf && node.children) {
        walk(node.children, nextVals, nextLbls, isDisabled);
      }
    }
  };
  walk(options, [], [], false);
  return result;
}

function resolveLabelPath(options: OmniCascaderNode[], valuePath: string[]): string[] {
  const labels: string[] = [];
  let currentLevel: OmniCascaderNode[] | undefined = options;
  for (const seg of valuePath) {
    const matched: OmniCascaderNode | undefined = currentLevel?.find((n) => n.value === seg);
    if (matched) {
      labels.push(matched.label);
      currentLevel = matched.children;
    } else {
      labels.push(seg);
      currentLevel = undefined;
    }
  }
  return labels;
}

export function OmniCascader({
  label,
  required = false,
  size: propSize,
  slotVariant: propSlotVariant,
  labelAlign: propLabelAlign,
  error,
  help,
  disabled = false,
  readOnly = false,
  className,
  style,
  "aria-label": ariaLabel,
  getPopupContainer,
  options,
  multiple = false,
  value,
  defaultValue,
  values,
  defaultValues,
  onChange,
  onMultiChange,
  placeholder,
  searchPlaceholder = "模糊搜索任意层级，一键直选全路径…",
  separator = " / ",
  clearable = true,
  changeOnSelect = false,
  tagLayout = "wrap",
  maxTagCount,
  suffixBadge,
}: OmniCascaderProps) {
  const formConfig = useOmniFormConfig();
  const size = propSize ?? formConfig.size ?? "md";
  const slotVariant = propSlotVariant ?? formConfig.slotVariant ?? "clean";
  const labelAlign = propLabelAlign ?? formConfig.labelAlign ?? "auto";
  const isSingleControlled = value !== undefined;
  const isMultiControlled = values !== undefined;

  const [innerSingle, setInnerSingle] = useState<string[] | undefined>(defaultValue);
  const [innerMulti, setInnerMulti] = useState<string[][]>(() => defaultValues ?? []);

  const currentSingle = isSingleControlled ? value : innerSingle;
  const currentMulti = isMultiControlled ? values : innerMulti;

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [activeTrail, setActiveTrail] = useState<string[]>([]);
  const [triggerWidth, setTriggerWidth] = useState<number>(0);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const colsRef = useRef<HTMLDivElement | null>(null);
  const nextColumn = useRef<number | null>(null);

  const isInteractive = !disabled && !readOnly;
  const resolvedPlaceholder = placeholder ?? (multiple ? "请选择（可多选）" : "请选择");

  const flatPaths = useMemo(
    () => flattenCascaderPaths(options, changeOnSelect),
    [options, changeOnSelect],
  );

  const selectedKeySet = useMemo(() => {
    const set = new Set<string>();
    if (multiple) {
      for (const p of currentMulti) {
        if (p.length > 0) set.add(serializePath(p));
      }
    } else if (currentSingle && currentSingle.length > 0) {
      set.add(serializePath(currentSingle));
    }
    return set;
  }, [currentMulti, currentSingle, multiple]);

  const measureTriggerWidth = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const width = el.offsetWidth;
    setTriggerWidth(width);
  }, []);

  useEffect(() => {
    measureTriggerWidth();
    const el = triggerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureTriggerWidth());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureTriggerWidth]);

  const commitSingle = useCallback(
    (next: string[] | undefined) => {
      if (!isSingleControlled) {
        setInnerSingle(next);
      }
      onChange?.(next);
    },
    [isSingleControlled, onChange],
  );

  const commitMulti = useCallback(
    (next: string[][]) => {
      if (!isMultiControlled) {
        setInnerMulti(next);
      }
      onMultiChange?.(next);
    },
    [isMultiControlled, onMultiChange],
  );

  const initialTrail = useCallback(() => {
    const path = multiple ? currentMulti[0] : currentSingle;
    if (path?.length) return path;
    const first = options.find(node => !node.disabled);
    return first ? [first.value] : [];
  }, [currentMulti, currentSingle, multiple, options]);

  const openPicker = useCallback(() => {
    if (!isInteractive) return;
    measureTriggerWidth();
    setActiveTrail(initialTrail());
    setKeyword("");
    setOpen(true);
  }, [initialTrail, isInteractive, measureTriggerWidth]);

  const updateSearch = (text: string) => {
    if (!text.trim()) setActiveTrail(initialTrail());
    setKeyword(text);
  };

  const closePicker = useCallback(() => {
    setOpen(false);
    setKeyword("");
  }, []);

  const scrollActiveColumnsIntoView = useCallback(() => {
    const container = colsRef.current;
    if (!container) return;
    const colEls = container.querySelectorAll<HTMLElement>(".oui-cascader-col");
    colEls.forEach((colEl) => {
      const activeEl = colEl.querySelector<HTMLElement>("[data-oui-entry]");
      if (!activeEl || colEl.contains(document.activeElement)) return;
      const maxScroll = Math.max(0, colEl.scrollHeight - colEl.clientHeight);
      if (maxScroll <= 0) return;
      const targetTop = Math.max(
        0,
        Math.min(
          maxScroll,
          activeEl.offsetTop - Math.max(0, (colEl.clientHeight - activeEl.offsetHeight) / 2),
        ),
      );
      colEl.scrollTop = targetTop;
    });
  }, []);

  const keyboard = usePickerKeyboard(triggerRef, open, !isInteractive, openPicker, closePicker);
  const pickerLabel = ariaLabel ?? (typeof label === "string" ? label : "级联选择");

  // 面板打开且 options 异步加载完成时，若 activeTrail 仍为空则同步当前已选路径或首节点
  useEffect(() => {
    if (!open || options.length === 0) return;
    setActiveTrail((prev) => prev.length > 0 ? prev : initialTrail());
  }, [initialTrail, open, options]);

  // 打开面板、清空搜索词切回多列视图、或 options 就绪时，将每列已选/激活项自动滚动至列内可视居中位
  const isColumnViewVisible = open && keyword.trim().length === 0;
  useEffect(() => {
    if (!isColumnViewVisible || options.length === 0) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      scrollActiveColumnsIntoView();
      raf2 = window.requestAnimationFrame(() => {
        scrollActiveColumnsIntoView();
      });
    });
    const timer = window.setTimeout(() => {
      scrollActiveColumnsIntoView();
    }, 40);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [isColumnViewVisible, options.length, scrollActiveColumnsIntoView]);

  const handleTriggerClick = useCallback(() => {
    if (!isInteractive) return;
    if (open) closePicker();
    else openPicker();
  }, [closePicker, isInteractive, open, openPicker]);

  const handleClear = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!isInteractive) return;
      focusPickerItem(triggerRef.current);
      setActiveTrail([]);
      if (multiple) {
        commitMulti([]);
      } else {
        commitSingle(undefined);
      }
    },
    [commitMulti, commitSingle, isInteractive, multiple],
  );

  const handleToggleMultiPath = useCallback(
    (targetPath: string[]) => {
      const targetKey = serializePath(targetPath);
      const exists = selectedKeySet.has(targetKey);
      if (exists) {
        commitMulti(currentMulti.filter((p) => serializePath(p) !== targetKey));
      } else {
        commitMulti([...currentMulti, targetPath]);
      }
    },
    [commitMulti, currentMulti, selectedKeySet],
  );

  const handleRemoveMultiTag = useCallback(
    (e: MouseEvent<HTMLButtonElement>, pathToRemove: string[]) => {
      e.stopPropagation();
      if (!isInteractive) return;
      focusPickerItem(triggerRef.current);
      const targetKey = serializePath(pathToRemove);
      commitMulti(currentMulti.filter((p) => serializePath(p) !== targetKey));
    },
    [commitMulti, currentMulti, isInteractive],
  );

  const trimmedKeyword = keyword.trim();

  const searchHits = useMemo(() => {
    if (!trimmedKeyword) return [];
    const lowerKw = trimmedKeyword.toLowerCase();
    return flatPaths.filter((item) => {
      if (item.disabled) return false;
      const labelJoined = item.labelPath.join(separator).toLowerCase();
      const valueJoined = item.valuePath.join(separator).toLowerCase();
      return labelJoined.includes(lowerKw) || valueJoined.includes(lowerKw);
    });
  }, [flatPaths, separator, trimmedKeyword]);

  // Build visible columns from options + activeTrail
  const columns = useMemo(() => {
    const cols: Array<{
      level: number;
      prefix: string[];
      nodes: OmniCascaderNode[];
    }> = [];
    let currentNodes: OmniCascaderNode[] | undefined = options;
    const prefix: string[] = [];
    let level = 0;

    while (currentNodes && currentNodes.length > 0) {
      cols.push({
        level,
        prefix: [...prefix],
        nodes: currentNodes,
      });
      const activeVal = activeTrail[level];
      const activeNode: OmniCascaderNode | undefined = activeVal !== undefined
        ? currentNodes.find((n) => n.value === activeVal && !n.disabled)
        : undefined;
      if (activeNode && activeNode.children && activeNode.children.length > 0) {
        prefix.push(activeNode.value);
        currentNodes = activeNode.children;
        level += 1;
      } else {
        break;
      }
    }
    return cols;
  }, [activeTrail, options]);

  // 切换分支后等新列挂载再移动焦点；浏览路径不会提交 changeOnSelect。
  useLayoutEffect(() => {
    if (nextColumn.current === null) return;
    const column = colsRef.current?.children[nextColumn.current];
    nextColumn.current = null;
    focusPickerItem(column?.querySelector<HTMLElement>('[tabindex="0"]'));
  }, [columns]);

  const singleDisplayText = useMemo(() => {
    if (multiple || !currentSingle || currentSingle.length === 0) return "";
    return resolveLabelPath(options, currentSingle).join(separator);
  }, [currentSingle, multiple, options, separator]);

  const multiTags = useMemo(() => {
    if (!multiple) return [];
    return currentMulti
      .filter((p) => p.length > 0)
      .map((p) => ({
        key: serializePath(p),
        path: p,
        text: resolveLabelPath(options, p).join(separator),
      }));
  }, [currentMulti, multiple, options, separator]);

  const visibleTags =
    tagLayout === "collapse" && maxTagCount !== undefined && multiTags.length > maxTagCount
      ? multiTags.slice(0, maxTagCount)
      : multiTags;
  const hiddenTagCount = multiTags.length - visibleTags.length;

  const hasValue = multiple ? multiTags.length > 0 : Boolean(singleDisplayText);
  const panelWidth = triggerWidth || 444;

  const triggerNode = (
    <div
      ref={triggerRef}
      role="combobox"
      tabIndex={isInteractive ? 0 : -1}
      aria-label={pickerLabel}
      aria-controls={keyboard.panelId}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-disabled={disabled || undefined}
      aria-readonly={readOnly || undefined}
      aria-invalid={Boolean(error) || undefined}
      className={[
        "oui-shell",
        isInteractive ? "is-interactive" : "",
        multiple && tagLayout === "wrap" ? "is-multiline" : "",
        open ? "is-open" : "",
        disabled ? "is-disabled" : "",
        readOnly ? "is-readonly" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={handleTriggerClick}
      onKeyDown={keyboard.onTriggerKeyDown}
    >
      <span className="oui-prefix">
        {required && (
          <span className="oui-req" aria-hidden="true">
            *
          </span>
        )}
        <span>{label}</span>
      </span>

      {!multiple ? (
        <div className="oui-value-area">
          {singleDisplayText ? (
            <span className="oui-value-text">{singleDisplayText}</span>
          ) : (
            <span className="oui-value-text is-placeholder">{resolvedPlaceholder}</span>
          )}
        </div>
      ) : multiTags.length === 0 ? (
        <div className="oui-value-area">
          <span className="oui-value-text is-placeholder">{resolvedPlaceholder}</span>
        </div>
      ) : (
        <div className={`oui-tags-flow${tagLayout === "collapse" ? " is-nowrap" : ""}`}>
          {visibleTags.map((tag) => (
            <span key={tag.key} className="oui-tag">
              <span>{tag.text}</span>
              {isInteractive && (
                <button
                  type="button"
                  className="oui-tag-x"
                  aria-label={`移除${tag.text}`}
                  onClick={(e) => handleRemoveMultiTag(e, tag.path)}
                >
                  <IconClose style={{ fontSize: 10 }} />
                </button>
              )}
            </span>
          ))}
          {hiddenTagCount > 0 && (
            <span className="oui-tag tone-count">+{hiddenTagCount}</span>
          )}
        </div>
      )}

      {suffixBadge}

      <span className="oui-trigger-end">
        {clearable && isInteractive && (
          <button
            type="button"
            className={`oui-clear-btn${hasValue ? " is-visible" : ""}`}
            aria-label="清空"
            tabIndex={hasValue ? 0 : -1}
            onClick={handleClear}
          >
            <IconClear size="small" />
          </button>
        )}
        <span className="oui-chevron" aria-hidden="true">
          <IconChevronDown size="small" />
        </span>
      </span>
    </div>
  );

  return (
    <div
      className={["oui-root", "oui-field", error ? "is-error" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
      style={style}
    >
      <Popover
        trigger="custom"
        visible={open}
        onClickOutSide={closePicker}
        {...keyboard.popoverProps}
        position="bottomLeft"
        spacing={4}
        autoAdjustOverflow
        getPopupContainer={getPopupContainer}
        style={{
          padding: 0,
          borderRadius: 2,
          background: "transparent",
          boxShadow: "none",
        }}
        content={
          <div
            {...keyboard.panelProps}
            aria-label={pickerLabel}
            className="oui-portal"
            data-oui-portal="1"
            data-oui-size={size}
            style={{ width: panelWidth }}
          >
            <div className="oui-panel">
              <div className="oui-panel-search">
                <div className="oui-search-box">
                  <IconSearch style={{ fontSize: 12, color: "#94a3b8", flexShrink: 0 }} />
                  <input
                    {...keyboard.searchProps}
                    type="text"
                    className="oui-search-input"
                    value={keyword}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    onChange={(e) => updateSearch(e.target.value)}
                  />
                  {keyword && (
                    <button
                      type="button"
                      className="oui-tag-x"
                      aria-label="清空搜索"
                      onClick={() => {
                        updateSearch("");
                        keyboard.focusSearch();
                      }}
                    >
                      <IconClose style={{ fontSize: 10 }} />
                    </button>
                  )}
                </div>
              </div>

              {trimmedKeyword ? (
                <div
                  id={keyboard.listId}
                  className="oui-list"
                  role="listbox"
                  aria-label={pickerLabel}
                  aria-multiselectable={multiple || undefined}
                >
                  {searchHits.length === 0 ? (
                    <div className="oui-empty">未找到匹配路径</div>
                  ) : (
                    searchHits.map((hit) => {
                      const isSel = selectedKeySet.has(hit.key);
                      const displayPath = hit.labelPath.join(separator);
                      return (
                        <div
                          key={hit.key}
                          role="option"
                          tabIndex={-1}
                          aria-label={displayPath}
                          aria-selected={isSel}
                          className={`oui-option-row${isSel ? " is-selected" : ""}`}
                          onClick={() => {
                            setActiveTrail(hit.valuePath);
                            if (!multiple) {
                              commitSingle(hit.valuePath);
                              keyboard.dismiss();
                            } else {
                              handleToggleMultiPath(hit.valuePath);
                            }
                          }}
                        >
                          <div className="oui-opt-main">
                            {multiple && (
                              <span
                                className={`oui-checkbox${isSel ? " is-checked" : ""}`}
                                aria-hidden="true"
                              >
                                {isSel && <IconTick style={{ fontSize: 10 }} />}
                              </span>
                            )}
                            <span className="oui-opt-title">
                              {highlightMatch(displayPath, trimmedKeyword)}
                            </span>
                          </div>
                          {!multiple && isSel && (
                            <IconTick
                              size="small"
                              style={{ color: "var(--oui-brand)", flexShrink: 0 }}
                            />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              ) : columns.length === 0 ? (
                <div id={keyboard.listId} className="oui-empty">暂无选项数据</div>
              ) : (
                <div id={keyboard.listId} ref={colsRef} className="oui-cascader-cols">
                  {columns.map((col) => (
                    <div
                      key={`col-${col.level}-${col.prefix.join("/")}`}
                      className="oui-cascader-col"
                      role="listbox"
                      aria-label={`${pickerLabel}第 ${col.level + 1} 级`}
                      aria-multiselectable={multiple || undefined}
                    >
                      {col.nodes.map((node) => {
                        const nodePath = [...col.prefix, node.value];
                        const nodeKey = serializePath(nodePath);
                        const isActive = activeTrail[col.level] === node.value;
                        const isLeaf = !node.children || node.children.length === 0;
                        const isSel = selectedKeySet.has(nodeKey);
                        const isNodeDisabled = Boolean(node.disabled);

                        return (
                          <div
                            key={nodeKey}
                            role="option"
                            tabIndex={isNodeDisabled ? undefined : -1}
                            aria-selected={isSel}
                            data-oui-entry={isActive || undefined}
                            onKeyDown={(event) => {
                              if (event.key === "ArrowLeft") {
                                event.preventDefault();
                                event.stopPropagation();
                                const parent = colsRef.current?.children[col.level - 1];
                                focusPickerItem(parent?.querySelector<HTMLElement>("[data-oui-entry]"));
                              } else if (!isLeaf && (event.key === "ArrowRight" ||
                                (event.key === "Enter" && !changeOnSelect))) {
                                event.preventDefault();
                                event.stopPropagation();
                                if (isActive) {
                                  const child = colsRef.current?.children[col.level + 1];
                                  focusPickerItem(child?.querySelector<HTMLElement>('[tabindex="0"]'));
                                } else {
                                  nextColumn.current = col.level + 1;
                                  setActiveTrail(nodePath);
                                }
                              }
                            }}
                            className={`oui-cascader-item${isActive || isSel ? " is-active" : ""}`}
                            aria-disabled={isNodeDisabled || undefined}
                            style={
                              isNodeDisabled
                                ? { color: "var(--oui-disabled-text)", cursor: "not-allowed" }
                                : undefined
                            }
                            onClick={() => {
                              if (isNodeDisabled) return;
                              setActiveTrail(nodePath);
                              if (isLeaf || changeOnSelect) {
                                if (!multiple) {
                                  commitSingle(nodePath);
                                  if (isLeaf) {
                                    keyboard.dismiss();
                                  }
                                } else {
                                  handleToggleMultiPath(nodePath);
                                }
                              }
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                minWidth: 0,
                              }}
                            >
                              {multiple && (isLeaf || changeOnSelect) && (
                                <span
                                  className={`oui-checkbox${isSel ? " is-checked" : ""}`}
                                  aria-hidden="true"
                                >
                                  {isSel && <IconTick style={{ fontSize: 10 }} />}
                                </span>
                              )}
                              <span className="oui-opt-title">{node.label}</span>
                            </span>
                            <span
                              style={{
                                color: "#94a3b8",
                                display: "inline-flex",
                                alignItems: "center",
                                flexShrink: 0,
                              }}
                            >
                              {!isLeaf ? (
                                <IconChevronRight style={{ fontSize: 12 }} />
                              ) : !multiple && isSel ? (
                                <IconTick
                                  size="small"
                                  style={{ color: "var(--oui-brand)" }}
                                />
                              ) : null}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        }
      >
        {triggerNode}
      </Popover>

      {error ? (
        <div className="oui-error-msg" role="alert">
          {error}
        </div>
      ) : null}
      {!error && help ? <div className="oui-help-msg">{help}</div> : null}
    </div>
  );
}
