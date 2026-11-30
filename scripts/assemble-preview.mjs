// Builds the preview site (Vercel): tools index at /, kit demo at /demo/, Brick Mosaic prototype at /prototype/.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const run = cmd => execSync(cmd, { stdio: "inherit", env: { ...process.env, BASE: "/demo/" } });
rmSync("preview", { recursive: true, force: true });
run("pnpm --filter @d52/tokens build");
run("pnpm --filter @d52/demo build");
mkdirSync("preview/prototype", { recursive: true });
cpSync("apps/hub/index.html", "preview/index.html");
cpSync("packages/tokens/dist/tokens.css", "preview/tokens.css");
cpSync("apps/demo/dist", "preview/demo", { recursive: true });
cpSync("docs/mock/brick-mosaic-ux.html", "preview/prototype/index.html");
console.log("preview/ assembled");
