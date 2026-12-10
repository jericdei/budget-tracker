import confetti from "canvas-confetti";

const COLORS = ["#8b5cf6", "#a855f7", "#d946ef", "#f472b6", "#fbbf24"];

/** Small purple confetti burst. Skipped for users who prefer reduced motion. */
export function celebrate() {
  const opts = { colors: COLORS, disableForReducedMotion: true, ticks: 220 };
  confetti({ ...opts, particleCount: 80, spread: 70, origin: { y: 0.7 } });
  setTimeout(() => {
    confetti({ ...opts, particleCount: 40, angle: 60, spread: 55, origin: { x: 0, y: 0.75 } });
    confetti({ ...opts, particleCount: 40, angle: 120, spread: 55, origin: { x: 1, y: 0.75 } });
  }, 180);
}
