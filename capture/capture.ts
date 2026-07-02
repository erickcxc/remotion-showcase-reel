// Stage A: capture per-section footage of the live site as PNG frame sequences, then let
// conform.sh assemble them into MP4s. We use screenshots (not Playwright's video recorder,
// whose headless screencast renders stale frames for this Lenis + pinned-hero page).
//
// - Hero is SCROLL-SCRUBBED (GSAP ScrollTrigger): we step the scroll position 0..PIN and
//   screenshot each step, producing a perfectly smooth hands animation regardless of
//   screenshot speed (the animation is bound to scroll, not wall-clock).
// - Other sections: a short stepped scroll-in to the anchor, then dwell frames captured with
//   real time elapsing between shots so in-view motion (WebGL flow, auto-drift) is recorded.
//
// Usage:  bun capture/capture.ts            (from http://localhost:3001/)
//         CAPTURE_URL=https://salesmind.ai bun capture/capture.ts

import { chromium, type Page } from "playwright";
import { SECTIONS } from "./sections";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const URL = process.env.CAPTURE_URL ?? "http://localhost:3001/";
const FRAMES_DIR = join(import.meta.dir, "..", "public", "capture", "_frames");
const HERO_PIN = 1000; // px of hero scrub
const HERO_STEPS = 84; // scrub frames
const HERO_HOLD = 18; // hold frames at the touch climax
const SCROLLIN_STEPS = 16; // stepped scroll-in for non-hero
const DWELL_FRAMES = 54; // in-view frames for non-hero
const DWELL_GAP_MS = 45; // real time between dwell shots (lets time-based motion advance)

const WEBGL_FLAGS = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
  "--enable-webgl",
  "--disable-features=CalculateNativeWinOcclusion",
];

const pad = (n: number) => String(n).padStart(4, "0");

async function jumpTo(page: Page, y: number) {
  await page.evaluate((target) => {
    window.dispatchEvent(
      new CustomEvent("lenis:scrollto", { detail: { target, options: { immediate: true } } }),
    );
  }, y);
}

async function resolveTop(page: Page, target: string | number): Promise<number> {
  if (typeof target === "number") return target;
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 0;
    return Math.round(el.getBoundingClientRect().top + window.scrollY);
  }, target);
}

async function captureHero(page: Page, dir: string) {
  let i = 0;
  for (let s = 0; s <= HERO_STEPS; s++) {
    const y = Math.round((s / HERO_STEPS) * HERO_PIN);
    await jumpTo(page, y);
    await page.waitForTimeout(16);
    await page.screenshot({ path: join(dir, `f${pad(i++)}.png`) });
  }
  for (let h = 0; h < HERO_HOLD; h++) {
    await page.waitForTimeout(33);
    await page.screenshot({ path: join(dir, `f${pad(i++)}.png`) });
  }
  return i;
}

async function captureSection(page: Page, dir: string, top: number) {
  let i = 0;
  const start = Math.max(0, top - 320);
  for (let s = 0; s <= SCROLLIN_STEPS; s++) {
    const y = Math.round(start + ((top - start) * s) / SCROLLIN_STEPS);
    await jumpTo(page, y);
    await page.waitForTimeout(16);
    await page.screenshot({ path: join(dir, `f${pad(i++)}.png`) });
  }
  for (let d = 0; d < DWELL_FRAMES; d++) {
    await page.waitForTimeout(DWELL_GAP_MS);
    await page.screenshot({ path: join(dir, `f${pad(i++)}.png`) });
  }
  return i;
}

async function main() {
  console.log(`[capture] source = ${URL}`);
  rmSync(FRAMES_DIR, { recursive: true, force: true });
  const browser = await chromium.launch({ headless: true, args: WEBGL_FLAGS });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  try {
    for (let idx = 0; idx < SECTIONS.length; idx++) {
      const s = SECTIONS[idx];
      const dir = join(FRAMES_DIR, s.id);
      mkdirSync(dir, { recursive: true });

      // fresh load per section keeps entrance animations intact
      await page.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
      await page
        .waitForFunction(() => document.querySelectorAll("canvas").length >= (1), { timeout: 8000 })
        .catch(() => {});
      await page.waitForTimeout(700);

      if (idx === 0) {
        const hasCanvas = await page.evaluate(() => !!document.querySelector("canvas"));
        if (!hasCanvas) throw new Error("[capture] hero has no <canvas> — WebGL blank. Check dev server.");
      }

      let n: number;
      if (s.scrubFromTop) {
        await jumpTo(page, 0);
        await page.waitForTimeout(400);
        n = await captureHero(page, dir);
      } else {
        const top = await resolveTop(page, s.target);
        n = await captureSection(page, dir, top);
      }
      console.log(`[capture] done: ${s.id} (${n} frames)`);
    }
  } finally {
    await browser.close();
  }
  console.log("[capture] all sections captured →", FRAMES_DIR);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
