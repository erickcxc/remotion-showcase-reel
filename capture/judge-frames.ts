// Cross-lab QC, builder side: Claude Fable 5 judges STILL FRAMES sampled from the reel.
// Fable 5 cannot watch video; Gemini can (see critique.ts). Pairing them is the point:
//   Fable 5 builds and judges the stills -> fix -> Gemini watches the motion + audio -> fix -> PASS.
//
// Usage:
//   ANTHROPIC_API_KEY=... bun capture/judge-frames.ts <video.mp4> [frameCount]
// Requires ffmpeg on PATH. Defaults to 6 evenly spaced frames.

import Anthropic from "@anthropic-ai/sdk";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const videoPath = process.argv[2];
const frameCount = Number(process.argv[3] ?? 6);
if (!videoPath) {
  console.error("usage: ANTHROPIC_API_KEY=... bun capture/judge-frames.ts <video.mp4> [frameCount]");
  process.exit(1);
}

const PROMPT = `You are a senior product designer judging still frames sampled evenly from a product reel of a live web product. You cannot see motion; judge only what stills can show: composition, typographic hierarchy, spacing and alignment, color and contrast, visual polish, empty or broken-looking states, and whether each frame would make a viewer want the product.

Respond ONLY as JSON:
{
  "verdict": "PASS" | "FAIL",
  "score_out_of_10": number,
  "strengths": string[],
  "issues": [{"frame": number, "problem": string, "fix": string, "priority": "high"|"medium"|"low"}]
}
Fail if any frame looks broken, empty, or amateur.`;

function extractFrames(video: string, count: number): string[] {
  const dir = mkdtempSync(join(tmpdir(), "judge-frames-"));
  const dur = Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video])
      .toString()
      .trim(),
  );
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) * dur) / count;
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error", "-ss", t.toFixed(2), "-i", video,
      "-frames:v", "1", "-vf", "scale=1280:-2", join(dir, `f${String(i).padStart(2, "0")}.jpg`),
    ]);
  }
  return readdirSync(dir).sort().map((f) => join(dir, f));
}

async function main() {
  const frames = extractFrames(videoPath, frameCount);
  console.log(`[judge] ${frames.length} frames extracted, asking Fable 5...`);

  const client = new Anthropic(); // ANTHROPIC_API_KEY or an `ant auth login` profile

  const content: Anthropic.Beta.BetaContentBlockParam[] = frames.map((f) => ({
    type: "image" as const,
    source: { type: "base64" as const, media_type: "image/jpeg" as const, data: readFileSync(f).toString("base64") },
  }));
  content.push({ type: "text", text: PROMPT });

  // Fable 5: thinking is always on (omit the param). Server-side fallback to Opus 4.8
  // is on by default so a classifier false-positive doesn't kill the QC run.
  const response = await client.beta.messages.create({
    model: "claude-fable-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-06-01"],
    fallbacks: [{ model: "claude-opus-4-8" }],
    messages: [{ role: "user", content }],
  });

  frames.forEach((f) => rmSync(f, { force: true }));

  if (response.stop_reason === "refusal") {
    console.error("[judge] request refused by safety classifiers; nothing to grade");
    process.exit(2);
  }

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  console.log(`\n===== FABLE 5 (${response.model}) =====\n`);
  try {
    console.log(JSON.stringify(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)), null, 2));
  } catch {
    console.log(text);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
