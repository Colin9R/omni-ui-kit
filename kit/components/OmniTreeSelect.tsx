import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Popover } from "@douyinfe/semi-ui";
import {
  IconChevronDown,
  IconChevronRight,
  IconClear,
  IconClose,
  IconMinus,
  IconSearch,
  IconTick,
} from "@douyinfe/semi-icons";
import { OmniFieldShell, renderHighlightedText } from "./OmniFieldShell";
import { focusPickerItem, usePickerKeyboard } from "./usePickerKeyboard";
import type { OmniFieldBaseProps, OmniTreeNode } from "./types";

interface OmniTreeSelectCommonProps extends OmniFieldBaseProps {
  /** 树节点数据源 */
  nodes: readonly OmniTreeNode[];
  /** 空值占位文案 */
  placeholder?: string;
  /** 是否开启顶栏实时搜索，默认 true */
  searchable?: boolean;
  /** 搜索框占位文案，默认 "搜索节点..." */
  searchPlaceholder?: string;
  /** 是否开启 Hover 原位清除按钮，默认 true */
  clearable?: boolean;
  /** 单选时是否允许选中非叶子父节点，默认 true */
  selectableParent?: boolean;
  /** 单选面包屑路径分隔符，默认 " / " */
  pathSeparator?: string;
  /** 多选 Tag 布局模式，默认 "wrap" */
  tagLayout?: "wrap" | "collapse";
  /** 多选最多展示 Tag 数量（collapse 模式默认 2） */
  maxTagCount?: number;
  /** 是否默认展开全部节点，默认 false（默认仅展开首层分支） */
  defaultExpandAll?: boolean;
  /** 指定默认展开的节点 ID 列表 */
  defaultExpandedIds?: readonly string[];
  /** 弹层面板最小宽度（实际宽度取 max(触发框宽度, minPanelWidth)），默认 280 */
  minPanelWidth?: number;
  /** 无匹配结果时的空态文案，默认 "暂无匹配节点" */
  emptyText?: string;
  /** 面板展开/收起回调 */
  onOpenChange?: (open: boolean) => void;
}

export interface OmniTreeSelectSingleProps extends OmniTreeSelectCommonProps {
  multiple?: false;
  /** 受控单选值 */
  value?: string | null;
  /** 非受控单选默认值 */
  defaultValue?: string;
  /** 单选变更回调（同步返回选中节点与完整祖先路径） */
  onChange?: (
    value: string | undefined,
    node?: OmniTreeNode,
    path?: OmniTreeNode[],
  ) => void;
}

export interface OmniTreeSelectMultipleProps extends OmniTreeSelectCommonProps {
  multiple: true;
  /** 受控多选值（叶子 ID 数组） */
  value?: readonly string[];
  /** 非受控多选默认值 */
  defaultValue?: readonly string[];
  /** 多选变更回调（返回选中叶子 ID 数组与对应节点列表） */
  onChange?: (values: string[], nodes: OmniTreeNode[]) => void;
}

export type OmniTreeSelectProps =
  | OmniTreeSelectSingleProps
  | OmniTreeSelectMultipleProps;

interface TreeIndex {
  nodeMap: Map<string, OmniTreeNode>;
  pathMap: Map<string, OmniTreeNode[]>;
  descendantLeavesMap: Map<string, string[]>;
  allBranchIds: string[];
  rootBranchIds: string[];
}

interface FilteredTreeResult {
  nodes: OmniTreeNode[];
  autoExpandedIds: Set<string>;
}

const INDENT_STEP = 18;
const BASE_PADDING_LEFT = 10;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function buildTreeIndex(nodes: readonly OmniTreeNode[]): TreeIndex {
  const nodeMap = new Map<string, OmniTreeNode>();
  const pathMap = new Map<string, OmniTreeNode[]>();
  const descendantLeavesMap = new Map<string, string[]>();
  const allBranchIds: string[] = [];
  const rootBranchIds: string[] = [];

  const visit = (
    node: OmniTreeNode,
    ancestors: OmniTreeNode[],
    depth: number,
  ): string[] => {
    const path = [...ancestors, node];
    nodeMap.set(node.id, node);
    pathMap.set(node.id, path);

    const children = node.children ?? [];
    if (children.length === 0) {
      const ownLeaf = node.disabled ? [] : [node.id];
      descendantLeavesMap.set(node.id, ownLeaf);
      return ownLeaf;
    }

    allBranchIds.push(node.id);
    if (depth === 0) {
      rootBranchIds.push(node.id);
    }

    const leaves: string[] = [];
    for (const child of children) {
      leaves.push(...visit(child, path, depth + 1));
    }
    descendantLeavesMap.set(node.id, leaves);
    return leaves;
  };

  for (const root of nodes) {
    visit(root, [], 0);
  }

  return {
    nodeMap,
    pathMap,
    descendantLeavesMap,
    allBranchIds,
    rootBranchIds,
  };
}

