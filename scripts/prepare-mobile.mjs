import { cp, mkdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../.output/public/", import.meta.url));
const dest = fileURLToPath(new URL("../dist/", import.meta.url));
const shell = fileURLToPath(new URL("../.output/public/_shell.html", import.meta.url));
if (!(await stat(shell)).isFile()) throw new Error("Missing mobile SPA shell. Run the mobile Vite build first.");
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
await cp(source, dest, { recursive: true });
await cp(shell, fileURLToPath(new URL("../dist/index.html", import.meta.url)));
console.log("Mobile assets ready in dist. Run npx cap sync android.");
