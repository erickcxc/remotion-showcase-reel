// Brand tokens ported from the SalesMind website / banner.html. Single source of brand truth.
import { jakarta, montserrat, mono } from "./fonts";

export const theme = {
  bg: "#0B0E0F",
  teal: "#10DFE1",
  cyan: "#45CDFF",
  tealDeep: "#0A9B9C",
  muted: "#B3B3B3",
  faded: "#A1A1AA",

  fontDisplay: jakarta,
  fontMark: montserrat,
  fontMono: mono,

  glass: "linear-gradient(160deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.018) 100%)",
  glassBorder: "1px solid rgba(255,255,255,0.10)",
  glassShadow:
    "inset 0 1px 0 0 rgba(255,255,255,0.14), 0 24px 60px rgba(0,0,0,0.55), 0 0 50px rgba(16,223,225,0.06)",

  // gradient helpers
  textWhite: "linear-gradient(129deg, #FFFFFF 0%, rgba(255,255,255,0.62) 92%)",
  textTeal: "linear-gradient(135deg, #10DFE1 0%, #45CDFF 60%)",
} as const;

// clip-text helper for gradient headings/wordmarks
export const clipText = (gradient: string): React.CSSProperties => ({
  background: gradient,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});
