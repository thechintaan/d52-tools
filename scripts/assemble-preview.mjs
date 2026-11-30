// Builds the preview site (Vercel): tools index at /, kit demo at /demo/, Mosaic at /mosaic/ (its locked prototype at /prototype/), Bricks at /bricks/, Pookie Memo at /memo/, Working Order at /order/.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const run = (cmd, base = "/") => execSync(cmd, { stdio: "inherit", env: { ...process.env, BASE: base } });
rmSync("preview", { recursive: true, force: true });
run("pnpm --filter @d52/tokens build");
run("pnpm --filter @d52/demo build", "/demo/");
run("pnpm --filter @d52/mosaic build", "/mosaic/");
run("pnpm --filter @d52/brick-studio build");
run("pnpm --filter @d52/memo build");
run("pnpm --filter @d52/working-order build", "/order/");
mkdirSync("preview/prototype", { recursive: true });
cpSync("apps/hub/index.html", "preview/index.html");
cpSync("packages/tokens/dist/tokens.css", "preview/tokens.css");
cpSync("apps/demo/dist", "preview/demo", { recursive: true });
cpSync("apps/mosaic/dist", "preview/mosaic", { recursive: true });
cpSync("docs/mock/brick-mosaic-ux.html", "preview/prototype/index.html");
mkdirSync("preview/bricks", { recursive: true });
for (const f of ["index.html", "Brick Studio.dc.html", "support.js", "tokens.css", "vendor"]) cpSync(`apps/brick-studio/${f}`, `preview/bricks/${f}`, { recursive: true });
cpSync("apps/memo", "preview/memo", { recursive: true, filter: f => !/(package\.json|README\.md|node_modules)$/.test(f) });
cpSync("apps/working-order/dist", "preview/order", { recursive: true });
mkdirSync("preview/order-machines", { recursive: true });
cpSync("docs/mock/working-order-machines.html", "preview/order-machines/index.html");
cpSync("docs/mock/fonts", "preview/order-machines/fonts", { recursive: true });
mkdirSync("preview/order-devices", { recursive: true });
cpSync("docs/mock/working-order-devices.html", "preview/order-devices/index.html");
cpSync("docs/mock/fonts", "preview/order-devices/fonts", { recursive: true });
console.log("preview/ assembled");
