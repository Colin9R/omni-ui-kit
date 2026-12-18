import type { CSSProperties, ReactNode } from "react";
import type { OmniOrgDepartment, OmniOrgSelectionValue, OmniSelectOption } from "./types";

export type OmniTableDensity = "compact" | "normal" | "loose";

export type OmniStatusTone = "green" | "blue" | "indigo" | "amber" | "red" | "grey";

export interface OmniTableSegmentTab {
  key: string;
  label: ReactNode;
  count?: number;
  disabled?: boolean;
}

export type OmniTableSortDir = "asc" | "desc";

export interface OmniTableSort {
  columnId: string;
  dir: OmniTableSortDir;
}

export type OmniTableFilterOperator = "contains" | "eq" | "in" | "gte" | "lte";

export interface OmniTableFilterCondition {
  columnId: string;
  operator: OmniTableFilterOperator;
  value: string | number | string[];
  /** 可选展示标签（用于激活条件 Chips 条） */
  displayLabel?: string;
}

export interface OmniTableColumnFilterConfig {
  /**
   * 筛选器类型：
   * - text / number：单值或阈值输入
   * - enum：按选项量级自动三档升级（≤8 项极简直选 / 9–50 项搜索+全选+仅看已选 / >50 项远程防抖+懒加载）
   * - org-member：高基数人员/部门列直接复用 OmniOrgMemberPicker 双栏组织选人浮层
   * - custom：自定义浮层内容
   */
  type: "text" | "number" | "enum" | "org-member" | "custom";
  /** 枚举选项（须来自稳定字典接口，严禁仅从当前分页行反推） */
  options?: readonly OmniSelectOption<string>[];
  /** 高基数远程检索回调（>50 项时传入，返回分页数据与总条数） */
  remoteSearch?: (params: {
    keyword: string;
    page: number;
    pageSize: number;
  }) => Promise<{ items: OmniSelectOption<string>[]; total: number }> | { items: OmniSelectOption<string>[]; total: number };
  /** type="org-member" 时传入的部门+员工树 */
  departments?: readonly OmniOrgDepartment[];
  /** type="org-member" 选人模式，默认 "multi-user" */
  orgSelectionMode?: "single-user" | "multi-user" | "dept-and-user";
  /** type="custom" 自定义浮层渲染器 */
  renderPanel?: (ctx: {
    value: OmniTableFilterCondition | undefined;
    apply: (next: OmniTableFilterCondition | undefined) => void;
    close: () => void;
  }) => ReactNode;
}

export interface OmniTableColumn<Row extends object> {
  id: string;
  title: string;
  /** 可选：读取原始值的字段名或提取器（用于客户端排序、筛选与自适应列宽测算） */
  dataIndex?: keyof Row & string;
  getValue?: (row: Row) => unknown;
  /** 默认建议列宽（自适应模式下会按表头与本页内容在 [minWidth, maxWidth] 间动态收敛） */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  align?: "left" | "center" | "right";
  /** 左冻结或右冻结（操作列由组件内置固定在最右） */
  fixed?: "left";
  /** 是否默认锁定不可跨位拖动 */
  locked?: boolean;
  /** 是否允许隐藏（主实体名称列建议 false） */
  hideable?: boolean;
  /** 默认是否可见，默认 true */
  defaultVisible?: boolean;
  /** 是否可排序（点击列头支持多列排序与优先级序号） */
  sortable?: boolean;
  /** 表头漏斗筛选配置 */
  filter?: OmniTableColumnFilterConfig;
  /** 单元格是否承载语义 Tag（开启后单元格 text-overflow: clip，杜绝 Tag 边框外冒出孤儿 ...） */
  isTagCell?: boolean;
  /** 自定义单元格渲染 */
  render?: (value: unknown, row: Row, index: number) => ReactNode;
  /** 自适应列宽测算文本（默认取 getValue/dataIndex） */
  measureText?: (row: Row) => string;
}

export interface OmniColumnPref {
  id: string;
  visible: boolean;
  locked: boolean;
  frozen: "left" | null;
  customWidth: number | null;
}

