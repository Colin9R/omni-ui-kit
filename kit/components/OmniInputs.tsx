import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  DatePicker,
  Input,
  InputNumber,
  Radio,
  RadioGroup,
  Switch,
  TextArea,
} from "@douyinfe/semi-ui";
import type {
  BaseDatePicker,
  BaseValueType,
  DatePickerProps,
  DisabledDateType,
  DisabledTimeType,
  PresetsType,
} from "@douyinfe/semi-ui/lib/es/datePicker";
import type { InputProps } from "@douyinfe/semi-ui/lib/es/input";
import type { InputNumberProps } from "@douyinfe/semi-ui/lib/es/inputNumber";
import type { AutosizeRow, TextAreaProps } from "@douyinfe/semi-ui/lib/es/input/textarea";
import type { SwitchProps } from "@douyinfe/semi-ui/lib/es/switch";
import { IconClear } from "@douyinfe/semi-icons";
import { OmniFieldShell } from "./OmniFieldShell";
import { useOmniFormConfig } from "./OmniFormBanners";
import type { OmniFieldBaseProps } from "./types";

const NEGATIVE_SIGN_RE = /[-\u2212\uFF0D]/;
const NEGATIVE_SIGN_GLOBAL_RE = /[-\u2212\uFF0D]/g;

function isNegativeKeyEvent(e: KeyboardEvent<Element>): boolean {
  return (
    e.key === "-" ||
    e.key === "\u2212" ||
    e.key === "\uFF0D" ||
    e.code === "Minus" ||
    e.code === "NumpadSubtract"
  );
}

/* ============================================================================
 * 1. OmniInput — 框内前置标签单行文本输入（支持后缀单位与内嵌动作按钮）
 * ============================================================================ */

export interface OmniInputProps extends OmniFieldBaseProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, e: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  /** 是否允许一键清除，默认 true */
  clearable?: boolean;
  /** 文本输入类型（如 text / password / email / tel） */
  type?: string;
  /** Semi 密码模式 */
  mode?: InputProps["mode"];
  /** 最大字符数 */
  maxLength?: number;
  /** 右侧轻灰后缀单位 */
  suffixUnit?: ReactNode;
  /** 右侧内嵌按钮或自定义节点 */
  suffix?: ReactNode;
  /** 实时监听输入并禁止录入负号（拦截减号键并在粘贴/变更时自动剥离） */
  disallowNegative?: boolean;
  /** 启用 disallowNegative 时，用户尝试键入或粘贴负号触发的实时提示回调 */
  onNegativeAttempt?: () => void;
  autoFocus?: boolean;
  autoComplete?: string;
  name?: string;
  id?: string;
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
  onEnterPress?: (e: KeyboardEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  onClear?: (e: MouseEvent<HTMLDivElement>) => void;
}

export function OmniInput(props: OmniInputProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    value,
    defaultValue,
    onChange,
    placeholder = "请输入",
    clearable = true,
    type,
    mode,
    maxLength,
    suffixUnit,
    suffix,
    disallowNegative = false,
    onNegativeAttempt,
    autoFocus,
    autoComplete,
    name,
    id,
    onFocus,
    onBlur,
    onEnterPress,
    onKeyDown,
    onClear,
  } = props;

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disallowNegative && isNegativeKeyEvent(e)) {
      e.preventDefault();
      onNegativeAttempt?.();
      return;
    }
    onKeyDown?.(e);
  };

  const handleInputChange = (nextVal: string, e: ChangeEvent<HTMLInputElement>) => {
    if (disallowNegative && NEGATIVE_SIGN_RE.test(nextVal)) {
      const cleaned = nextVal.replace(NEGATIVE_SIGN_GLOBAL_RE, "");
      onNegativeAttempt?.();
      onChange?.(cleaned, e);
      return;
    }
    onChange?.(nextVal, e);
  };

  const isControlled = "value" in props;
  const valueProps: Partial<InputProps> = isControlled
    ? { value: value ?? "" }
    : defaultValue !== undefined
      ? { defaultValue }
      : {};

  return (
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
      suffixUnit={suffixUnit}
      suffix={suffix}
    >
      <div className="oui-shell-control">
        <Input
          {...valueProps}
          id={id}
          name={name}
          type={type}
          mode={mode}
          maxLength={maxLength}
          placeholder={placeholder}
          disabled={disabled}
          readonly={readOnly}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          showClear={clearable && !disabled && !readOnly}
          clearIcon={<IconClear size="small" />}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          aria-invalid={error ? true : undefined}
          onChange={handleInputChange}
          onFocus={onFocus}
          onBlur={onBlur}
          onEnterPress={onEnterPress}
          onKeyDown={handleInputKeyDown}
          onClear={onClear}
        />
      </div>
    </OmniFieldShell>
  );
}

