// Brand fonts loaded via the official @remotion/google-fonts package so they are
// guaranteed available during headless render (no FOUT, deterministic).
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

export const jakarta = loadJakarta("normal", { weights: ["500", "600", "700", "800"] }).fontFamily;
export const montserrat = loadMontserrat("normal", { weights: ["600", "700", "800"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["400", "500", "700"] }).fontFamily;
