import {
  IconChevronDown,
  IconChevronRight,
  IconClear,
  IconClose,
  IconSearch,
  IconTick,
} from "@douyinfe/semi-icons";
import { Modal, Popover } from "@douyinfe/semi-ui";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { focusPickerItem, usePickerKeyboard } from "./usePickerKeyboard";
import { useOmniFormConfig } from "./OmniFormBanners";
import type {
  OmniAvatarTone,
  OmniFieldBaseProps,
  OmniOrgDepartment,
  OmniOrgMember,
  OmniOrgSelectionValue,
} from "./types";

export type OmniOrgSelectionMode = "single-user" | "multi-user" | "dept-and-user";
export type OmniOrgDisplayMode = "popover" | "modal";
export type OmniOrgTagLayout = "wrap" | "collapse";

export interface OmniOrgMemberPickerProps extends OmniFieldBaseProps {
  /** 组织部门树（纯数据 Props 注入，零业务 API 耦合） */
  departments: OmniOrgDepartment[];
  /** 选择模式：单选员工 / 多选员工 / 部门+员工混合，默认 "single-user" */
  selectionMode?: OmniOrgSelectionMode;
  /** 展开形态：贴底双栏浮层 / 居中选人弹窗，默认 "popover" */
  displayMode?: OmniOrgDisplayMode;
  /** 受控选中值 */
  value?: OmniOrgSelectionValue;
  /** 非受控初始选中值 */
  defaultValue?: OmniOrgSelectionValue;
  /** 选中变更回调 */
  onChange?: (value: OmniOrgSelectionValue) => void;
  /** 占位文案 */
  placeholder?: string;
  /** 搜索框占位文案 */
  searchPlaceholder?: string;
  /** 是否允许一键清空，默认 true */
  clearable?: boolean;
  /** 多选/混合模式下的标签布局，默认 "wrap" */
  tagLayout?: OmniOrgTagLayout;
  /** tagLayout="collapse" 时最多外露标签数 */
  maxTagCount?: number;
  /** displayMode="modal" 时的弹窗标题 */
  modalTitle?: ReactNode;
  /** 初始激活展示的部门 ID */
  defaultActiveDepartmentId?: string;
  /** 初始展开的部门 ID 列表（默认展开全部非叶部门） */
  defaultExpandedDepartmentIds?: string[];
  /** dept-and-user 模式下自定义某部门是否允许勾选（默认全部允许） */
  isDepartmentSelectable?: (department: OmniOrgDepartment, depth: number) => boolean;
  /** 单选态当已选成员不在当前组织树时的兜底展示名称 */
  fallbackSelectedLabel?: string;
}

interface IndexedMember extends OmniOrgMember {
  deptId: string;
  deptName: string;
}

interface OrgIndex {
  deptMap: Map<string, OmniOrgDepartment>;
  parentMap: Map<string, string | null>;
  memberMap: Map<string, IndexedMember>;
  allMembers: IndexedMember[];
  allBranchDeptIds: string[];
  firstDeptWithMembers: string | null;
}

const EMPTY_VALUE: OmniOrgSelectionValue = { departmentIds: [], memberIds: [] };

function normalizeValue(val?: OmniOrgSelectionValue): OmniOrgSelectionValue {
  if (!val) return EMPTY_VALUE;
  return {
    departmentIds: Array.from(new Set(val.departmentIds)),
    memberIds: Array.from(new Set(val.memberIds)),
  };
}