/* ============================================================================
 * 2. OmniInputNumber — 一体化步进数字输入（支持后缀单位）
 * ============================================================================ */

export interface OmniInputNumberProps extends OmniFieldBaseProps {
  value?: number | string | null;
  defaultValue?: number | string;
  onChange?: (value: number | string, e?: ChangeEvent) => void;
  onNumberChange?: (value: number, e?: ChangeEvent) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  /** 隐藏步进按钮，默认 false */
  hideButtons?: boolean;
  /** 悬停/聚焦时内嵌显示步进按钮，默认 false（常驻一体化显示） */
  innerButtons?: boolean;
  /** 是否允许一键清除，默认 false */
  clearable?: boolean;
  formatter?: (value: number | string) => string;
  parser?: (value: string) => string;
  /** 右侧轻灰后缀单位（如「元」「%」「PCS」） */
  suffixUnit?: ReactNode;
  /** 右侧内嵌动作槽位 */
  suffix?: ReactNode;
  /** 实时监听输入并禁止录入负号（拦截减号键并在粘贴/变更时自动剥离并回调提示） */
  disallowNegative?: boolean;
  /** 启用 disallowNegative 时，用户尝试键入或粘贴负号触发的实时提示回调 */
  onNegativeAttempt?: () => void;
  autoFocus?: boolean;
  name?: string;
  id?: string;
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: InputNumberProps["onKeyDown"];
}

export function OmniInputNumber(props: OmniInputNumberProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    value,
    defaultValue,
    onChange,
    onNumberChange,
    placeholder = "请输入数值",
    min,
    max,
    step,
    precision,
    hideButtons = false,
    innerButtons = false,
    clearable = false,
    formatter,
    parser,
    suffixUnit,
    suffix,
    disallowNegative = false,
    onNegativeAttempt,
    autoFocus,
    name,
    id,
    onFocus,
    onBlur,
    onKeyDown,
  } = props;

  const effectiveMin = disallowNegative ? Math.max(0, min ?? 0) : min;

  const handleNumberKeyDown: InputNumberProps["onKeyDown"] = (e) => {
    if (disallowNegative && isNegativeKeyEvent(e)) {
      e.preventDefault();
      onNegativeAttempt?.();
      return;
    }
    onKeyDown?.(e);
  };

  const handleNumberChange: OmniInputNumberProps["onChange"] = (nextVal, e) => {
    if (disallowNegative) {
      if (typeof nextVal === "number" && nextVal < 0) {
        onNegativeAttempt?.();
        onChange?.(Math.abs(nextVal), e);
        return;
      }
      if (typeof nextVal === "string" && NEGATIVE_SIGN_RE.test(nextVal)) {
        onNegativeAttempt?.();
        onChange?.(nextVal.replace(NEGATIVE_SIGN_GLOBAL_RE, ""), e);
        return;
      }
    }
    onChange?.(nextVal, e);
  };

  const handleStrictNumberChange: OmniInputNumberProps["onNumberChange"] = (nextNum, e) => {
    if (disallowNegative && nextNum < 0) {
      onNegativeAttempt?.();
      onNumberChange?.(Math.abs(nextNum), e);
      return;
    }
    onNumberChange?.(nextNum, e);
  };

  const isControlled = "value" in props;
  const valueProps: Partial<InputNumberProps> = isControlled
    ? { value: value === null || value === undefined ? "" : value }
    : defaultValue !== undefined
      ? { defaultValue }
      : {};
  const hasSuffixUnit =
    suffixUnit !== undefined && suffixUnit !== null && suffixUnit !== "";
  const placeUnitBeforeStepper = hasSuffixUnit && !innerButtons && !hideButtons && !readOnly;

  return (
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
      suffixUnit={placeUnitBeforeStepper ? undefined : suffixUnit}
      suffix={suffix}
    >
      <div className="oui-shell-control">
        <InputNumber
          {...valueProps}
          id={id}
          name={name}
          placeholder={placeholder}
          min={effectiveMin}
          max={max}
          step={step}
          precision={precision}
          hideButtons={hideButtons || readOnly}
          innerButtons={innerButtons}
          disabled={disabled}
          readonly={readOnly}
          autoFocus={autoFocus}
          showClear={clearable && !disabled && !readOnly}
          clearIcon={<IconClear size="small" />}
          suffix={
            placeUnitBeforeStepper ? (
              <span className="oui-suffix-unit oui-number-unit">{suffixUnit}</span>
            ) : undefined
          }
          formatter={formatter}
          parser={parser}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          aria-invalid={error ? true : undefined}
          onChange={handleNumberChange}
          onNumberChange={onNumberChange ? handleStrictNumberChange : undefined}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={handleNumberKeyDown}
        />
      </div>
    </OmniFieldShell>
  );
}

