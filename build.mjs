import { build } from "esbuild";
import fs from "node:fs";
const { outputFiles } = await build({
  entryPoints: ["game.js"],
  bundle: true,
  minify: true,
  write: false,
});
const license = fs.readFileSync("node_modules/three/LICENSE", "utf8");
fs.writeFileSync(
  "index.html",
  fs
    .readFileSync("shell.html", "utf8")
    .replace("/*GAME*/", () => "/*" + license + "*/\n" + outputFiles[0].text),
);
