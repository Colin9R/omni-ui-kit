import {
  IconClear,
  IconClose,
  IconFilter,
  IconMinus,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSetting,
  IconTick,
  IconTriangleDown,
  IconTriangleUp,
} from "@douyinfe/semi-icons";
import { Popover, Select } from "@douyinfe/semi-ui";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import type {
  OmniColumnPref,
  OmniDataTableProps,
  OmniTableColumn,
  OmniTableFilterCondition,
  OmniTableFilterOperator,
  OmniTableSort,
} from "./OmniDataTable.types";
import {
  OmniColumnSettingsDrawer,
  OmniHeaderFilterPopover,
  OmniRowActions,
  OmniSegmentTabs,
  OmniTablePagination,
} from "./OmniTableHelpers";
import type { OmniOrgDepartment } from "./types";

type SemiPopoverStyle = ComponentProps<typeof Popover>["style"];

const CLEAN_POPOVER_STYLE: SemiPopoverStyle = {
  padding: 0,
  borderRadius: 8,
  background: "transparent",
  boxShadow: "none",
  border: "none",
};

const CHECKBOX_COL_WIDTH = 40;
const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_PAGE_SIZE_OPTIONS: readonly number[] = [10, 20, 50, 100];

const OPERATOR_LABELS: Record<OmniTableFilterOperator, string> = {
  contains: "包含",
  eq: "=",
  in: "属于",
  gte: "≥",
  lte: "≤",
};

let cachedMeasureCtx: CanvasRenderingContext2D | null | undefined;

