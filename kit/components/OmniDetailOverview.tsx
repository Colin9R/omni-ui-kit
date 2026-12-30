import { IconImage } from "@douyinfe/semi-icons";
import { Popover } from "@douyinfe/semi-ui";
import { Fragment, useId, type CSSProperties, type ReactNode } from "react";
import type {
  OmniDetailActionStripProps,
  OmniDetailCheckGridProps,
  OmniDetailFactGroup,
  OmniDetailFactsGridProps,
  OmniDetailKpiHoverSlotProps,
  OmniDetailKpiStripProps,
  OmniDetailMediaStripProps,
  OmniDetailMiniTableProps,
  OmniDetailSectionProps,
  OmniDetailSplitCanvasProps,
} from "./OmniDetail.types";

/* ============================================================================
 * 1. OmniDetailOverview · 三层全宽平面概览根容器（零套娃卡片）
 * ============================================================================ */

export function OmniDetailOverview({
  children,
  ariaLabel = "详情总览",
  className,
}: {
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <section
      className={
        className ? `oui-detail-overview ${className}` : "oui-detail-overview"
      }
      aria-label={ariaLabel}
    >
      {children}
    </section>
  );
}

/* ============================================================================
 * 2. OmniDetailKpiStrip · Layer 1 顶部全宽 KPI 一体指标带
 * ============================================================================ */

