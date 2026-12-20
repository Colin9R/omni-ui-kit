import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  IconAlertCircle,
  IconDeleteStroked,
  IconExternalOpen,
  IconFile,
  IconImage,
  IconPaperclip,
  IconPlus,
  IconRefresh,
  IconUpload,
  IconVideo,
} from "@douyinfe/semi-icons";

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