/* ============================================================================
 * 3. OmniDatePicker — 单日期 / 日期时间 / 月 / 年选择器
 * ============================================================================ */

export type OmniSingleDateType = "date" | "dateTime" | "month" | "year";

export interface OmniDatePickerProps extends OmniFieldBaseProps {
  value?: BaseValueType | null;
  defaultValue?: BaseValueType;
  onChange?: (date?: Date | string, dateStr?: string) => void;
  /** 日期类型，默认 "date" */
  type?: OmniSingleDateType;
  format?: string;
  placeholder?: string;
  clearable?: boolean;
  disabledDate?: DisabledDateType;
  disabledTime?: DisabledTimeType;
  presets?: PresetsType;
  needConfirm?: boolean;
  inputReadOnly?: boolean;
  position?: DatePickerProps["position"];
  dropdownClassName?: string;
  onOpenChange?: (open: boolean) => void;
}

function useDatePanel(disabled: boolean, onOpenChange?: (open: boolean) => void) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<BaseDatePicker>(null);
  const focusSide = useRef<"rangeStart" | "rangeEnd">("rangeStart");
  const tabbing = useRef(false);
  const panelFocus = useRef<HTMLElement | null>(null);

  function handleOpenChange(next: boolean) {
    const focused = panelFocus.current;
    if (!next && focused && focused.ownerDocument.activeElement === focused) {
      pickerRef.current!.focus(focusSide.current);
    }
    setOpen(next);
    onOpenChange?.(next);
  }

  // React 捕获阶段同时覆盖输入框和本实例的 Portal，先于 Semi Popover 消费 Esc。
  const keyboard = {
    onFocusCapture(event: FocusEvent<HTMLDivElement>) {
      const { currentTarget, target } = event;
      panelFocus.current = currentTarget.contains(target) ? null : target;
      if (!panelFocus.current && target instanceof HTMLInputElement) {
        focusSide.current = target === currentTarget.querySelector("input") ? "rangeStart" : "rangeEnd";
      }
    },
    onBlurCapture({ currentTarget, relatedTarget }: FocusEvent<HTMLDivElement>) {
      panelFocus.current = null;
      if (!open || !tabbing.current) return;
      tabbing.current = false;
      // Tab 切换区间两端或进入当前日历时，保留面板和 Semi 自己的焦点行为。
      if (currentTarget.contains(relatedTarget)) return;
      const popupId = currentTarget.querySelector('[role="combobox"]')?.getAttribute("aria-controls");
      if (popupId && relatedTarget?.closest('[role="dialog"]')?.id === popupId) return;
      pickerRef.current!.close();
      handleOpenChange(false);
    },
    onKeyUpCapture() {
      tabbing.current = false;
    },
    onKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
      const { key, nativeEvent } = event;
      if (disabled || event.defaultPrevented || nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
      tabbing.current = open && key === "Tab";
      const expand = key === "ArrowDown" && event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey;
      if (open ? key !== "Escape" : !expand) return;
      event.preventDefault();
      event.stopPropagation();

      const picker = pickerRef.current!;
      if (open) picker.close();
      else picker.open();
      picker.focus(focusSide.current);
      // Semi 2.105.2 的命令式 open/close 不触发 onOpenChange。
      handleOpenChange(!open);
    },
  };
  const pickerProps = {
    ref: pickerRef,
    onOpenChange: handleOpenChange,
    // Semi 在外部 mousedown 时先通知关闭，此时浏览器还未把焦点交给下一字段。
    onClickOutSide() {
      panelFocus.current = null;
    },
  };
  return { open, pickerProps, keyboard };
}

