import type { CSSProperties, ReactNode } from "react";

/* ============================================================================
 * omni-detail-suite · 企业级高密度平面详情页类型契约
 * ============================================================================ */

export type OmniDetailZoneTone = "brand" | "green" | "slate" | "amber" | "red";

export type OmniDetailTabItem = {
  /** 页签唯一键 */
  key: string;
  /** 页签展示标题 */
  label: ReactNode;
  /** 可选等宽数量胶囊 */
  count?: number;
  /** 是否禁用 */
  disabled?: boolean;
  /**
   * 是否为全幅平面画布（如「概览 / 360 总览」）：
   * - true 时一级 TabPane 自动退让外层 padding 为 0，避免双重留白；
   * - false（默认）时保留标准 14px 22px 24px 留白，确保内嵌列表/日志不贴边。
   */
  fullBleed?: boolean;
  /**
   * 切换至该页签时是否隐藏右侧辅助栏（审批/跟进 Rail）：
   * - 概览类 Tab 强制推荐设为 true，以释放全宽平面视图；
   * - 缺省时由 OmniDetailPage.hideRightRailTabs 或默认值控制。
   */
  hideRightRail?: boolean;
  /** 页签面板内容 */
  content: ReactNode;
};

export type OmniDetailSubTabItem = {
  key: string;
  label: ReactNode;
  count?: number;
  disabled?: boolean;
};

export type OmniDetailHeaderProps = {
  /** 主实体标题 */
  title: ReactNode;
  /** 左侧 40×40 方形实体首字/图标头像（可选） */
  avatar?: ReactNode;
  /** 标题行内紧随标题的轻量状态标签或关注星标 */
  titleExtra?: ReactNode;
  /** 标题行内紧随的业务标签组（如实体标签） */
  tags?: ReactNode;
  /** 标题下方一行元信息摘要（编码 · 类型 · 等级 · 负责人等） */
  summary?: ReactNode;
  /** 右侧主/次业务动作区（2px 商务微圆角按钮；右上角已存在的操作禁止在概览正文重复） */
  actions?: ReactNode;
  /** 点击返回箭头回调；提供时自动在顶栏最左侧渲染 28×28 无外边框返回箭头 + 1×16 细竖线 */
  onBack?: () => void;
  /** 返回按钮的无障碍名称与向下 Tooltip 文案，默认「返回列表」 */
  backTooltip?: string;
  /** 弹出层挂载容器（多页签工作区务必传入当前激活页签 DOM） */
  getPopupContainer?: () => HTMLElement;
  className?: string;
  style?: CSSProperties;
};

export type OmniDetailRightRailProps = {
  /** 上半区：审批记录等高优先级面板（与 followup 同时非空时限高 40% 独立滚动） */
  approval?: ReactNode;
  /** 下半区：跟进记录 / 动态时间轴面板 */
  followup?: ReactNode;
  /** 通用额外插槽（仅单区需求时可直接传 children） */
  children?: ReactNode;
  /** 受控折叠态 */
  collapsed?: boolean;
  /** 非受控默认折叠态，默认 false */
  defaultCollapsed?: boolean;
  /** 折叠态变更回调 */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** 辅助栏区域无障碍名称，默认「详情辅助栏」 */
  ariaLabel?: string;
  /** 折叠按钮 Tooltip 挂载容器 */
  getPopupContainer?: () => HTMLElement;
  className?: string;
  style?: CSSProperties;
};

export type OmniDetailTabBarProps = {
  tabs: ReadonlyArray<Pick<OmniDetailTabItem, "key" | "label" | "count" | "disabled">>;
  activeKey: string;
  onChange: (key: string) => void;
  /** 页签栏右侧附加区（可选） */
  extra?: ReactNode;
  /** 无障碍名称，默认「详情页签」 */
  ariaLabel?: string;
  className?: string;
};

export type OmniDetailSubTabsProps = {
  items: ReadonlyArray<OmniDetailSubTabItem>;
  activeKey: string;
  onChange: (key: string) => void;
  /**
   * 全幅通栏二级导航带模式：
   * - true 时左右自动按 --oui-detail-pad（22/18/14px）对齐通栏底线并消去底部外边距，无缝衔接上下平面层；
   * - 作为 OmniDetailOverview 直属子级渲染时亦自动启用通栏对齐，无需外包 OmniDetailSection 制造标题套娃。
   */
  bleed?: boolean;
  /** 二级子页签栏右侧附加区（如当前阶段摘要或轻量辅助动作） */
  extra?: ReactNode;
  ariaLabel?: string;
  panelId?: string;
  className?: string;
};

export type OmniDetailErrorItem = {
  /** 失败模块中文名称，如「客户概览」「信用档案」 */
  label: string;
  /** 可读错误原因 */
  message: string;
};

export type OmniDetailErrorBannerProps = {
  errors: ReadonlyArray<OmniDetailErrorItem>;
  /** 单一聚合重试回调（一次重试全部失败项） */
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
  title?: string;
  className?: string;
};