export function OmniDetailKpiStrip({
  items,
  emphasizeFirst = true,
  ariaLabel = "核心经营指标",
  className,
}: OmniDetailKpiStripProps) {
  const cols = Math.max(1, items.length);
  const shouldEmphasize = emphasizeFirst && cols > 1;
  const style = {
    "--oui-kpi-cols": String(cols),
    "--oui-kpi-rest-cols": String(Math.max(1, cols - 1)),
  } as CSSProperties;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={style}
      className={[
        "oui-detail-kpi-strip",
        shouldEmphasize ? "is-first-emphasized" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {items.map((item) => {
        const isCustom = typeof item.render === "function";
        const cellClass = [
          "oui-detail-kpi-cell",
          item.primary ? "is-primary" : "",
          isCustom ? "is-flush" : "",
          item.className ?? "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div key={item.key} className={cellClass}>
            {isCustom ? (
              item.render!()
            ) : (
              <>
                {item.label != null && (
                  <span className="oui-detail-kpi-label">{item.label}</span>
                )}
                {item.value != null && (
                  <strong className="oui-detail-kpi-value">
                    {item.value}
                    {item.unit != null && (
                      <em className="oui-detail-kpi-unit">{item.unit}</em>
                    )}
                  </strong>
                )}
                {item.sub != null && (
                  <small className="oui-detail-kpi-sub">{item.sub}</small>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 3. OmniDetailKpiHoverSlot · 指标格 Hover / 聚焦诊断浮卡（次级明细渐进披露）
 * ============================================================================ */

export function OmniDetailKpiHoverSlot({
  trigger,
  cardTitle,
  cardAction,
  cardContent,
  cardWidth = 448,
  position = "bottomLeft",
  getPopupContainer,
  className,
}: OmniDetailKpiHoverSlotProps) {
  return (
    <Popover
      trigger="hover"
      position={position}
      showArrow
      mouseEnterDelay={120}
      mouseLeaveDelay={160}
      getPopupContainer={getPopupContainer}
      className="oui-portal oui-detail-hover-portal"
      content={
        <section
          className="oui-portal oui-detail-hover-card"
          data-oui-portal="1"
          style={{ width: cardWidth }}
          aria-label={typeof cardTitle === "string" ? cardTitle : "诊断详情"}
        >
          <header className="oui-detail-hover-card-head">
            <h3 className="oui-detail-hover-card-title">{cardTitle}</h3>
            {cardAction}
          </header>
          <div className="oui-detail-hover-card-body">{cardContent}</div>
        </section>
      }
    >
      <div
        tabIndex={0}
        className={
          className
            ? `oui-detail-hover-trigger ${className}`
            : "oui-detail-hover-trigger"
        }
      >
        {trigger}
      </div>
    </Popover>
  );
}

/* ============================================================================
 * 4. OmniDetailActionStrip · Layer 2 全宽浅蓝焦点行动横带
 * ============================================================================ */

export function OmniDetailActionStrip({
  title,
  tone = "brand",
  slots,
  action,
  className,
}: OmniDetailActionStripProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={
        className
          ? `oui-detail-action-strip ${className}`
          : "oui-detail-action-strip"
      }
    >
      <div className="oui-detail-action-heading">
        <span
          className={`oui-detail-zone-bar is-${tone}`}
          aria-hidden="true"
        />
        <h2 id={headingId}>{title}</h2>
      </div>
      <div className="oui-detail-action-slots">
        {slots.map((slot, index) => (
          <Fragment key={slot.key}>
            {index > 0 && (
              <span className="oui-detail-action-sep" aria-hidden="true" />
            )}
            <div className="oui-detail-action-slot">
              <span className="oui-detail-action-slot-label">{slot.label}</span>
              <strong
                title={slot.title}
                className={
                  slot.muted
                    ? "oui-detail-action-slot-value is-muted"
                    : "oui-detail-action-slot-value"
                }
              >
                {slot.content}
              </strong>
            </div>
          </Fragment>
        ))}
      </div>
      {action && <div className="oui-detail-action-cta">{action}</div>}
    </section>
  );
}

/* ============================================================================
 * 5. OmniDetailSplitCanvas · Layer 3 贯穿中轴十字双域
 *    - 左域：纯白底（动态推进与经营活跃域，1.18fr）
 *    - 右域：极淡冷灰底 #f8fafd（静态风险、授信与主档域，0.82fr）
 * ============================================================================ */

export function OmniDetailSplitCanvas({
  left,
  right,
  leftAriaLabel = "业务推进域",
  rightAriaLabel = "主档与风险域",
  className,
}: OmniDetailSplitCanvasProps) {
  return (
    <div
      className={
        className ? `oui-detail-cross ${className}` : "oui-detail-cross"
      }
    >
      <div className="oui-detail-left-domain" aria-label={leftAriaLabel}>
        {left}
      </div>
      <div className="oui-detail-right-domain" aria-label={rightAriaLabel}>
        {right}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. OmniDetailSection · 平面分区（3px 语义左竖标 + 1px 通栏分割）
 * ============================================================================ */

export function OmniDetailSection({
  title,
  tone = "brand",
  badge,
  actions,
  children,
  className,
  id,
}: OmniDetailSectionProps) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={
        className ? `oui-detail-section ${className}` : "oui-detail-section"
      }
    >
      <div className="oui-detail-section-head">
        <div className="oui-detail-section-heading">
          <span
            className={`oui-detail-zone-bar is-${tone}`}
            aria-hidden="true"
          />
          <h2 id={headingId}>{title}</h2>
          {badge}
        </div>
        {actions && <div className="oui-detail-section-actions">{actions}</div>}
      </div>
      <div className="oui-detail-section-body">{children}</div>
    </section>
  );
}

/* ============================================================================
 * 7. OmniDetailFactsGrid · 结构化 1px 网格只读档案矩阵 + 子分组条 + 折叠扩展
 * ============================================================================ */

function renderFactGroups(
  groups: ReadonlyArray<OmniDetailFactGroup>,
  columns: number,
  continuation: boolean,
) {
  const style = { "--oui-facts-cols": String(columns) } as CSSProperties;
  return (
    <dl
      style={style}
      className={
        continuation
          ? "oui-detail-facts-grid is-continuation"
          : "oui-detail-facts-grid"
      }
    >
      {groups.map((group) => (
        <Fragment key={group.key}>
          {group.title != null && (
            <div
              className={`oui-detail-facts-group-row is-${group.tone ?? "brand"}`}
            >
              {group.title}
            </div>
          )}
          {group.items.map((item) => {
            const cellClass = [
              "oui-detail-fact-cell",
              item.span === 2 ? "is-span-2" : "",
              item.span === "full" ? "is-full" : "",
              item.emphasized ? "is-emph" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <div key={item.key} className={cellClass}>
                <dt className="oui-detail-fact-label">{item.label}</dt>
                <dd
                  className={
                    item.mono
                      ? "oui-detail-fact-value is-mono"
                      : "oui-detail-fact-value"
                  }
                >
                  {item.value}
                </dd>
              </div>
            );
          })}
        </Fragment>
      ))}
    </dl>
  );
}

export function OmniDetailFactsGrid({
  groups,
  extraGroups,
  expanded = false,
  extraId,
  columns = 3,
  footer,
  className,
}: OmniDetailFactsGridProps) {
  return (
    <div
      className={
        className
          ? `oui-detail-facts-wrap ${className}`
          : "oui-detail-facts-wrap"
      }
    >
      {renderFactGroups(groups, columns, false)}
      {extraGroups && extraGroups.length > 0 && (
        <div id={extraId} hidden={!expanded}>
          {expanded && renderFactGroups(extraGroups, columns, true)}
        </div>
      )}
      {footer && <div className="oui-detail-facts-footer">{footer}</div>}
    </div>
  );
}

/* ============================================================================
 * 8. OmniDetailMiniTable · 详情内嵌子表（完整 1px 横竖网格线 + 点击穿透）
 * ============================================================================ */

export function OmniDetailMiniTable<T extends Record<string, unknown>>({
  columns,
  dataSource,
  rowKey,
  onRowClick,
  emptyText = "暂无记录",
  ariaLabel,
  className,
}: OmniDetailMiniTableProps<T>) {
  if (dataSource.length === 0) {
    return (
      <div
        className={
          className
            ? `oui-detail-mini-empty ${className}`
            : "oui-detail-mini-empty"
        }
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div
      className={
        className
          ? `oui-detail-mini-table-wrap ${className}`
          : "oui-detail-mini-table-wrap"
      }
    >
      <table className="oui-detail-mini-table" aria-label={ariaLabel}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                style={col.width != null ? { width: col.width } : undefined}
                className={
                  col.align === "right"
                    ? "is-align-right"
                    : col.align === "center"
                      ? "is-align-center"
                      : undefined
                }
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dataSource.map((row, rowIdx) => {
            const key =
              typeof rowKey === "function"
                ? rowKey(row, rowIdx)
                : String(row[rowKey] ?? rowIdx);
            return (
              <tr
                key={key}
                className={
                  onRowClick
                    ? "oui-detail-mini-row is-clickable"
                    : "oui-detail-mini-row"
                }
                onClick={
                  onRowClick
                    ? () => {
                        if (window.getSelection?.()?.toString()) return;
                        onRowClick(row, rowIdx);
                      }
                    : undefined
                }
              >
                {columns.map((col) => {
                  const raw = col.dataIndex ? row[col.dataIndex] : undefined;
                  const content = col.render
                    ? col.render(raw, row, rowIdx)
                    : (raw as ReactNode);
                  return (
                    <td
                      key={col.key}
                      className={
                        col.align === "right"
                          ? "is-align-right"
                          : col.align === "center"
                            ? "is-align-center"
                            : undefined
                      }
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ============================================================================
 * 9. OmniDetailCheckGrid · 1px 平面规则门槛 / 多维评分核验矩阵（零套娃小卡片）
 * ============================================================================ */

export function OmniDetailCheckGrid({
  items,
  columns = 2,
  header,
  footer,
  ariaLabel = "规则核验与评分矩阵",
  className,
}: OmniDetailCheckGridProps) {
  const style = { "--oui-check-cols": String(columns) } as CSSProperties;

  return (
    <div
      className={
        className
          ? `oui-detail-check-wrap ${className}`
          : "oui-detail-check-wrap"
      }
    >
      {header && <div className="oui-detail-check-header">{header}</div>}
      <div
        role="list"
        aria-label={ariaLabel}
        style={style}
        className={
          header
            ? "oui-detail-check-grid has-header"
            : "oui-detail-check-grid"
        }
      >
        {items.map((item) => {
          const tone = item.tone ?? "default";
          const cellClass = [
            "oui-detail-check-cell",
            tone !== "default" ? `is-${tone}` : "",
            item.span === 2 ? "is-span-2" : "",
            item.span === "full" ? "is-full" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div key={item.key} role="listitem" className={cellClass}>
              <div className="oui-detail-check-main">
                <span className="oui-detail-check-label">{item.label}</span>
                {item.rule != null && (
                  <small className="oui-detail-check-rule">{item.rule}</small>
                )}
              </div>
              <div className="oui-detail-check-side">
                <strong className="oui-detail-check-value">{item.value}</strong>
                {item.badge != null && (
                  <span className="oui-detail-check-badge">{item.badge}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {footer && <div className="oui-detail-check-footer">{footer}</div>}
    </div>
  );
}

/* ============================================================================
 * 10. OmniDetailMediaStrip · 1px 平面图纸 / 产品图片缩略图预览带
 * ============================================================================ */

export function OmniDetailMediaStrip({
  items,
  onPreview,
  emptyText = "暂无关联图纸或图片",
  ariaLabel = "图纸与产品图片列表",
  className,
}: OmniDetailMediaStripProps) {
  if (items.length === 0) {
    return (
      <div
        className={
          className
            ? `oui-detail-mini-empty ${className}`
            : "oui-detail-mini-empty"
        }
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div
      role="list"
      aria-label={ariaLabel}
      className={
        className
          ? `oui-detail-media-strip ${className}`
          : "oui-detail-media-strip"
      }
    >
      {items.map((item, idx) => {
        const altText =
          item.alt ??
          (typeof item.title === "string" ? item.title : `附件 ${idx + 1}`);
        const thumb = item.src ? (
          <img
            src={item.src}
            alt={altText}
            loading="lazy"
            className="oui-detail-media-img"
          />
        ) : (
          <span className="oui-detail-media-placeholder" aria-hidden="true">
            <IconImage size="large" />
          </span>
        );

        const body = (
          <>
            <div className="oui-detail-media-thumb">{thumb}</div>
            <div className="oui-detail-media-copy">
              <div className="oui-detail-media-title-row">
                <span className="oui-detail-media-title">{item.title}</span>
                {item.badge != null && (
                  <span className="oui-detail-media-badge">{item.badge}</span>
                )}
              </div>
              {item.meta != null && (
                <small className="oui-detail-media-meta">{item.meta}</small>
              )}
            </div>
          </>
        );

        if (onPreview) {
          return (
            <div key={item.key} role="listitem" className="oui-detail-media-item">
              <button
                type="button"
                className="oui-detail-media-card is-interactive"
                onClick={() => onPreview(item, idx)}
              >
                {body}
              </button>
            </div>
          );
        }

        return (
          <div
            key={item.key}
            role="listitem"
            className="oui-detail-media-item"
          >
            <div className="oui-detail-media-card">{body}</div>
          </div>
        );
      })}
    </div>
  );
}
