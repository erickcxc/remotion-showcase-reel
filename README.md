# remotion-showcase-reel

**The agents built the site. Then they filmed it.** A cinematic product reel of an AI-built landing
page, generated in code with Remotion and graded by a rival AI that watched the finished video.

![AI by Erick showcase reel](hero-showcase.gif)

## Why this exists

Shipping a product is only half the work. The other half is the reel that sells it: the clip you pin
to a launch, put at the top of a portfolio, post on X. That normally means an editor and a few days.
It is the tax you pay after the build is already done.

This makes the reel part of the build, and it is the last link in an owned, self-checking loop:

- An agent **builds** the site (Fable 5 writes the React and three.js landing page).
- A rival agent **judges** the build (Gemini 3.1 Pro scores the rendered UI, the builder fixes the
  top issue, repeat to PASS). See
  [fable5-gemini-pro-3.1](https://github.com/erickcxc/fable5-gemini-pro-3.1).
- The agents **film** the result and **grade the film** (Gemini watches the rendered video and hears
  the music, then scores the craft).

Generate, judge, film, grade. The whole production chain is owned and self-correcting, with no editor
in the loop.

## What it is

A cinematic reel of the AI-built studio landing page, rebuilt natively in code with Remotion so the
camera, the shallow depth of field, and the reveals are frame-perfect, then moved through like a
product film: a reveal of the hero, a focus pull to the spark where two hands meet, the interactive
service pills, and a clean end card. Channel teal, light and unhurried, with a music bed, loopable.

## How it was built

Built live, in one hour. Rather than write a camera and depth-of-field engine from scratch, the
production craft was reverse-engineered from a reference product film: a Gemini vision pipeline
watched the reference and returned codeable craft specs (camera moves, blur radii, easing curves,
reveal timing), which were rebuilt in Remotion and dressed in the channel's own brand. We replicated
the craft, never the look.

Then the loop closed on itself. The rendered reel was handed back to Gemini, which watched the actual
video and scored it on camera, depth of field, reveal quality, pacing, and audio sync. A still frame
can never grade motion or timing; only watching the video can. That is the whole point of pairing the
builder with a model that can see motion and hear sound.

## The point: code → video, directly

The demo composition in `src/flow/ProductFlow.tsx` is a complete product "usage film"
(an instant-quote flow: spec a part, AI parses and nests it, the order hits the
dashboard) rendered ENTIRELY from React components. No screen recorder anywhere in the
chain. If your product is React, your product's own components can be the film:
onboarding walkthroughs, feature launches, usage flows, all deterministic, all
re-renderable in CI every release.

```bash
bun install
bunx remotion studio            # live-edit the film like any React app
bunx remotion render ProductFlow out/product-flow.mp4
```

Swap the demo UI for your actual components and the launch video becomes a build
artifact, not a production chore.

## Run it on your own product

The pipeline in `capture/` films any live web app and has a multimodal model grade the footage.
If your product is a web UI (a dashboard, a portal, a landing page), you can point this at it
and get motion footage plus an honest critique, no screen recorder or editor involved.

```bash
bun install && bunx playwright install chromium

# 1. Film a real-time walkthrough of your app (any URL, WebGL and animations run for real)
CAPTURE_URL=http://localhost:3000 SECS=30 OUT=my-app bun capture/walk-any.ts

# 2. (Optional) Per-section capture for scroll-choreographed pages:
#    edit capture/sections.ts to your app's anchors, then
CAPTURE_URL=http://localhost:3000 bun capture/capture.ts && bash capture/conform.sh

# 3. Convert the webm to mp4
ffmpeg -i public/capture/_walk/my-app/*.webm -movflags +faststart -pix_fmt yuv420p reel.mp4

# 4. Have Gemini WATCH the footage and grade it (motion, pacing, amateur tells, fixes)
GEMINI_API_KEY=... bun capture/critique.ts reel.mp4 review

# or learn codeable craft specs from a reference film you admire
GEMINI_API_KEY=... bun capture/critique.ts reference.mp4 extract

# 5. Cross-lab: have Fable 5 judge STILLS from the same reel (it can't watch video; Gemini can)
ANTHROPIC_API_KEY=... bun capture/judge-frames.ts reel.mp4
```

What each piece does:

| File | Job |
|---|---|
| `capture/walk-any.ts` | Headed Playwright records a true real-time video of a smooth scroll through any URL |
| `capture/capture.ts` + `sections.ts` | Frame-perfect per-section capture for Lenis smooth-scroll sites (scroll-scrubbed heroes stay smooth); plain pages should just use `walk-any` |
| `capture/conform.sh` | Frame sequences to 30fps H.264 clips for Remotion |
| `capture/critique.ts` | Uploads the video to Gemini, returns a structured JSON critique of the actual motion |
| `capture/judge-frames.ts` | Claude Fable 5 judges still frames sampled from the reel (the builder-side half of the cross-lab loop) |

The Remotion composition layer (camera, depth of field, music) is yours to art-direct; the point of
this repo is the loop: film the real product with code, let a model that can see motion and hear
audio tell you the truth about it, fix, re-render, repeat to PASS.

MIT licensed.
