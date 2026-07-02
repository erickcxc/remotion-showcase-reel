// Generic real-time walkthrough recorder for ANY site (no dependency on the site's own
// smooth-scroll lib). Drives a real-user-style wheel scroll so native scroll AND smooth-scroll
// libraries (Lenis, Locomotive, etc.) both respond, recording true video with WebGL running.
//
// Usage:  CAPTURE_URL=https://example.com/about SECS=26 OUT=example-about bun capture/walk-any.ts

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const URL = process.env.CAPTURE_URL ?? "https://salesmind.ai/";
const SECS = Number(process.env.SECS ?? 26);
const OUT_NAME = process.env.OUT ?? "walk";
const OUT_DIR = join(import.meta.dir, "..", "public", "capture", "_walk", OUT_NAME);

const FLAGS = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
  "--enable-webgl",
  "--autoplay-policy=no-user-gesture-required",
  "--disable-features=CalculateNativeWinOcclusion",
  "--hide-scrollbars",
];

async function main() {
  console.log(`[walk-any] source = ${URL}  secs = ${SECS}  out = ${OUT_DIR}`);
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: false, args: FLAGS });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
    recordVideo: { dir: OUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await ctx.newPage();
  try {
    await page.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
    // let any WebGL/canvas + fonts settle
    await page.waitForTimeout(2500);
    await page.mouse.move(960, 540);

    // Measure the scrollable height ONCE, then scroll at CONSTANT velocity. A fixed delta per
    // tick produces a steady, linear walkthrough; adaptive deltas fight momentum-scroll libs
    // (Lenis) and cause the crawl-then-lurch artifact. ~30 ticks/sec.
    const max = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    const STEPS = Math.max(1, Math.round(SECS * 30));
    const perTick = Math.max(1, Math.ceil(max / STEPS));
    for (let i = 0; i < STEPS; i++) {
      await page.mouse.wheel(0, perTick);
      await page.waitForTimeout(1000 / 30);
    }
    // make sure we reach the very bottom, then dwell
    await page.mouse.wheel(0, Math.ceil(max * 0.1));
    await page.waitForTimeout(1200);
  } catch (e) {
    console.error("[walk-any] capture error (finalizing partial video):", (e as Error).message);
  } finally {
    await ctx.close(); // finalize the webm even on error
    await browser.close();
  }
  console.log("[walk-any] done →", OUT_DIR);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
