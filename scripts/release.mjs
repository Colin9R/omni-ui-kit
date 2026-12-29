#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";

process.chdir(import.meta.dirname + "/..");
process.env.GIT_OPTIONAL_LOCKS = "0";
process.env.GIT_NO_LAZY_FETCH = "1";

const usage = "pnpm release [patch|minor|major] [--dry-run]（默认 patch，--dry-run 仅离线预览）";
const bumps = ["major", "minor", "patch"];
const mainRef = "refs/heads/main";
const read = file => readFileSync(file, "utf8");
const unchanged = (file, text) => lstatSync(file, { throwIfNoEntry: false })?.isFile() && read(file) === text;

function run(command, args, failure) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(failure || result.error?.message || result.stderr.trim() || `${command} ${args[0]} 失败`);
  }
  return result.stdout;
}

const git = (...args) => run("git", args).trimEnd();
const cleanMain = () => git("branch", "--show-current") === "main" && !git("status", "--porcelain", "-unormal");

function setIdentity() {
  let email = git("config", "--default", "", "--get", "user.email");
  const noreply = /^(?:[1-9]\d*\+)?([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)@users\.noreply\.github\.com$/i;
  if (!noreply.test(email)) {
    const { id, login } = JSON.parse(run("gh", ["api", "user"],
      "无法获取 GitHub 身份，请先 gh auth login 或配置 GitHub noreply 邮箱"));
    if (!Number.isSafeInteger(id) || !login) throw new Error("缺少 GitHub 账号 ID 或登录名");
    email = `${id}+${login}@users.noreply.github.com`;
  }
  const login = noreply.exec(email)?.[1];
  if (!login) throw new Error("无效的 GitHub noreply 身份");
  // 隐私检查也会读取 git config。只给当前进程的子命令传递配置。
  const index = Number(process.env.GIT_CONFIG_COUNT || 0);
  Object.assign(process.env, {
    GIT_CONFIG_COUNT: String(index + 1),
    [`GIT_CONFIG_KEY_${index}`]: "user.email",
    [`GIT_CONFIG_VALUE_${index}`]: email,
    GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_EMAIL: email,
    GIT_AUTHOR_NAME: login, GIT_COMMITTER_NAME: login,
  });
}

function releaseNotes(base, head, tag) {
  const log = git("log", "--no-merges", "--no-show-signature", "--format=%h %s", `refs/tags/${base}..${head}`, "--");
  if (!log) throw new Error(`${base} 之后没有可发布的非合并提交`);
  const groups = new Map();
  const types = new Map(Object.entries({
    feat: "新增", fix: "修复", perf: "性能", refactor: "重构", docs: "文档",
    test: "测试", ci: "持续集成", build: "构建", style: "样式", chore: "维护", revert: "回退",
  }));
  for (const line of log.split("\n")) {
    const [hash, ...words] = line.split(" ");
    const title = words.join(" ").replace(/[\p{Cc}\u2028\u2029]/gu, " ").trim();
    const match = /^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i.exec(title);
    const group = match && types.get(match[1].toLowerCase());
    let text = title;
    if (group) {
      const [, , scope, breaking, subject] = match;
      text = (scope ? `**${scope}** ` : "") + (breaking ? "【破坏性变更】" : "") + subject;
    }
    const name = group || "其他";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(`- ${text.replace(/^#|<|\[/g, "\\$&")} (\`${hash}\`)`);
  }
  return [`## ${tag}`, ...Array.from(groups, ([name, items]) => `### ${name}\n\n${items.join("\n")}`)].join("\n\n");
}

function replacePin(source, pin, base, tag) {
  if (source.split(pin).length !== 2) throw new Error(`无法唯一定位版本引用：${pin}`);
  return source.replace(pin, pin.replace(base, tag));
}

function plan(bump, head) {
  const pkg = JSON.parse(read("package.json"));
  const plugin = JSON.parse(read("plugin.json"));
  if (pkg.version !== plugin.version || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(pkg.version)) {
    throw new Error("package.json 与 plugin.json 须使用相同的 X.Y.Z 版本");
  }
  const index = bumps.indexOf(bump);
  const parts = pkg.version.split(".").map(BigInt);
  parts[index]++;
  const version = parts.fill(0n, index + 1).join(".");
  const base = `v${pkg.version}`;
  const tag = `v${version}`;
  run("git", ["merge-base", "--is-ancestor", `refs/tags/${base}`, head], `缺少基准标签 ${base} 或它不在 HEAD 历史中`);
  if (git("tag", "--list", tag)) throw new Error(`本地标签 ${tag} 已存在`);
  const notes = releaseNotes(base, head, tag);
  const changelog = read("CHANGELOG.md");
  if (!changelog.startsWith("# 变更记录\n")) throw new Error("CHANGELOG.md 缺少 # 变更记录");
  if (changelog.split("\n").some(line => line.match(/^##[ \t]+(\S+)/)?.[1] === tag)) {
    throw new Error(`CHANGELOG.md 已有 ${tag}`);
  }
  let readme = read("README.md");
  for (const pin of [`[${base}]`, `/tree/${base})`, `#${base}'`, `已有 ${base} 源码`, `--branch ${base} `]) {
    readme = replacePin(readme, pin, base, tag);
  }
  const files = {
    "package.json": JSON.stringify({ ...pkg, version }, null, 2) + "\n",
    "plugin.json": JSON.stringify({ ...plugin, version }, null, 2) + "\n",
    "README.md": readme,
    "rules/AGENTS.md": replacePin(read("rules/AGENTS.md"), `${base} 适配 React`, base, tag),
    "CHANGELOG.md": changelog.replace("# 变更记录\n", () => `# 变更记录\n\n${notes}\n`),
  };
  return { base, tag, notes, files };
}

function checkOrigin(head, tagRef) {
  const url = git("remote", "get-url", "--push", "--all", "origin");
  if (url.includes("\n")) throw new Error("origin 必须只有一个推送地址");
  const refs = run("git", ["ls-remote", "--refs", "--", url, mainRef, tagRef], "无法查询 origin 推送目标");
  const remote = new Map(refs.trimEnd().split("\n").map(line => line.split("\t").reverse()));
  if (remote.has(tagRef)) throw new Error(`远端标签 ${tagRef} 已存在`);
  if (!remote.has(mainRef)) throw new Error("远端缺少 main");
  run("git", ["merge-base", "--is-ancestor", remote.get(mainRef), head], "origin/main 已领先或分叉，请先同步");
}

function commitRelease(head, files, tag) {
  if (!cleanMain() || git("rev-parse", "HEAD") !== head) {
    throw new Error("发版期间分支或工作树发生变化");
  }
  const written = new Map();
  try {
    for (const [file, content] of Object.entries(files)) {
      const original = run("git", ["show", `${head}:${file}`]);
      if (!unchanged(file, original)) throw new Error(`${file} 已变化`);
      writeFileSync(file, content);
      written.set(file, original);
    }
    run(process.execPath, ["scripts/check-privacy.mjs"], "隐私检查失败，请检查文件和提交标题");
    for (const [file, content] of Object.entries(files)) {
      if (!unchanged(file, content)) throw new Error(`${file} 已被并发修改`);
    }
    if (git("rev-parse", "HEAD") !== head || git("branch", "--show-current") !== "main") {
      throw new Error("发版期间分支发生变化");
    }
    git("commit", "--only", "-m", `chore(release): ${tag}`, "--", ...Object.keys(files));
  } catch (error) {
    if (git("rev-parse", "HEAD") === head) {
      for (const [file, original] of written) {
        if (unchanged(file, files[file])) writeFileSync(file, original);
      }
    }
    throw error;
  }
  const commit = git("rev-parse", "HEAD");
  const paths = git("diff", "--name-only", head, commit);
  if (git("rev-parse", `${commit}^`) !== head || paths !== Object.keys(files).sort().join("\n") ||
      Object.entries(files).some(([file, text]) => run("git", ["show", `${commit}:${file}`]) !== text)) {
    throw new Error("本地提交与预期不符，已停止打标签和推送，请核对 HEAD");
  }
  return commit;
}

function main(args) {
  if (args.length === 1 && ["--help", "-h"].includes(args[0])) return console.log(usage);
  const dry = args.includes("--dry-run");
  const [bump = "patch"] = args.filter(arg => arg !== "--dry-run");
  if (args.length > 1 + Number(dry) || new Set(args).size !== args.length || !bumps.includes(bump)) {
    throw new Error(`参数错误。用法：${usage}`);
  }
  if (git("rev-parse", "--show-prefix")) throw new Error("请在套件仓库中运行");
  if (!dry && !cleanMain()) {
    throw new Error("请在工作树干净的 main 分支发版");
  }
  const head = git("rev-parse", "HEAD");
  const { base, tag, notes, files } = plan(bump, head);
  const tagRef = `refs/tags/${tag}`;
  if (dry) return console.log(`${base} → ${tag}\n拟推送到 origin：${mainRef} 和 ${tagRef}\n\n${notes}`);

  checkOrigin(head, tagRef);
  setIdentity();
  const commit = commitRelease(head, files, tag);
  run("git", ["tag", "-a", tag, "-m", tag, commit], `已提交 ${commit}，创建附注标签 ${tag} 失败，请核对本地标签，勿再次升版`);
  const push = ["push", "--atomic", "--no-follow-tags", "origin", `${commit}:${mainRef}`, `${git("rev-parse", tagRef)}:${tagRef}`];
  run("git", push, `本地已创建 ${tag}，推送失败。请核对远端，勿再次升版，原地重试：\ngit ${push.join(" ")}`);
  console.log(`已推送 main 和 ${tag}（${commit}）`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