export interface OmniRowAction<Row extends object> {
  key: string;
  label: string;
  danger?: boolean;
  disabled?: boolean | ((row: Row) => boolean);
  hidden?: boolean | ((row: Row) => boolean);
  onClick: (row: Row) => void;
}

export interface OmniTableServerPagination {
  total: number;
  page: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  onChange: (page: number, pageSize: number) => void;
}

export interface OmniTableBatchAction<Row extends object> {
  key: string;
  label: string;
  danger?: boolean;
  onClick: (selectedKeys: string[], selectedRows: Row[]) => void;
}

export interface OmniDataTableProps<Row extends object> {
  /** 列表唯一标识（用于列偏好持久化或测试定位） */
  listKey: string;
  columns: readonly OmniTableColumn<Row>[];
  dataSource: readonly Row[];
  rowKey: (keyof Row & string) | ((row: Row) => string);
  /** 列表行密度，默认 "normal" (36px) */
  density?: OmniTableDensity;
  /** 顶部统一分段状态 Tab */
  segmentTabs?: readonly OmniTableSegmentTab[];
  activeSegmentKey?: string;
  onSegmentChange?: (key: string) => void;
  /** 分段 Tab 行右侧轻量说明或扩展槽 */
  segmentExtra?: ReactNode;
  /** 顶部左侧模糊搜索 */
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (keyword: string) => void;
  /**
   * 顶部左侧特定专属快捷筛选项（严格遵守工具栏去重红线：
   * 仅放表头无对应列的视角开关如「只看关注」或全局作用域切换器如「销货组织」，
   * 严禁在此重复平铺表头已具备漏斗筛选的常规列！）
   */
  specificFilters?: ReactNode;
  /** 是否开启高级筛选入口（传入自定义浮层或使用内置多条件筛选） */
  advancedFilterEnabled?: boolean;
  /** 顶部右侧业务操作按钮（新建/导入/导出等，位于刷新/列设置双联图标组左侧） */
  actions?: ReactNode;
  /** 刷新回调（固定位于工具栏最右端双联图标组左侧） */
  onRefresh?: () => void;
  refreshLoading?: boolean;
  /** 是否启用右侧 416px 精密图例字段设置抽屉，默认 true */
  enableColumnSettings?: boolean;
  /** 受控列偏好 */
  columnPrefs?: readonly OmniColumnPref[];
  onColumnPrefsChange?: (prefs: OmniColumnPref[]) => void;
  /** 方案 A 行内操作列：外露主操作数量（默认 1，如「编辑」），其余自动收口至「更多 ⌄」贴底菜单 */
  rowActions?: readonly OmniRowAction<Row>[];
  visibleRowActionCount?: number;
  /** 行多选与动态批量操作条 */
  selectable?: boolean;
  selectedRowKeys?: readonly string[];
  onSelectionChange?: (keys: string[], rows: Row[]) => void;
  batchActions?: readonly OmniTableBatchAction<Row>[];
  /** 受控排序与筛选（服务端分页时必传，客户端分页可选） */
  sorts?: readonly OmniTableSort[];
  onSortsChange?: (sorts: OmniTableSort[]) => void;
  filters?: readonly OmniTableFilterCondition[];
  onFiltersChange?: (filters: OmniTableFilterCondition[]) => void;
  /** 服务端分页配置；省略时启用客户端分页（同样具备六件套与中间手输跳页） */
  serverPagination?: OmniTableServerPagination;
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  /** 五态支持：加载骨架屏 / 请求失败合并错误卡 / 空列表 / 筛选无结果 */
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** 自定义空态/无结果/错误插画（如接入业务自定义空态插画组件） */
  renderStateArtwork?: (variant: "empty" | "search" | "error") => ReactNode;
  emptyTitle?: ReactNode;
  emptyCaption?: ReactNode;
  emptyAction?: ReactNode;
  /** 页签内浮层挂载容器（多页签工作区必传，确保弹层与抽屉严格落于当前页签内） */
  getPopupContainer?: () => HTMLElement;
  /** 底部左侧补充说明 */
  footerHint?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
