// Per-section capture plan. The hero is scroll-scrubbed (GSAP ScrollTrigger pin), so its
// clip scrolls THROUGH the pinned range to drive the hands timeline. Other sections play
// their in-view animations on entrance, so we scroll to the anchor and dwell.
//
// target: a CSS selector OR a pixel number (Lenis accepts both). scrollSec is the Lenis
// scroll duration; dwellMs is how long to linger after arriving (lets WebGL/auto-drift run).

export type Section = {
  id: string;
  target: string | number;
  scrollSec: number;
  dwellMs: number;
  scrubFromTop?: boolean; // reset to top before scrolling (hero scrub)
};

export const SECTIONS: Section[] = [
  { id: "hero", target: 1000, scrollSec: 2.4, dwellMs: 500, scrubFromTop: true },
  { id: "broken-funnel", target: "#broken-funnel", scrollSec: 0.9, dwellMs: 1500 },
  { id: "what-we-build", target: "#what-we-do", scrollSec: 0.9, dwellMs: 1700 },
  { id: "results", target: "#results", scrollSec: 0.9, dwellMs: 1600 },
  { id: "how-we-work", target: "#how-we-work", scrollSec: 0.9, dwellMs: 1300 },
  { id: "breadth", target: "#who-we-help", scrollSec: 0.9, dwellMs: 1700 },
];
