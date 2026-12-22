import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from "react";
import { Popover } from "@douyinfe/semi-ui";
import {
  IconAlertCircle,
  IconChevronDown,
  IconClose,
  IconDeleteStroked,
  IconEdit,
  IconExternalOpen,
  IconFile,
  IconImage,
  IconPaperclip,
  IconPlus,
  IconRefresh,
  IconTick,
  IconUpload,
  IconVideo,
} from "@douyinfe/semi-icons";

type SemiPopoverStyle = ComponentProps<typeof Popover>["style"];

const CLEAN_POPOVER_STYLE: SemiPopoverStyle = {
  padding: 0,
  background: "transparent",
  boxShadow: "none",
  border: "none",
};

export type OmniUploadIconKind =
  | "file"
  | "image"
  | "video"
  | "document"
  | "spreadsheet";

export interface OmniUploadFileItem {
  key?: string;
  name: string;
  url?: string;
  size?: number;
  ext?: string;
  kind?: OmniUploadIconKind;
  /** 可选链接文案覆盖（例如仅保存 URL 时展示「查看当前文件」） */
  linkLabel?: string;
}

export interface OmniFileUploadProps {
  /**
   * 上传形态：
   * - "dropzone"（默认）：融合浅灰顶栏 + 点击/拖拽虚线上传区 + 已传文件紧凑条（抽屉/表单单多附件首选）
   * - "row"：紧凑单行文档清单项（适合商品视频/图档/详情/2D预览或审批详情内「替换附件」）
   */
  variant?: "dropzone" | "row";
  /** 字段名称 / 文档标题 */
  label?: ReactNode;
  /** 必填星号 */
  required?: boolean;
  /** 格式与体积说明（如「支持 PNG、JPG、PDF，单文件不超过 100MB」） */
  hint?: ReactNode;
  /** 顶栏右侧附加内容（dropzone 模式） */
  headerExtra?: ReactNode;
  /** 原生 accept 过滤 */
  accept?: string;
  /** 是否允许多选 */
  multiple?: boolean;
  /** 允许最大文件数（仅作展示计数与达到上限时隐藏新增区） */
  maxCount?: number;
  /** 禁用态 */
  disabled?: boolean;
  /** 是否处于真实上传进行中 */
  uploading?: boolean;
  /** 上传进行中文案（默认「上传中…」） */
  uploadingText?: string;
  /**
   * 真实上传进度（0-100）。
   * 严禁编造匀速假进度：无真实字节进度时传 undefined/null，组件仅渲染不确定态微光轨与「上传中…」。
   */
  progress?: number | null;
  /** 已上传文件列表 */
  items?: readonly OmniUploadFileItem[];
  /** 错误提示（role="alert"） */
  error?: ReactNode;
  /** 失败重试回调（可选） */
  onRetry?: () => void;
  retryLabel?: string;
  /** 选文件或拖拽释放后的回调 */
  onSelectFiles: (files: File[]) => void;
  /** 移除指定已上传文件 */
  onRemove?: (item: OmniUploadFileItem, index: number) => void;
  /** 移除按钮可见文案（默认 dropzone="清除"，row="移除"） */
  removeLabel?: string | ((item: OmniUploadFileItem, index: number) => string);
  /** 移除按钮 aria-label（保持无障碍与业务自动化测试稳定） */
  removeAriaLabel?: string | ((item: OmniUploadFileItem, index: number) => string);
  /** 触发区主文案 */
  triggerLabel?: string;
  /** 单文件已上传时的替换按钮文案（默认「替换」） */
  replaceLabel?: string;
  /** 替换按钮 aria-label */
  replaceAriaLabel?: string;
  /** 视觉隐藏原生 <input type="file"> 的 aria-label（确保键盘/读屏与单测 user.upload 稳定命中） */
  inputAriaLabel?: string;
  /** 可选原生 input id */
  inputId?: string;
  /** row 模式可选前置媒体预览区（如 <video controls />） */
  previewMedia?: ReactNode;
  /** row 模式空态说明 */
  emptyText?: ReactNode;
  /** 文件图标类型 */
  iconKind?: OmniUploadIconKind;
  className?: string;
  style?: CSSProperties;
}

export interface OmniImageUploadProps {
  /** 已上传图片地址 */
  value?: string;
  /** 瓦片按钮无障碍标签 */
  label: string;
  /** 预览图 alt 文本 */
  previewAlt?: string;
  /** 隐藏文件输入框无障碍标签 */
  fileInputLabel?: string;
  /** 空态提示文案（默认「选择图片」） */
  placeholderText?: string;
  /** 悬停替换提示文案（默认「更换图片」） */
  replaceHintText?: string;
  /** 原生 accept 过滤 */
  accept?: string;
  /** 瓦片边长（px，默认 96） */
  size?: number;
  /** 禁用态 */
  disabled?: boolean;
  /** 是否处于真实上传进行中 */
  uploading?: boolean;
  /** 上传中文案（默认「上传中…」） */
  uploadingText?: string;
  /** 真实上传进度（0-100）；无真实来源时保持 undefined，严禁假进度 */
  progress?: number | null;
  /** 内联错误提示 */
  error?: ReactNode;
  /** 选图或拖拽图片释放回调 */
  onSelectFile: (file: File) => void;
  /** 可选清除回调 */
  onClear?: () => void;
  clearAriaLabel?: string;
  /** 可选附加到图片瓦片按钮的业务兼容类名 */
  tileClassName?: string;
  className?: string;
  style?: CSSProperties;
}

export interface OmniImageWallItem {
  key: string;
  url: string;
  alt?: string;
  name?: string;
}

