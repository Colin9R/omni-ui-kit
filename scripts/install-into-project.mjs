#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_PATH);
const SUITE_ROOT = path.resolve(SCRIPT_DIR, "..");
const KIT_DIR = path.join(SUITE_ROOT, "kit");

function printHelp() {
  console.log(`
omni-ui-kit 一键项目接入脚本（零外部依赖）

用法:
  node install-into-project.mjs <target-dir> [options]

参数:
  <target-dir>              目标接入目录（将自动写入 styles/ 与 components/）

选项:
  --with-tests              同时复制抗污染自动化契约单测到 <target-dir>/tests/
  --with-patch <patch-dir>  同时复制 Semi html{zoom} 补丁文件到指定补丁目录
  --force                   允许覆盖已存在的目标目录或补丁文件
  --dry-run                 仅预览即将复制的文件列表，不写入任何文件
  -h, --help                显示本帮助信息

示例:
  node install-into-project.mjs ./web/src/omni-ui-kit --dry-run
  node install-into-project.mjs ./web/src/omni-ui-kit --with-tests --with-patch ./patches
  node install-into-project.mjs ./web/src/omni-ui-kit --with-tests --force
`.trim());
}

function parseArgs(argv) {
  const opts = {
    targetDir: null,
    withTests: false,
    withPatchDir: null,
    force: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
      return opts;
    }
    if (arg === "--with-tests") {
      opts.withTests = true;
      continue;
    }
    if (arg === "--force") {
      opts.force = true;
      continue;
    }
    if (arg === "--dry-run") {
      opts.dryRun = true;
      continue;
    }
    if (arg === "--with-patch") {
      const next = argv[i + 1];
      if (!next || next.startsWith("-")) {
        throw new Error("参数 --with-patch 缺少目标目录，例如：--with-patch ./patches");
      }
      opts.withPatchDir = next;
      i += 1;
      continue;
    }
    if (arg.startsWith("--with-patch=")) {
      const val = arg.slice("--with-patch=".length).trim();
      if (!val) {
        throw new Error("参数 --with-patch= 不能为空，例如：--with-patch=./patches");
      }
      opts.withPatchDir = val;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`未知选项: ${arg}（使用 --help 查看支持的选项）`);
    }
    if (!opts.targetDir) {
      opts.targetDir = arg;
    } else {
      throw new Error(`检测到多余的位置参数: ${arg}`);
    }
  }

  return opts;
}

function collectFilesRecursively(rootDir, baseDir = rootDir) {
  if (!fs.existsSync(rootDir)) {
    return [];
  }
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  const results = [];
  for (const entry of entries) {
    if (entry.name === ".DS_Store") continue;
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursively(fullPath, baseDir));
    } else if (entry.isFile()) {
      results.push({
        src: fullPath,
        rel: path.relative(baseDir, fullPath),
      });
    }
  }
  return results;
}

