import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { build } from "vite";

const license = await readFile("LICENSE", "utf8");
const outputDir = "dist/demos";
await mkdir(outputDir, { recursive: true });

// 每页独立打包，下载单个 HTML 时也不依赖其他页面的共享 chunk。
for (const file of await readdir("demos")) {
  if (!file.endsWith("-showcase-demo.html")) continue;
  const html = await readFile(`demos/${file}`, "utf8");
  const [script, entry] = html.match(/<script type="module" src="\.\/([^"]+\.tsx)"><\/script>/);
  const { output } = await build({
    configFile: false,
    build: {
      write: false,
      license: true,
      cssCodeSplit: false,
      assetsInlineLimit: () => true,
      modulePreload: false,
      rollupOptions: {
        input: `demos/${entry}`,
        output: { format: "iife" },
      },
    },
  });

  if (output.length !== 3) throw new Error(`${file} 包含未内联的额外资源`);
  const js = output.find(item => item.type === "chunk").code;
  const css = output.find(item => item.fileName.endsWith(".css")).source;
  const notices = output.find(item => item.fileName.endsWith("license.md")).source;

  const licenses = `${license}\n${notices}`.replace(/<\/script/gi, "<\\/script");
  const bundle = js.replace(/<\/script/gi, "<\\/script");
  const page = html
    .replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>')
    .replace("</head>", () => `<style>${css.replace(/<\/style/gi, "<\\/style")}</style></head>`)
    .replace(script, () => `<script>${bundle}</script>\n    <script type="text/plain" id="licenses">\n${licenses}\n</script>`);
  await writeFile(`${outputDir}/${file}`, page);
  console.log(`生成 ${outputDir}/${file}`);
}