function getAvatarClassName(tone?: OmniAvatarTone): string {
  if (!tone || tone === "brand") return "oui-avatar";
  return `oui-avatar tone-${tone}`;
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

function buildOrgIndex(departments: OmniOrgDepartment[]): OrgIndex {
  const deptMap = new Map<string, OmniOrgDepartment>();
  const parentMap = new Map<string, string | null>();
  const memberMap = new Map<string, IndexedMember>();
  const allMembers: IndexedMember[] = [];
  const allBranchDeptIds: string[] = [];
  let firstDeptWithMembers: string | null = null;

  const walk = (nodes: OmniOrgDepartment[], parentId: string | null) => {
    for (const dept of nodes) {
      deptMap.set(dept.id, dept);
      parentMap.set(dept.id, parentId);
      if (dept.children && dept.children.length > 0) {
        allBranchDeptIds.push(dept.id);
      }
      const members = dept.members ?? [];
      if (members.length > 0 && firstDeptWithMembers === null) {
        firstDeptWithMembers = dept.id;
      }
      for (const m of members) {
        const indexed: IndexedMember = {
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
        walk(dept.children, dept.id);
      }
    }
  };

  walk(departments, null);
  return {
    deptMap,
    parentMap,
    memberMap,
    allMembers,
    allBranchDeptIds,
    firstDeptWithMembers,
  };
}

function collectDeptMembers(
  dept: OmniOrgDepartment | undefined,
  memberMap: Map<string, IndexedMember>,
): IndexedMember[] {
  if (!dept) return [];
  const seen = new Set<string>();
  const result: IndexedMember[] = [];
  const walk = (node: OmniOrgDepartment) => {
    for (const m of node.members ?? []) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        const indexed = memberMap.get(m.id) ?? {
          ...m,
          deptId: node.id,
          deptName: node.name,
        };
        result.push(indexed);
      }
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(dept);
  return result;
}

function getDeptBreadcrumbs(
  deptId: string,
  deptMap: Map<string, OmniOrgDepartment>,
  parentMap: Map<string, string | null>,
): OmniOrgDepartment[] {
  const path: OmniOrgDepartment[] = [];
  let cur: string | null | undefined = deptId;
  const visited = new Set<string>();
  while (cur && deptMap.has(cur) && !visited.has(cur)) {
    visited.add(cur);
    const dept = deptMap.get(cur);
    if (dept) path.unshift(dept);
    cur = parentMap.get(cur) ?? null;
  }
  return path;
}

export function OmniOrgMemberPicker({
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
  departments,
  selectionMode = "single-user",
  displayMode = "popover",
  value,
  defaultValue,
  onChange,
  placeholder,
  searchPlaceholder = "跨部门搜索姓名、部门、职位或工号…",
  clearable = true,
  tagLayout = "wrap",
  maxTagCount,
  modalTitle,
  defaultActiveDepartmentId,
  defaultExpandedDepartmentIds,
  isDepartmentSelectable,
  fallbackSelectedLabel,
}: OmniOrgMemberPickerProps) {
  const formConfig = useOmniFormConfig();
  const size = propSize ?? formConfig.size ?? "md";
  const slotVariant = propSlotVariant ?? formConfig.slotVariant ?? "clean";
  const labelAlign = propLabelAlign ?? formConfig.labelAlign ?? "auto";
  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = useState<OmniOrgSelectionValue>(() =>
    normalizeValue(defaultValue),
  );
  const currentValue = useMemo(
    () => (isControlled ? normalizeValue(value) : innerValue),
    [isControlled, value, innerValue],
  );

  const orgIndex = useMemo(() => buildOrgIndex(departments), [departments]);

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [activeDeptId, setActiveDeptId] = useState<string>("");
  const [expandedDeptIds, setExpandedDeptIds] = useState<Set<string>>(() => new Set());
  const [draftDeptIds, setDraftDeptIds] = useState<string[]>([]);
  const [draftMemberIds, setDraftMemberIds] = useState<string[]>([]);
  const [triggerWidth, setTriggerWidth] = useState<number>(0);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const departmentsRef = useRef<HTMLDivElement | null>(null);
  const membersRef = useRef<HTMLDivElement | null>(null);

  const isMulti = selectionMode !== "single-user";
  const isInteractive = !disabled && !readOnly;

  const resolvedPlaceholder =
    placeholder ??
    (selectionMode === "single-user"
      ? "选择员工"
      : selectionMode === "multi-user"
        ? "选择员工（可多选）"
        : "选择部门或员工");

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

  const commitValue = useCallback(
    (next: OmniOrgSelectionValue) => {
      const normalized = normalizeValue(next);
      if (!isControlled) {
        setInnerValue(normalized);
      }
      onChange?.(normalized);
    },
    [isControlled, onChange],
  );

  const resolveInitialDeptId = useCallback((): string => {
    if (defaultActiveDepartmentId && orgIndex.deptMap.has(defaultActiveDepartmentId)) {
      return defaultActiveDepartmentId;
    }
    const firstMemberId = currentValue.memberIds[0];
    if (firstMemberId) {
      const m = orgIndex.memberMap.get(firstMemberId);
      if (m && orgIndex.deptMap.has(m.deptId)) return m.deptId;
    }
    const firstDeptId = currentValue.departmentIds[0];
    if (firstDeptId && orgIndex.deptMap.has(firstDeptId)) {
      return firstDeptId;
    }
    return orgIndex.firstDeptWithMembers ?? departments[0]?.id ?? "";
  }, [currentValue.departmentIds, currentValue.memberIds, defaultActiveDepartmentId, departments, orgIndex]);

  const openPicker = useCallback(() => {
    if (!isInteractive) return;
    measureTriggerWidth();
    const initialDept = resolveInitialDeptId();
    const initialExpanded = new Set<string>(
      defaultExpandedDepartmentIds ?? orgIndex.allBranchDeptIds,
    );
    for (const crumb of getDeptBreadcrumbs(initialDept, orgIndex.deptMap, orgIndex.parentMap)) {
      initialExpanded.add(crumb.id);
    }
    setActiveDeptId(initialDept);
    setExpandedDeptIds(initialExpanded);
    setDraftDeptIds(
      selectionMode === "dept-and-user" ? [...currentValue.departmentIds] : [],
    );
    setDraftMemberIds([...currentValue.memberIds]);
    setKeyword("");
    setOpen(true);
  }, [
    currentValue.departmentIds,
    currentValue.memberIds,
    defaultExpandedDepartmentIds,
    isInteractive,
    measureTriggerWidth,
    orgIndex.allBranchDeptIds,
    orgIndex.deptMap,
    orgIndex.parentMap,
    resolveInitialDeptId,
    selectionMode,
  ]);

  useEffect(() => {
    if (!open || departments.length === 0) return;
    if (activeDeptId && orgIndex.deptMap.has(activeDeptId)) return;
    const initialDept = resolveInitialDeptId();
    if (!initialDept) return;
    setActiveDeptId(initialDept);
    setExpandedDeptIds((prev) => {
      const next = new Set(prev);
      for (const id of defaultExpandedDepartmentIds ?? orgIndex.allBranchDeptIds) {
        next.add(id);
      }
      for (const crumb of getDeptBreadcrumbs(initialDept, orgIndex.deptMap, orgIndex.parentMap)) {
        next.add(crumb.id);
      }
      return next;
    });
  }, [
    activeDeptId,
    defaultExpandedDepartmentIds,
    departments.length,
    open,
    orgIndex.allBranchDeptIds,
    orgIndex.deptMap,
    orgIndex.parentMap,
    resolveInitialDeptId,
  ]);

  const closePicker = useCallback(() => {
    setOpen(false);
    setKeyword("");
  }, []);

  const keyboard = usePickerKeyboard(triggerRef, open, !isInteractive, openPicker, closePicker);
  const { dismiss } = keyboard;
  const pickerLabel = ariaLabel ?? (typeof label === "string" ? label : "组织与成员选择");

  const handleTriggerClick = useCallback(() => {
    if (!isInteractive) return;
    if (open) {
      closePicker();
    } else {
      openPicker();
    }
  }, [closePicker, isInteractive, open, openPicker]);

  const handleClear = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!isInteractive) return;
      focusPickerItem(triggerRef.current);
      commitValue(EMPTY_VALUE);
      setDraftDeptIds([]);
      setDraftMemberIds([]);
    },
    [commitValue, isInteractive],
  );

  const handleRemoveChip = useCallback(
    (e: MouseEvent<HTMLButtonElement>, kind: "dept" | "user", id: string) => {
      e.stopPropagation();
      if (!isInteractive) return;
      focusPickerItem(triggerRef.current);
      if (kind === "dept") {
        commitValue({
          departmentIds: currentValue.departmentIds.filter((d) => d !== id),
          memberIds: currentValue.memberIds,
        });
      } else {
        commitValue({
          departmentIds: currentValue.departmentIds,
          memberIds: currentValue.memberIds.filter((m) => m !== id),
        });
      }
    },
    [commitValue, currentValue.departmentIds, currentValue.memberIds, isInteractive],
  );

  const draftDeptSet = useMemo(() => new Set(draftDeptIds), [draftDeptIds]);
  const draftMemberSet = useMemo(() => new Set(draftMemberIds), [draftMemberIds]);

  const deptCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const [id, dept] of orgIndex.deptMap.entries()) {
      map.set(id, collectDeptMembers(dept, orgIndex.memberMap).length);
    }
    return map;
  }, [orgIndex]);

  const trimmedKeyword = keyword.trim();
  const activeDept = orgIndex.deptMap.get(activeDeptId);
  const breadcrumbs = useMemo(
    () => getDeptBreadcrumbs(activeDeptId, orgIndex.deptMap, orgIndex.parentMap),
    [activeDeptId, orgIndex.deptMap, orgIndex.parentMap],
  );

  const visibleMembers = useMemo(() => {
    if (trimmedKeyword) {
      const lowerKw = trimmedKeyword.toLowerCase();
      return orgIndex.allMembers.filter(
        (m) =>
          m.name.toLowerCase().includes(lowerKw) ||
          (m.role ?? "").toLowerCase().includes(lowerKw) ||
          m.deptName.toLowerCase().includes(lowerKw) ||
          (m.code ?? "").toLowerCase().includes(lowerKw),
      );
    }
    return collectDeptMembers(activeDept, orgIndex.memberMap);
  }, [activeDept, orgIndex.allMembers, orgIndex.memberMap, trimmedKeyword]);

  const allVisibleChecked =
    visibleMembers.length > 0 && visibleMembers.every((m) => draftMemberSet.has(m.id));

  const toggleExpandDept = useCallback((e: MouseEvent, deptId: string) => {
    e.stopPropagation();
    setExpandedDeptIds((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) next.delete(deptId);
      else next.add(deptId);
      return next;
    });
  }, []);

  const toggleDraftDept = useCallback((deptId: string) => {
    setDraftDeptIds((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId],
    );
  }, []);

  const handleSelectMember = useCallback(
    (member: IndexedMember) => {
      if (selectionMode === "single-user") {
        commitValue({ departmentIds: [], memberIds: [member.id] });
        dismiss();
        return;
      }
      setDraftMemberIds((prev) =>
        prev.includes(member.id) ? prev.filter((id) => id !== member.id) : [...prev, member.id],
      );
    },
    [dismiss, commitValue, selectionMode],
  );

  const handleToggleAllVisibleMembers = useCallback(() => {
    if (visibleMembers.length === 0) return;
    const visibleIds = visibleMembers.map((m) => m.id);
    if (allVisibleChecked) {
      const removeSet = new Set(visibleIds);
      setDraftMemberIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setDraftMemberIds((prev) => {
        const next = new Set(prev);
        for (const id of visibleIds) next.add(id);
        return Array.from(next);
      });
    }
  }, [allVisibleChecked, visibleMembers]);

  const handleConfirm = useCallback(() => {
    commitValue({
      departmentIds: selectionMode === "dept-and-user" ? draftDeptIds : [],
      memberIds: draftMemberIds,
    });
    dismiss();
  }, [dismiss, commitValue, draftDeptIds, draftMemberIds, selectionMode]);

  const renderDeptNodes = (nodes: OmniOrgDepartment[], depth: number): ReactNode[] => {
    const rows: ReactNode[] = [];
    for (const dept of nodes) {
      const hasChildren = Boolean(dept.children && dept.children.length > 0);
      const isExpanded = expandedDeptIds.has(dept.id);
      const isActive = !trimmedKeyword && activeDeptId === dept.id;
      const isChecked = draftDeptSet.has(dept.id);
      const canSelectDept =
        selectionMode === "dept-and-user" &&
        (isDepartmentSelectable ? isDepartmentSelectable(dept, depth) : true);
      const memberCount = deptCountMap.get(dept.id) ?? 0;

      rows.push(
        <div
          key={dept.id}
          role="treeitem"
          tabIndex={-1}
          aria-label={dept.name}
          aria-level={depth + 1}
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-selected={isActive}
          aria-checked={canSelectDept ? isChecked : undefined}
          aria-controls={keyboard.listId}
          onFocus={() => {
            if (!trimmedKeyword) setActiveDeptId(dept.id);
          }}
          onKeyDown={(event) => {
            if (event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              if (canSelectDept) toggleDraftDept(dept.id);
            } else if (event.key === "Enter" ||
              (event.key === "ArrowRight" && (!hasChildren || isExpanded))) {
              event.preventDefault();
              event.stopPropagation();
              if (!isActive) event.currentTarget.click();
              else focusPickerItem(membersRef.current?.querySelector<HTMLElement>('[tabindex="0"]'));
            }
          }}
          className={`oui-tree-row${isActive ? " is-selected" : ""}`}
          style={{ paddingLeft: 8 + depth * 15 }}
          onClick={() => {
            setKeyword("");
            setActiveDeptId(dept.id);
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
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              if (hasChildren) toggleExpandDept(e, dept.id);
            }}
          >
            <IconChevronRight style={{ fontSize: 11 }} />
          </span>
          {canSelectDept && (
            <span
              role="checkbox"
              aria-checked={isChecked}
              aria-label={`选择部门 ${dept.name}`}
              className={`oui-checkbox${isChecked ? " is-checked" : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                toggleDraftDept(dept.id);
              }}
            >
              {isChecked && <IconTick style={{ fontSize: 10 }} />}
            </span>
          )}
          <span className="oui-opt-title" style={{ flex: 1 }}>
            {highlightMatch(dept.name, trimmedKeyword)}
          </span>
          <span className="oui-badge is-grey">{memberCount}人</span>
        </div>,
      );

      if (hasChildren && isExpanded && dept.children) {
        rows.push(...renderDeptNodes(dept.children, depth + 1));
      }
    }
    return rows;
  };

  // Trigger content rendering
  const selectedChips = useMemo(() => {
    const chips: Array<{ kind: "dept" | "user"; id: string; label: string }> = [];
    if (selectionMode === "dept-and-user") {
      for (const deptId of currentValue.departmentIds) {
        const d = orgIndex.deptMap.get(deptId);
        if (d) chips.push({ kind: "dept", id: deptId, label: d.name });
      }
    }
    for (const memberId of currentValue.memberIds) {
      const m = orgIndex.memberMap.get(memberId);
      if (m) {
        chips.push({ kind: "user", id: memberId, label: m.name });
      } else if (fallbackSelectedLabel) {
        chips.push({ kind: "user", id: memberId, label: fallbackSelectedLabel });
      }
    }
    return chips;
  }, [currentValue.departmentIds, currentValue.memberIds, fallbackSelectedLabel, orgIndex.deptMap, orgIndex.memberMap, selectionMode]);

  const singleSelectedMember = useMemo(() => {
    if (isMulti) return undefined;
    const uid = currentValue.memberIds[0];
    return uid ? orgIndex.memberMap.get(uid) : undefined;
  }, [currentValue.memberIds, isMulti, orgIndex.memberMap]);

  const hasValue = isMulti
    ? selectedChips.length > 0
    : Boolean(singleSelectedMember || (currentValue.memberIds.length > 0 && fallbackSelectedLabel));

  const visibleChips =
    tagLayout === "collapse" && maxTagCount !== undefined && selectedChips.length > maxTagCount
      ? selectedChips.slice(0, maxTagCount)
      : selectedChips;
  const hiddenChipCount = selectedChips.length - visibleChips.length;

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
        isMulti && tagLayout === "wrap" ? "is-multiline" : "",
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

      {!isMulti ? (
        <div className="oui-value-area">
          {singleSelectedMember ? (
            <>
              <span
                className={getAvatarClassName(singleSelectedMember.avatarTone)}
                aria-hidden="true"
              >
                {singleSelectedMember.name.slice(0, 1)}
              </span>
              <span className="oui-value-text">
                {singleSelectedMember.name}
                <span className="oui-value-sub">· {singleSelectedMember.deptName}</span>
              </span>
            </>
          ) : currentValue.memberIds.length > 0 && fallbackSelectedLabel ? (
            <span className="oui-value-text">{fallbackSelectedLabel}</span>
          ) : (
            <span className="oui-value-text is-placeholder">{resolvedPlaceholder}</span>
          )}
        </div>
      ) : selectedChips.length === 0 ? (
        <div className="oui-value-area">
          <span className="oui-value-text is-placeholder">{resolvedPlaceholder}</span>
        </div>
      ) : (
        <div className={`oui-tags-flow${tagLayout === "collapse" ? " is-nowrap" : ""}`}>
          {visibleChips.map((chip) => (
            <span
              key={`${chip.kind}-${chip.id}`}
              className={`oui-tag ${chip.kind === "dept" ? "tone-dept" : "tone-user"}`}
            >
              <span>
                {chip.kind === "dept" ? "部·" : ""}
                {chip.label}
              </span>
              {isInteractive && (
                <button
                  type="button"
                  className="oui-tag-x"
                  aria-label={`移除${chip.label}`}
                  onClick={(e) => handleRemoveChip(e, chip.kind, chip.id)}
                >
                  <IconClose style={{ fontSize: 10 }} />
                </button>
              )}
            </span>
          ))}
          {hiddenChipCount > 0 && (
            <span className="oui-tag tone-count">+{hiddenChipCount}</span>
          )}
        </div>
      )}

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

  const panelBody = (
    <>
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
            onChange={(e) => setKeyword(e.target.value)}
          />
          {keyword && (
            <button
              type="button"
              className="oui-tag-x"
              aria-label="清空搜索"
              onClick={() => {
                setKeyword("");
                keyboard.focusSearch();
              }}
            >
              <IconClose style={{ fontSize: 10 }} />
            </button>
          )}
        </div>
      </div>

      <div className="oui-org-breadcrumb">
        {trimmedKeyword ? (
          <span>
            跨部门全局检索：「<strong>{trimmedKeyword}</strong>」
          </span>
        ) : breadcrumbs.length > 0 ? (
          breadcrumbs.map((crumb, idx) => (
            <span
              key={crumb.id}
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {idx > 0 && (
                <IconChevronRight
                  style={{ fontSize: 10, color: "#cbd5e1", flexShrink: 0 }}
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                className={`oui-org-crumb-btn${idx === breadcrumbs.length - 1 ? " is-current" : ""}`}
                onClick={() => setActiveDeptId(crumb.id)}
              >
                {crumb.name}
              </button>
            </span>
          ))
        ) : (
          <span>组织架构</span>
        )}
      </div>

      <div className="oui-org-split">
        <div ref={departmentsRef} className="oui-org-left" role="tree" aria-label="组织部门">
          {departments.length > 0 ? (
            renderDeptNodes(departments, 0)
          ) : (
            <div className="oui-empty">暂无部门数据</div>
          )}
        </div>

        <div className="oui-org-right">
          <div className="oui-org-right-head">
            <span>
              {trimmedKeyword
                ? `搜索命中 ${visibleMembers.length} 名成员`
                : `${activeDept?.name ?? "组织"} · 共 ${visibleMembers.length} 人`}
            </span>
            {isMulti && visibleMembers.length > 0 && (
              <button
                type="button"
                className="oui-link-btn"
                onClick={handleToggleAllVisibleMembers}
              >
                {allVisibleChecked ? "取消全选" : "全选当前成员"}
              </button>
            )}
          </div>

          <div
            id={keyboard.listId}
            ref={membersRef}
            className="oui-org-member-list"
            aria-multiselectable={isMulti || undefined}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft") return;
              event.preventDefault();
              event.stopPropagation();
              const tree = departmentsRef.current!;
              focusPickerItem(tree.querySelector<HTMLElement>('[aria-selected="true"]') ??
                tree.querySelector<HTMLElement>('[tabindex="0"]'));
            }}
            role="listbox"
            aria-label={`${pickerLabel}成员列表`}
          >
            {visibleMembers.length === 0 ? (
              <div className="oui-empty">未找到匹配成员</div>
            ) : (
              visibleMembers.map((member) => {
                const isSelected = isMulti
                  ? draftMemberSet.has(member.id)
                  : currentValue.memberIds.includes(member.id);
                return (
                  <div
                    key={member.id}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    className={`oui-member-row${isSelected ? " is-selected" : ""}`}
                    onClick={() => handleSelectMember(member)}
                  >
                    {isMulti && (
                      <span
                        className={`oui-checkbox${isSelected ? " is-checked" : ""}`}
                        aria-hidden="true"
                      >
                        {isSelected && <IconTick style={{ fontSize: 10 }} />}
                      </span>
                    )}
                    <span
                      className={getAvatarClassName(member.avatarTone)}
                      aria-hidden="true"
                    >
                      {member.name.slice(0, 1)}
                    </span>
                    <div className="oui-member-info">
                      <span className="oui-member-name">
                        {highlightMatch(member.name, trimmedKeyword)}
                      </span>
                      {member.role && (
                        <span className="oui-member-role">
                          {highlightMatch(member.role, trimmedKeyword)}
                        </span>
                      )}
                    </div>
                    <span className="oui-badge is-grey">
                      {highlightMatch(member.deptName, trimmedKeyword)}
                    </span>
                    {!isMulti && isSelected && (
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
        </div>
      </div>

      {isMulti && (
        <div className="oui-org-footer">
          {(draftDeptIds.length > 0 || draftMemberIds.length > 0) && (
            <div className="oui-org-selected-strip">
              {selectionMode === "dept-and-user" &&
                draftDeptIds.map((deptId) => {
                  const dept = orgIndex.deptMap.get(deptId);
                  if (!dept) return null;
                  return (
                    <span key={`draft-dept-${deptId}`} className="oui-tag tone-dept">
                      <span>部·{dept.name}</span>
                      <button
                        type="button"
                        className="oui-tag-x"
                        aria-label={`移除${dept.name}`}
                        onClick={() =>
                          setDraftDeptIds((prev) => prev.filter((id) => id !== deptId))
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
                  <span key={`draft-user-${memberId}`} className="oui-tag tone-user">
                    <span>{member.name}</span>
                    <button
                      type="button"
                      className="oui-tag-x"
                      aria-label={`移除${member.name}`}
                      onClick={() =>
                        setDraftMemberIds((prev) => prev.filter((id) => id !== memberId))
                      }
                    >
                      <IconClose style={{ fontSize: 10 }} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <div className="oui-org-actions">
            <span style={{ fontSize: 11.5, color: "var(--oui-muted)" }}>
              已选 <strong>{draftDeptIds.length}</strong> 个部门、
              <strong>{draftMemberIds.length}</strong> 名员工
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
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
              <button type="button" className="oui-btn oui-btn-soft" onClick={dismiss}>
                取消
              </button>
              <button
                type="button"
                className="oui-btn oui-btn-primary"
                onClick={handleConfirm}
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const popoverPanelWidth = Math.max(triggerWidth, 600);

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
      {displayMode === "popover" ? (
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
              style={{ width: popoverPanelWidth }}
            >
              <div className="oui-panel">{panelBody}</div>
            </div>
          }
        >
          {triggerNode}
        </Popover>
      ) : (
        <>
          {triggerNode}
          <Modal
            centered
            visible={open}
            footer={null}
            header={null}
            closable={false}
            width={680}
            closeOnEsc={false}
            modalContentClass="oui-picker-dialog-shell"
            onCancel={dismiss}
            getPopupContainer={getPopupContainer}
            bodyStyle={{ padding: 0 }}
            style={{ padding: 0 }}
          >
            <div
              {...keyboard.panelProps}
              aria-modal="true"
              aria-label={typeof modalTitle === "string" ? modalTitle : pickerLabel}
              className="oui-portal"
              data-oui-portal="1"
              data-oui-size={size}
            >
              <div className="oui-panel" style={{ border: 0, boxShadow: "none" }}>
                <div
                  className="oui-org-right-head"
                  style={{
                    padding: "10px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--oui-text)",
                  }}
                >
                  <span>
                    {modalTitle ??
                      (typeof label === "string" ? `${label} · 组织与成员选择` : "组织与成员选择")}
                  </span>
                  <button
                    type="button"
                    className="oui-link-btn is-muted"
                    aria-label="关闭弹窗"
                    onClick={dismiss}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                    }}
                  >
                    <IconClose size="small" />
                  </button>
                </div>
                {panelBody}
              </div>
            </div>
          </Modal>
        </>
      )}

      {error ? (
        <div className="oui-error-msg" role="alert">
          {error}
        </div>
      ) : null}
      {!error && help ? <div className="oui-help-msg">{help}</div> : null}
    </div>
  );
}
