import { createContext, useContext, useId, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Select } from "@douyinfe/semi-ui";
import { IconChevronDown, IconClear } from "@douyinfe/semi-icons";
import { renderHighlightedText } from "./OmniFieldShell";
import { useOmniFormConfig } from "./OmniFormBanners";
import { useTailDropdownLayout } from "./useTailDropdownLayout";
import type { OmniFieldBaseProps, OmniSelectOption } from "./types";

type SemiSelectProps = ComponentProps<typeof Select>;

export interface OmniSelectProps<V extends string | number = string>
  extends OmniFieldBaseProps {
  /** 受控当前值 */
  value?: V | null;
  /** 非受控默认值 */
  defaultValue?: V;
  /** 选中值变更回调，同时回传匹配的完整选项 */
  onChange?: (value: V | undefined, option?: OmniSelectOption<V>) => void;
  /** 选项列表（支持 dotColor / badge / sub / group / disabled） */
  options: readonly OmniSelectOption<V>[];
  /** 占位提示，默认 "请选择" */
  placeholder?: string;
  /** 是否允许搜索过滤（传入 onSearch 或 remote 时自动开启） */
  searchable?: boolean;
  /** 是否远程搜索（跳过本地过滤，仅透传 onSearch） */
  remote?: boolean;
  /** 搜索输入回调 */
  onSearch?: (keyword: string) => void;
  /** 是否允许清除，默认 true */
  clearable?: boolean;
  /** 远程加载中状态 */
  loading?: boolean;
  /** 无匹配选项时的空态内容 */
  emptyContent?: ReactNode;
  /** 显式位置优先。默认按后半段右对齐，窄框左对齐。 */
  position?: SemiSelectProps["position"];
  /** 下拉面板附加类名 */
  dropdownClassName?: string;
  /** 下拉面板附加样式 */
  dropdownStyle?: CSSProperties;
  /** 下拉列表最大高度 */
  maxHeight?: number | string;
  /** 下拉宽度是否匹配触发框，默认 true（自动配合 Semi zoom 补丁） */
  dropdownMatchSelectWidth?: boolean;
  /** 下拉展开/收起回调 */
  onDropdownVisibleChange?: (visible: boolean) => void;
  /** 清除按钮回调 */
  onClear?: () => void;
  /** 输入元素 ID */
  id?: string;
}

// Semi 按顶层 key 缓存选项。搜索词通过上下文刷新，保留原生选项、键盘焦点和选中状态。
const SearchKeyword = createContext("");

function Highlight({ text }: { text: string }) {
  return renderHighlightedText(text, useContext(SearchKeyword));
}

type OptionRenderBlock<V extends string | number> =
  | { kind: "option"; option: OmniSelectOption<V> }
  | { kind: "group"; group: string; items: OmniSelectOption<V>[] };

function groupOptionsInOrder<V extends string | number>(
  options: readonly OmniSelectOption<V>[],
): OptionRenderBlock<V>[] {
  const blocks: OptionRenderBlock<V>[] = [];
  const groupIndex = new Map<string, { kind: "group"; group: string; items: OmniSelectOption<V>[] }>();

  for (const option of options) {
    if (!option.group) {
      blocks.push({ kind: "option", option });
      continue;
    }
    const existing = groupIndex.get(option.group);
    if (existing) {
      existing.items.push(option);
    } else {
      const created: { kind: "group"; group: string; items: OmniSelectOption<V>[] } = {
        kind: "group",
        group: option.group,
        items: [option],
      };
      groupIndex.set(option.group, created);
      blocks.push(created);
    }
  }
  return blocks;
}

/**
 * 框内前置标签单选下拉器（基于 Semi 原生 `<Select>`）。
 * 完整继承 Semi 原生键盘导航、无障碍与 `dropdownMatchSelectWidth` 缩放补丁，
 * 支持分组、状态圆点、右侧微标、副说明、本地/远程搜索、清除与报错态。
 */