function normalizeMultiLeaves(
  ids: readonly string[],
  index: TreeIndex,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (id: string) => {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  };

  for (const id of ids) {
    const node = index.nodeMap.get(id);
    if (node && node.children && node.children.length > 0) {
      const leaves = index.descendantLeavesMap.get(id) ?? [];
      for (const leafId of leaves) {
        pushUnique(leafId);
      }
    } else {
      pushUnique(id);
    }
  }
  return result;
}

function filterTreeByKeyword(
  nodes: readonly OmniTreeNode[],
  needle: string,
): FilteredTreeResult {
  const autoExpandedIds = new Set<string>();

  const filterList = (list: readonly OmniTreeNode[]): OmniTreeNode[] => {
    const output: OmniTreeNode[] = [];
    for (const node of list) {
      const selfMatches = node.label.toLowerCase().includes(needle);
      const children = node.children ?? [];
      const matchedChildren =
        children.length > 0 ? filterList(children) : [];

      if (matchedChildren.length > 0) {
        autoExpandedIds.add(node.id);
        output.push({
          ...node,
          children: matchedChildren,
        });
      } else if (selfMatches) {
        output.push(node);
      }
    }
    return output;
  };

  return {
    nodes: filterList(nodes),
    autoExpandedIds,
  };
}

/**
 * 框内前置标签树形选择器（基于 Semi `<Popover>` 贴底浮层）。
 * - 单选模式：触发框展示完整面包屑路径（`A / B / C`）；
 * - 多选模式：触发框展示选中叶子 Tag，支持父子联动与三态半选（官方 `IconMinus` / `IconTick`）；
 * - 面板内置实时搜索高亮 + 祖先路径自动展开、一键「全展 / 收起」、`1px` 细缩进引导竖线与节点计数徽标。
 */
