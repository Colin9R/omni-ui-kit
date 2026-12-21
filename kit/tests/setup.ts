import { vi } from "vitest";

// Semi 的聚合入口会初始化 Lottie 的 Canvas，jsdom 不提供 2D 绘图环境。
vi.mock("@douyinfe/semi-ui/lib/es/lottie", () => ({ default: {} }));