export function OmniSelect<V extends string | number = string>(
  props: OmniSelectProps<V>,
) {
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
    defaultValue,
    onChange,
    options,
    placeholder = "请选择",
    searchable = false,
    remote = false,
    onSearch,
    clearable = true,
    loading = false,
    emptyContent,
    position,
    dropdownClassName,
    dropdownStyle,
    maxHeight,
    dropdownMatchSelectWidth = true,
    onDropdownVisibleChange,
    onClear,
    id,
  } = props;

  const isControlled = "value" in props;
  const labelId = useId();
  const isDisabled = disabled || readOnly;
  const enableFilter = searchable || remote || Boolean(onSearch);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");

  const autoWidth = dropdownMatchSelectWidth && dropdownStyle?.width == null &&
    dropdownStyle?.minWidth == null && dropdownStyle?.maxWidth == null;
  const layout = useTailDropdownLayout(rootRef, {
    open: dropdownOpen && autoWidth,
    minTailWidth: 180,
    fallbackMinWidth: 0,
  });
  // Semi 仅在打开时缓存触发框宽度。整框与后半段宽度都由同一次测量提供。
  const width = position ? layout.triggerWidth : layout.panelWidth;
  const resolvedDropdownStyle = autoWidth && width
    ? { ...dropdownStyle, width }
    : dropdownStyle;

  const rootClasses = [
    "oui-root",
    "oui-field",
    error ? "is-error" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const mergedDropdownClassName = [
    "oui-portal",
    "oui-select-portal",
    dropdownClassName ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  // Semi 以富文本 label 的引用作为选中键。筛选和恢复列表时必须复用同一批选项节点。
  const optionMap = useMemo(() => {
    const renderOption = (opt: OmniSelectOption<V>) => (
      <Select.Option
        key={JSON.stringify([opt.value, opt.label, opt.sub, opt.badge, opt.dotColor, opt.disabled])}
        value={opt.value}
        disabled={opt.disabled}
      >
        <span className="oui-select-opt-content" title={opt.label}>
          <span className="oui-select-opt-main">
            {opt.dotColor && (
              <span
                className="oui-dot"
                style={{ backgroundColor: opt.dotColor }}
                aria-hidden="true"
              />
            )}
            <span className="oui-opt-title">
              <Highlight text={opt.label} />
            </span>
            {opt.badge && <span className="oui-badge"><Highlight text={opt.badge} /></span>}
          </span>
          {opt.sub && (
            <span className="oui-opt-sub">
              <Highlight text={opt.sub} />
            </span>
          )}
        </span>
      </Select.Option>
    );

    return new Map(options.map(opt => [opt.value, { option: opt, node: renderOption(opt) }] as const));
  }, [options]);

  // Semi 仅隐藏未命中行时会保留旧的悬停索引。让可见列表的 key 变化触发原生焦点重置。
  // 回填仍使用完整 optionMap，远程结果原样展示。
  const needle = enableFilter && !remote ? searchKeyword.trim().toLowerCase() : "";
  const optionNodes = useMemo(() => {
    const visible = needle
      ? options.filter(opt => [opt.label, opt.sub, opt.badge, opt.group].some(
          text => text?.toLowerCase().includes(needle),
        ))
      : options;

    const getNode = (opt: OmniSelectOption<V>) => optionMap.get(opt.value)!.node;
    return groupOptionsInOrder(visible).map(block => {
      if (block.kind === "option") return getNode(block.option);
      const items = block.items.map(getNode);
      // 远程搜索可能只更换同名分组的子项，Semi 也需要重新收集这些选项。
      return (
        <Select.OptGroup
          key={JSON.stringify([block.group, items.map(item => item.key)])}
          label={<Highlight text={block.group} />}
        >
          {items}
        </Select.OptGroup>
      );
    });
  }, [options, optionMap, needle]);

  const controlledProps: { value?: V; defaultValue?: V } = {};
  if (isControlled) {
    controlledProps.value = value === null ? undefined : value;
  } else if (defaultValue !== undefined) {
    controlledProps.defaultValue = defaultValue;
  }

  const field = (
    <div
      ref={rootRef}
      className={rootClasses}
      style={style}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
    >
      <Select<V>
        {...controlledProps}
        id={id}
        motion={false}
        spacing={4}
        className="oui-semi-select"
        dropdownClassName={mergedDropdownClassName}
        dropdownStyle={resolvedDropdownStyle}
        position={position ?? (autoWidth ? layout.position : "bottomLeft")}
        rePosKey={`${position ?? ""}:${layout.rePosKey}`}
        placeholder={placeholder}
        disabled={isDisabled}
        showClear={clearable && !isDisabled}
        clearIcon={<IconClear size="small" />}
        arrowIcon={<IconChevronDown size="small" />}
        filter={enableFilter}
        // 使用 Semi 的外部过滤模式，避免它再次按富文本 label 过滤。
        remote={enableFilter}
        inputProps={{
          onKeyDown: event => {
            if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
              event.stopPropagation();
            }
          },
        }}
        loading={loading}
        emptyContent={emptyContent}
        maxHeight={maxHeight}
        dropdownMatchSelectWidth={false}
        validateStatus={error ? "error" : "default"}
        getPopupContainer={getPopupContainer}
        aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        aria-labelledby={labelId}
        aria-invalid={error ? true : undefined}
        onDropdownVisibleChange={(visible) => {
          if (!visible) setSearchKeyword("");
          setDropdownOpen(visible);
          onDropdownVisibleChange?.(visible);
        }}
        onClear={onClear}
        onSearch={
          enableFilter
            ? (keyword: string) => {
                setSearchKeyword(keyword);
                onSearch?.(keyword);
              }
            : undefined
        }
        prefix={
          <span className="oui-prefix">
            {required && (
              <span className="oui-req" aria-hidden="true">
                *
              </span>
            )}
            <span id={labelId}>{label}</span>
          </span>
        }
        renderSelectedItem={(optionNode: Record<string, unknown>) => {
          const rawVal = optionNode.value as V | undefined;
          const matched = rawVal !== undefined ? optionMap.get(rawVal)?.option : undefined;
          if (!matched) {
            const fallback = optionNode.label;
            return typeof fallback === "string" || typeof fallback === "number"
              ? fallback
              : null;
          }
          return (
            <>
              {matched.dotColor && (
                <span
                  className="oui-dot"
                  style={{ backgroundColor: matched.dotColor }}
                  aria-hidden="true"
                />
              )}
              <span
                style={{
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {matched.label}
              </span>
              {matched.badge && <span className="oui-badge">{matched.badge}</span>}
            </>
          );
        }}
        onChange={(rawNext) => {
          if (rawNext === undefined || rawNext === null || Array.isArray(rawNext)) {
            onChange?.(undefined, undefined);
            return;
          }
          const nextVal = rawNext as V;
          onChange?.(nextVal, optionMap.get(nextVal)?.option);
        }}
      >
        {optionNodes}
      </Select>
      {error ? (
        <div className="oui-error-msg" role="alert">
          {error}
        </div>
      ) : help ? (
        <div className="oui-help-msg">{help}</div>
      ) : null}
    </div>
  );
  return <SearchKeyword value={searchKeyword}>{field}</SearchKeyword>;
}