export function OmniTreeSelect(props: OmniTreeSelectProps) {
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
    nodes,
    multiple = false,
    placeholder,
    searchable = true,
    searchPlaceholder = "搜索节点...",
    clearable = true,
    selectableParent = true,
    pathSeparator = " / ",
    tagLayout = "wrap",
    maxTagCount,
    defaultExpandAll = false,
    defaultExpandedIds,
    minPanelWidth = 280,
    emptyText = "暂无匹配节点",
    onOpenChange,
  } = props;

  const isControlled = "value" in props;
  const isDisabled = disabled || readOnly;
  const effectivePlaceholder =
    placeholder ?? (multiple ? "请选择节点（可多选）" : "请选择节点");

  const treeIndex = useMemo(() => buildTreeIndex(nodes), [nodes]);

  const [innerSingle, setInnerSingle] = useState<string | undefined>(() =>
    !props.multiple ? props.defaultValue : undefined,
  );
  const [innerMultiple, setInnerMultiple] = useState<string[]>(() =>
    props.multiple
      ? normalizeMultiLeaves(props.defaultValue ?? [], treeIndex)
      : [],
  );

  const hasInitExpandRef = useRef(
    Boolean(defaultExpandedIds) || treeIndex.allBranchIds.length > 0,
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    if (defaultExpandedIds) {
      return new Set(defaultExpandedIds);
    }
    if (defaultExpandAll) {
      return new Set(treeIndex.allBranchIds);
    }
    return new Set(treeIndex.rootBranchIds);
  });

  useEffect(() => {
    if (hasInitExpandRef.current || treeIndex.allBranchIds.length === 0) {
      return;
    }
    hasInitExpandRef.current = true;
    setExpandedIds(
      new Set(
        defaultExpandAll ? treeIndex.allBranchIds : treeIndex.rootBranchIds,
      ),
    );
  }, [defaultExpandAll, treeIndex.allBranchIds, treeIndex.rootBranchIds]);

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [panelWidth, setPanelWidth] = useState<number>(minPanelWidth);

  const triggerRef = useRef<HTMLDivElement | null>(null);

  const singleValue = !props.multiple
    ? isControlled
      ? (props.value ?? undefined)
      : innerSingle
    : undefined;

  const multipleValues = useMemo(() => {
    if (!props.multiple) {
      return [];
    }
    const raw = isControlled ? (props.value ?? []) : innerMultiple;
    return normalizeMultiLeaves(raw, treeIndex);
  }, [innerMultiple, isControlled, props.multiple, props.value, treeIndex]);

  const selectedLeafSet = useMemo(
    () => new Set<string>(multipleValues),
    [multipleValues],
  );

  const hasValue = props.multiple
    ? multipleValues.length > 0
    : Boolean(singleValue);

  const updateOpen = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && isDisabled) {
        return;
      }
      setOpen(nextOpen);
      onOpenChange?.(nextOpen);
      if (!nextOpen) {
        setKeyword("");
      }
    },
    [isDisabled, onOpenChange],
  );

  const closePanel = useCallback(() => {
    updateOpen(false);
  }, [updateOpen]);

  const measurePanelWidth = useCallback(() => {
    const width = triggerRef.current?.offsetWidth ?? 0;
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

  const keyboard = usePickerKeyboard(triggerRef, open, isDisabled, () => {
    measurePanelWidth();
    updateOpen(true);
  }, closePanel);
  const pickerLabel = ariaLabel ?? (typeof label === "string" ? label : "节点选择");

  const commitSingle = useCallback(
    (nextId: string | undefined) => {
      if (props.multiple) {
        return;
      }
      if (!isControlled) {
        setInnerSingle(nextId);
      }
      const node = nextId ? treeIndex.nodeMap.get(nextId) : undefined;
      const path = nextId ? treeIndex.pathMap.get(nextId) : undefined;
      props.onChange?.(nextId, node, path);
    },
    [isControlled, props, treeIndex],
  );

  const commitMultiple = useCallback(
    (nextIds: string[]) => {
      if (!props.multiple) {
        return;
      }
      const normalized = normalizeMultiLeaves(nextIds, treeIndex);
      if (!isControlled) {
        setInnerMultiple(normalized);
      }
      const matchedNodes = normalized
        .map((id) => treeIndex.nodeMap.get(id))
        .filter((item): item is OmniTreeNode => item !== undefined);
      props.onChange?.(normalized, matchedNodes);
    },
    [isControlled, props, treeIndex],
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const trimmedKeyword = keyword.trim().toLowerCase();
  const isSearching = trimmedKeyword.length > 0;

  const { displayedNodes, effectiveExpandedIds } = useMemo(() => {
    if (!isSearching) {
      return {
        displayedNodes: nodes,
        effectiveExpandedIds: expandedIds,
      };
    }
    const filtered = filterTreeByKeyword(nodes, trimmedKeyword);
    const merged = new Set<string>(expandedIds);
    for (const id of filtered.autoExpandedIds) {
      merged.add(id);
    }
    return {
      displayedNodes: filtered.nodes,
      effectiveExpandedIds: merged,
    };
  }, [expandedIds, isSearching, nodes, trimmedKeyword]);

  const isAllExpanded =
    treeIndex.allBranchIds.length > 0 &&
    treeIndex.allBranchIds.every((id) => effectiveExpandedIds.has(id));

  const handleToggleExpandAll = () => {
    if (isAllExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(treeIndex.allBranchIds));
    }
  };

  const handleClear = () => {
    if (isDisabled || !hasValue) {
      return;
    }
    if (props.multiple) {
      commitMultiple([]);
    } else {
      commitSingle(undefined);
    }
  };

  const getMultiCheckState = (
    node: OmniTreeNode,
  ): { checked: boolean; indeterminate: boolean; selectedCount: number; totalCount: number } => {
    const children = node.children ?? [];
    if (children.length === 0) {
      const checked = selectedLeafSet.has(node.id);
      return {
        checked,
        indeterminate: false,
        selectedCount: checked ? 1 : 0,
        totalCount: 1,
      };
    }
    const leaves = treeIndex.descendantLeavesMap.get(node.id) ?? [];
    if (leaves.length === 0) {
      const checked = selectedLeafSet.has(node.id);
      return {
        checked,
        indeterminate: false,
        selectedCount: checked ? 1 : 0,
        totalCount: 0,
      };
    }
    let count = 0;
    for (const leafId of leaves) {
      if (selectedLeafSet.has(leafId)) {
        count += 1;
      }
    }
    return {
      checked: count === leaves.length,
      indeterminate: count > 0 && count < leaves.length,
      selectedCount: count,
      totalCount: leaves.length,
    };
  };

  const handleNodeRowClick = (node: OmniTreeNode) => {
    if (node.disabled || isDisabled) {
      return;
    }
    const hasChildren = Boolean(node.children && node.children.length > 0);

    if (props.multiple) {
      if (hasChildren) {
        const leaves = treeIndex.descendantLeavesMap.get(node.id) ?? [];
        if (leaves.length === 0) {
          return;
        }
        const { checked } = getMultiCheckState(node);
        if (checked) {
          const removeSet = new Set(leaves);
          commitMultiple(multipleValues.filter((id) => !removeSet.has(id)));
        } else {
          commitMultiple([...multipleValues, ...leaves]);
        }
      } else if (selectedLeafSet.has(node.id)) {
        commitMultiple(multipleValues.filter((id) => id !== node.id));
      } else {
        commitMultiple([...multipleValues, node.id]);
      }
      return;
    }

    if (hasChildren && !selectableParent) {
      toggleExpand(node.id);
      return;
    }
    commitSingle(node.id);
    keyboard.dismiss();
  };

  const renderTreeNodes = (
    list: readonly OmniTreeNode[],
    depth: number,
  ): ReactNode =>
    list.map((node) => {
      const children = node.children ?? [];
      const hasChildren = children.length > 0;
      const isExpanded = hasChildren && effectiveExpandedIds.has(node.id);

      const multiState = multiple ? getMultiCheckState(node) : null;
      const isSingleSelected = !multiple && singleValue === node.id;
      const isRowSelected = multiple
        ? Boolean(multiState?.checked && !hasChildren)
        : isSingleSelected;

      const paddingLeft = BASE_PADDING_LEFT + depth * INDENT_STEP;

      return (
        <div key={node.id} role="none">
          <div
            role="treeitem"
            tabIndex={node.disabled ? undefined : -1}
            aria-label={node.label}
            aria-level={depth + 1}
            aria-disabled={node.disabled || undefined}
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-checked={multiState?.indeterminate ? "mixed" : multiState?.checked}
            aria-selected={multiple || (hasChildren && !selectableParent) ? undefined : isSingleSelected}
            data-oui-entry={isSearching
              ? (node.label.toLowerCase().includes(trimmedKeyword) || undefined)
              : (isRowSelected || undefined)}
            className={`oui-tree-row${isRowSelected ? " is-selected" : ""}`}
            style={{
              paddingLeft,
              ...(node.disabled
                ? { opacity: 0.5, cursor: "not-allowed" }
                : undefined),
            }}
            onClick={() => handleNodeRowClick(node)}
          >
            {Array.from({ length: depth }, (_, level) => (
              <span
                key={level}
                className="oui-tree-guide"
                style={{ left: BASE_PADDING_LEFT + level * INDENT_STEP + 7 }}
                aria-hidden="true"
              />
            ))}

            <span
              className={`oui-tree-caret${hasChildren ? (isExpanded ? " is-open" : "") : " is-leaf"}`}
              aria-hidden={!hasChildren}
              onClick={(e) => {
                if (!hasChildren) {
                  return;
                }
                e.stopPropagation();
                toggleExpand(node.id);
              }}
            >
              <IconChevronRight size="extra-small" />
            </span>

            {multiple && multiState && (
              <span
                className={`oui-checkbox${
                  multiState.checked
                    ? " is-checked"
                    : multiState.indeterminate
                      ? " is-indeterminate"
                      : ""
                }`}
                aria-hidden="true"
              >
                {multiState.checked ? (
                  <IconTick size="extra-small" />
                ) : multiState.indeterminate ? (
                  <IconMinus size="extra-small" />
                ) : null}
              </span>
            )}

            <span
              className="oui-opt-title"
              style={{ flex: "1 1 auto", minWidth: 0 }}
            >
              {renderHighlightedText(node.label, keyword)}
            </span>

            {hasChildren && (
              <span
                className={`oui-badge${
                  multiple && multiState && multiState.selectedCount > 0
                    ? ""
                    : " is-grey"
                }`}
              >
                {multiple && multiState
                  ? multiState.selectedCount > 0
                    ? `${multiState.selectedCount}/${multiState.totalCount}`
                    : multiState.totalCount
                  : children.length}
              </span>
            )}

            {!multiple && isSingleSelected && (
              <IconTick
                size="small"
                style={{ color: "var(--oui-brand)", flexShrink: 0 }}
              />
            )}
          </div>

          {hasChildren && isExpanded && (
            <div role="none">{renderTreeNodes(children, depth + 1)}</div>
          )}
        </div>
      );
    });

  const singleBreadcrumb = useMemo(() => {
    if (multiple || !singleValue) {
      return "";
    }
    const path = treeIndex.pathMap.get(singleValue);
    if (!path || path.length === 0) {
      return singleValue;
    }
    return path.map((item) => item.label).join(pathSeparator);
  }, [multiple, pathSeparator, singleValue, treeIndex.pathMap]);

  const effectiveMaxTags =
    tagLayout === "collapse" ? (maxTagCount ?? 2) : maxTagCount;
  const displayedMultiIds =
    effectiveMaxTags !== undefined && effectiveMaxTags >= 0
      ? multipleValues.slice(0, effectiveMaxTags)
      : multipleValues;
  const restCount = multipleValues.length - displayedMultiIds.length;

  const panelContent = (
    <div
      {...keyboard.panelProps}
      aria-label={pickerLabel}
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
                {...keyboard.searchProps}
                type="text"
                className="oui-search-input"
                value={keyword}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(e) => setKeyword(e.target.value)}
              />
              {keyword && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => {
                    setKeyword("");
                    keyboard.focusSearch();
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
          <button
            type="button"
            className="oui-link-btn"
            disabled={treeIndex.allBranchIds.length === 0}
            style={
              treeIndex.allBranchIds.length === 0
                ? { opacity: 0.45, cursor: "not-allowed" }
                : undefined
            }
            onClick={handleToggleExpandAll}
          >
            {isAllExpanded ? "全部收起" : "全部展开"}
          </button>

          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {multiple && (
              <span style={{ color: "var(--oui-muted)", fontSize: 11.5 }}>
                已选 {multipleValues.length} 项
              </span>
            )}
            {hasValue && (
              <button
                type="button"
                className="oui-link-btn is-muted"
                onClick={handleClear}
              >
                清空
              </button>
            )}
          </div>
        </div>

        <div id={keyboard.listId} aria-label={pickerLabel} className="oui-list" role="tree" aria-multiselectable={multiple || undefined}>
          {displayedNodes.length === 0 ? (
            <div className="oui-empty">{emptyText}</div>
          ) : (
            renderTreeNodes(displayedNodes, 0)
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
      {...keyboard.popoverProps}
      rePosKey={`${multiple ? multipleValues.length : singleValue ?? ""}:${tagLayout}`}
      getPopupContainer={getPopupContainer}
      style={{
        padding: 0,
        background: "transparent",
        boxShadow: "none",
        border: "none",
      }}
      content={panelContent}
    >
      <div tabIndex={-1} style={{ width: "100%", minWidth: 0 }}>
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
          aria-label={pickerLabel}
          multiline={multiple && tagLayout === "wrap" && multipleValues.length > 0}
          interactive={!isDisabled}
          open={open}
          shellRef={triggerRef}
          shellRole="combobox"
          shellTabIndex={isDisabled ? -1 : 0}
          ariaExpanded={open}
          ariaControls={keyboard.panelId}
          ariaHasPopup="dialog"
          onShellClick={() => {
            if (isDisabled) {
              return;
            }
            if (!open) {
              measurePanelWidth();
            }
            updateOpen(!open);
          }}
          onShellKeyDown={keyboard.onTriggerKeyDown}
        >
          {!multiple ? (
            <div className="oui-value-area">
              <span
                className={`oui-value-text${!singleBreadcrumb ? " is-placeholder" : ""}`}
                title={singleBreadcrumb || undefined}
              >
                {singleBreadcrumb || effectivePlaceholder}
              </span>
            </div>
          ) : multipleValues.length === 0 ? (
            <div className="oui-value-area">
              <span className="oui-value-text is-placeholder">
                {effectivePlaceholder}
              </span>
            </div>
          ) : (
            <div
              className={`oui-tags-flow${tagLayout === "collapse" ? " is-nowrap" : ""}`}
            >
              {displayedMultiIds.map((id) => {
                const node = treeIndex.nodeMap.get(id);
                const text = node ? node.label : id;
                return (
                  <span key={id} className="oui-tag">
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
                          focusPickerItem(triggerRef.current);
                          commitMultiple(
                            multipleValues.filter((item) => item !== id),
                          );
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
                className={`oui-clear-btn${hasValue ? " is-visible" : ""}`}
                aria-label="清空已选项"
                tabIndex={hasValue ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  focusPickerItem(triggerRef.current);
                  handleClear();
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
