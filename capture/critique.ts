// Send a walkthrough video to Gemini (native video understanding) and get back a
// structured critique. Two modes:
//   extract — learn what makes a REFERENCE site/product film feel premium (codeable specs)
//   review  — grade YOUR OWN footage honestly (amateur tells, weak motion, fixes)
//
// Usage:
//   GEMINI_API_KEY=... bun capture/critique.ts <video.mp4> [extract|review]
//   env: GEMINI_MODEL to override the model (default tries 2.5-pro -> flash).

import { readFileSync } from "node:fs";
import { basename } from "node:path";

const API = "https://generativelanguage.googleapis.com";
const videoPath = process.argv[2];
const mode = (process.argv[3] ?? "extract") as "extract" | "review";
if (!videoPath) {
  console.error("usage: GEMINI_API_KEY=... bun capture/critique.ts <video.mp4> [extract|review]");
  process.exit(1);
}

function loadKey(): string {
  const val = process.env.GEMINI_API_KEY?.trim();
  if (!val) throw new Error("set GEMINI_API_KEY in your environment");
  return val;
}

const PROMPTS: Record<string, string> = {
  extract: `You are a senior product + motion designer reviewing a screen recording of a personal portfolio website that is widely admired for feeling premium and emotionally engaging.

Watch the full walkthrough. Identify SPECIFICALLY what creates that premium, emotional feeling, focusing on things that translate to another personal portfolio: scroll choreography and pacing, entrance/transition animations, timing and easing, typographic scale and rhythm, whitespace and density, color and contrast, imagery, micro-interactions, and the overall emotional arc from top to bottom.

Then produce a concrete, prioritized list of implementable optimizations another personal portfolio could adopt. Be specific (e.g. "headline words stagger in with a 60ms delay and a slight blur-to-sharp" not "add animations").

Respond ONLY as JSON:
{
  "overall_feel": string,
  "emotional_devices": string[],
  "motion_and_pacing": string[],
  "typography_layout": string[],
  "optimizations": [{"area": string, "observation": string, "action": string, "priority": "high"|"medium"|"low"}]
}`,
  review: `You are a senior product + motion designer reviewing a screen recording of a personal portfolio website.

Watch the full walkthrough and grade it honestly. Call out anything that reads as amateur, flat, empty, or low-effort (placeholder/empty media, dead space, weak motion, abrupt transitions, inconsistent rhythm). Then give concrete fixes.

Respond ONLY as JSON:
{
  "overall_feel": string,
  "score_out_of_10": number,
  "amateur_or_weak": string[],
  "what_works": string[],
  "fixes": [{"area": string, "problem": string, "action": string, "priority": "high"|"medium"|"low"}]
}`,
};

async function main() {
  const key = loadKey();
  const bytes = readFileSync(videoPath);
  const numBytes = bytes.length;
  const mime = videoPath.endsWith(".webm") ? "video/webm" : "video/mp4";
  console.log(`[critique] ${basename(videoPath)} (${(numBytes / 1e6).toFixed(1)}MB), mode=${mode}`);

  // 1) resumable upload: start
  const startRes = await fetch(`${API}/upload/v1beta/files?key=${key}`, {
    method: "POST",
    headers: {
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": String(numBytes),
      "X-Goog-Upload-Header-Content-Type": mime,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ file: { display_name: basename(videoPath) } }),
  });
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) throw new Error(`no upload url (status ${startRes.status}): ${await startRes.text()}`);

  // 2) upload + finalize
  const upRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(numBytes),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: bytes,
  });
  const upJson = (await upRes.json()) as { file?: { name: string; uri: string; state: string } };
  if (!upJson.file) throw new Error(`upload failed: ${JSON.stringify(upJson)}`);
  let file = upJson.file;
  console.log(`[critique] uploaded ${file.name}, state=${file.state}`);

  // 3) poll until ACTIVE
  for (let i = 0; i < 60 && file.state !== "ACTIVE"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const pollRes = await fetch(`${API}/v1beta/${file.name}?key=${key}`);
    file = (await pollRes.json()) as typeof file;
    if (file.state === "FAILED") throw new Error("file processing FAILED");
  }
  if (file.state !== "ACTIVE") throw new Error(`file not ACTIVE after wait (state=${file.state})`);
  console.log("[critique] file ACTIVE, asking Gemini...");

  // 4) generateContent, trying models in priority order
  const models = [process.env.GEMINI_MODEL, "gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.0-flash"]
    .filter(Boolean) as string[];
  const body = {
    contents: [
      {
        parts: [
          { file_data: { mime_type: mime, file_uri: file.uri } },
          { text: PROMPTS[mode] },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
  };

  let lastErr = "";
  for (const model of models) {
    const res = await fetch(`${API}/v1beta/models/${model}:generateContent?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      lastErr = `${model}: ${res.status} ${await res.text()}`;
      continue;
    }
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
    console.log(`\n===== GEMINI (${model}) =====\n`);
    try {
      console.log(JSON.stringify(JSON.parse(text), null, 2));
    } catch {
      console.log(text);
    }
    return;
  }
  throw new Error(`all models failed. last: ${lastErr}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
