import { useState } from 'react';
import styles from './ToggleButton.module.css';

interface ToggleButtonProps {
  defaultDark?: boolean;
  onChange?: (isDark: boolean) => void;
}

// Cloud outer: union of ellipses (Figma boolean op), fully opaque white
const CLOUD_OUTER = [
  { cx: 358.5, cy: 34,    rx: 47.5, ry: 49   },
  { cx: 335.5, cy: 83.5,  rx: 38.5, ry: 36.5 },
  { cx: 318.5, cy: 119.5, rx: 38.5, ry: 36.5 },
  { cx: 240.5, cy: 126.5, rx: 38.5, ry: 36.5 },
  { cx: 174.5, cy: 137.5, rx: 38.5, ry: 36.5 },
  { cx: 120.5, cy: 149.5, rx: 38.5, ry: 36.5 },
  { cx: 61.5,  cy: 148.5, rx: 38.5, ry: 36.5 },
  { cx: 3.5,   cy: 117.5, rx: 38.5, ry: 36.5 },
  { cx: 278.5, cy: 119.5, rx: 38.5, ry: 36.5 },
  { cx: 201.5, cy: 138.5, rx: 38.5, ry: 36.5 },
];

// Cloud inner: slightly offset, 60% opacity
const CLOUD_INNER = [
  { cx: 342.5, cy: 34,    rx: 47.5, ry: 49   },
  { cx: 321.5, cy: 72.5,  rx: 38.5, ry: 36.5 },
  { cx: 315.5, cy: 93.5,  rx: 38.5, ry: 36.5 },
  { cx: 224.5, cy: 107.5, rx: 38.5, ry: 36.5 },
  { cx: 173.5, cy: 115.5, rx: 38.5, ry: 36.5 },
  { cx: 117.5, cy: 123.5, rx: 38.5, ry: 36.5 },
  { cx: 58.5,  cy: 122.5, rx: 38.5, ry: 36.5 },
  { cx: 0.5,   cy: 91.5,  rx: 38.5, ry: 36.5 },
  { cx: 276.5, cy: 107.5, rx: 38.5, ry: 36.5 },
];

// Stars (4-pointed) extracted from Figma moon frame — left area of toggle
const STARS = [
  { cx: 93,   cy: 36,    w: 6, h: 6 },
  { cx: 65,   cy: 83,    w: 6, h: 6 },
  { cx: 97,   cy: 14,    w: 6, h: 6 },
  { cx: 86,   cy: 70,    w: 8, h: 6 },
  { cx: 65,   cy: 16.5,  w: 8, h: 7 },
  { cx: 64,   cy: 102.5, w: 8, h: 7 },
  { cx: 76,   cy: 7.5,   w: 8, h: 7 },
  { cx: 82,   cy: 119.5, w: 8, h: 7 },
  { cx: 90,   cy: 94.5,  w: 8, h: 7 },
  { cx: 78,   cy: 46.5,  w: 8, h: 7 },
  { cx: 43,   cy: 50,    w: 6, h: 6 },
  { cx: 50,   cy: 62,    w: 6, h: 6 },
  { cx: 40,   cy: 28,    w: 6, h: 6 },
  { cx: 17,   cy: 53,    w: 8, h: 6 },
  { cx: 24,   cy: 73.5,  w: 8, h: 7 },
  { cx: 41,   cy: 77.5,  w: 8, h: 7 },
  { cx: 23,   cy: 91.5,  w: 8, h: 7 },
  { cx: 41,   cy: 106.5, w: 8, h: 7 },
  { cx: 46,   cy: 122.5, w: 8, h: 7 },
  { cx: 24,   cy: 32.5,  w: 8, h: 7 },
];

function starPoints(cx: number, cy: number, w: number, h: number): string {
  const outer = Math.min(w, h) / 2;
  const inner = outer * 0.38;
  return [
    [cx, cy - outer],
    [cx + inner, cy - inner],
    [cx + outer, cy],
    [cx + inner, cy + inner],
    [cx, cy + outer],
    [cx - inner, cy + inner],
    [cx - outer, cy],
    [cx - inner, cy - inner],
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(' ');
}

export function ToggleButton({ defaultDark = false, onChange }: ToggleButtonProps) {
  const [isDark, setIsDark] = useState(defaultDark);

  const handleClick = () => {
    const next = !isDark;
    setIsDark(next);
    onChange?.(next);
  };

  return (
    <button
      type="button"
      className={`${styles.toggle}${isDark ? ` ${styles.dark}` : ''}`}
      onClick={handleClick}
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {/* Cloud — present in both modes (same opacity in both Figma states) */}
      <svg
        className={styles.cloud}
        width="365"
        height="145"
        viewBox="0 0 365 145"
        aria-hidden="true"
      >
        <g fill="white">
          {CLOUD_OUTER.map((e, i) => (
            <ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
          ))}
        </g>
        <g fill="white" opacity={0.6}>
          {CLOUD_INNER.map((e, i) => (
            <ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
          ))}
        </g>
      </svg>

      {/* Stars — fade in for dark/night mode */}
      <svg
        className={`${styles.stars}${isDark ? ` ${styles.starsVisible}` : ''}`}
        width="365"
        height="145"
        viewBox="0 0 365 145"
        aria-hidden="true"
      >
        {STARS.map((s, i) => (
          <polygon
            key={i}
            points={starPoints(s.cx, s.cy, s.w, s.h)}
            fill="rgba(217,217,217,1)"
          />
        ))}
      </svg>

      {/* Knob group: rings + knob move together as one unit */}
      <div className={styles.knobGroup}>
        {/* Glow rings: 3 white ellipses at 10% opacity, stacked = banded arc effect */}
        <div className={`${styles.ring} ${styles.ringLg}`} />
        <div className={`${styles.ring} ${styles.ringMd}`} />
        <div className={`${styles.ring} ${styles.ringSm}`} />

        {/* Toggle knob: sun (yellow) → moon (gray) */}
        <div className={styles.knob}>
          {/* Moon craters — positioned relative to the 120×120 knob */}
          <div
            className={styles.craterGroup}
            style={{ opacity: isDark ? 1 : 0 }}
          >
            <div className={`${styles.crater} ${styles.crater1}`} />
            <div className={`${styles.crater} ${styles.crater2}`} />
            <div className={`${styles.crater} ${styles.crater3}`} />
          </div>
        </div>
      </div>
    </button>
  );
}
