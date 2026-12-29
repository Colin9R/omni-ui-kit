import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const source = file => readFileSync(join(import.meta.dirname, "../..", file), "utf8");
const { version } = JSON.parse(source("package.json"));
const [major, minor, patch] = version.split(".").map(Number);
const base = `v${version}`;
const tag = `v${major}.${minor}.${patch + 1}`;
const email = "42+tester@users.noreply.github.com";

function repository(t) {
  const root = mkdtempSync(join(tmpdir(), "kit-release-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "work");
  const bare = join(root, "origin.git");
  const env = {
    HOME: root, PATH: `${root}:${process.env.PATH}`, GIT_CONFIG_NOSYSTEM: "1",
    GIT_ALLOW_PROTOCOL: "file", GIT_CEILING_DIRECTORIES: root,
  };
  const options = { cwd, env, encoding: "utf8" };
  const git = (...args) => execFileSync("git", args, { ...options, stdio: "pipe" }).trimEnd();
  const remote = (...args) => git("--git-dir", bare, ...args);
  const write = (file, data) => writeFileSync(join(cwd, file), data, { mode: 0o755 });
  const read = (file, encoding = "utf8") => readFileSync(join(cwd, file), encoding);
  const commit = title => git("commit", "-am", title, "--allow-empty", "--quiet");
  function release(...args) {
    const result = spawnSync(process.execPath, ["scripts/release.mjs", ...args], options);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  function reject(pattern, ...args) {
    const result = spawnSync(process.execPath, ["scripts/release.mjs", ...args], options);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, pattern);
    return result.stderr;
  }

  for (const dir of ["scripts", "rules"]) mkdirSync(join(cwd, dir), { recursive: true });
  write("../gh", "#!/bin/sh\nexit 1\n");
  for (const file of ["package.json", "plugin.json", "README.md", "rules/AGENTS.md", "CHANGELOG.md",
    "scripts/release.mjs", "scripts/check-privacy.mjs"]) write(file, source(file));
  git("init", "-q", "-b", "main");
  git("init", "-q", "--bare", "-b", "main", bare);
  git("config", "user.name", "tester");
  git("config", "user.email", email);
  git("remote", "add", "origin", bare);
  git("add", ".");
  commit("初始版本");
  git("tag", "-a", base, "-m", base);
  git("push", "-q", "origin", "main", base);
  return { git, remote, read, write, commit, release, reject };
}

test("默认 patch 包含尚未推送的提交，只原子推送 main 和对应附注标签", t => {
  const { git, remote, read, commit, release } = repository(t);
  git("config", "push.followTags", "true");
  git("tag", "-a", "extra", "-m", "extra");
  commit("docs(接入): 更新说明");
  commit("ci: 发布示例");
  commit("保留 $& $(touch unexpected)\n## v0.0.0");
  const head = git("rev-parse", "HEAD");
  release();
  const id = git("rev-parse", "HEAD");
  assert.equal(git("rev-parse", "HEAD^"), head);
  assert.equal(remote("rev-parse", "main"), id);
  assert.equal(remote("cat-file", "-t", tag), "tag");
  assert.equal(remote("rev-parse", `${tag}^{}`), id);
  assert.equal(remote("tag", "--list", "extra"), "");
  assert.equal(git("status", "--porcelain"), "");
  for (const file of ["package.json", "plugin.json"]) assert.equal(JSON.parse(read(file)).version, tag.slice(1));
  assert.equal(read("README.md"), source("README.md").replaceAll(base, tag));
  assert.equal(read("rules/AGENTS.md"), source("rules/AGENTS.md").replace(`${base} 适配 React`, `${tag} 适配 React`));
  const log = read("CHANGELOG.md");
  assert.ok(log.startsWith(`# 变更记录\n\n## ${tag}\n\n`));
  assert.ok(log.endsWith(source("CHANGELOG.md").slice("# 变更记录\n".length)));
  assert.match(log, /### 文档\n\n- \*\*接入\*\* 更新说明/);
  assert.match(log, /### 持续集成\n\n- 发布示例/);
  assert.ok(log.includes("保留 $& $(touch unexpected)"));
  assert.doesNotMatch(log, /^## v0\.0\.0|初始版本/m);
  assert.ok(log.includes(head.slice(0, 7)));
});

test("离线预览不需要 origin 或 gh，不改工作树、索引或引用，拒绝重复和未知参数", t => {
  const { git, commit, release, reject, read } = repository(t);
  git("remote", "remove", "origin");
  git("config", "user.email", "local@example.com");
  commit("fix: 测试");
  const refs = git("show-ref");
  const index = read(".git/index", null);
  assert.match(release("--help"), /--dry-run/);
  assert.ok(release("minor", "--dry-run").includes(`refs/tags/v${major}.${minor + 1}.0`));
  assert.ok(release("--dry-run", "major").includes(`## v${major + 1}.0.0`));
  assert.ok(release("patch", "--dry-run").includes(`## ${tag}`));
  for (const args of [["--dryrun"], ["--dry-run", "--dry-run"], ["minor", "patch"]]) reject(/参数错误/, ...args);
  assert.deepEqual(read(".git/index", null), index);
  assert.equal(git("show-ref"), refs);
  assert.equal(git("status", "--porcelain"), "");
});

test("拒绝空范围、脏树、错误基准、标签及日志冲突和插件版本不一致", t => {
  const { git, write, commit, reject } = repository(t);
  reject(/没有可发布/);
  commit("docs: 更新");
  git("tag", tag);
  reject(/本地标签/);
  git("push", "-q", "origin", tag);
  git("tag", "-d", tag);
  reject(/远端标签/);
  write("CHANGELOG.md", `# 变更记录\n\n## ${tag}\n`);
  reject(/工作树干净/);
  commit("日志冲突");
  reject(/CHANGELOG.md 已有/);
  git("tag", "-d", base);
  reject(/基准标签/);
  write("plugin.json", "{}");
  commit("版本冲突");
  reject(/plugin.json/);
});

test("提交标题触发隐私检查时还原文件，远端分叉时拒绝发版", t => {
  const { git, remote, commit, reject } = repository(t);
  commit("docs: " + ["hidden", "invalid.test"].join("@"));
  const head = git("rev-parse", "HEAD");
  reject(/隐私检查失败/);
  assert.equal(git("status", "--porcelain"), "");
  assert.equal(git("rev-parse", "HEAD"), head);
  assert.equal(git("tag", "--list", tag), "");
  remote("config", "user.name", "tester");
  remote("config", "user.email", email);
  const other = remote("commit-tree", "main^{tree}", "-p", "main", "-m", "远端改动");
  remote("update-ref", "refs/heads/main", other);
  reject(/领先或分叉/);
});

test("提交被拒时保留并发改动，只还原本次写入且仍未变化的文件", t => {
  const { git, read, write, commit, reject } = repository(t);
  commit("docs: 更新");
  const head = git("rev-parse", "HEAD");
  write(".git/hooks/pre-commit", '#!/bin/sh\nmv plugin.json moved.json\necho WIP >README.md\necho stop >&2\nexit 1\n');
  reject(/stop/);
  assert.equal(git("rev-parse", "HEAD"), head);
  assert.equal(git("diff", "--cached", "--name-only"), "");
  assert.equal(read("README.md"), "WIP\n");
  assert.equal(git("diff", "--name-only"), "README.md\nplugin.json");
  assert.equal(JSON.parse(read("moved.json")).version, tag.slice(1));
});

test("gh 身份仅在发版时生效，拒收标签后可用原对象重试", t => {
  const { git, remote, write, commit, reject } = repository(t);
  commit("feat: 新增");
  git("config", "user.email", "local@example.com");
  write("../gh", `#!/bin/sh\n[ "$*" = "api user" ] || exit 1\necho '{"id":42,"login":"tester"}'\n`);
  write("../origin.git/hooks/update", '#!/bin/sh\n[ "$1" = refs/heads/main ]\n');
  const before = remote("rev-parse", "main");
  const message = reject(/推送失败/);
  assert.equal(remote("rev-parse", "main"), before);
  assert.equal(remote("tag", "--list", tag), "");
  assert.equal(git("config", "user.email"), "local@example.com");
  assert.equal(git("log", "-1", "--format=%ae %ce"), `${email} ${email}`);
  assert.equal(git("for-each-ref", "--format=%(taggeremail)", `refs/tags/${tag}`), `<${email}>`);
  write("../origin.git/hooks/update", "#!/bin/sh\nexit 0\n");
  const command = message.match(/^git (push --atomic --no-follow-tags origin .+)$/m)[1];
  git(...command.split(" "));
  assert.equal(remote("rev-parse", "main"), git("rev-parse", "HEAD"));
  assert.equal(remote("rev-parse", `${tag}^{}`), git("rev-parse", "HEAD"));
});
