// Builds the preview site (Vercel): tools index at /, design system at /ds/, Mosaic at /mosaic/, Bricks at /bricks/, Pookie Memo at /memo/, Working Order at /order/ (the two-machine design).
// Earlier versions are not deployed; they live in git history, see docs/TIMELINE.md.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const run = (cmd, base = "/") => execSync(cmd, { stdio: "inherit", env: { ...process.env, BASE: base } });
rmSync("preview", { recursive: true, force: true });
run("pnpm --filter @d52/tokens build");
run("pnpm --filter @d52/ds build", "/ds/");
run("pnpm --filter @d52/mosaic build", "/mosaic/");
run("pnpm --filter @d52/brick-studio build");
run("pnpm --filter @d52/memo build");
mkdirSync("preview", { recursive: true });
cpSync("apps/hub/index.html", "preview/index.html");
cpSync("packages/tokens/dist/tokens.css", "preview/tokens.css");
cpSync("apps/ds/dist", "preview/ds", { recursive: true });
cpSync("apps/mosaic/dist", "preview/mosaic", { recursive: true });
mkdirSync("preview/bricks", { recursive: true });
for (const f of ["index.html", "Brick Studio.dc.html", "support.js", "tokens.css", "vendor"]) cpSync(`apps/brick-studio/${f}`, `preview/bricks/${f}`, { recursive: true });
cpSync("apps/memo", "preview/memo", { recursive: true, filter: f => !/(package\.json|README\.md|node_modules)$/.test(f) });
mkdirSync("preview/order", { recursive: true });
cpSync("docs/mock/working-order-devices.html", "preview/order/index.html");
cpSync("docs/mock/fonts", "preview/order/fonts", { recursive: true });
mkdirSync("preview/floppies", { recursive: true });
cpSync("docs/mock/floppies.html", "preview/floppies/index.html");
cpSync("docs/mock/bands.html", "preview/floppies/bands.html");
cpSync("docs/mock/fonts", "preview/floppies/fonts", { recursive: true });
console.log("preview/ assembled");