export function OmniDatePicker(props: OmniDatePickerProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    type = "date",
    format,
    placeholder = "请选择日期",
    clearable = true,
    disabledDate,
    disabledTime,
    presets,
    needConfirm,
    inputReadOnly,
    position = "bottomLeft",
    dropdownClassName,
    onOpenChange,
  } = props;

  const controlRef = useRef<HTMLDivElement | null>(null);
  const isControlled = "value" in props;
  const isDisabled = disabled || readOnly;
  const { open, pickerProps, keyboard } = useDatePanel(isDisabled, onOpenChange);
  const resolvedAriaLabel = ariaLabel ?? (typeof label === "string" ? label : undefined);

  useLayoutEffect(() => {
    if (!resolvedAriaLabel) return;
    const inputEl = controlRef.current?.querySelector<HTMLInputElement>("input");
    if (inputEl) {
      inputEl.setAttribute("aria-label", resolvedAriaLabel);
    }
  }, [resolvedAriaLabel, type]);

  const valueProps: Partial<DatePickerProps> = isControlled
    ? { value: value ?? undefined }
    : defaultValue !== undefined
      ? { defaultValue }
      : {};

  const mergedDropdownClass = ["oui-portal", dropdownClassName ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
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
      open={open}
      className={className}
      style={style}
    >
      <div ref={controlRef} className="oui-shell-control" {...keyboard}>
        <DatePicker
          {...valueProps}
          {...pickerProps}
          type={type}
          format={format}
          placeholder={placeholder}
          disabled={isDisabled}
          inputReadOnly={inputReadOnly ?? readOnly}
          showClear={clearable && !isDisabled}
          clearIcon={<IconClear size="small" />}
          disabledDate={disabledDate}
          disabledTime={disabledTime}
          presets={presets}
          needConfirm={needConfirm}
          position={position}
          dropdownClassName={mergedDropdownClass}
          getPopupContainer={getPopupContainer}
          aria-label={resolvedAriaLabel}
          aria-invalid={error ? true : undefined}
          onChange={(date, dateStr) => {
            const singleDate = Array.isArray(date) ? date[0] : date;
            const singleStr =
              typeof dateStr === "string"
                ? dateStr
                : Array.isArray(dateStr)
                  ? typeof dateStr[0] === "string"
                    ? dateStr[0]
                    : undefined
                  : undefined;
            onChange?.(singleDate, singleStr);
          }}
        />
      </div>
    </OmniFieldShell>
  );
}

/* ============================================================================
 * 4. OmniDateRangePicker — 日期区间 / 日期时间区间 / 月份区间选择器
 * ============================================================================ */

export type OmniDateRangeType = "dateRange" | "dateTimeRange" | "monthRange";

export interface OmniDateRangePickerProps extends OmniFieldBaseProps {
  value?: BaseValueType[] | null;
  defaultValue?: BaseValueType[];
  onChange?: (dates?: Date[] | string[], dateStrs?: string[]) => void;
  /** 区间类型，默认 "dateRange" */
  type?: OmniDateRangeType;
  format?: string;
  placeholder?: [string, string];
  rangeSeparator?: string;
  clearable?: boolean;
  disabledDate?: DisabledDateType;
  disabledTime?: DisabledTimeType;
  presets?: PresetsType;
  needConfirm?: boolean;
  inputReadOnly?: boolean;
  position?: DatePickerProps["position"];
  dropdownClassName?: string;
  onOpenChange?: (open: boolean) => void;
}