function isSubPath(parent, child) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function formatRelForDisplay(absPath) {
  const rel = path.relative(process.cwd(), absPath);
  if (!rel || rel.startsWith("..")) {
    return absPath;
  }
  return rel.startsWith(".") ? rel : `./${rel}`;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[omni-ui-kit] 参数错误: ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (!opts.targetDir) {
    console.error("[omni-ui-kit] 缺少必填参数 <target-dir>。\n");
    printHelp();
    process.exit(1);
  }

  const resolvedTarget = path.resolve(process.cwd(), opts.targetDir);
  const resolvedPatchDir = opts.withPatchDir
    ? path.resolve(process.cwd(), opts.withPatchDir)
    : null;

  if (isSubPath(KIT_DIR, resolvedTarget) || isSubPath(resolvedTarget, KIT_DIR)) {
    console.error(
      `[omni-ui-kit] 安全拦截: 目标目录不能与套件源码目录重合或互为包含 (${resolvedTarget})。`
    );
    process.exit(1);
  }

  // 构建复制清单
  const copyGroups = [
    {
      label: "styles",
      srcDir: path.join(KIT_DIR, "styles"),
      destDir: path.join(resolvedTarget, "styles"),
      required: true,
    },
    {
      label: "components",
      srcDir: path.join(KIT_DIR, "components"),
      destDir: path.join(resolvedTarget, "components"),
      required: true,
    },
  ];

  if (opts.withTests) {
    copyGroups.push({
      label: "tests",
      srcDir: path.join(KIT_DIR, "tests"),
      destDir: path.join(resolvedTarget, "tests"),
      required: true,
    });
  }

  if (resolvedPatchDir) {
    copyGroups.push({
      label: "patches",
      srcDir: path.join(KIT_DIR, "patches"),
      destDir: resolvedPatchDir,
      required: true,
    });
  }

  const plan = [];
  for (const group of copyGroups) {
    if (!fs.existsSync(group.srcDir)) {
      if (group.required) {
        console.error(`[omni-ui-kit] 源资产目录缺失: ${group.srcDir}`);
        process.exit(1);
      }
      continue;
    }
    const files = collectFilesRecursively(group.srcDir);
    if (files.length === 0 && group.required) {
      console.error(`[omni-ui-kit] 源资产目录为空: ${group.srcDir}`);
      process.exit(1);
    }
    for (const file of files) {
      plan.push({
        group: group.label,
        src: file.src,
        dest: path.join(group.destDir, file.rel),
        relInGroup: file.rel,
      });
    }
  }

  // 覆盖安全检查
  const conflicts = [];
  if (fs.existsSync(resolvedTarget)) {
    const stat = fs.statSync(resolvedTarget);
    if (!stat.isDirectory()) {
      conflicts.push(`目标路径已存在且不是目录: ${resolvedTarget}`);
    } else if (fs.readdirSync(resolvedTarget).length > 0) {
      conflicts.push(`目标目录已存在且非空: ${resolvedTarget}`);
    }
  }
  if (resolvedPatchDir) {
    for (const item of plan.filter((p) => p.group === "patches")) {
      if (fs.existsSync(item.dest)) {
        conflicts.push(`补丁文件已存在: ${item.dest}`);
      }
    }
  }

  if (conflicts.length > 0 && !opts.force) {
    if (opts.dryRun) {
      console.log("[omni-ui-kit] --dry-run 预览模式（检测到以下冲突，正式执行须传入 --force）：");
      for (const msg of conflicts) {
        console.log(`  ! ${msg}`);
      }
      console.log("");
    } else {
      console.error("[omni-ui-kit] 已中止：检测到已有文件或非空目录，默认拒绝覆盖：");
      for (const msg of conflicts) {
        console.error(`  - ${msg}`);
      }
      console.error("请更换新的目标目录、手动备份，或显式传入 --force 允许覆盖。");
      process.exit(1);
    }
  }

  if (opts.dryRun) {
    console.log(`[omni-ui-kit] --dry-run 预览：共计划复制 ${plan.length} 个文件`);
    console.log(`  套件源目录: ${KIT_DIR}`);
    console.log(`  目标目录  : ${resolvedTarget}`);
    if (resolvedPatchDir) {
      console.log(`  补丁目录  : ${resolvedPatchDir}`);
    }
    console.log("");
    for (const item of plan) {
      const existsFlag = fs.existsSync(item.dest) ? " [已存在]" : "";
      console.log(
        `  [${item.group.padEnd(10)}] ${path.relative(KIT_DIR, item.src)} -> ${formatRelForDisplay(item.dest)}${existsFlag}`
      );
    }
    console.log("\n（预览模式未执行任何写入操作）");
    process.exit(0);
  }

  // 执行写入
  for (const item of plan) {
    fs.mkdirSync(path.dirname(item.dest), { recursive: true });
    fs.copyFileSync(item.src, item.dest);
  }

  const targetDisplay = formatRelForDisplay(resolvedTarget);
  const patchItems = plan.filter((p) => p.group === "patches");

  console.log(`\n[omni-ui-kit] 接入完成！共复制 ${plan.length} 个文件到 ${targetDisplay}`);
  for (const item of plan) {
    console.log(`  + ${formatRelForDisplay(item.dest)}`);
  }

  console.log(`
========================================================================
omni-ui-kit · 3 步快速接入指南
========================================================================

第 1 步：引入核心样式与组件入口
  在应用全局入口或业务模块中按顺序导入核心样式（双锁隔离，不污染原生 Semi）：

    import "${targetDisplay}/styles/oui-tokens.css";
    import "${targetDisplay}/styles/oui-shield.css";
    import "${targetDisplay}/styles/oui-pickers.css";
    import "${targetDisplay}/styles/oui-table.css";
    import "${targetDisplay}/styles/oui-form.css";

  随后直接按需使用 Omni* 组件：

    import {
      OmniFieldShell,
      OmniSelect,
      OmniMultiSelect,
      OmniTreeSelect,
      OmniOrgMemberPicker,
      OmniCascader,
      OmniDataTable,
      OmniFormPage,
      OmniDrawerForm,
      OmniLookupInput,
      OmniResponsiveSvg,
    } from "${targetDisplay}/components";

第 2 步：可选桥接宿主品牌主色${patchItems.length > 0 ? "与挂载 Semi 缩放补丁" : ""}
  默认主色为 #0F5EA8。若宿主已在 :root 定义 --brand-primary，--oui-brand 会自动继承；
  如需单独覆写，仅需在宿主样式中声明：

    .oui-root[data-oui="1"],
    .oui-portal[data-oui-portal="1"] {
      --oui-brand: #0F5EA8;
    }${
      patchItems.length > 0
        ? `

  若项目启用了 html { zoom }，请在根目录 package.json 添加 pnpm 补丁映射后重新 pnpm install：

    "pnpm": {
      "patchedDependencies": {
        "@douyinfe/semi-ui@2.102.0": "${formatRelForDisplay(patchItems[0].dest).replace(/^\.\//, "")}"
      }
    }`
        : ""
    }

第 3 步：运行抗污染自动化契约单测验证
  ${
    opts.withTests
      ? `执行以下命令确认双锁作用域、样式隔离与基础/列表/表单交互全部通过：

    pnpm exec vitest run ${targetDisplay}/tests/oui-shield.contract.test.tsx ${targetDisplay}/tests/oui-table.contract.test.tsx ${targetDisplay}/tests/oui-form.contract.test.tsx`
      : `本次未复制单测文件；如需加入契约门禁，可补充执行：

    node ${formatRelForDisplay(SCRIPT_PATH)} ${targetDisplay} --with-tests --force
    pnpm exec vitest run ${targetDisplay}/tests/oui-shield.contract.test.tsx ${targetDisplay}/tests/oui-table.contract.test.tsx ${targetDisplay}/tests/oui-form.contract.test.tsx`
  }

========================================================================
`);
}

main();
