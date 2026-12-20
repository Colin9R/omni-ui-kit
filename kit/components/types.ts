import type { CSSProperties, ReactNode } from "react";

/** 三档标准高度：sm 28px（工具栏）/ md 32px（全页表单默认）/ lg 34px（抽屉） */
export type OmniSize = "sm" | "md" | "lg";

/** 标签槽风格：clean 纯白底 + 1px×14px 细竖线（默认）；tint 浅灰标签槽 #f6f8fb */
export type OmniSlotVariant = "clean" | "tint";

/** 标签宽度：auto 按字贴合（默认）；fixed 定宽齐平 86px */
export type OmniLabelAlign = "auto" | "fixed";

/** 字段共享外观属性 */
export interface OmniFieldBaseProps {
  /** 框内前置标签文字（建议控制在 2–5 个汉字） */
  label: ReactNode;
  /** 必填红星 */
  required?: boolean;
  /** 高度档位，默认 "md" (32px) */
  size?: OmniSize;
  /** 标签槽视觉，默认 "clean"（纯白底 + 中间 1px×14px 细竖线） */
  slotVariant?: OmniSlotVariant;
  /** 标签宽度对齐策略，默认 "auto"（按字贴合） */
  labelAlign?: OmniLabelAlign;
  /** 校验错误提示文案（非空即点亮红框与底部报错文案） */
  error?: string;
  /** 辅助说明文字 */
  help?: string;
  /** 禁用态 */
  disabled?: boolean;
  /** 只读态 */
  readOnly?: boolean;
  /** 自定义外层类名 */
  className?: string;
  /** 自定义外层样式 */
  style?: CSSProperties;
  /** 无障碍名称 */
  "aria-label"?: string;
  /** 浮层挂载容器（多页签工作区可传入当前页签容器） */
  getPopupContainer?: () => HTMLElement;
}

export interface OmniSelectOption<V extends string | number = string> {
  value: V;
  label: string;
  /** 可选右侧副说明 */
  sub?: string;
  /** 可选右侧胶囊徽标（如「默认」） */
  badge?: string;
  /** 可选语义状态色圆点 */
  dotColor?: string;
  /** 可选分组标题 */
  group?: string;
  disabled?: boolean;
}

export interface OmniTreeNode {
  id: string;
  label: string;
  disabled?: boolean;
  children?: OmniTreeNode[];
}

export type OmniAvatarTone = "brand" | "green" | "amber" | "indigo";

export interface OmniOrgMember {
  id: string;
  name: string;
  role?: string;
  code?: string;
  avatarTone?: OmniAvatarTone;
}

export interface OmniOrgDepartment {
  id: string;
  name: string;
  children?: OmniOrgDepartment[];
  members?: OmniOrgMember[];
}

export interface OmniOrgSelectionValue {
  departmentIds: string[];
  memberIds: string[];
}

export interface OmniCascaderNode {
  value: string;
  label: string;
  disabled?: boolean;
  children?: OmniCascaderNode[];
}