export function OmniDateRangePicker(props: OmniDateRangePickerProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    type = "dateRange",
    format,
    placeholder = ["开始日期", "结束日期"],
    rangeSeparator,
    clearable = true,
    disabledDate,
    disabledTime,
    presets,
    needConfirm,
    inputReadOnly,
    position = "bottomLeft",
    dropdownClassName,
    onOpenChange,
  } = props;

  const controlRef = useRef<HTMLDivElement | null>(null);
  const isControlled = "value" in props;
  const isDisabled = disabled || readOnly;
  const { open, pickerProps, keyboard } = useDatePanel(isDisabled, onOpenChange);
  const resolvedAriaLabel = ariaLabel ?? (typeof label === "string" ? label : undefined);

  useLayoutEffect(() => {
    if (!resolvedAriaLabel) return;
    const inputEl = controlRef.current?.querySelector<HTMLInputElement>("input");
    if (inputEl) {
      inputEl.setAttribute("aria-label", resolvedAriaLabel);
    }
  }, [resolvedAriaLabel, type]);

  const valueProps: Partial<DatePickerProps> = isControlled
    ? { value: value ?? undefined }
    : defaultValue !== undefined
      ? { defaultValue }
      : {};

  const mergedDropdownClass = ["oui-portal", dropdownClassName ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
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
      open={open}
      className={className}
      style={style}
    >
      <div ref={controlRef} className="oui-shell-control" {...keyboard}>
        <DatePicker
          {...valueProps}
          {...pickerProps}
          type={type}
          format={format}
          placeholder={placeholder}
          rangeSeparator={rangeSeparator}
          disabled={isDisabled}
          inputReadOnly={inputReadOnly ?? readOnly}
          showClear={clearable && !isDisabled}
          clearIcon={<IconClear size="small" />}
          disabledDate={disabledDate}
          disabledTime={disabledTime}
          presets={presets}
          needConfirm={needConfirm}
          position={position}
          dropdownClassName={mergedDropdownClass}
          getPopupContainer={getPopupContainer}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          aria-invalid={error ? true : undefined}
          onChange={(dates, dateStrs) => {
            const rangeDates = Array.isArray(dates) ? dates : undefined;
            const rangeStrs = Array.isArray(dateStrs)
              ? dateStrs.filter((item): item is string => typeof item === "string")
              : undefined;
            onChange?.(rangeDates, rangeStrs);
          }}
        />
      </div>
    </OmniFieldShell>
  );
}

/* ============================================================================
 * 5. OmniTextArea — 框内浅灰顶栏多行文本域（遵循 10 类控件红线）
 * ============================================================================ */

export interface OmniTextAreaProps extends OmniFieldBaseProps {
  value?: string;
  defaultValue?: string;
  onChange?: TextAreaProps["onChange"];
  placeholder?: string;
  /** 初始显示行数，默认 3 */
  rows?: number;
  /** 自适应高度配置 */
  autosize?: boolean | AutosizeRow;
  /** 最大字数限制（设置后自动在顶栏右上角展示 `len / maxCount`） */
  maxCount?: number;
  /** 即使未设 maxCount 也显示当前字数，默认 false */
  showCounter?: boolean;
  /** 顶栏右侧附加自定义节点 */
  headerExtra?: ReactNode;
  autoFocus?: boolean;
  name?: string;
  id?: string;
  onFocus?: (e: FocusEvent<HTMLTextAreaElement>) => void;
  onBlur?: TextAreaProps["onBlur"];
}

