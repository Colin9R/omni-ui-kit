import { useId, useMemo, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Select } from "@douyinfe/semi-ui";
import { IconChevronDown, IconClear } from "@douyinfe/semi-icons";
import { useOmniFormConfig } from "./OmniFormBanners";
import type { OmniFieldBaseProps, OmniSelectOption } from "./types";

type SemiSelectProps = ComponentProps<typeof Select>;
type SemiOptionProps = ComponentProps<typeof Select.Option>;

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
  /** 弹层展开位置，默认 "bottomLeft" */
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
    position = "bottomLeft",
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

  const optionMap = useMemo(() => {
    const map = new Map<V, OmniSelectOption<V>>();
    for (const opt of options) {
      map.set(opt.value, opt);
    }
    return map;
  }, [options]);

  const groupedBlocks = useMemo(() => groupOptionsInOrder(options), [options]);

  const filterProp: SemiSelectProps["filter"] = useMemo(() => {
    if (!enableFilter) {
      return false;
    }
    if (remote) {
      return true;
    }
    return (inputValue: string, option: SemiOptionProps) => {
      const needle = inputValue.trim().toLowerCase();
      if (!needle) {
        return true;
      }
      const rawVal = option.value as V | undefined;
      const meta = rawVal !== undefined ? optionMap.get(rawVal) : undefined;
      if (meta) {
        if (meta.label.toLowerCase().includes(needle)) return true;
        if (meta.sub && meta.sub.toLowerCase().includes(needle)) return true;
        if (meta.badge && meta.badge.toLowerCase().includes(needle)) return true;
        if (meta.group && meta.group.toLowerCase().includes(needle)) return true;
        return false;
      }
      const fallbackLabel = typeof option.label === "string" ? option.label : String(option.value ?? "");
      return fallbackLabel.toLowerCase().includes(needle);
    };
  }, [enableFilter, optionMap, remote]);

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

  const renderOption = (opt: OmniSelectOption<V>) => (
    <Select.Option
      key={String(opt.value)}
      value={opt.value}
      label={opt.label}
      disabled={opt.disabled}
    >
      {opt.dotColor && (
        <span
          className="oui-dot"
          style={{ backgroundColor: opt.dotColor }}
          aria-hidden="true"
        />
      )}
      <span className="oui-opt-title">{opt.label}</span>
      {opt.sub && <span className="oui-opt-sub">{opt.sub}</span>}
      {opt.badge && <span className="oui-badge">{opt.badge}</span>}
    </Select.Option>
  );

  const controlledProps: { value?: V; defaultValue?: V } = {};
  if (isControlled) {
    controlledProps.value = value === null ? undefined : value;
  } else if (defaultValue !== undefined) {
    controlledProps.defaultValue = defaultValue;
  }

  return (
    <div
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
        className="oui-semi-select"
        dropdownClassName={mergedDropdownClassName}
        dropdownStyle={dropdownStyle}
        position={position}
        placeholder={placeholder}
        disabled={isDisabled}
        showClear={clearable && !isDisabled}
        clearIcon={<IconClear size="small" />}
        arrowIcon={<IconChevronDown size="small" />}
        filter={filterProp}
        remote={remote}
        loading={loading}
        emptyContent={emptyContent}
        maxHeight={maxHeight}
        dropdownMatchSelectWidth={dropdownMatchSelectWidth}
        validateStatus={error ? "error" : "default"}
        getPopupContainer={getPopupContainer}
        aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        aria-labelledby={labelId}
        aria-invalid={error ? true : undefined}
        onDropdownVisibleChange={onDropdownVisibleChange}
        onClear={onClear}
        onSearch={
          onSearch
            ? (keyword: string) => {
                onSearch(keyword);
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
          const matched = rawVal !== undefined ? optionMap.get(rawVal) : undefined;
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
          onChange?.(nextVal, optionMap.get(nextVal));
        }}
      >
        {groupedBlocks.map((block) =>
          block.kind === "group" ? (
            <Select.OptGroup key={`group:${block.group}`} label={block.group}>
              {block.items.map(renderOption)}
            </Select.OptGroup>
          ) : (
            renderOption(block.option)
          ),
        )}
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
}