export type OmniDetailPageProps = {
  /** 详情顶栏配置（也可直接传入自定义 header 节点） */
  header?: OmniDetailHeaderProps | ReactNode;
  /** 顶部聚合反馈横幅区（如聚合请求错误条、操作结果提示等） */
  banner?: ReactNode;
  /** 一级详情页签列表 */
  tabs?: ReadonlyArray<OmniDetailTabItem>;
  /** 当前激活页签键（受控） */
  activeTabKey?: string;
  /** 默认激活页签键（非受控） */
  defaultActiveTabKey?: string;
  /** 切换一级页签回调 */
  onTabChange?: (key: string) => void;
  /** 一级 TabBar 右侧附加槽 */
  tabBarExtra?: ReactNode;
  /**
   * 需要隐藏右侧辅助栏的页签键集合（默认 ["overview", "workbench", "handling"]）：
   * 概览页与多阶段流程办理工作台主页签默认释放 100% 全宽，不挂载右侧审批与跟进栏；
   * 严禁传入空数组 [] 强行在全部页签常驻右栏挤压主画布。
   */
  hideRightRailTabs?: ReadonlyArray<string>;
  /** 右侧辅助栏配置（在未隐藏右栏的子页签下挂载） */
  rightRail?: OmniDetailRightRailProps | null;
  /** 无 Tabs 时的纯内容详情正文 */
  children?: ReactNode;
  /** 无 Tabs 时是否全幅零留白，默认 false（注入标准 14px 22px 24px 留白） */
  fullBleed?: boolean;
  /** 详情区域无障碍名称 */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

/* ---------- 概览三层平面骨架组件类型 ---------- */

export type OmniDetailKpiItem = {
  key: string;
  /** 指标标题 */
  label?: ReactNode;
  /** 指标主值或自定义内容 */
  value?: ReactNode;
  /** 单位（如「万元」「分」「笔」） */
  unit?: ReactNode;
  /** 指标底部说明文案 */
  sub?: ReactNode;
  /** 是否为主指标（首格启用 5% 品牌色渐变底高亮） */
  primary?: boolean;
  /** 自定义渲染整格内容（用于仪表盘、双指标并列或 Hover 触发器） */
  render?: () => ReactNode;
  className?: string;
};

export type OmniDetailKpiStripProps = {
  items: ReadonlyArray<OmniDetailKpiItem>;
  /** 首格宽比强调（如 1.12fr + 其余 1fr），默认 true */
  emphasizeFirst?: boolean;
  ariaLabel?: string;
  className?: string;
};

export type OmniDetailKpiHoverSlotProps = {
  /** 触发区展示内容（置于 KPI 格内，悬停或键盘聚焦弹出浮卡） */
  trigger: ReactNode;
  /** 诊断浮卡标题 */
  cardTitle: ReactNode;
  /** 浮卡右上角穿透动作（如「进入满意度详情 →」） */
  cardAction?: ReactNode;
  /** 浮卡正文内容 */
  cardContent: ReactNode;
  /** 浮卡宽度，默认 448 */
  cardWidth?: number;
  /** 弹出方向，默认 bottomLeft（避让顶部工作区页签栏） */
  position?: "bottom" | "bottomLeft" | "bottomRight" | "top" | "topLeft" | "topRight";
  /** 弹出层挂载容器（多页签环境务必传入当前激活页签容器） */
  getPopupContainer?: () => HTMLElement;
  className?: string;
};

export type OmniDetailActionSlot = {
  key: string;
  label: ReactNode;
  content: ReactNode;
  /** 鼠标悬停完整提示（单行省略时展示全文） */
  title?: string;
  /** 空值/次级弱化态 */
  muted?: boolean;
};

export type OmniDetailActionStripProps = {
  /** 焦点横带标题，如「近期行动」 */
  title: ReactNode;
  /** 左竖标色系，默认 "brand" */
  tone?: OmniDetailZoneTone;
  /** 横带中的关键槽位（以 1px 竖线自动分隔） */
  slots: ReadonlyArray<OmniDetailActionSlot>;
  /** 右侧快捷动作（如「登记联络」） */
  action?: ReactNode;
  className?: string;
};

export type OmniDetailSplitCanvasProps = {
  /** 左域（纯白底 · 动态推进与业务活跃域） */
  left: ReactNode;
  /** 右域（极淡冷灰底 #f8fafd · 静态风险、授信与主档域） */
  right: ReactNode;
  /** 左域无障碍标签 */
  leftAriaLabel?: string;
  /** 右域无障碍标签 */
  rightAriaLabel?: string;
  className?: string;
};

export type OmniDetailSectionProps = {
  /** 分区标题 */
  title: ReactNode;
  /** 3px×14px 语义左竖标颜色，默认 "brand" */
  tone?: OmniDetailZoneTone;
  /** 标题旁轻量计数胶囊或状态标签 */
  badge?: ReactNode;
  /** 右侧行内穿透链接或展开/收起动作 */
  actions?: ReactNode;
  /** 正文内容 */
  children: ReactNode;
  className?: string;
  id?: string;
};

export type OmniDetailFactItem = {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** 跨两列（适用于 3 列矩阵中的长字段） */
  span?: 2 | "full";
  /** 强调单元格（微蓝白底 + 加粗数值，适用于核心授信额度等） */
  emphasized?: boolean;
  /** 单元格值使用等宽数字/编码排版 */
  mono?: boolean;
};

export type OmniDetailFactGroup = {
  key: string;
  /** 子分组条标题（#f4f7fb 浅冷灰底 + 左竖标） */
  title?: ReactNode;
  /** 左竖标色系，默认 "brand"；外部标识/扩展组可用 "slate" */
  tone?: OmniDetailZoneTone;
  items: ReadonlyArray<OmniDetailFactItem>;
};

export type OmniDetailFactsGridProps = {
  /** 主展示分组（直接渲染） */
  groups: ReadonlyArray<OmniDetailFactGroup>;
  /** 可折叠扩展分组（默认收起，配合 expanded 控制展开） */
  extraGroups?: ReadonlyArray<OmniDetailFactGroup>;
  /** 扩展分组是否展开 */
  expanded?: boolean;
  /** 扩展分组区域 ID（用于 aria-controls 绑定） */
  extraId?: string;
  /** 网格列数，默认 3（支持 2 / 3 / 4 / 5） */
  columns?: 2 | 3 | 4 | 5;
  /** 底部紧贴矩阵的无顶边浅灰尾条（如同步状态 + 关联联系人跳转） */
  footer?: ReactNode;
  className?: string;
};

export type OmniDetailMiniColumn<T extends Record<string, unknown>> = {
  key: string;
  title: ReactNode;
  dataIndex?: keyof T & string;
  align?: "left" | "right" | "center";
  width?: number | string;
  /** 渲染单元格；若该列为实体穿透主列，可使用 .oui-detail-mini-link 按钮 */
  render?: (value: unknown, row: T, index: number) => ReactNode;
};

export type OmniDetailMiniTableProps<T extends Record<string, unknown>> = {
  columns: ReadonlyArray<OmniDetailMiniColumn<T>>;
  dataSource: ReadonlyArray<T>;
  rowKey: (keyof T & string) | ((row: T, index: number) => string | number);
  /** 行点击穿透回调（划词复制文本时自动忽略不误跳） */
  onRowClick?: (row: T, index: number) => void;
  /** 空态展示内容 */
  emptyText?: ReactNode;
  ariaLabel?: string;
  className?: string;
};

/* ---------- 平面规则门槛 / 评分核验矩阵与图纸图片预览带类型 ---------- */

export type OmniDetailCheckTone =
  | "default"
  | "pass"
  | "warn"
  | "danger"
  | "pending";

export type OmniDetailCheckItem = {
  key: string;
  /** 门槛名称或评分维度标题 */
  label: ReactNode;
  /** 判定基准或规则口径说明（如「≥ 20 万元」「账期 ≤ 60 天」） */
  rule?: ReactNode;
  /** 当前实测值或得分（如「168.0 万元」「15 / 15」），自动启用 tabular-nums 等宽排版 */
  value: ReactNode;
  /** 右侧结论标签（如 OmniStatusTag） */
  badge?: ReactNode;
  /** 语义底色与左微边提示，默认 "default"；待补填维度可用 "pending" */
  tone?: OmniDetailCheckTone;
  /** 跨两列或占满整行 */
  span?: 2 | "full";
};

export type OmniDetailCheckGridProps = {
  items: ReadonlyArray<OmniDetailCheckItem>;
  /** 网格列数，默认 2（门槛核验推荐 1 或 2 列，多维评分矩阵推荐 3 或 4 列） */
  columns?: 1 | 2 | 3 | 4;
  /** 顶部紧贴矩阵的 #f4f7fb 浅冷灰汇总头（如规则版本、免评说明或自动计分小计） */
  header?: ReactNode;
  /** 底部紧贴矩阵的无顶边浅灰尾条（如综合结论或缺失资料提示） */
  footer?: ReactNode;
  ariaLabel?: string;
  className?: string;
};

export type OmniDetailMediaItem = {
  key: string;
  /** 图纸 / 产品图片标题 */
  title: ReactNode;
  /** 缩略图 URL（未提供时自动渲染官方图标文档占位框，杜绝破图） */
  src?: string;
  /** 图片无障碍替代文本 */
  alt?: string;
  /** 次级元信息（如图纸版本、关联产品或文件大小） */
  meta?: ReactNode;
  /** 标题旁或角标轻量标签（如版本号胶囊） */
  badge?: ReactNode;
};

export type OmniDetailMediaStripProps = {
  items: ReadonlyArray<OmniDetailMediaItem>;
  /** 点击缩略图瓦片触发页签内大图预览或附件查看 */
  onPreview?: (item: OmniDetailMediaItem, index: number) => void;
  /** 空态展示内容 */
  emptyText?: ReactNode;
  ariaLabel?: string;
  className?: string;
};