export function OmniTextArea(props: OmniTextAreaProps) {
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
    value,
    defaultValue = "",
    onChange,
    placeholder = "请输入详细内容...",
    rows = 3,
    autosize,
    maxCount,
    showCounter = false,
    headerExtra,
    autoFocus,
    name,
    id,
    onFocus,
    onBlur,
  } = props;

  const isControlled = "value" in props;
  const [innerValue, setInnerValue] = useState<string>(defaultValue);
  const currentValue = isControlled ? (value ?? "") : innerValue;
  const currentLength = currentValue.length;
  const isOverLimit = maxCount !== undefined && currentLength > maxCount;

  const rootClasses = [
    "oui-root",
    "oui-field",
    error ? "is-error" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const shellClasses = [
    "oui-shell",
    "is-textarea-top",
    disabled ? "is-disabled" : "",
    readOnly ? "is-readonly" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const textAreaValueProps: Partial<TextAreaProps> = isControlled
    ? { value: currentValue }
    : { defaultValue };

  return (
    <div
      className={rootClasses}
      style={style}
      data-oui="1"
      data-oui-size={size}
      data-oui-slot={slotVariant}
      data-oui-align={labelAlign}
    >
      <div className={shellClasses}>
        <div className="oui-textarea-header">
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 2,
              fontWeight: 500,
            }}
          >
            {required && (
              <span className="oui-req" aria-hidden="true">
                *
              </span>
            )}
            <span>{label}</span>
          </span>
          {(maxCount !== undefined || showCounter || headerExtra) && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {headerExtra}
              {(maxCount !== undefined || showCounter) && (
                <span
                  className="oui-textarea-count"
                  style={isOverLimit ? { color: "var(--oui-danger)" } : undefined}
                >
                  {maxCount !== undefined
                    ? `${currentLength} / ${maxCount}`
                    : `${currentLength}`}
                </span>
              )}
            </span>
          )}
        </div>
        <TextArea
          {...textAreaValueProps}
          id={id}
          name={name}
          rows={rows}
          autosize={autosize}
          maxLength={maxCount}
          showCounter={false}
          placeholder={placeholder}
          disabled={disabled}
          readonly={readOnly}
          autoFocus={autoFocus}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          aria-invalid={error ? true : undefined}
          onFocus={onFocus}
          onBlur={onBlur}
          onChange={(nextVal, e) => {
            if (!isControlled) {
              setInnerValue(nextVal);
            }
            onChange?.(nextVal, e);
          }}
        />
      </div>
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

/* ============================================================================
 * 6. OmniSegmentedChoice — 2–3 项短单选内嵌单行框（基于 Semi RadioGroup）
 * ============================================================================ */

export interface OmniChoiceOption<V extends string | number = string> {
  value: V;
  label: ReactNode;
  disabled?: boolean;
}

export interface OmniSegmentedChoiceProps<V extends string | number = string>
  extends OmniFieldBaseProps {
  options: readonly OmniChoiceOption<V>[];
  value?: V;
  defaultValue?: V;
  onChange?: (value: V) => void;
  name?: string;
  id?: string;
}

export function OmniSegmentedChoice<V extends string | number = string>(
  props: OmniSegmentedChoiceProps<V>,
) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    options,
    value,
    defaultValue,
    onChange,
    name,
    id,
  } = props;

  const isControlled = "value" in props;
  const isDisabled = disabled || readOnly;

  return (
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
    >
      <div className="oui-inline-choices">
        <RadioGroup
          id={id}
          name={name}
          direction="horizontal"
          disabled={isDisabled}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          {...(isControlled ? { value } : defaultValue !== undefined ? { defaultValue } : {})}
          onChange={(e) => {
            onChange?.(e.target.value as V);
          }}
        >
          {options.map((opt) => (
            <Radio
              key={String(opt.value)}
              value={opt.value}
              disabled={opt.disabled || isDisabled}
            >
              {opt.label}
            </Radio>
          ))}
        </RadioGroup>
      </div>
    </OmniFieldShell>
  );
}

/* ============================================================================
 * 7. OmniSwitchField — 开关内嵌单行框（基于 Semi 原生 Switch，杜绝胶囊内双字折行变形）
 *
 * 根因防护：Semi 原生 Switch 在 default(40×24) / large(54×32) 下的内置文字槽仅宽 20px/26px，
 * 若向 checkedText/uncheckedText 传入双字以上中文（如「启用」「停用」），会竖排折行并被胶囊裁切。
 * 本组件默认采用纯净 Semi 原生 Switch + 右侧外置状态文案（checkedLabel/uncheckedLabel）；
 * 若调用方误传 ≥2 字字符串到 checkedText/uncheckedText，自动安全提升为右侧外置状态文案，
 * 物理杜绝任何胶囊文字变形。
 * ============================================================================ */

