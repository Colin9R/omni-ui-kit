import type { CSSProperties, ReactNode } from "react";
import type {
  OmniFieldBaseProps,
  OmniLabelAlign,
  OmniSize,
  OmniSlotVariant,
} from "./types";

/* ============================================================================
 * 1. 悬浮提示条与未保存关闭守卫类型
 * ============================================================================ */

/** 表单校验错误项（用于 OmniFormErrorBanner 渲染可点击跳转芯片） */
export interface OmniFormErrorItem {
  /** 错误条目唯一标识（未传时按 fieldId / sectionId / label 自动回退） */
  key?: string;
  /** 字段可读标签（如「主体名称」「联系人 1」） */
  label: string;
  /** 校验失败说明文案 */
  message: string;
  /** 目标字段容器 DOM id（用于点击芯片精准滚动并脉冲高亮） */
  fieldId?: string;
  /** 所属分区 DOM id（用于右侧目录红点联动及兜底滚动定位） */
  sectionId?: string;
}

/** 吸顶垂直堆叠容器属性 */
export interface OmniFormFloatingStackProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** 本地草稿恢复提示卡属性 */
export interface OmniFormDraftBannerProps {
  /** 标题，默认「发现未提交的本地草稿」 */
  title?: ReactNode;
  /** 草稿保存时间（如「12:18」或「保存于 12:18」） */
  savedAt?: string;
  /** 草稿内容摘要说明 */
  description?: ReactNode;
  /** 远端基础数据已变化时的额外风险提示 */
  baseChangedWarning?: ReactNode;
  /** 恢复按钮文案，默认「恢复草稿」 */
  restoreLabel?: string;
  /** 丢弃按钮文案，默认「丢弃草稿」 */
  discardLabel?: string;
  /** 点击恢复草稿回调 */
  onRestore?: () => void;
  /** 点击丢弃草稿回调 */
  onDiscard?: () => void;
  /** 是否禁用操作按钮 */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** 表单校验报错汇总条属性 */
export interface OmniFormErrorBannerProps {
  /** 自定义标题（不传时按 errors.length 自动生成） */
  title?: ReactNode;
  /** 结构化错误列表（渲染为可点击跳转芯片） */
  errors?: readonly OmniFormErrorItem[];
  /** 无结构化错误列表或需补充说明时的兜底文本/节点 */
  message?: ReactNode;
  /** 点击报错芯片跳转定位回调 */
  onJumpToField?: (item: OmniFormErrorItem) => void;
  /** 关闭报错提示条回调（传入时展示关闭按钮） */
  onClose?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** 页签内居中未保存关闭守卫弹窗属性 */
export interface OmniUnsavedGuardModalProps {
  /** 是否展示守卫弹窗 */
  open: boolean;
  /** 弹窗标题，默认「存在未保存的修改」 */
  title?: ReactNode;
  /** 提示正文 */
  description?: ReactNode;
  /** 留在本页按钮文案，默认「继续编辑」 */
  stayLabel?: string;
  /** 确认放弃按钮文案，默认「放弃修改」 */
  discardLabel?: string;
  /** 点击「继续编辑」或按 ESC 时回调 */
  onStay: () => void;
  /** 点击「放弃修改」时回调 */
  onDiscard: () => void;
  /** 按钮与字体尺寸档位，默认 "md" */
  size?: OmniSize;
  className?: string;
  style?: CSSProperties;
}

/* ============================================================================
 * 2. 全页去套框左轴表单（OmniFormPage / OmniFormSection / OmniRepeatableCardGroup）
 * ============================================================================ */

/** 全页表单右侧目录分区定义 */
export interface OmniFormSectionDef {
  /** 与 OmniFormSection 对应的分区 DOM id */
  id: string;
  /** 分区序号（如 "01"） */
  index?: string;
  /** 分区标题 */
  title: string;
}

/** 全页去套框左轴表单属性 */
export interface OmniFormPageProps {
  /** 页头主标题 */
  title: ReactNode;
  /** 页头单据/业务编码徽标 */
  codeBadge?: ReactNode;
  /** 页头右侧附加操作区 */
  headerExtra?: ReactNode;
  /** 分区目录列表（传入后自动渲染右侧粘性目录并支持滚动联动与点击平滑滚动） */
  sections?: readonly OmniFormSectionDef[];
  /** 受控当前激活分区 id */
  activeSectionId?: string;
  /** 激活分区变化回调 */
  onActiveSectionChange?: (sectionId: string) => void;
  /** 存在错误的分区 id 列表（右侧目录对应项自动亮红点） */
  errorSectionIds?: readonly string[];
  /** 右侧目录标题，默认「本页目录」 */
  tocTitle?: ReactNode;
  /** 右侧目录右上角副标注，默认「整体固定」 */
  tocMeta?: ReactNode;
  /** 右侧规范贴士卡标题 */
  tipsTitle?: ReactNode;
  /** 右侧规范贴士条目 */
  tips?: readonly ReactNode[];
  /** 右侧固定栏自定义扩展内容 */
  railExtra?: ReactNode;
  /** 吸顶本地草稿提示卡配置（null/undefined 不展示） */
  draftBanner?: OmniFormDraftBannerProps | null;
  /** 吸顶校验报错汇总条配置（null/undefined 不展示） */
  errorBanner?: OmniFormErrorBannerProps | null;
  /** 吸顶堆叠区额外自定义节点 */
  floatingExtra?: ReactNode;
  /** 是否存在未保存的脏改动 */
  dirty?: boolean;
  /** 脏态底栏状态提示 */
  dirtyText?: ReactNode;
  /** 干净态底栏状态提示 */
  cleanText?: ReactNode;
  /** 提交中状态 */
  submitting?: boolean;
  /** 禁用提交与暂存按钮（不影响取消，例如存在业务冲突阻断时） */
  submitDisabled?: boolean;
  /** 主提交按钮文案，默认「保存」 */
  submitLabel?: string;
  /** 取消按钮文案，默认「取消」 */
  cancelLabel?: string;
  /** 暂存草稿按钮文案，默认「暂存草稿」 */
  saveDraftLabel?: string;
  /** 提交回调 */
  onSubmit?: () => void;
  /** 取消回调（若 dirty && guardOnCancel 则先经守卫确认后调用） */
  onCancel?: () => void;
  /** 暂存草稿回调（传入即展示「暂存草稿」按钮） */
  onSaveDraft?: () => void;
  /** 底栏右侧附加内容 */
  footerExtra?: ReactNode;
  /** 隐藏顶部标题栏（由外部工作区头部承接时启用），默认 false */
  hideHeader?: boolean;
  /** 隐藏底部吸底保存栏，默认 false */
  hideFooter?: boolean;
  /**
   * 启用宽表明细模式（混合左轴 + 破栏通栏明细表）：
   * 上半区以 `.oui-wide-upper` 保持左轴与右侧目录随滚让位，下方 `fullBleed` 分区横跨 100% 视口全宽。
   * 默认 false（常规全页表单已默认全宽铺满容器 `max-width: none; minmax(0, 1fr) 204px`）。
   */
  wideDetail?: boolean;
  /**
   * 专注明细模式（仅 `wideDetail=true` 时生效）：
   * 纯 CSS 隐藏页头、上半区、右侧目录与非目标破栏分区（不卸载节点，完整保留草稿与撤销栈），
   * 并在顶部渲染吸顶上下文摘要条。
   */
  focusDetail?: boolean;
  /** 专注模式顶部左侧状态徽标，默认「专注明细模式」 */
  focusBadge?: ReactNode;
  /** 专注模式顶部上下文摘要（单据标题、主体、有效行数、金额合计等） */
  focusSummary?: ReactNode;
  /** 专注模式顶部退出按钮文案，默认「退出专注」 */
  exitFocusLabel?: string;
  /** 点击专注模式退出按钮回调 */
  onExitFocusDetail?: () => void;
  /** 前置标签槽风格，默认 "clean" */
  slotVariant?: OmniSlotVariant;
  /** 前置标签对齐策略，默认 "auto" */
  labelAlign?: OmniLabelAlign;
  /** 控件高度档位，默认 "md" (32px) */
  size?: OmniSize;
  /** 脏态点击取消时是否弹出未保存守卫，默认 true */
  guardOnCancel?: boolean;
  /** 守卫弹窗自定义正文 */
  guardDescription?: ReactNode;
  /** 表单分区主体 */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** 全页左轴分区属性 */
export interface OmniFormSectionProps {
  /** 分区 DOM id（与目录及错误跳转关联） */
  id: string;
  /** 左侧序号（如 "01"） */
  index?: string;
  /** 左侧分区标题 */
  title: ReactNode;
  /** 左侧分区简要说明 */
  description?: ReactNode;
  /** 序号旁微型标签（如「豁免区」「多行明细」） */
  badge?: ReactNode;
  /** 字段区栅格列数：1 / 2（默认）/ 3 */
  columns?: 1 | 2 | 3;
  /** 在 `wideDetail` 模式下破栏横跨 100% 视口全宽（取消左轴，改为顶部单行分区头），用于宽表/网格明细区 */
  fullBleed?: boolean;
  /** 标记该破栏分区为 `focusDetail` 专注目标区（专注态仅保留此分区） */
  focusTarget?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** 多行明细紧凑分组卡容器属性 */
export interface OmniRepeatableCardGroupProps<Item> {
  /** 明细行数组 */
  items: readonly Item[];
  /** 提取唯一 React key */
  getItemKey?: (item: Item, index: number) => string | number;
  /** 渲染单项内容 */
  renderItem: (item: Item, index: number) => ReactNode;
  /** 可选卡片头部渲染器（传入时自动在标准 .oui-contact-card 内分拆头部与字段网格） */
  renderCardHeader?: (item: Item, index: number) => ReactNode;
  /** 标记某项卡片进入红框错误态 */
  isItemError?: (item: Item, index: number) => boolean;
  /** 为单项卡片附加 DOM id（便于报错芯片滚动定位） */
  getItemId?: (item: Item, index: number) => string;
  /** 点击添加按钮回调（传入后在底部渲染新增行） */
  onAdd?: () => void;
  /** 添加按钮文案，默认「添加一项」 */
  addLabel?: string;
  /** 添加按钮右侧辅助提示 */
  hint?: ReactNode;
  /** 卡片网格列数（启用 renderCardHeader 时生效），默认 2 */
  cardColumns?: 1 | 2;
  /** 是否自动使用 .oui-contact-card 包裹每项，默认 true */
  wrapCard?: boolean;
  /** 只读态（隐藏添加按钮） */
  readOnly?: boolean;
  /** 禁用态（禁用添加按钮） */
  disabled?: boolean;
  /** 空列表占位节点 */
  empty?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/* ============================================================================
 * 3. 560px 页签内抽屉与主体检索回填复合组件（OmniDrawerForm / OmniLookupInput）
 * ============================================================================ */

/** 页签内右滑抽屉表单属性 */
export interface OmniDrawerFormProps {
  /** 是否展开抽屉 */
  open: boolean;
  /** 抽屉主标题 */
  title: ReactNode;
  /** 标题右侧徽标（如规格提示） */
  subtitleBadge?: ReactNode;
  /** 标题下方一句话业务说明/提示（替代正文内散乱裸文本） */
  description?: ReactNode;
  /** 抽屉宽度，默认 560 (px)；含明细子表的宽表单抽屉可使用 720-960 (px) 并配 size="md" */
  width?: number | string;
  /** 控件高度档位，默认 "lg" (34px) */
  size?: OmniSize;
  /** 标签槽视觉，默认 "clean" */
  slotVariant?: OmniSlotVariant;
  /** 标签宽度策略，默认 "auto" */
  labelAlign?: OmniLabelAlign;
  /** 是否存在未保存的脏改动 */
  dirty?: boolean;
  /** 脏态底栏提示 */
  dirtyText?: ReactNode;
  /** 干净态底栏提示 */
  cleanText?: ReactNode;
  /** 提交中状态 */
  submitting?: boolean;
  /** 禁用提交与暂存按钮（不影响取消，例如存在业务冲突阻断时） */
  submitDisabled?: boolean;
  /** 主提交按钮文案，默认「保存」 */
  submitLabel?: string;
  /** 主提交按钮无障碍名称（默认与 submitLabel 一致） */
  submitAriaLabel?: string;
  /** 取消按钮文案，默认「取消」 */
  cancelLabel?: string;
  /** 取消按钮无障碍名称 */
  cancelAriaLabel?: string;
  /** 禁用取消按钮（如文件上传或提交锁定态） */
  cancelDisabled?: boolean;
  /** 抽屉容器无障碍名称（默认取字符串 title） */
  dialogAriaLabel?: string;
  /** 关闭抽屉回调 */
  onClose: () => void;
  /** 提交表单回调 */
  onSubmit?: () => void;
  /** 抽屉顶部吸顶悬浮提示区 */
  floatingBanner?: ReactNode;
  /** 脏态尝试关闭时是否弹出内置未保存守卫，默认 true */
  guardOnClose?: boolean;
  /** 点击遮罩是否允许在非脏态直接关闭，默认 true；设为 false 时任何状态点遮罩均不关闭 */
  maskClosable?: boolean;
  /** 脏态点击遮罩时的回调（若传入则优先回调且阻止关闭；未传时若 guardOnClose 为 true 则弹出守卫） */
  onMaskBlocked?: () => void;
  /** 守卫弹窗自定义正文 */
  guardDescription?: ReactNode;
  /** 底栏操作区扩展内容 */
  footerExtra?: ReactNode;
  /** 隐藏默认底栏，默认 false */
  hideFooter?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** 抽屉内编号分区属性 */
export interface OmniDrawerSectionProps {
  /** 编号（如 "01"） */
  index?: string;
  /** 分区标题 */
  title: ReactNode;
  /** 分区简要说明（可选） */
  description?: ReactNode;
  /** 分区标题右侧扩展区 */
  extra?: ReactNode;
  /** 栅格列数：1 | 2（默认） */
  columns?: 1 | 2;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** 主体检索候选条目 */
export interface OmniLookupCandidate {
  /** 候选唯一 ID（如统一社会信用代码或记录主键） */
  id: string;
  /** 候选名称 */
  title: string;
  /** 候选等宽编码 */
  code?: string;
  /** 次级事实信息数组（如 ["法定代表人：张明远", "注册资本：5,000 万元"]） */
  subItems?: readonly string[];
  /** 右侧经营/核验状态文案 */
  statusText?: string;
  /** 状态语义色板：active 绿色 / closed 灰色 */
  statusTone?: "active" | "closed";
  /** 是否禁用（如已注销/已停用不可选） */
  disabled?: boolean;
}

/** 主体详情 Popover 单条字段 */
export interface OmniLookupDetailField {
  /** 左侧定宽 124px 字段标签 */
  label: string;
  /** 右侧字段值 */
  value: ReactNode;
  /** 是否跨两列通栏展示（如注册地址、经营范围） */
  wide?: boolean;
  /** 是否使用等宽数字/代码字体 */
  mono?: boolean;
}

/** 主体已核验摘要条配置 */
export interface OmniLookupVerifiedSummary {
  /** 核验徽标文案，默认「已选择核验主体」 */
  badgeText?: string;
  /** 状态标签（如「存续」「在业」） */
  statusText?: string;
  /** 状态色板：active 绿色 / closed 灰色 */
  statusTone?: "active" | "closed";
  /** 等宽编码（如统一社会信用代码） */
  codeText?: string;
  /** 关键事实单行摘要 */
  factsText?: string;
  /** 点击「查看详情」后 1:1 等宽 Popover 内展示的字段网格 */
  detailFields?: readonly OmniLookupDetailField[];
  /** 详情 Popover 标题，默认「主体登记信息」 */
  detailTitle?: string;
  /** 详情 Popover 内刷新回调 */
  onRefreshDetail?: () => void;
  /** 详情 Popover 内自定义扩展区（如刷新预览与确认更新） */
  detailFooter?: ReactNode;
  /** 详情 Popover 刷新按钮文案，默认「刷新信息」 */
  refreshDetailLabel?: string;
  /** 摘要条查看详情按钮文案，默认「查看详情」 */
  viewDetailLabel?: string;
  /** 详情 Popover 关闭按钮文案，默认「关闭」 */
  closeDetailLabel?: string;
  /** 摘要条重选候选按钮文案，默认「重选候选」 */
  reselectLabel?: string;
  /** 清除核验关联回调 */
  onClearVerification?: () => void;
  /** 摘要条清除按钮文案，默认「清除」 */
  clearLabel?: string;
}

/** 主体检索回填复合输入框属性 */
export interface OmniLookupInputProps extends OmniFieldBaseProps {
  /** 受控输入值 */
  value?: string;
  /** 非受控默认值 */
  defaultValue?: string;
  /** 输入变更回调 */
  onChange?: (value: string) => void;
  /** 输入占位文案 */
  placeholder?: string;
  /** 右侧融合动作按钮文案，默认「检索」 */
  actionLabel?: string;
  /** 仅禁用右侧检索按钮（如上游未接入时保留输入框可编辑但禁止触发检索） */
  actionDisabled?: boolean;
  /** 检索加载态 */
  loading?: boolean;
  /** 候选条目列表 */
  candidates?: readonly OmniLookupCandidate[];
  /** 当前已选中候选 ID */
  selectedCandidateId?: string | null;
  /** 候选浮层顶部左侧说明 */
  candidateHint?: string;
  /** 候选浮层顶部右侧计数文案 */
  candidateCountText?: string;
  /** 无候选结果提示 */
  emptyCandidateText?: ReactNode;
  /** 触发检索回调 */
  onSearch?: (keyword: string) => void;
  /** 选中某候选回调 */
  onSelectCandidate?: (candidate: OmniLookupCandidate) => void;
  /** 是否显示清除输入按钮，默认 true */
  clearable?: boolean;
  /** 清空输入回调 */
  onClear?: () => void;
  /** 已核验摘要条配置（null 渲染未核验虚线提示条；undefined 不渲染摘要条） */
  verifiedSummary?: OmniLookupVerifiedSummary | null;
  /** 候选浮层列表 aria-label，默认「主体候选列表」 */
  candidatesAriaLabel?: string;
  /** 未核验虚线提示文案 */
  unverifiedHint?: ReactNode;
  /** 未核验态右侧附加操作（如编辑态刷新工商信息） */
  unverifiedExtra?: ReactNode;
  /** 未核验状态右侧按钮文案（默认沿用 actionLabel） */
  emptyActionLabel?: string;
  /** 输入框原生 id */
  id?: string;
  /** 输入框原生 name */
  name?: string;
  /** 受控候选浮层显隐 */
  candidatesOpen?: boolean;
  /** 候选浮层显隐变化回调 */
  onCandidatesOpenChange?: (open: boolean) => void;
}