function estimateTextWidthPx(
  text: string,
  fontSizePx: number,
  isMono = false,
): number {
  if (!text) return 0;
  if (typeof document !== "undefined" && cachedMeasureCtx === undefined) {
    try {
      const canvas = document.createElement("canvas");
      cachedMeasureCtx = canvas.getContext("2d");
    } catch {
      cachedMeasureCtx = null;
    }
  }
  if (cachedMeasureCtx && typeof cachedMeasureCtx.measureText === "function") {
    cachedMeasureCtx.font = isMono
      ? `400 ${fontSizePx}px ui-monospace, SFMono-Regular, Menlo, monospace`
      : `500 ${fontSizePx}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
    const measured = cachedMeasureCtx.measureText(text)?.width;
    if (typeof measured === "number" && Number.isFinite(measured) && measured > 0) {
      return measured;
    }
  }
  let units = 0;
  for (const ch of text) {
    units += ch.charCodeAt(0) > 255 ? 1.05 : isMono ? 0.65 : 0.6;
  }
  return units * fontSizePx;
}

function getColumnRawValue<Row extends object>(
  col: OmniTableColumn<Row>,
  row: Row,
): unknown {
  if (col.getValue) return col.getValue(row);
  if (col.dataIndex) return row[col.dataIndex];
  return (row as Record<string, unknown>)[col.id];
}

function formatMeasureText<Row extends object>(
  col: OmniTableColumn<Row>,
  row: Row,
): string {
  if (col.measureText) return col.measureText(row);
  const raw = getColumnRawValue(col, row);
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "number") return raw.toLocaleString("zh-CN");
  if (typeof raw === "boolean") return raw ? "是" : "否";
  return String(raw);
}

function buildDefaultColumnPrefs<Row extends object>(
  columns: readonly OmniTableColumn<Row>[],
): OmniColumnPref[] {
  return columns.map((col) => ({
    id: col.id,
    visible: col.defaultVisible ?? true,
    locked: col.locked ?? false,
    frozen: col.fixed === "left" ? "left" : null,
    customWidth: null,
  }));
}

function reconcileColumnPrefs<Row extends object>(
  columns: readonly OmniTableColumn<Row>[],
  existing: readonly OmniColumnPref[],
): OmniColumnPref[] {
  const colIds = new Set(columns.map((c) => c.id));
  const kept: OmniColumnPref[] = [];
  const seen = new Set<string>();

  for (const pref of existing) {
    if (colIds.has(pref.id) && !seen.has(pref.id)) {
      seen.add(pref.id);
      kept.push(pref);
    }
  }
  for (const col of columns) {
    if (!seen.has(col.id)) {
      kept.push({
        id: col.id,
        visible: col.defaultVisible ?? true,
        locked: col.locked ?? false,
        frozen: col.fixed === "left" ? "left" : null,
        customWidth: null,
      });
    }
  }
  return kept;
}

function resolveOrgAcceptableSet(
  values: readonly string[],
  departments: readonly OmniOrgDepartment[] | undefined,
): Set<string> {
  const accepted = new Set<string>(values);
  if (!departments || departments.length === 0) return accepted;

  const targetSet = new Set(values);
  const collectAllFromDept = (dept: OmniOrgDepartment) => {
    accepted.add(dept.id);
    accepted.add(dept.name);
    for (const m of dept.members ?? []) {
      accepted.add(m.id);
      accepted.add(m.name);
    }
    for (const child of dept.children ?? []) {
      collectAllFromDept(child);
    }
  };

  const walk = (nodes: readonly OmniOrgDepartment[]) => {
    for (const dept of nodes) {
      if (targetSet.has(dept.id) || targetSet.has(dept.name)) {
        collectAllFromDept(dept);
      }
      for (const m of dept.members ?? []) {
        if (targetSet.has(m.id) || targetSet.has(m.name)) {
          accepted.add(m.id);
          accepted.add(m.name);
        }
      }
      if (dept.children && dept.children.length > 0) {
        walk(dept.children);
      }
    }
  };
  walk(departments);
  return accepted;
}

function matchFilterCondition<Row extends object>(
  row: Row,
  cond: OmniTableFilterCondition,
  col: OmniTableColumn<Row> | undefined,
): boolean {
  const raw = col
    ? getColumnRawValue(col, row)
    : (row as Record<string, unknown>)[cond.columnId];

  if (
    col?.filter?.type === "org-member" &&
    cond.operator === "in" &&
    Array.isArray(cond.value)
  ) {
    const accepted = resolveOrgAcceptableSet(cond.value, col.filter.departments);
    return accepted.has(String(raw ?? ""));
  }

  switch (cond.operator) {
    case "contains":
      return String(raw ?? "")
        .toLowerCase()
        .includes(String(cond.value).toLowerCase());
    case "eq":
      return String(raw ?? "") === String(cond.value);
    case "in":
      return Array.isArray(cond.value) && cond.value.includes(String(raw ?? ""));
    case "gte":
      return Number(raw) >= Number(cond.value);
    case "lte":
      return Number(raw) <= Number(cond.value);
    default:
      return true;
  }
}

function resolveAutoColWidth<Row extends object>(
  col: OmniTableColumn<Row>,
  pref: OmniColumnPref,
  pageRows: readonly Row[],
): number {
  if (pref.customWidth !== null) return pref.customWidth;

  const minW = col.minWidth ?? 80;
  const maxW = Math.max(col.maxWidth ?? 320, col.width ?? 0, minW);

  const headTextW = estimateTextWidthPx(col.title, 12);
  const headExtra =
    22 + (col.sortable ? 18 : 0) + (col.filter ? 24 : 0) + 6;
  let needed = Math.ceil(headTextW + headExtra);

  if (pageRows.length === 0 && col.width !== undefined) {
    needed = Math.max(needed, col.width);
  }

  for (const row of pageRows) {
    const text = formatMeasureText(col, row);
    const extra = col.isTagCell ? 44 : 26;
    const fontSize = col.isTagCell ? 11.5 : 12.5;
    needed = Math.max(needed, Math.ceil(estimateTextWidthPx(text, fontSize) + extra));
  }

  return Math.max(minW, Math.min(maxW, needed));
}

interface AdvDraftRow {
  uid: number;
  columnId: string;
  operator: OmniTableFilterOperator;
  value: string;
}

export function OmniDataTable<Row extends object>({
  listKey,
  columns,
  dataSource,
  rowKey,
  density = "normal",
  segmentTabs,
  activeSegmentKey,
  onSegmentChange,
  segmentExtra,
  searchable = true,
  searchPlaceholder = "搜索关键词...",
  searchValue,
  onSearchChange,
  specificFilters,
  advancedFilterEnabled = false,
  actions,
  onRefresh,
  refreshLoading = false,
  enableColumnSettings = true,
  columnPrefs,
  onColumnPrefsChange,
  rowActions,
  visibleRowActionCount = 1,
  selectable = false,
  selectedRowKeys,
  onSelectionChange,
  batchActions,
  sorts,
  onSortsChange,
  filters,
  onFiltersChange,
  serverPagination,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  loading = false,
  error = null,
  onRetry,
  renderStateArtwork,
  emptyTitle,
  emptyCaption,
  emptyAction,
  getPopupContainer,
  footerHint,
  className,
  style,
}: OmniDataTableProps<Row>) {
  // ---- Search state ----
  const isSearchControlled = searchValue !== undefined;
  const [innerSearch, setInnerSearch] = useState("");
  const activeSearch = isSearchControlled ? searchValue : innerSearch;

  // ---- Sorts state ----
  const isSortsControlled = sorts !== undefined;
  const [innerSorts, setInnerSorts] = useState<OmniTableSort[]>([]);
  const activeSorts = isSortsControlled ? sorts : innerSorts;

  // ---- Filters state ----
  const isFiltersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<OmniTableFilterCondition[]>(
    [],
  );
  const activeFilters = isFiltersControlled ? filters : innerFilters;

  // ---- Client pagination state ----
  const [innerPage, setInnerPage] = useState(1);
  const [innerPageSize, setInnerPageSize] = useState(defaultPageSize);

  // ---- Selection state ----
  const isSelectionControlled = selectedRowKeys !== undefined;
  const [innerSelectedKeys, setInnerSelectedKeys] = useState<string[]>([]);
  const activeSelectedKeys = isSelectionControlled
    ? selectedRowKeys
    : innerSelectedKeys;
  const selectedRowCacheRef = useRef<Map<string, Row>>(new Map());

  // ---- Column preferences state ----
  const defaultPrefs = useMemo(
    () => buildDefaultColumnPrefs(columns),
    [columns],
  );
  const isPrefsControlled = columnPrefs !== undefined;
  const [innerPrefs, setInnerPrefs] = useState<OmniColumnPref[]>(() =>
    buildDefaultColumnPrefs(columns),
  );
  const activePrefs = useMemo(
    () =>
      reconcileColumnPrefs(
        columns,
        isPrefsControlled ? columnPrefs : innerPrefs,
      ),
    [columns, columnPrefs, innerPrefs, isPrefsControlled],
  );

  // ---- Column settings drawer + undo snapshot ----
  const [colDrawerOpen, setColDrawerOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<OmniColumnPref[] | null>(
    null,
  );
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  // ---- Advanced filter popover state ----
  const [advOpen, setAdvOpen] = useState(false);
  const [advDrafts, setAdvDrafts] = useState<AdvDraftRow[]>([]);
  const advSeqRef = useRef(1);

  // ---- Drag resize & horizontal scroll shadows ----
  const [draggingColId, setDraggingColId] = useState<string | null>(null);
  const [hasScrollLeft, setHasScrollLeft] = useState(false);
  const [hasScrollRight, setHasScrollRight] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);

  const getRowKey = useCallback(
    (row: Row): string =>
      typeof rowKey === "function" ? rowKey(row) : String(row[rowKey]),
    [rowKey],
  );

  // Cache visible rows so selection callbacks always resolve Row objects
  useEffect(() => {
    for (const row of dataSource) {
      selectedRowCacheRef.current.set(getRowKey(row), row);
    }
  }, [dataSource, getRowKey]);

  const columnMap = useMemo(() => {
    const map = new Map<string, OmniTableColumn<Row>>();
    for (const col of columns) {
      map.set(col.id, col);
    }
    return map;
  }, [columns]);

  // ---- Updaters ----
  const commitSearch = useCallback(
    (next: string) => {
      if (!isSearchControlled) setInnerSearch(next);
      if (!serverPagination) setInnerPage(1);
      onSearchChange?.(next);
    },
    [isSearchControlled, onSearchChange, serverPagination],
  );

  const commitSorts = useCallback(
    (next: OmniTableSort[]) => {
      if (!isSortsControlled) setInnerSorts(next);
      if (!serverPagination) setInnerPage(1);
      onSortsChange?.(next);
    },
    [isSortsControlled, onSortsChange, serverPagination],
  );

  const commitFilters = useCallback(
    (next: OmniTableFilterCondition[]) => {
      if (!isFiltersControlled) setInnerFilters(next);
      if (!serverPagination) setInnerPage(1);
      onFiltersChange?.(next);
    },
    [isFiltersControlled, onFiltersChange, serverPagination],
  );

  const commitColumnPrefs = useCallback(
    (next: OmniColumnPref[]) => {
      if (!isPrefsControlled) setInnerPrefs(next);
      onColumnPrefsChange?.(next);
    },
    [isPrefsControlled, onColumnPrefsChange],
  );

  const commitSelection = useCallback(
    (nextKeys: string[]) => {
      const deduped = Array.from(new Set(nextKeys));
      if (!isSelectionControlled) setInnerSelectedKeys(deduped);
      const rows: Row[] = [];
      for (const k of deduped) {
        const r = selectedRowCacheRef.current.get(k);
        if (r) rows.push(r);
      }
      onSelectionChange?.(deduped, rows);
    },
    [isSelectionControlled, onSelectionChange],
  );

  // ---- Client-side filtering / sorting / pagination ----
  const processedClientRows = useMemo(() => {
    if (serverPagination) return dataSource;

    let rows = [...dataSource];
    const q = activeSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter((row) =>
        columns.some((col) =>
          formatMeasureText(col, row).toLowerCase().includes(q),
        ),
      );
    }

    for (const cond of activeFilters) {
      const col = columnMap.get(cond.columnId);
      rows = rows.filter((row) => matchFilterCondition(row, cond, col));
    }

    if (activeSorts.length > 0) {
      rows.sort((a, b) => {
        for (const s of activeSorts) {
          const col = columnMap.get(s.columnId);
          if (!col) continue;
          const va = getColumnRawValue(col, a);
          const vb = getColumnRawValue(col, b);
          let cmp = 0;
          if (typeof va === "number" && typeof vb === "number") {
            cmp = va - vb;
          } else {
            cmp = String(va ?? "").localeCompare(String(vb ?? ""), "zh-CN");
          }
          if (cmp !== 0) return s.dir === "asc" ? cmp : -cmp;
        }
        return 0;
      });
    }

    return rows;
  }, [
    activeFilters,
    activeSearch,
    activeSorts,
    columnMap,
    columns,
    dataSource,
    serverPagination,
  ]);

  const effectiveTotal = serverPagination
    ? serverPagination.total
    : processedClientRows.length;
  const effectivePageSize = serverPagination
    ? Math.max(1, serverPagination.pageSize)
    : Math.max(1, innerPageSize);
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / effectivePageSize));
  const effectivePage = serverPagination
    ? Math.max(1, Math.min(totalPages, serverPagination.page))
    : Math.max(1, Math.min(totalPages, innerPage));
  const effectivePageSizeOptions =
    serverPagination?.pageSizeOptions ?? pageSizeOptions;

  const pageRows = useMemo(() => {
    if (serverPagination) return dataSource;
    const start = (effectivePage - 1) * effectivePageSize;
    return processedClientRows.slice(start, start + effectivePageSize);
  }, [
    dataSource,
    effectivePage,
    effectivePageSize,
    processedClientRows,
    serverPagination,
  ]);

  const handlePaginationChange = useCallback(
    (nextPage: number, nextSize: number) => {
      if (serverPagination) {
        serverPagination.onChange(nextPage, nextSize);
      } else {
        setInnerPage(nextPage);
        setInnerPageSize(nextSize);
      }
    },
    [serverPagination],
  );

  // ---- Column ordering & adaptive width calculation ----
  const orderedCols = useMemo(() => {
    const visibleEntries: Array<{
      col: OmniTableColumn<Row>;
      pref: OmniColumnPref;
    }> = [];
    for (const pref of activePrefs) {
      if (!pref.visible) continue;
      const col = columnMap.get(pref.id);
      if (col) visibleEntries.push({ col, pref });
    }
    const leftFrozen = visibleEntries.filter((e) => e.pref.frozen === "left");
    const middle = visibleEntries.filter((e) => e.pref.frozen !== "left");
    return {
      leftCount: leftFrozen.length,
      entries: [...leftFrozen, ...middle],
    };
  }, [activePrefs, columnMap]);

  const hasRowActions = Boolean(rowActions && rowActions.length > 0);
  const actionColWidth = useMemo(() => {
    if (!hasRowActions || !rowActions) return 0;
    const visCount = Math.max(0, visibleRowActionCount);
    const primary = rowActions.slice(0, visCount);
    const hasMore = rowActions.length > visCount;
    let w = 24;
    for (let i = 0; i < primary.length; i++) {
      w += Math.ceil(estimateTextWidthPx(primary[i].label, 12)) + 14;
      if (i > 0) w += 7;
    }
    if (hasMore) {
      if (primary.length > 0) w += 7;
      w += 46;
    }
    return Math.max(88, Math.min(220, w));
  }, [hasRowActions, rowActions, visibleRowActionCount]);

  const baseWidths = useMemo(() => {
    const map: Record<string, number> = {};
    for (const { col, pref } of orderedCols.entries) {
      map[col.id] = resolveAutoColWidth(col, pref, pageRows);
    }
    return map;
  }, [orderedCols.entries, pageRows]);

  // Distribute excess viewport width across data columns ONLY (never stretching checkbox or action column)
  const displayWidths = useMemo(() => {
    const dataSum = orderedCols.entries.reduce(
      (sum, { col }) => sum + (baseWidths[col.id] ?? 120),
      0,
    );
    const fixedSum =
      (selectable ? CHECKBOX_COL_WIDTH : 0) +
      (hasRowActions ? actionColWidth : 0);
    const totalBase = fixedSum + dataSum;
    const slack =
      containerWidth > totalBase && dataSum > 0
        ? containerWidth - totalBase
        : 0;

    if (slack <= 0) return baseWidths;

    const expanded: Record<string, number> = {};
    let distributed = 0;
    orderedCols.entries.forEach(({ col }, idx) => {
      const base = baseWidths[col.id] ?? 120;
      const isLast = idx === orderedCols.entries.length - 1;
      const add = isLast
        ? slack - distributed
        : Math.floor((slack * base) / dataSum);
      distributed += add;
      expanded[col.id] = base + add;
    });
    return expanded;
  }, [
    actionColWidth,
    baseWidths,
    containerWidth,
    hasRowActions,
    orderedCols.entries,
    selectable,
  ]);

  const leftOffsets = useMemo(() => {
    const map: Record<string, number> = {};
    let offset = selectable ? CHECKBOX_COL_WIDTH : 0;
    for (let i = 0; i < orderedCols.leftCount; i++) {
      const { col } = orderedCols.entries[i];
      map[col.id] = offset;
      offset += displayWidths[col.id] ?? baseWidths[col.id] ?? 120;
    }
    return map;
  }, [
    baseWidths,
    displayWidths,
    orderedCols.entries,
    orderedCols.leftCount,
    selectable,
  ]);

  const tableMinWidth = useMemo(() => {
    const dataSum = orderedCols.entries.reduce(
      (sum, { col }) => sum + (displayWidths[col.id] ?? baseWidths[col.id] ?? 120),
      0,
    );
    return (
      (selectable ? CHECKBOX_COL_WIDTH : 0) +
      dataSum +
      (hasRowActions ? actionColWidth : 0)
    );
  }, [
    actionColWidth,
    baseWidths,
    displayWidths,
    hasRowActions,
    orderedCols.entries,
    selectable,
  ]);

  // ---- Horizontal scroll shadow & ResizeObserver ----
  const syncScrollMetrics = useCallback(() => {
    const el = scrollWrapRef.current;
    if (!el) return;
    setContainerWidth(el.clientWidth || 0);
    const sl = el.scrollLeft;
    const maxSl = el.scrollWidth - el.clientWidth;
    setHasScrollLeft(sl > 2);
    setHasScrollRight(maxSl - sl > 2);
  }, []);

  useEffect(() => {
    syncScrollMetrics();
    const el = scrollWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => syncScrollMetrics());
    ro.observe(el);
    return () => ro.disconnect();
  }, [orderedCols.entries.length, syncScrollMetrics]);

  // ---- Sort toggling ----
  const handleToggleSort = useCallback(
    (columnId: string) => {
      const idx = activeSorts.findIndex((s) => s.columnId === columnId);
      const next = activeSorts.map((s) => ({ ...s }));
      if (idx < 0) {
        next.push({ columnId, dir: "asc" });
      } else if (next[idx].dir === "asc") {
        next[idx].dir = "desc";
      } else {
        next.splice(idx, 1);
      }
      commitSorts(next);
    },
    [activeSorts, commitSorts],
  );

  // ---- Header filter apply ----
  const filterByColId = useMemo(() => {
    const map = new Map<string, OmniTableFilterCondition>();
    for (const f of activeFilters) {
      if (!map.has(f.columnId)) map.set(f.columnId, f);
    }
    return map;
  }, [activeFilters]);

  const handleHeaderFilterApply = useCallback(
    (columnId: string, nextCondition: OmniTableFilterCondition | undefined) => {
      const rest = activeFilters.filter((f) => f.columnId !== columnId);
      if (nextCondition) {
        rest.push(nextCondition);
      }
      commitFilters(rest);
    },
    [activeFilters, commitFilters],
  );

  // ---- Advanced filter helpers ----
  const advEligibleCols = useMemo(
    () =>
      columns.filter(
        (c) =>
          c.filter &&
          (c.filter.type === "text" ||
            c.filter.type === "number" ||
            (c.filter.type === "enum" && !c.filter.remoteSearch)),
      ),
    [columns],
  );

  const openAdvancedFilter = useCallback(() => {
    if (advEligibleCols.length === 0) return;
    const eligibleIds = new Set(advEligibleCols.map((c) => c.id));
    const existingEditable = activeFilters.filter((f) =>
      eligibleIds.has(f.columnId),
    );
    if (existingEditable.length > 0) {
      setAdvDrafts(
        existingEditable.map((f) => ({
          uid: ++advSeqRef.current,
          columnId: f.columnId,
          operator: f.operator === "in" ? "eq" : f.operator,
          value: Array.isArray(f.value) ? (f.value[0] ?? "") : String(f.value),
        })),
      );
    } else {
      const firstCol = advEligibleCols[0];
      const defaultOp: OmniTableFilterOperator =
        firstCol.filter?.type === "number"
          ? "gte"
          : firstCol.filter?.type === "enum"
            ? "eq"
            : "contains";
      setAdvDrafts([
        {
          uid: ++advSeqRef.current,
          columnId: firstCol.id,
          operator: defaultOp,
          value:
            firstCol.filter?.type === "enum"
              ? (firstCol.filter.options?.[0]?.value ?? "")
              : "",
        },
      ]);
    }
    setAdvOpen(true);
  }, [activeFilters, advEligibleCols]);

  const applyAdvancedFilters = useCallback(() => {
    const eligibleIds = new Set(advEligibleCols.map((c) => c.id));
    const preserved = activeFilters.filter((f) => !eligibleIds.has(f.columnId));
    const built: OmniTableFilterCondition[] = [];

    for (const draft of advDrafts) {
      const trimmed = draft.value.trim();
      if (!trimmed) continue;
      const col = columnMap.get(draft.columnId);
      if (col?.filter?.type === "number") {
        const num = Number(trimmed);
        if (!Number.isFinite(num)) continue;
        built.push({
          columnId: draft.columnId,
          operator: draft.operator,
          value: num,
        });
      } else if (col?.filter?.type === "enum") {
        const matchedOpt = col.filter.options?.find((o) => o.value === trimmed);
        built.push({
          columnId: draft.columnId,
          operator: "eq",
          value: trimmed,
          displayLabel: matchedOpt?.label ?? trimmed,
        });
      } else {
        built.push({
          columnId: draft.columnId,
          operator: draft.operator,
          value: trimmed,
        });
      }
    }

    commitFilters([...preserved, ...built]);
    setAdvOpen(false);
  }, [activeFilters, advDrafts, advEligibleCols, columnMap, commitFilters]);

  // ---- Column drag-resize handler ----
  const startColumnResize = useCallback(
    (
      e: ReactMouseEvent<HTMLDivElement>,
      col: OmniTableColumn<Row>,
      currentWidth: number,
    ) => {
      e.preventDefault();
      e.stopPropagation();
      setDraggingColId(col.id);
      const startX = e.clientX;
      const minW = col.minWidth ?? 64;
      const maxW = Math.max(col.maxWidth ?? 480, 480);

      const handleMove = (ev: MouseEvent) => {
        const nextW = Math.max(
          minW,
          Math.min(maxW, Math.round(currentWidth + (ev.clientX - startX))),
        );
        commitColumnPrefs(
          activePrefs.map((p) =>
            p.id === col.id ? { ...p, customWidth: nextW } : p,
          ),
        );
      };

      const handleUp = () => {
        setDraggingColId(null);
        window.removeEventListener("mousemove", handleMove);
        window.removeEventListener("mouseup", handleUp);
      };

      window.addEventListener("mousemove", handleMove);
      window.addEventListener("mouseup", handleUp);
    },
    [activePrefs, commitColumnPrefs],
  );

  // ---- Selection helpers ----
  const selectedKeySet = useMemo(
    () => new Set(activeSelectedKeys),
    [activeSelectedKeys],
  );
  const pageRowKeys = useMemo(
    () => pageRows.map((r) => getRowKey(r)),
    [getRowKey, pageRows],
  );
  const allOnPageSelected =
    pageRowKeys.length > 0 && pageRowKeys.every((k) => selectedKeySet.has(k));
  const someOnPageSelected =
    !allOnPageSelected && pageRowKeys.some((k) => selectedKeySet.has(k));

  const toggleSelectAllOnPage = useCallback(() => {
    if (allOnPageSelected) {
      const pageSet = new Set(pageRowKeys);
      commitSelection(activeSelectedKeys.filter((k) => !pageSet.has(k)));
    } else {
      commitSelection([...activeSelectedKeys, ...pageRowKeys]);
    }
  }, [activeSelectedKeys, allOnPageSelected, commitSelection, pageRowKeys]);

  const toggleSelectRow = useCallback(
    (key: string) => {
      if (selectedKeySet.has(key)) {
        commitSelection(activeSelectedKeys.filter((k) => k !== key));
      } else {
        commitSelection([...activeSelectedKeys, key]);
      }
    },
    [activeSelectedKeys, commitSelection, selectedKeySet],
  );

  const selectedRowsResolved = useMemo(() => {
    const list: Row[] = [];
    for (const k of activeSelectedKeys) {
      const row = selectedRowCacheRef.current.get(k);
      if (row) list.push(row);
    }
    return list;
  }, [activeSelectedKeys]);

  // ---- Active query chips ----
  const queryChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> =
      [];

    if (activeSearch.trim()) {
      chips.push({
        key: "search",
        label: `搜索：${activeSearch.trim()}`,
        onRemove: () => commitSearch(""),
      });
    }

    activeFilters.forEach((cond, idx) => {
      const col = columnMap.get(cond.columnId);
      const colTitle = col?.title ?? cond.columnId;
      const opLabel = OPERATOR_LABELS[cond.operator] ?? ":";
      let valueLabel = cond.displayLabel;
      if (!valueLabel) {
        if (Array.isArray(cond.value)) {
          const optMap = new Map(
            (col?.filter?.options ?? []).map((o) => [o.value, o.label]),
          );
          valueLabel = cond.value.map((v) => optMap.get(v) ?? v).join(" / ");
        } else {
          valueLabel = String(cond.value);
        }
      }
      chips.push({
        key: `filter-${cond.columnId}-${idx}`,
        label: `${colTitle} ${opLabel} ${valueLabel}`,
        onRemove: () => {
          commitFilters(activeFilters.filter((_, i) => i !== idx));
        },
      });
    });

    activeSorts.forEach((s, idx) => {
      const col = columnMap.get(s.columnId);
      const colTitle = col?.title ?? s.columnId;
      const rank = activeSorts.length > 1 ? String(idx + 1) : "";
      chips.push({
        key: `sort-${s.columnId}`,
        label: `排序${rank}：${colTitle} ${s.dir === "asc" ? "↑" : "↓"}`,
        onRemove: () => {
          commitSorts(activeSorts.filter((_, i) => i !== idx));
        },
      });
    });

    return chips;
  }, [
    activeFilters,
    activeSearch,
    activeSorts,
    columnMap,
    commitFilters,
    commitSearch,
    commitSorts,
  ]);

  const handleClearAllQuery = useCallback(() => {
    commitSearch("");
    commitFilters([]);
    commitSorts([]);
  }, [commitFilters, commitSearch, commitSorts]);

  const handleColumnPrefsReset = useCallback((snapshot: OmniColumnPref[]) => {
    setUndoSnapshot(snapshot);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnapshot(null);
      undoTimerRef.current = null;
    }, 8000);
  }, []);

  const hasActiveFilterQuery = Boolean(
    activeSearch.trim() || activeFilters.length > 0,
  );
  const showStateOverlay = !loading && (Boolean(error) || pageRows.length === 0);

  const renderStateBox = (): ReactNode => {
    if (error) {
      return (
        <div className="oui-state-box" role="alert">
          {renderStateArtwork?.("error")}
          <div className="oui-state-title">{error}</div>
          <p className="oui-state-caption">
            数据加载出现异常，请稍后重试。
          </p>
          {onRetry && (
            <button
              type="button"
              className="oui-btn-tool is-primary"
              onClick={onRetry}
            >
              <IconRefresh aria-hidden="true" style={{ fontSize: 13 }} />
              <span>重新加载</span>
            </button>
          )}
        </div>
      );
    }

    const variant = hasActiveFilterQuery ? "search" : "empty";
    return (
      <div className="oui-state-box">
        {renderStateArtwork?.(variant)}
        <div className="oui-state-title">
          {emptyTitle ??
            (hasActiveFilterQuery ? "没有找到符合条件的记录" : "暂无数据")}
        </div>
        <p className="oui-state-caption">
          {emptyCaption ??
            (hasActiveFilterQuery
              ? "试试调整搜索关键词或清空筛选条件后再试。"
              : "当前列表还没有记录。")}
        </p>
        {hasActiveFilterQuery ? (
          <button
            type="button"
            className="oui-btn-tool"
            onClick={() => {
              commitSearch("");
              commitFilters([]);
            }}
          >
            清空全部筛选条件
          </button>
        ) : (
          emptyAction ?? null
        )}
      </div>
    );
  };

  const renderAdvancedFilterContent = (): ReactNode => (
    <div
      className="oui-portal"
      data-oui-portal="1"
      style={{ width: 520 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="oui-panel">
        <div className="oui-hf-panel">
          <div className="oui-hf-head">
            <strong>高级筛选（同时满足以下条件）</strong>
            <span className="oui-hf-tier">{advDrafts.length} 条条件</span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxHeight: 240,
              overflowY: "auto",
            }}
          >
            {advDrafts.length === 0 ? (
              <div className="oui-empty">
                暂无条件，点击下方「添加筛选条件」
              </div>
            ) : (
              advDrafts.map((draft) => {
                const col =
                  columnMap.get(draft.columnId) ?? advEligibleCols[0];
                const colFilterType = col?.filter?.type ?? "text";
                const ops: OmniTableFilterOperator[] =
                  colFilterType === "number"
                    ? ["gte", "lte", "eq"]
                    : colFilterType === "enum"
                      ? ["eq"]
                      : ["contains", "eq"];
                const currentOp = ops.includes(draft.operator)
                  ? draft.operator
                  : ops[0];

                return (
                  <div
                    key={draft.uid}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "136px 96px minmax(0, 1fr) 44px",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    <div style={{ ["--oui-height" as string]: "28px" }}>
                      <Select<string>
                        className="oui-semi-select"
                        dropdownClassName="oui-portal oui-select-portal"
                        spacing={4}
                        value={col?.id}
                        dropdownMatchSelectWidth
                        getPopupContainer={getPopupContainer}
                        onChange={(val) => {
                          const nextColId = String(val ?? "");
                          const nextCol = columnMap.get(nextColId);
                          const nextOp: OmniTableFilterOperator =
                            nextCol?.filter?.type === "number"
                              ? "gte"
                              : nextCol?.filter?.type === "enum"
                                ? "eq"
                                : "contains";
                          const nextVal =
                            nextCol?.filter?.type === "enum"
                              ? (nextCol.filter.options?.[0]?.value ?? "")
                              : "";
                          setAdvDrafts((prev) =>
                            prev.map((d) =>
                              d.uid === draft.uid
                                ? {
                                    ...d,
                                    columnId: nextColId,
                                    operator: nextOp,
                                    value: nextVal,
                                  }
                                : d,
                            ),
                          );
                        }}
                      >
                        {advEligibleCols.map((c) => (
                          <Select.Option
                            key={c.id}
                            value={c.id}
                            label={c.title}
                          >
                            {c.title}
                          </Select.Option>
                        ))}
                      </Select>
                    </div>

                    <div style={{ ["--oui-height" as string]: "28px" }}>
                      <Select<OmniTableFilterOperator>
                        className="oui-semi-select"
                        dropdownClassName="oui-portal oui-select-portal"
                        spacing={4}
                        value={currentOp}
                        dropdownMatchSelectWidth
                        getPopupContainer={getPopupContainer}
                        onChange={(val) => {
                          const nextOp = val as OmniTableFilterOperator;
                          setAdvDrafts((prev) =>
                            prev.map((d) =>
                              d.uid === draft.uid
                                ? { ...d, operator: nextOp }
                                : d,
                            ),
                          );
                        }}
                      >
                        {ops.map((op) => (
                          <Select.Option
                            key={op}
                            value={op}
                            label={OPERATOR_LABELS[op]}
                          >
                            {OPERATOR_LABELS[op]}
                          </Select.Option>
                        ))}
                      </Select>
                    </div>

                    {colFilterType === "enum" && col?.filter?.options ? (
                      <div style={{ ["--oui-height" as string]: "28px" }}>
                        <Select<string>
                          className="oui-semi-select"
                          dropdownClassName="oui-portal oui-select-portal"
                          spacing={4}
                          value={draft.value || undefined}
                          placeholder="选择值"
                          dropdownMatchSelectWidth
                          getPopupContainer={getPopupContainer}
                          onChange={(val) => {
                            setAdvDrafts((prev) =>
                              prev.map((d) =>
                                d.uid === draft.uid
                                  ? { ...d, value: String(val ?? "") }
                                  : d,
                              ),
                            );
                          }}
                        >
                          {col.filter.options.map((opt) => (
                            <Select.Option
                              key={opt.value}
                              value={opt.value}
                              label={opt.label}
                            >
                              {opt.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </div>
                    ) : (
                      <div className="oui-search-box" style={{ height: 28 }}>
                        <input
                          type={colFilterType === "number" ? "number" : "text"}
                          className="oui-search-input"
                          value={draft.value}
                          placeholder={
                            colFilterType === "number"
                              ? "输入数值..."
                              : "输入关键词..."
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdvDrafts((prev) =>
                              prev.map((d) =>
                                d.uid === draft.uid ? { ...d, value: val } : d,
                              ),
                            );
                          }}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      className="oui-link-btn is-muted"
                      style={{ color: "var(--oui-danger)" }}
                      onClick={() =>
                        setAdvDrafts((prev) =>
                          prev.filter((d) => d.uid !== draft.uid),
                        )
                      }
                    >
                      删除
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {advEligibleCols.length > 0 && (
            <div>
              <button
                type="button"
                className="oui-link-btn"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={() => {
                  const nextCol = advEligibleCols[0];
                  const nextOp: OmniTableFilterOperator =
                    nextCol.filter?.type === "number"
                      ? "gte"
                      : nextCol.filter?.type === "enum"
                        ? "eq"
                        : "contains";
                  setAdvDrafts((prev) => [
                    ...prev,
                    {
                      uid: ++advSeqRef.current,
                      columnId: nextCol.id,
                      operator: nextOp,
                      value:
                        nextCol.filter?.type === "enum"
                          ? (nextCol.filter.options?.[0]?.value ?? "")
                          : "",
                    },
                  ]);
                }}
              >
                <IconPlus aria-hidden="true" style={{ fontSize: 11 }} />
                <span>添加筛选条件</span>
              </button>
            </div>
          )}

          <div className="oui-hf-foot">
            <button
              type="button"
              className="oui-btn oui-btn-soft"
              onClick={() => {
                commitFilters([]);
                setAdvDrafts([]);
                setAdvOpen(false);
              }}
            >
              清空条件
            </button>
            <div style={{ display: "inline-flex", gap: 6 }}>
              <button
                type="button"
                className="oui-btn oui-btn-soft"
                onClick={() => setAdvOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="oui-btn oui-btn-primary"
                onClick={applyAdvancedFilters}
              >
                应用筛选
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={["oui-root", "oui-table-root", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      data-oui="1"
      data-oui-density={density}
      data-oui-list-key={listKey}
      style={style}
    >
      {/* 1. 全局统一分段状态 Tab */}
      {segmentTabs && segmentTabs.length > 0 && (
        <OmniSegmentTabs
          tabs={segmentTabs}
          activeKey={activeSegmentKey}
          onChange={onSegmentChange}
          extra={segmentExtra}
        />
      )}

      {/* 2. 列表主壳层 */}
      <div className="oui-table-shell">
        {/* 2.1 四段式 28px 工具栏 */}
        <header className="oui-toolbar" role="toolbar" aria-label="列表工具栏">
          <div className="oui-toolbar-filters">
            {searchable && (
              <div className="oui-table-search">
                <IconSearch
                  style={{ fontSize: 13, color: "#94a3b8", flexShrink: 0 }}
                />
                <input
                  type="text"
                  value={activeSearch}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  onChange={(e) => commitSearch(e.target.value)}
                />
                {activeSearch && (
                  <button
                    type="button"
                    className="oui-icon-clear"
                    aria-label="清空搜索"
                    title="清空搜索"
                    onClick={() => commitSearch("")}
                  >
                    <IconClear size="small" />
                  </button>
                )}
              </div>
            )}

            {specificFilters}

            {advancedFilterEnabled && advEligibleCols.length > 0 && (
              <Popover
                trigger="custom"
                visible={advOpen}
                onClickOutSide={() => setAdvOpen(false)}
                onEscKeyDown={() => setAdvOpen(false)}
                position="bottomLeft"
                spacing={4}
                autoAdjustOverflow
                getPopupContainer={getPopupContainer}
                style={CLEAN_POPOVER_STYLE}
                content={renderAdvancedFilterContent()}
              >
                <button
                  type="button"
                  className={`oui-btn-tool${activeFilters.length > 0 ? " is-filter-active" : ""}`}
                  aria-expanded={advOpen}
                  onClick={() => {
                    if (advOpen) setAdvOpen(false);
                    else openAdvancedFilter();
                  }}
                >
                  <IconFilter aria-hidden="true" style={{ fontSize: 12 }} />
                  <span>高级筛选</span>
                  {activeFilters.length > 0 && (
                    <span className="oui-btn-badge">{activeFilters.length}</span>
                  )}
                </button>
              </Popover>
            )}
          </div>

          <div className="oui-toolbar-actions">
            {actions}

            {(onRefresh || enableColumnSettings) && (
              <>
                {actions && (
                  <span className="oui-fixed-divider" aria-hidden="true" />
                )}
                <div
                  className="oui-fixed-group"
                  role="group"
                  aria-label="数据刷新与字段设置"
                >
                  {onRefresh && (
                    <button
                      type="button"
                      className="oui-fixed-icon-btn"
                      aria-label="刷新列表"
                      title="刷新列表"
                      disabled={refreshLoading}
                      onClick={onRefresh}
                    >
                      <IconRefresh
                        style={{ fontSize: 14 }}
                        spin={refreshLoading}
                      />
                    </button>
                  )}
                  {enableColumnSettings && (
                    <button
                      type="button"
                      className={`oui-fixed-icon-btn${colDrawerOpen ? " is-active" : ""}`}
                      aria-label="字段设置"
                      title="字段设置（显隐/排序/冻结/列宽）"
                      onClick={() => setColDrawerOpen((v) => !v)}
                    >
                      <IconSetting style={{ fontSize: 14 }} />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* 2.2 动态批量勾选动作条 */}
        {selectable && activeSelectedKeys.length > 0 && !loading && !error && (
          <div className="oui-batch-bar" role="region" aria-label="批量操作">
            <div className="oui-batch-info">
              <span>
                已勾选 <strong>{activeSelectedKeys.length}</strong> 项
              </span>
            </div>
            <div className="oui-batch-actions">
              {(batchActions ?? []).map((act) => (
                <button
                  key={act.key}
                  type="button"
                  className={`oui-btn-batch${act.danger ? " is-danger" : ""}`}
                  onClick={() =>
                    act.onClick([...activeSelectedKeys], selectedRowsResolved)
                  }
                >
                  {act.label}
                </button>
              ))}
              <button
                type="button"
                className="oui-btn-batch is-ghost"
                onClick={() => commitSelection([])}
              >
                取消勾选
              </button>
            </div>
          </div>
        )}

        {/* 2.3 激活筛选与排序条件摘要 Chips 条 */}
        {!loading && !error && queryChips.length > 0 && (
          <div className="oui-chips-bar" role="region" aria-label="已生效筛选条件">
            <span className="oui-chips-label">已生效条件：</span>
            {queryChips.map((chip) => (
              <span key={chip.key} className="oui-query-chip">
                <span>{chip.label}</span>
                <button
                  type="button"
                  className="oui-chip-x"
                  aria-label={`移除 ${chip.label}`}
                  title="移除条件"
                  onClick={chip.onRemove}
                >
                  <IconClose style={{ fontSize: 10 }} />
                </button>
              </span>
            ))}
            <button
              type="button"
              className="oui-clear-all-link"
              onClick={handleClearAllQuery}
            >
              清空全部
            </button>
          </div>
        )}

        {/* 2.3.1 列重置撤销提示条（页签内、不穿透顶栏） */}
        {undoSnapshot && (
          <div className="oui-chips-bar" role="status">
            <span className="oui-chips-label">
              已恢复默认字段顺序与自适应列宽
            </span>
            <button
              type="button"
              className="oui-clear-all-link"
              onClick={() => {
                commitColumnPrefs(undoSnapshot);
                setUndoSnapshot(null);
              }}
            >
              撤销恢复
            </button>
          </div>
        )}

        {/* 2.4 高密度数据表格主体 */}
        <div
          ref={scrollWrapRef}
          className={[
            "oui-table-scroll",
            hasScrollLeft ? "has-scroll-left" : "",
            hasScrollRight ? "has-scroll-right" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onScroll={syncScrollMetrics}
        >
          <table className="oui-table" style={{ minWidth: tableMinWidth }}>
            <colgroup>
              {selectable && <col style={{ width: CHECKBOX_COL_WIDTH }} />}
              {orderedCols.entries.map(({ col }) => (
                <col
                  key={col.id}
                  style={{ width: displayWidths[col.id] ?? baseWidths[col.id] }}
                />
              ))}
              {hasRowActions && <col style={{ width: actionColWidth }} />}
            </colgroup>

            <thead>
              <tr>
                {selectable && (
                  <th
                    className={`is-center is-fixed-left${orderedCols.leftCount === 0 ? " is-fixed-left-last" : ""}`}
                    style={{ left: 0 }}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={
                        allOnPageSelected
                          ? true
                          : someOnPageSelected
                            ? "mixed"
                            : false
                      }
                      aria-label="全选本页"
                      className={[
                        "oui-table-cb",
                        allOnPageSelected
                          ? "is-checked"
                          : someOnPageSelected
                            ? "is-indeterminate"
                            : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={toggleSelectAllOnPage}
                    >
                      {allOnPageSelected ? (
                        <IconTick style={{ fontSize: 10 }} />
                      ) : someOnPageSelected ? (
                        <IconMinus style={{ fontSize: 10 }} />
                      ) : null}
                    </button>
                  </th>
                )}

                {orderedCols.entries.map(({ col, pref }, idx) => {
                  const isFrozenLeft = pref.frozen === "left";
                  const isLastLeft =
                    isFrozenLeft && idx === orderedCols.leftCount - 1;
                  const isBeforeRight =
                    hasRowActions && idx === orderedCols.entries.length - 1;
                  const sortIdx = activeSorts.findIndex(
                    (s) => s.columnId === col.id,
                  );
                  const sortEntry = sortIdx >= 0 ? activeSorts[sortIdx] : null;
                  const colW = displayWidths[col.id] ?? baseWidths[col.id] ?? 120;

                  return (
                    <th
                      key={col.id}
                      data-col-id={col.id}
                      aria-sort={
                        col.sortable
                          ? sortEntry
                            ? sortEntry.dir === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                          : undefined
                      }
                      className={[
                        col.align === "right"
                          ? "is-num"
                          : col.align === "center"
                            ? "is-center"
                            : "",
                        isFrozenLeft ? "is-fixed-left" : "",
                        isLastLeft ? "is-fixed-left-last" : "",
                        isBeforeRight ? "is-before-fixed-right" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={
                        isFrozenLeft
                          ? { left: leftOffsets[col.id] ?? 0 }
                          : undefined
                      }
                    >
                      <div className="oui-th-inner">
                        {col.sortable ? (
                          <button
                            type="button"
                            className={`oui-th-sort-btn${sortEntry ? " is-active" : ""}`}
                            onClick={() => handleToggleSort(col.id)}
                          >
                            <span className="oui-th-title" title={col.title}>
                              {col.title}
                            </span>
                            <span className="oui-sort-carets" aria-hidden="true">
                              <IconTriangleUp
                                className={
                                  sortEntry?.dir === "asc" ? "is-on" : undefined
                                }
                              />
                              <IconTriangleDown
                                className={
                                  sortEntry?.dir === "desc" ? "is-on" : undefined
                                }
                              />
                            </span>
                            {sortEntry && activeSorts.length > 1 && (
                              <span className="oui-sort-rank">
                                {sortIdx + 1}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="oui-th-title" title={col.title}>
                            {col.title}
                          </span>
                        )}

                        {col.filter && (
                          <OmniHeaderFilterPopover
                            columnId={col.id}
                            columnTitle={col.title}
                            filter={col.filter}
                            value={filterByColId.get(col.id)}
                            onApply={(next) =>
                              handleHeaderFilterApply(col.id, next)
                            }
                            getPopupContainer={getPopupContainer}
                          />
                        )}
                      </div>

                      <div
                        className={`oui-col-resizer${draggingColId === col.id ? " is-dragging" : ""}`}
                        title="拖拽调节列宽"
                        onMouseDown={(e) => startColumnResize(e, col, colW)}
                      />
                    </th>
                  );
                })}

                {hasRowActions && <th className="is-fixed-right">操作</th>}
              </tr>
            </thead>

            <tbody>
              {loading
                ? Array.from({ length: 6 }, (_, rowIdx) => (
                    <tr key={`skel-${rowIdx}`}>
                      {selectable && (
                        <td
                          className={`is-center is-fixed-left${orderedCols.leftCount === 0 ? " is-fixed-left-last" : ""}`}
                          style={{ left: 0 }}
                        >
                          <div
                            className="oui-skel-bar"
                            style={{ width: 15, margin: "0 auto" }}
                          />
                        </td>
                      )}
                      {orderedCols.entries.map(({ col, pref }, colIdx) => {
                        const isFrozenLeft = pref.frozen === "left";
                        const isLastLeft =
                          isFrozenLeft && colIdx === orderedCols.leftCount - 1;
                        const isBeforeRight =
                          hasRowActions &&
                          colIdx === orderedCols.entries.length - 1;
                        const pct = 48 + ((rowIdx * 19 + colIdx * 13) % 40);
                        return (
                          <td
                            key={col.id}
                            className={[
                              isFrozenLeft ? "is-fixed-left" : "",
                              isLastLeft ? "is-fixed-left-last" : "",
                              isBeforeRight ? "is-before-fixed-right" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            style={
                              isFrozenLeft
                                ? { left: leftOffsets[col.id] ?? 0 }
                                : undefined
                            }
                          >
                            <div
                              className="oui-skel-bar"
                              style={{ width: `${pct}%` }}
                            />
                          </td>
                        );
                      })}
                      {hasRowActions && (
                        <td className="is-fixed-right">
                          <div
                            className="oui-skel-bar"
                            style={{ width: "68%" }}
                          />
                        </td>
                      )}
                    </tr>
                  ))
                : !showStateOverlay
                  ? pageRows.map((row, rowIdx) => {
                      const key = getRowKey(row);
                      const isSelected = selectedKeySet.has(key);

                      return (
                        <tr
                          key={key}
                          data-row-key={key}
                          className={isSelected ? "is-selected" : undefined}
                        >
                          {selectable && (
                            <td
                              className={`is-center is-fixed-left${orderedCols.leftCount === 0 ? " is-fixed-left-last" : ""}`}
                              style={{ left: 0 }}
                            >
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isSelected}
                                aria-label={`选择第 ${rowIdx + 1} 行`}
                                className={`oui-table-cb${isSelected ? " is-checked" : ""}`}
                                onClick={() => toggleSelectRow(key)}
                              >
                                {isSelected && (
                                  <IconTick style={{ fontSize: 10 }} />
                                )}
                              </button>
                            </td>
                          )}

                          {orderedCols.entries.map(({ col, pref }, colIdx) => {
                            const isFrozenLeft = pref.frozen === "left";
                            const isLastLeft =
                              isFrozenLeft &&
                              colIdx === orderedCols.leftCount - 1;
                            const isBeforeRight =
                              hasRowActions &&
                              colIdx === orderedCols.entries.length - 1;
                            const rawVal = getColumnRawValue(col, row);

                            return (
                              <td
                                key={col.id}
                                data-col-id={col.id}
                                className={[
                                  col.align === "right"
                                    ? "is-num"
                                    : col.align === "center"
                                      ? "is-center"
                                      : "",
                                  col.isTagCell ? "is-tag-cell" : "",
                                  isFrozenLeft ? "is-fixed-left" : "",
                                  isLastLeft ? "is-fixed-left-last" : "",
                                  isBeforeRight ? "is-before-fixed-right" : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                                style={
                                  isFrozenLeft
                                    ? { left: leftOffsets[col.id] ?? 0 }
                                    : undefined
                                }
                              >
                                {col.render
                                  ? col.render(rawVal, row, rowIdx)
                                  : rawVal === null ||
                                      rawVal === undefined ||
                                      rawVal === ""
                                    ? "-"
                                    : String(rawVal)}
                              </td>
                            );
                          })}

                          {hasRowActions && rowActions && (
                            <td className="is-fixed-right">
                              <OmniRowActions
                                row={row}
                                actions={rowActions}
                                visibleCount={visibleRowActionCount}
                                getPopupContainer={getPopupContainer}
                              />
                            </td>
                          )}
                        </tr>
                      );
                    })
                  : null}
            </tbody>
          </table>

          {showStateOverlay && renderStateBox()}
        </div>

        {/* 2.5 底部分页栏 */}
        <footer className="oui-table-footer">
          {footerHint ? (
            <span style={{ fontSize: 11.5, color: "var(--oui-subtle)" }}>
              {footerHint}
            </span>
          ) : (
            <span />
          )}
          <OmniTablePagination
            total={effectiveTotal}
            page={effectivePage}
            pageSize={effectivePageSize}
            pageSizeOptions={effectivePageSizeOptions}
            onChange={handlePaginationChange}
            getPopupContainer={getPopupContainer}
          />
        </footer>
      </div>

      {/* 3. 页签内右侧 416px 精密图例字段设置抽屉 */}
      {enableColumnSettings && (
        <OmniColumnSettingsDrawer
          open={colDrawerOpen}
          columns={columns}
          prefs={activePrefs}
          defaultPrefs={defaultPrefs}
          onChange={commitColumnPrefs}
          onReset={handleColumnPrefsReset}
          onClose={() => setColDrawerOpen(false)}
          getPopupContainer={getPopupContainer}
        />
      )}
    </div>
  );
}