function isMultiCharString(node: ReactNode): node is string {
  return typeof node === "string" && Array.from(node.trim()).length > 1;
}

export interface OmniSwitchFieldProps extends OmniFieldBaseProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean, e: ChangeEvent<HTMLInputElement>) => void;
  /** 开启态右侧语义文案（推荐，如「已启用」「已开启」） */
  checkedLabel?: ReactNode;
  /** 关闭态右侧语义文案（推荐，如「已停用」「未开启」） */
  uncheckedLabel?: ReactNode;
  /**
   * Semi Switch 内部开启文字（仅允许 1 个字或单图标且 switchSize !== "small"；
   * 若传入 ≥2 字中文如「启用」，将自动安全转为右侧外置文案避免换行变形）
   */
  checkedText?: ReactNode;
  /**
   * Semi Switch 内部关闭文字（仅允许 1 个字或单图标且 switchSize !== "small"；
   * 若传入 ≥2 字中文如「停用」，将自动安全转为右侧外置文案避免换行变形）
   */
  uncheckedText?: ReactNode;
  loading?: boolean;
  /** Semi Switch 尺寸：sm 档工具栏默认 "small"(26×16)，md/lg 表单与抽屉默认 "default"(40×24) */
  switchSize?: SwitchProps["size"];
  id?: string;
}

export function OmniSwitchField(props: OmniSwitchFieldProps) {
  const formConfig = useOmniFormConfig();
  const {
    label,
    required,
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
    checked,
    defaultChecked = false,
    onChange,
    checkedLabel,
    uncheckedLabel,
    checkedText,
    uncheckedText,
    loading = false,
    switchSize,
    id,
  } = props;

  const resolvedSwitchSize: SwitchProps["size"] =
    switchSize ?? (size === "sm" ? "small" : "default");

  const isControlled = "checked" in props;
  const [innerChecked, setInnerChecked] = useState<boolean>(defaultChecked);
  const currentChecked = isControlled ? Boolean(checked) : innerChecked;
  const isDisabled = disabled || readOnly;

  // 防变形自动守卫：small 尺寸或 ≥2 字字符串严禁塞入 Semi 20px 内置槽，自动安全外置
  const shouldDeflectCheckedText =
    resolvedSwitchSize === "small" || isMultiCharString(checkedText);
  const shouldDeflectUncheckedText =
    resolvedSwitchSize === "small" || isMultiCharString(uncheckedText);

  const safeInnerCheckedText = shouldDeflectCheckedText ? undefined : checkedText;
  const safeInnerUncheckedText = shouldDeflectUncheckedText ? undefined : uncheckedText;

  const resolvedCheckedLabel =
    checkedLabel ?? (shouldDeflectCheckedText ? checkedText : undefined);
  const resolvedUncheckedLabel =
    uncheckedLabel ?? (shouldDeflectUncheckedText ? uncheckedText : undefined);

  const stateLabel = currentChecked ? resolvedCheckedLabel : resolvedUncheckedLabel;

  return (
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
    >
      <div className="oui-inline-choices" style={{ gap: 8 }}>
        <Switch
          id={id}
          size={resolvedSwitchSize}
          disabled={isDisabled}
          loading={loading}
          checked={currentChecked}
          checkedText={safeInnerCheckedText}
          uncheckedText={safeInnerUncheckedText}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          onChange={(nextChecked, e) => {
            if (!isControlled) {
              setInnerChecked(nextChecked);
            }
            onChange?.(nextChecked, e);
          }}
        />
        {stateLabel !== undefined && stateLabel !== null && (
          <span
            className={[
              "oui-switch-status",
              currentChecked ? "is-checked" : "",
              isDisabled ? "is-disabled" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={(e) => {
              if (isDisabled || loading) return;
              const nextChecked = !currentChecked;
              if (!isControlled) {
                setInnerChecked(nextChecked);
              }
              onChange?.(nextChecked, e as unknown as ChangeEvent<HTMLInputElement>);
            }}
          >
            {stateLabel}
          </span>
        )}
      </div>
    </OmniFieldShell>
  );
}
