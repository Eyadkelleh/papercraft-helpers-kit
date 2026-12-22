#!/usr/bin/env node
// 2x DPR visual verification: renders every view in headless Chromium,
// fails on console/page errors or vertical overflow, writes screenshots to tmp/verify/.
// Usage: npm run verify [-- set1 set2 prinzip]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { startServer } from "./dev-server.mjs";

const PORT = 4179;
const views = process.argv.slice(2).length ? process.argv.slice(2) : ["set1", "set2", "prinzip"];
const OUT = "tmp/verify";
await mkdir(OUT, { recursive: true });
const server = await startServer(PORT);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = false;
try {
  for (const view of views) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("http://localhost:" + PORT + "/?view=" + view, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const canvases = await page.locator("canvas").count();
    const file = OUT + "/" + view + ".png";
    await page.screenshot({ path: file });
    const ok = errors.length === 0 && overflow <= 0 && canvases > 0;
    if (!ok) failed = true;
    console.log((ok ? "OK  " : "FAIL") + " " + view + " errors=" + errors.length + " overflowY=" + overflow + "px canvases=" + canvases + " → " + file);
    errors.forEach((e) => console.log("     " + e));
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? "\nVerify FAILED. Fix, re-run, then LOOK at the screenshots." : "\nAll views pass. Now open tmp/verify/*.png and inspect them visually (clipping, z-fighting, eye contrast).");
process.exit(failed ? 1 : 0);
