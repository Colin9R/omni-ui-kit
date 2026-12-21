# 变更记录

## v1.1.0

- 抽屉和未保存确认框增加焦点约束与关闭后的焦点恢复。多选、树选、级联和选人支持[键盘导航与选择](./README.md#键盘操作)。
- `OmniDatePicker` 和 `OmniDateRangePicker` 支持 `Alt + ↓` 打开日历，`Esc` 仅关闭日历并返回输入框。`Tab` 可切换区间起止日期，离开控件时收起日历。
- 修复 `OmniSelect` 限宽时长选项被直接截断的问题，文字末尾显示省略号，保留右侧勾选图标。
- 将 React 与 React DOM 的 peer 范围收紧到 19.x，将 Semi UI 和 Semi Icons 固定到 2.105.2。原先依赖 React 18 或其他 Semi 版本的宿主需先评估升级。
- 迁移 Semi 下拉宽度补丁，覆盖 ES 和 CJS。旧补丁引用了 Semi Foundation 未提供的 `getElementZoom`，现改用浮层容器的 CSS 缩放值，缺少该属性时读取根元素的计算样式。使用根节点缩放的宿主需同步替换补丁和映射。
- 补充 TypeScript、Vitest 和 jsdom 运行配置。文档明确仓库包含 5 个 Agent Skills，SVG 能力包括响应式容器和坐标换算。
- 按 [接入与升级说明](./README.md#快速接入新项目) 从 GitHub 安装固定标签 `v1.1.0`。本版本不发布至 npm，许可条款保持不变。