export interface OmniImageWallUploadProps {
  /** 已上传图片集合 */
  items: readonly OmniImageWallItem[];
  /** 最大张数（如 5） */
  maxCount?: number;
  /** 首张是否展示「主图」徽标（默认 true） */
  showPrimaryBadge?: boolean;
  primaryBadgeText?: string;
  /** 原生 accept */
  accept?: string;
  /** 是否允许多选（默认 true） */
  multiple?: boolean;
  disabled?: boolean;
  uploading?: boolean;
  uploadingText?: string;
  /** 真实上传进度（0-100） */
  progress?: number | null;
  /** 添加瓦片文案（默认「添加图片」） */
  addLabel?: string;
  /** 隐藏文件输入 aria-label（默认「上传图片」） */
  inputAriaLabel?: string;
  /** 选图或拖拽图片释放回调 */
  onSelectFiles: (files: File[]) => void;
  /** 前移/后移排序回调 */
  onMove?: (index: number, direction: -1 | 1) => void;
  /** 删除指定图片回调 */
  onRemove?: (index: number) => void;
  getMovePrevAriaLabel?: (item: OmniImageWallItem, index: number) => string;
  getMoveNextAriaLabel?: (item: OmniImageWallItem, index: number) => string;
  getRemoveAriaLabel?: (item: OmniImageWallItem, index: number) => string;
  error?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export type OmniUploadCategoryTone =
  | "blue"
  | "cyan"
  | "amber"
  | "green"
  | "purple"
  | "orange"
  | "grey"
  | "red";

export interface OmniUploadCategoryDef<K extends string = string> {
  /** 分类唯一键值 */
  key: K;
  /** 分类展示名称（如「需求附件」「方案说明」「评审资料」） */
  label: string;
  /** 空槽引导副文案（如「需求、BOM、工况图」） */
  hint?: string;
  /** 语义色调，默认依次按蓝 / 青 / 琥珀 / 绿 / 紫 / 灰分配 */
  tone?: OmniUploadCategoryTone;
  /** 分类专属 accept，省略时继承组件级 accept */
  accept?: string;
  /** 单个分类可选数量上限 */
  maxCount?: number;
  /** 隐藏原生 <input type="file"> 的无障碍名覆盖（默认 `上传${label}`） */
  inputAriaLabel?: string;
}

export interface OmniCategorizedUploadItem<K extends string = string> {
  key: string;
  /** 所属分类键 */
  category: K;
  /** 展示名称（支持行内改名） */
  title: string;
  /** 原始文件名（用于推断文件类型微标及空标题兜底） */
  fileName?: string | null;
  /** 文件大小（字节） */
  size?: number | null;
  /** 可选扩展名 */
  ext?: string | null;
  /** 可选 MIME 类型 */
  mimeType?: string | null;
  /** 可选直接外链（无 onPreview 时点击文件名打开） */
  url?: string | null;
  /** 可选行内辅助元信息（如版本号 V1） */
  meta?: ReactNode;
}

export interface OmniCategorizedUploadProps<K extends string = string> {
  /** 区块标题（如「方案附件资料」） */
  label?: ReactNode;
  /** 必填星号 */
  required?: boolean;
  /** 顶栏标题旁简短引导说明 */
  description?: ReactNode;
  /** 顶栏右侧格式与体积限制说明 */
  hint?: ReactNode;
  /** 顶栏右侧自定义附加内容 */
  headerExtra?: ReactNode;
  /** 固定分类直传槽定义（每槽各自承担 1 列窄热区，彻底消除上传前选分类与通栏过宽） */
  categories: readonly OmniUploadCategoryDef<K>[];
  /** 已上传附件列表 */
  items: readonly OmniCategorizedUploadItem<K>[];
  /**
   * 桌面端并排列数（默认自动：2 类→2 列、3 类→3 列、4 类→4 列、≥5 类→3 列自动换行），
   * 与全页 3 列/2 列表单栅格保持 0px 竖线齐平。
   */
  columns?: 1 | 2 | 3 | 4;
  /** 总附件数上限 */
  maxCount?: number;
  /** 是否允许多选文件（默认 true） */
  multiple?: boolean;
  /** 通用文件格式 accept */
  accept?: string;
  /** 禁用态 */
  disabled?: boolean;
  /** 是否处于真实上传中：可传 boolean 或当前正在上传的目标分类键 */
  uploading?: boolean | K | null;
  /** 上传中文案（默认「上传中…」） */
  uploadingText?: string;
  /** 真实上传字节进度（0-100），无真实来源时传 null/undefined 渲染不确定态微光轨 */
  progress?: number | null;
  /** 内联错误告警（role="alert"） */
  error?: ReactNode;
  /** 错误重试回调 */
  onRetry?: () => void;
  retryLabel?: string;
  /** 在指定分类槽选文件或拖拽释放后的回调 */
  onSelectFiles: (category: K, files: File[]) => void;
  /** 切换附件分类回调（支持跨栏拖拽与贴底「换类」浮层双路径） */
  onChangeCategory?: (item: OmniCategorizedUploadItem<K>, nextCategory: K) => void;
  /** 行内就地修改附件展示名回调 */
  onRename?: (item: OmniCategorizedUploadItem<K>, nextTitle: string) => void;
  /** 预览回调 */
  onPreview?: (item: OmniCategorizedUploadItem<K>) => void;
  /** 移除回调 */
  onRemove?: (item: OmniCategorizedUploadItem<K>) => void;
  /** 卡片行内附加渲染（如版本号编辑等扩展信息） */
  renderItemExtra?: (item: OmniCategorizedUploadItem<K>) => ReactNode;
  /** 换类贴底浮层挂载容器（多页签工作区传当前页签容器） */
  getPopupContainer?: () => HTMLElement;
  /** 槽位右上角按钮文案（默认「上传」） */
  uploadButtonLabel?: string;
  /** 预览按钮文案（默认「预览」） */
  previewLabel?: string;
  /** 换类按钮文案（默认「换类」） */
  changeCategoryLabel?: string;
  /** 自定义空槽提示主文案 */
  getEmptyDropLabel?: (category: OmniUploadCategoryDef<K>) => string;
  /** 自定义有文件时的底部继续添加文案 */
  getContinueDropLabel?: (category: OmniUploadCategoryDef<K>) => string;
  /** 是否启用跨栏拖拽换分类（默认随 onChangeCategory 自动开启） */
  draggableBetweenCategories?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function formatOmniUploadSize(bytes?: number): string {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
    return "";
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferIconKind(
  explicit?: OmniUploadIconKind,
  extOrName?: string,
): OmniUploadIconKind {
  if (explicit) return explicit;
  const raw = (extOrName ?? "").toLowerCase();
  const ext = raw.includes(".") ? raw.split(".").pop() ?? "" : raw;
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(ext)) {
    return "image";
  }
  if (["mp4", "mov", "webm", "avi"].includes(ext)) {
    return "video";
  }
  if (["xls", "xlsx", "csv"].includes(ext)) {
    return "spreadsheet";
  }
  if (["pdf", "doc", "docx", "txt", "dwg", "dxf"].includes(ext)) {
    return "document";
  }
  return "file";
}

function renderUploadKindIcon(kind: OmniUploadIconKind) {
  switch (kind) {
    case "image":
      return <IconImage size="small" />;
    case "video":
      return <IconVideo size="small" />;
    case "document":
    case "spreadsheet":
      return <IconFile size="small" />;
    default:
      return <IconPaperclip size="small" />;
  }
}

function clampProgress(value?: number | null): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

function OmniUploadProgressBar({
  uploading,
  uploadingText,
  progress,
}: {
  uploading: boolean;
  uploadingText: string;
  progress?: number | null;
}) {
  if (!uploading) return null;
  const pct = clampProgress(progress);
  return (
    <div className="oui-upload-progress" role="status" aria-live="polite">
      <div className="oui-upload-progress-track">
        <div
          className={[
            "oui-upload-progress-fill",
            pct === null ? "is-indeterminate" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={pct !== null ? { width: `${pct}%` } : undefined}
        />
      </div>
      <span className="oui-upload-progress-label">
        {pct !== null ? `${uploadingText} ${Math.round(pct)}%` : uploadingText}
      </span>
    </div>
  );
}

/**
 * 严格遵循《页面友好加载交互规范》图片模糊转清晰入场：
 * 初始模糊 14px，在图片 onLoad 完成后触发 700ms 平滑过渡至清晰（filter: blur(0)），
 * 避免图片尚未解码就结束过渡变成瞬间弹出。
 */
export function OmniProgressiveImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLoaded(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      const raf = requestAnimationFrame(() => setLoaded(true));
      return () => cancelAnimationFrame(raf);
    }
    return undefined;
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={[
        "oui-upload-progressive-img",
        loaded ? "is-sharp" : "is-blur-enter",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      onLoad={() => {
        requestAnimationFrame(() => setLoaded(true));
      }}
      onError={() => {
        setLoaded(true);
      }}
    />
  );
}

export function OmniFileUpload({
  variant = "dropzone",
  label,
  required = false,
  hint,
  headerExtra,
  accept,
  multiple = false,
  maxCount,
  disabled = false,
  uploading = false,
  uploadingText = "上传中…",
  progress,
  items = [],
  error,
  onRetry,
  retryLabel = "重试",
  onSelectFiles,
  onRemove,
  removeLabel,
  removeAriaLabel,
  triggerLabel,
  replaceLabel = "替换",
  replaceAriaLabel,
  inputAriaLabel,
  inputId,
  previewMedia,
  emptyText,
  iconKind,
  className,
  style,
}: OmniFileUploadProps) {
  const autoId = useId();
  const resolvedInputId = inputId ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const isBusy = disabled || uploading;
  const hasItems = items.length > 0;
  const atLimit = typeof maxCount === "number" && items.length >= maxCount;
  const resolvedAriaLabel =
    inputAriaLabel ?? (typeof label === "string" ? `上传${label}` : "上传文件");

  const openPicker = useCallback(() => {
    if (isBusy) return;
    inputRef.current?.click();
  }, [isBusy]);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    if (files.length > 0) {
      onSelectFiles(files);
    }
    event.currentTarget.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (!isBusy && !dragActive) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (isBusy) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      onSelectFiles(multiple ? files : [files[0]]);
    }
  };

  const resolveRemoveLabel = (item: OmniUploadFileItem, index: number) => {
    if (typeof removeLabel === "function") return removeLabel(item, index);
    if (removeLabel) return removeLabel;
    return variant === "row" ? "移除" : "清除";
  };

  const resolveRemoveAria = (item: OmniUploadFileItem, index: number) => {
    if (typeof removeAriaLabel === "function") {
      return removeAriaLabel(item, index);
    }
    if (removeAriaLabel) return removeAriaLabel;
    return `${resolveRemoveLabel(item, index)}${typeof label === "string" ? label : item.name}`;
  };

  const nativeInput = (
    <input
      ref={inputRef}
      id={resolvedInputId}
      className="oui-upload-native-input"
      type="file"
      aria-label={resolvedAriaLabel}
      accept={accept}
      multiple={multiple}
      disabled={isBusy}
      tabIndex={-1}
      onChange={handleInputChange}
    />
  );

  if (variant === "row") {
    const resolvedIconKind = inferIconKind(iconKind, items[0]?.ext ?? items[0]?.name);
    const defaultBtnLabel = hasItems
      ? triggerLabel ?? `替换${typeof label === "string" ? label : "文件"}`
      : triggerLabel ?? `上传${typeof label === "string" ? label : "文件"}`;

    return (
      <div
        className={[
          "oui-root",
          "oui-upload-row",
          error ? "is-error" : "",
          dragActive ? "is-drag-over" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={style}
        data-oui="1"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {nativeInput}
        <div className="oui-upload-row-main">
          <div className="oui-upload-row-meta">
            <span className="oui-upload-kind-badge" aria-hidden="true">
              {renderUploadKindIcon(resolvedIconKind)}
            </span>
            <div className="oui-upload-row-text">
              {label && (
                <div className="oui-upload-row-title">
                  {required && (
                    <span className="oui-req" aria-hidden="true">
                      *
                    </span>
                  )}
                  <span>{label}</span>
                </div>
              )}
              {hint && <div className="oui-upload-row-hint">{hint}</div>}
            </div>
          </div>

          <div className="oui-upload-row-actions">
            {hasItems ? (
              items.map((item, index) => (
                <span
                  key={item.key ?? `${item.name}-${index}`}
                  className="oui-upload-row-file-pill"
                >
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="oui-upload-file-link"
                      title={item.name}
                    >
                      <span className="oui-upload-file-name">
                        {item.linkLabel ?? item.name}
                      </span>
                      <IconExternalOpen size="extra-small" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="oui-upload-file-name" title={item.name}>
                      {item.linkLabel ?? item.name}
                    </span>
                  )}
                  {onRemove && !isBusy && (
                    <button
                      type="button"
                      className="oui-upload-text-btn is-danger"
                      aria-label={resolveRemoveAria(item, index)}
                      onClick={() => onRemove(item, index)}
                    >
                      {resolveRemoveLabel(item, index)}
                    </button>
                  )}
                </span>
              ))
            ) : emptyText ? (
              <span className="oui-upload-row-empty">{emptyText}</span>
            ) : null}

            <button
              type="button"
              className="oui-upload-trigger-btn"
              disabled={isBusy}
              onClick={openPicker}
            >
              <IconUpload size="small" aria-hidden="true" />
              <span>{uploading ? uploadingText : defaultBtnLabel}</span>
            </button>
          </div>
        </div>

        {previewMedia && (
          <div className="oui-upload-row-preview">{previewMedia}</div>
        )}

        <OmniUploadProgressBar
          uploading={uploading}
          uploadingText={uploadingText}
          progress={progress}
        />

        {error && (
          <div className="oui-upload-error" role="alert">
            <IconAlertCircle size="small" aria-hidden="true" />
            <span>{error}</span>
            {onRetry && (
              <button
                type="button"
                className="oui-upload-text-btn"
                onClick={onRetry}
              >
                {retryLabel}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const showDropzone = !hasItems || (multiple && !atLimit);

  return (
    <div
      className={[
        "oui-root",
        "oui-upload-card",
        error ? "is-error" : "",
        disabled ? "is-disabled" : "",
        dragActive ? "is-drag-over" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {nativeInput}

      {(label || headerExtra || typeof maxCount === "number") && (
        <div className="oui-upload-header">
          <label className="oui-upload-header-title" htmlFor={resolvedInputId}>
            {required && (
              <span className="oui-req" aria-hidden="true">
                *
              </span>
            )}
            <span>{label}</span>
          </label>
          <span className="oui-upload-header-right">
            {headerExtra}
            {typeof maxCount === "number" && (
              <span className="oui-upload-count">
                {`${items.length} / ${maxCount}`}
              </span>
            )}
          </span>
        </div>
      )}

      <div className="oui-upload-card-body">
        {showDropzone && (
          <button
            type="button"
            className={[
              "oui-upload-dropzone",
              dragActive ? "is-drag-over" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={isBusy}
            onClick={openPicker}
          >
            <span className="oui-upload-dropzone-icon" aria-hidden="true">
              <IconUpload size="default" />
            </span>
            <span className="oui-upload-dropzone-copy">
              <span className="oui-upload-dropzone-primary">
                {uploading
                  ? uploadingText
                  : triggerLabel ?? "点击或拖拽文件到此处上传"}
              </span>
              {hint && <span className="oui-upload-dropzone-hint">{hint}</span>}
            </span>
          </button>
        )}

        {hasItems && (
          <div className="oui-upload-file-list">
            {items.map((item, index) => {
              const kind = inferIconKind(item.kind ?? iconKind, item.ext ?? item.name);
              const formattedSize = formatOmniUploadSize(item.size);
              return (
                <div
                  key={item.key ?? `${item.name}-${index}`}
                  className="oui-upload-file-item"
                >
                  <span className="oui-upload-kind-badge" aria-hidden="true">
                    {renderUploadKindIcon(kind)}
                  </span>
                  <div className="oui-upload-file-info">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="oui-upload-file-link"
                        title={item.name}
                      >
                        <span className="oui-upload-file-name">
                          {item.linkLabel ?? item.name}
                        </span>
                        <IconExternalOpen size="extra-small" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="oui-upload-file-name" title={item.name}>
                        {item.linkLabel ?? item.name}
                      </span>
                    )}
                    {formattedSize && (
                      <span className="oui-upload-file-size">{formattedSize}</span>
                    )}
                  </div>
                  <div className="oui-upload-file-actions">
                    {!multiple && !isBusy && (
                      <button
                        type="button"
                        className="oui-upload-text-btn"
                        aria-label={
                          replaceAriaLabel ??
                          `替换${typeof label === "string" ? label : item.name}`
                        }
                        onClick={openPicker}
                      >
                        <IconRefresh size="extra-small" aria-hidden="true" />
                        <span>{replaceLabel}</span>
                      </button>
                    )}
                    {onRemove && !isBusy && (
                      <button
                        type="button"
                        className="oui-upload-text-btn is-danger"
                        aria-label={resolveRemoveAria(item, index)}
                        onClick={() => onRemove(item, index)}
                      >
                        <IconDeleteStroked size="extra-small" aria-hidden="true" />
                        <span>{resolveRemoveLabel(item, index)}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {!multiple && hint && (
              <div className="oui-upload-subhint">{hint}</div>
            )}
          </div>
        )}

        <OmniUploadProgressBar
          uploading={uploading}
          uploadingText={uploadingText}
          progress={progress}
        />

        {error && (
          <div className="oui-upload-error" role="alert">
            <IconAlertCircle size="small" aria-hidden="true" />
            <span>{error}</span>
            {onRetry && (
              <button
                type="button"
                className="oui-upload-text-btn"
                onClick={onRetry}
              >
                {retryLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function OmniImageUpload({
  value,
  label,
  previewAlt,
  fileInputLabel,
  placeholderText = "选择图片",
  replaceHintText = "更换图片",
  accept = "image/jpeg,image/png,image/gif,image/webp,image/bmp",
  size = 96,
  disabled = false,
  uploading = false,
  uploadingText = "上传中…",
  progress,
  error,
  onSelectFile,
  onClear,
  clearAriaLabel,
  tileClassName,
  className,
  style,
}: OmniImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const isBusy = disabled || uploading;
  const pct = clampProgress(progress);

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (isBusy) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) onSelectFile(file);
  };

  return (
    <div
      className={["oui-root", "oui-upload-image-root", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
    >
      <div className="oui-upload-image-stage">
        <button
          type="button"
          className={[
            "oui-upload-image-tile",
            tileClassName ?? "",
            value ? "has-value" : "",
            dragActive ? "is-drag-over" : "",
            error ? "is-error" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ width: size, height: size }}
          aria-label={label}
          aria-busy={uploading}
          title={label}
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (!isBusy) setDragActive(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
        >
          {value ? (
            <>
              <OmniProgressiveImage
                src={value}
                alt={previewAlt ?? label}
                className="oui-upload-image-preview"
              />
              {!uploading && !disabled && (
                <span className="oui-upload-image-hover" aria-hidden="true">
                  {replaceHintText}
                </span>
              )}
            </>
          ) : (
            <span className="oui-upload-image-empty" aria-hidden="true">
              <IconPlus size="large" />
              <span>{placeholderText}</span>
            </span>
          )}
          {uploading && (
            <span className="oui-upload-image-status">
              <span>
                {pct !== null
                  ? `${uploadingText} ${Math.round(pct)}%`
                  : uploadingText}
              </span>
              <span className="oui-upload-image-progress-track">
                <span
                  className={[
                    "oui-upload-progress-fill",
                    pct === null ? "is-indeterminate" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={pct !== null ? { width: `${pct}%` } : undefined}
                />
              </span>
            </span>
          )}
        </button>

        {value && onClear && !isBusy && (
          <button
            type="button"
            className="oui-upload-text-btn is-danger oui-upload-image-clear"
            aria-label={clearAriaLabel ?? `清除${label}`}
            onClick={onClear}
          >
            清除
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        className="oui-upload-native-input"
        type="file"
        aria-label={fileInputLabel ?? label}
        tabIndex={-1}
        accept={accept}
        disabled={isBusy}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onSelectFile(file);
          event.currentTarget.value = "";
        }}
      />

      {error && (
        <div className="oui-upload-error" role="alert">
          <IconAlertCircle size="small" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function OmniImageWallUpload({
  items,
  maxCount,
  showPrimaryBadge = true,
  primaryBadgeText = "主图",
  accept = "image/jpeg,image/png,image/gif,image/webp",
  multiple = true,
  disabled = false,
  uploading = false,
  uploadingText = "上传中…",
  progress,
  addLabel = "添加图片",
  inputAriaLabel = "上传图片",
  onSelectFiles,
  onMove,
  onRemove,
  getMovePrevAriaLabel,
  getMoveNextAriaLabel,
  getRemoveAriaLabel,
  error,
  className,
  style,
}: OmniImageWallUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const isBusy = disabled || uploading;
  const canAdd = typeof maxCount !== "number" || items.length < maxCount;

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (isBusy) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      onSelectFiles(multiple ? files : [files[0]]);
    }
  };

  return (
    <div
      className={["oui-root", "oui-upload-wall-root", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
    >
      <input
        ref={inputRef}
        className="oui-upload-native-input"
        type="file"
        aria-label={inputAriaLabel}
        accept={accept}
        multiple={multiple}
        disabled={isBusy}
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          if (files.length > 0) onSelectFiles(files);
          event.currentTarget.value = "";
        }}
      />

      <div className="oui-upload-wall-grid">
        {items.map((item, index) => (
          <article key={item.key} className="oui-upload-wall-card">
            <div className="oui-upload-wall-thumb">
              <OmniProgressiveImage
                src={item.url}
                alt={item.alt ?? `图片 ${index + 1}`}
                className="oui-upload-wall-img"
              />
              {showPrimaryBadge && index === 0 && (
                <span className="oui-upload-primary-badge">
                  {primaryBadgeText}
                </span>
              )}
            </div>
            {(onMove || onRemove) && (
              <div className="oui-upload-wall-actions">
                {onMove && (
                  <>
                    <button
                      type="button"
                      className="oui-upload-wall-act"
                      disabled={isBusy || index === 0}
                      aria-label={
                        getMovePrevAriaLabel
                          ? getMovePrevAriaLabel(item, index)
                          : `图片 ${index + 1} 前移`
                      }
                      onClick={() => onMove(index, -1)}
                    >
                      前移
                    </button>
                    <span className="oui-upload-wall-sep" aria-hidden="true" />
                    <button
                      type="button"
                      className="oui-upload-wall-act"
                      disabled={isBusy || index === items.length - 1}
                      aria-label={
                        getMoveNextAriaLabel
                          ? getMoveNextAriaLabel(item, index)
                          : `图片 ${index + 1} 后移`
                      }
                      onClick={() => onMove(index, 1)}
                    >
                      后移
                    </button>
                  </>
                )}
                {onMove && onRemove && (
                  <span className="oui-upload-wall-sep" aria-hidden="true" />
                )}
                {onRemove && (
                  <button
                    type="button"
                    className="oui-upload-wall-act is-danger"
                    disabled={isBusy}
                    aria-label={
                      getRemoveAriaLabel
                        ? getRemoveAriaLabel(item, index)
                        : `删除图片 ${index + 1}`
                    }
                    onClick={() => onRemove(index)}
                  >
                    删除
                  </button>
                )}
              </div>
            )}
          </article>
        ))}

        {canAdd && (
          <button
            type="button"
            className={[
              "oui-upload-wall-add",
              dragActive ? "is-drag-over" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              if (!isBusy) setDragActive(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
          >
            <IconPlus size="large" aria-hidden="true" />
            <span>{uploading ? uploadingText : addLabel}</span>
            {typeof maxCount === "number" && (
              <span className="oui-upload-wall-count">
                {`${items.length}/${maxCount}`}
              </span>
            )}
          </button>
        )}
      </div>

      <OmniUploadProgressBar
        uploading={uploading}
        uploadingText={uploadingText}
        progress={progress}
      />

      {error && (
        <div className="oui-upload-error" role="alert">
          <IconAlertCircle size="small" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

const DEFAULT_CATEGORY_TONES: readonly OmniUploadCategoryTone[] = [
  "blue",
  "cyan",
  "amber",
  "green",
  "purple",
  "grey",
];

type FileExtTone = "pdf" | "xls" | "cad" | "img" | "doc" | "other";

function resolveFileExtBadge(
  ext?: string | null,
  fileName?: string | null,
  mimeType?: string | null,
): { label: string; tone: FileExtTone } {
  const rawExt = (ext ?? "").replace(/^\./, "").trim().toLowerCase();
  const fromName = (() => {
    const clean = (fileName ?? "").trim();
    const dot = clean.lastIndexOf(".");
    return dot > 0 && dot < clean.length - 1 ? clean.slice(dot + 1).toLowerCase() : "";
  })();
  const resolved = rawExt || fromName;
  const mime = (mimeType ?? "").toLowerCase();

  if (resolved === "pdf" || mime === "application/pdf") {
    return { label: "PDF", tone: "pdf" };
  }
  if (["xls", "xlsx", "csv"].includes(resolved) || mime.includes("sheet") || mime.includes("excel")) {
    return { label: resolved === "csv" ? "CSV" : "XLS", tone: "xls" };
  }
  if (["dwg", "dxf", "step", "stp", "igs", "iges", "stl"].includes(resolved)) {
    return { label: resolved.slice(0, 3).toUpperCase(), tone: "cad" };
  }
  if (
    ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg", "avif"].includes(resolved) ||
    mime.startsWith("image/")
  ) {
    return { label: "IMG", tone: "img" };
  }
  if (["doc", "docx", "txt", "md"].includes(resolved) || mime.includes("word")) {
    return { label: "DOC", tone: "doc" };
  }
  return {
    label: (resolved.slice(0, 3) || "FILE").toUpperCase(),
    tone: "other",
  };
}

/**
 * 分类直传窄槽附件上传组件（方案 3 标准形态）：
 * - 按业务固定分类并排渲染等宽窄槽（默认自动匹配 2/3/4 列，≥5 类按 3 列自动折行），彻底消除「上传前先选分类」与「通栏上传框过宽」两大痛点；
 * - 每一槽位独立承接点击上传与外部文件拖入，直接归属对应分类；
 * - 已传附件支持跨栏拖拽换分类、Semi 贴底浮层「换类」、行内就地改名、在线预览与移除；
 * - 100% 使用 `@douyinfe/semi-icons` 与 `.oui-root[data-oui="1"]` / `.oui-portal[data-oui-portal="1"]` 防污染双锁。
 */
export function OmniCategorizedUpload<K extends string = string>({
  label,
  required = false,
  description,
  hint,
  headerExtra,
  categories,
  items,
  columns,
  maxCount,
  multiple = true,
  accept,
  disabled = false,
  uploading = false,
  uploadingText = "上传中…",
  progress,
  error,
  onRetry,
  retryLabel = "重试",
  onSelectFiles,
  onChangeCategory,
  onRename,
  onPreview,
  onRemove,
  renderItemExtra,
  getPopupContainer,
  uploadButtonLabel = "上传",
  previewLabel = "预览",
  changeCategoryLabel = "换类",
  getEmptyDropLabel,
  getContinueDropLabel,
  draggableBetweenCategories,
  className,
  style,
}: OmniCategorizedUploadProps<K>) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const [dragOverCategory, setDragOverCategory] = useState<K | null>(null);
  const [draggingItemKey, setDraggingItemKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [menuOpenKey, setMenuOpenKey] = useState<string | null>(null);

  const isGlobalUploading = uploading === true;
  const uploadingCategory =
    typeof uploading === "string" && uploading.length > 0 ? (uploading as K) : null;
  const anyUploading = isGlobalUploading || uploadingCategory !== null;
  const isBusy = disabled || anyUploading;
  const globalAtLimit = typeof maxCount === "number" && items.length >= maxCount;
  const canDragBetween =
    (draggableBetweenCategories ?? Boolean(onChangeCategory)) &&
    Boolean(onChangeCategory) &&
    categories.length > 1 &&
    !isBusy;

  const resolvedColumns: 1 | 2 | 3 | 4 =
    columns ??
    (categories.length <= 1
      ? 1
      : categories.length === 2
        ? 2
        : categories.length === 4
          ? 4
          : 3);

  const resolvePopupContainer = useCallback(() => {
    if (getPopupContainer) return getPopupContainer();
    return rootRef.current?.ownerDocument.body ?? document.body;
  }, [getPopupContainer]);

  useEffect(() => {
    if (!editingKey) return;
    const node = renameInputRef.current;
    if (node) {
      node.focus();
      node.select();
    }
  }, [editingKey]);

  const startRename = (item: OmniCategorizedUploadItem<K>) => {
    if (isBusy || !onRename) return;
    setMenuOpenKey(null);
    setEditingKey(item.key);
    setEditingDraft(item.title || item.fileName || "");
  };

  const commitRename = (item: OmniCategorizedUploadItem<K>) => {
    const trimmed = editingDraft.trim();
    setEditingKey(null);
    if (trimmed && trimmed !== item.title && onRename) {
      onRename(item, trimmed);
    }
  };

  const cancelRename = () => {
    setEditingKey(null);
    setEditingDraft("");
  };

  const openSlotPicker = (category: K, blocked: boolean) => {
    if (isBusy || blocked) return;
    inputRefs.current[category]?.click();
  };

  const handleSlotInputChange = (category: K, event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    if (files.length > 0) {
      onSelectFiles(category, multiple ? files : [files[0]!]);
    }
    event.currentTarget.value = "";
  };

  const handleSlotDragOver = (category: K, blocked: boolean, event: DragEvent<HTMLElement>) => {
    if (isBusy) return;
    const isInternalMove = Boolean(draggingItemKey);
    if (!isInternalMove && blocked) return;
    event.preventDefault();
    if (dragOverCategory !== category) {
      setDragOverCategory(category);
    }
  };

  const handleSlotDragLeave = (category: K, event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      if (dragOverCategory === category) {
        setDragOverCategory(null);
      }
    }
  };

  const handleSlotDrop = (category: K, blocked: boolean, event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragOverCategory(null);
    if (isBusy) return;

    const movedKey = draggingItemKey || event.dataTransfer?.getData("text/plain") || "";
    if (movedKey && onChangeCategory) {
      const targetItem = items.find((item) => item.key === movedKey);
      setDraggingItemKey(null);
      if (targetItem && targetItem.category !== category) {
        onChangeCategory(targetItem, category);
      }
      return;
    }

    if (blocked) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      onSelectFiles(category, multiple ? files : [files[0]!]);
    }
  };

  const categoryToneMap = new Map<K, OmniUploadCategoryTone>();
  categories.forEach((cat, idx) => {
    categoryToneMap.set(
      cat.key,
      cat.tone ?? DEFAULT_CATEGORY_TONES[idx % DEFAULT_CATEGORY_TONES.length]!,
    );
  });

  const knownCategories = new Set<K>(categories.map((cat) => cat.key));
  const fallbackCategory = categories[0]?.key;

  return (
    <div
      ref={rootRef}
      className={[
        "oui-root",
        "oui-cat-upload",
        disabled ? "is-disabled" : "",
        error ? "is-error" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-oui="1"
    >
      {(label || description || hint || headerExtra || typeof maxCount === "number") && (
        <div className="oui-cat-upload-bar">
          <div className="oui-cat-upload-bar-left">
            {label && (
              <span className="oui-cat-upload-title">
                {required && (
                  <span className="oui-req" aria-hidden="true">
                    *
                  </span>
                )}
                <span>{label}</span>
              </span>
            )}
            {description && <span className="oui-cat-upload-desc">{description}</span>}
          </div>
          <div className="oui-cat-upload-bar-right">
            {hint && <span className="oui-cat-upload-hint">{hint}</span>}
            {headerExtra}
            <span className="oui-upload-count">
              {typeof maxCount === "number"
                ? `共 ${items.length} / ${maxCount}`
                : `共 ${items.length} 份`}
            </span>
          </div>
        </div>
      )}

      <div
        className={`oui-cat-upload-grid is-cols-${resolvedColumns}`}
        role="group"
        aria-label={typeof label === "string" ? label : "分类附件上传"}
      >
        {categories.map((cat) => {
          const tone = categoryToneMap.get(cat.key) ?? "blue";
          const slotItems = items.filter((item) =>
            knownCategories.has(item.category)
              ? item.category === cat.key
              : cat.key === fallbackCategory,
          );
          const slotAtLimit =
            globalAtLimit ||
            (typeof cat.maxCount === "number" && slotItems.length >= cat.maxCount);
          const isSlotUploading = uploadingCategory === cat.key;
          const isDragTarget = dragOverCategory === cat.key;
          const resolvedAriaLabel = cat.inputAriaLabel ?? `上传${cat.label}`;
          const emptyDropText = getEmptyDropLabel
            ? getEmptyDropLabel(cat)
            : `点击或拖入${cat.label}`;
          const continueDropText = getContinueDropLabel
            ? getContinueDropLabel(cat)
            : `拖入或继续添加${cat.label}`;

          return (
            <div
              key={cat.key}
              className={[
                "oui-cat-slot",
                isDragTarget ? "is-drag-over" : "",
                slotAtLimit ? "is-at-limit" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-category={cat.key}
              onDragOver={(e) => handleSlotDragOver(cat.key, slotAtLimit, e)}
              onDragLeave={(e) => handleSlotDragLeave(cat.key, e)}
              onDrop={(e) => handleSlotDrop(cat.key, slotAtLimit, e)}
            >
              <input
                ref={(node) => {
                  inputRefs.current[cat.key] = node;
                }}
                className="oui-upload-native-input"
                type="file"
                aria-label={resolvedAriaLabel}
                accept={cat.accept ?? accept}
                multiple={multiple}
                disabled={isBusy || slotAtLimit}
                tabIndex={-1}
                onChange={(e) => handleSlotInputChange(cat.key, e)}
              />

              <div className="oui-cat-slot-head">
                <div className="oui-cat-slot-head-left">
                  <span className={`oui-cat-pill is-${tone}`}>{cat.label}</span>
                  <span className="oui-cat-slot-count">
                    {typeof cat.maxCount === "number"
                      ? `${slotItems.length}/${cat.maxCount}`
                      : slotItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  className="oui-cat-add-btn"
                  disabled={isBusy || slotAtLimit}
                  aria-label={`上传${cat.label}`}
                  onClick={() => openSlotPicker(cat.key, slotAtLimit)}
                >
                  <IconPlus size="extra-small" aria-hidden="true" />
                  <span>{uploadButtonLabel}</span>
                </button>
              </div>

              <div className="oui-cat-slot-body">
                {slotItems.length === 0 ? (
                  <button
                    type="button"
                    className="oui-cat-empty-drop"
                    disabled={isBusy || slotAtLimit}
                    onClick={() => openSlotPicker(cat.key, slotAtLimit)}
                  >
                    <span className="oui-cat-empty-primary">{emptyDropText}</span>
                    {cat.hint && <span className="oui-cat-empty-hint">{cat.hint}</span>}
                  </button>
                ) : (
                  <>
                    <div className="oui-cat-item-list">
                      {slotItems.map((item) => {
                        const displayName = item.title || item.fileName || "未命名附件";
                        const extBadge = resolveFileExtBadge(
                          item.ext,
                          item.fileName ?? item.title,
                          item.mimeType,
                        );
                        const sizeText =
                          typeof item.size === "number"
                            ? formatOmniUploadSize(item.size)
                            : "";
                        const isEditing = editingKey === item.key;
                        const isDragging = draggingItemKey === item.key;
                        const canMoveCategory =
                          Boolean(onChangeCategory) && categories.length > 1 && !isBusy;
                        const menuOpen = menuOpenKey === item.key;

                        const categoryMenu = canMoveCategory ? (
                          <div
                            className="oui-portal oui-cat-menu"
                            data-oui-portal="1"
                            role="menu"
                            aria-label={`调整「${displayName}」的分类`}
                          >
                            {categories.map((option) => {
                              const optTone = categoryToneMap.get(option.key) ?? "blue";
                              const isSelected = option.key === item.category;
                              return (
                                <button
                                  key={option.key}
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={isSelected}
                                  className={[
                                    "oui-cat-menu-opt",
                                    isSelected ? "is-selected" : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" ")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuOpenKey(null);
                                    if (!isSelected && onChangeCategory) {
                                      onChangeCategory(item, option.key);
                                    }
                                  }}
                                >
                                  <span className="oui-cat-menu-opt-left">
                                    <span
                                      className={`oui-cat-dot is-${optTone}`}
                                      aria-hidden="true"
                                    />
                                    <span>{option.label}</span>
                                  </span>
                                  {isSelected && (
                                    <span className="oui-cat-menu-check" aria-hidden="true">
                                      <IconTick size="small" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : null;

                        return (
                          <div
                            key={item.key}
                            className={[
                              "oui-cat-item",
                              isDragging ? "is-dragging" : "",
                              canDragBetween && !isEditing ? "is-draggable" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            draggable={canDragBetween && !isEditing}
                            onDragStart={(e) => {
                              if (!canDragBetween || isEditing) return;
                              setMenuOpenKey(null);
                              setDraggingItemKey(item.key);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", item.key);
                            }}
                            onDragEnd={() => {
                              setDraggingItemKey(null);
                              setDragOverCategory(null);
                            }}
                          >
                            <span
                              className={`oui-cat-ext-badge is-${extBadge.tone}`}
                              aria-hidden="true"
                            >
                              {extBadge.label}
                            </span>

                            <div className="oui-cat-item-info">
                              {isEditing ? (
                                <input
                                  ref={renameInputRef}
                                  type="text"
                                  className="oui-cat-rename-input"
                                  value={editingDraft}
                                  maxLength={200}
                                  aria-label={`编辑附件名称 ${displayName}`}
                                  onChange={(e) => setEditingDraft(e.target.value)}
                                  onBlur={() => commitRename(item)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      commitRename(item);
                                    } else if (e.key === "Escape") {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      cancelRename();
                                    }
                                  }}
                                />
                              ) : onPreview ? (
                                <button
                                  type="button"
                                  className="oui-cat-item-name is-clickable"
                                  title={
                                    canDragBetween
                                      ? `${displayName}（点击预览，可拖拽至其他分类槽）`
                                      : `${displayName}（点击预览）`
                                  }
                                  disabled={disabled}
                                  onClick={() => onPreview(item)}
                                >
                                  {displayName}
                                </button>
                              ) : item.url ? (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="oui-cat-item-name is-clickable"
                                  title={displayName}
                                >
                                  {displayName}
                                </a>
                              ) : (
                                <span className="oui-cat-item-name" title={displayName}>
                                  {displayName}
                                </span>
                              )}

                              <div className="oui-cat-item-sub">
                                {sizeText && <span className="oui-cat-item-size">{sizeText}</span>}
                                {item.meta && (
                                  <>
                                    {sizeText && (
                                      <span className="oui-cat-sub-dot" aria-hidden="true">
                                        ·
                                      </span>
                                    )}
                                    <span className="oui-cat-item-meta">{item.meta}</span>
                                  </>
                                )}
                                {onPreview && (
                                  <>
                                    {(sizeText || item.meta) && (
                                      <span className="oui-cat-sub-dot" aria-hidden="true">
                                        ·
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="oui-cat-sub-link"
                                      disabled={disabled}
                                      onClick={() => onPreview(item)}
                                    >
                                      {previewLabel}
                                    </button>
                                  </>
                                )}
                                {canMoveCategory && (
                                  <>
                                    {(sizeText || item.meta || onPreview) && (
                                      <span className="oui-cat-sub-dot" aria-hidden="true">
                                        ·
                                      </span>
                                    )}
                                    <Popover
                                      trigger="custom"
                                      visible={menuOpen}
                                      onClickOutSide={() => setMenuOpenKey(null)}
                                      position="bottomLeft"
                                      spacing={4}
                                      autoAdjustOverflow
                                      showArrow={false}
                                      closeOnEsc
                                      onEscKeyDown={() => setMenuOpenKey(null)}
                                      getPopupContainer={resolvePopupContainer}
                                      style={CLEAN_POPOVER_STYLE}
                                      content={categoryMenu}
                                    >
                                      <button
                                        type="button"
                                        className="oui-cat-sub-btn"
                                        aria-haspopup="menu"
                                        aria-expanded={menuOpen}
                                        aria-label={`更换「${displayName}」的分类`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setMenuOpenKey((prev) =>
                                            prev === item.key ? null : item.key,
                                          );
                                        }}
                                      >
                                        <span>{changeCategoryLabel}</span>
                                        <IconChevronDown size="extra-small" aria-hidden="true" />
                                      </button>
                                    </Popover>
                                  </>
                                )}
                              </div>

                              {renderItemExtra && (
                                <div className="oui-cat-item-extra">{renderItemExtra(item)}</div>
                              )}
                            </div>

                            <div className="oui-cat-item-ops">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    className="oui-cat-icon-btn"
                                    aria-label="确认修改名称"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => commitRename(item)}
                                  >
                                    <IconTick size="extra-small" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="oui-cat-icon-btn is-muted"
                                    aria-label="取消修改名称"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={cancelRename}
                                  >
                                    <IconClose size="extra-small" aria-hidden="true" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  {onRename && !isBusy && (
                                    <button
                                      type="button"
                                      className="oui-cat-icon-btn is-muted"
                                      aria-label={`重命名 ${displayName}`}
                                      title="重命名"
                                      onClick={() => startRename(item)}
                                    >
                                      <IconEdit size="extra-small" aria-hidden="true" />
                                    </button>
                                  )}
                                  {onRemove && !isBusy && (
                                    <button
                                      type="button"
                                      className="oui-cat-icon-btn is-danger"
                                      aria-label={`移除 ${displayName}`}
                                      title="移除"
                                      onClick={() => onRemove(item)}
                                    >
                                      <IconClose size="extra-small" aria-hidden="true" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {!slotAtLimit && !disabled && (
                      <button
                        type="button"
                        className="oui-cat-mini-drop"
                        disabled={isBusy}
                        onClick={() => openSlotPicker(cat.key, slotAtLimit)}
                      >
                        <IconPlus size="extra-small" aria-hidden="true" />
                        <span>{continueDropText}</span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {isSlotUploading && (
                <div className="oui-cat-slot-progress">
                  <OmniUploadProgressBar
                    uploading
                    uploadingText={uploadingText}
                    progress={progress}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isGlobalUploading && (
        <OmniUploadProgressBar
          uploading
          uploadingText={uploadingText}
          progress={progress}
        />
      )}

      {error && (
        <div className="oui-upload-error" role="alert">
          <IconAlertCircle size="small" aria-hidden="true" />
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              className="oui-upload-text-btn"
              onClick={onRetry}
            >
              {retryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
