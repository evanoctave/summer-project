import { prefersReducedMotion } from '../lib/motion';

/**
 * Loading mark that morphs baseball → bat → base → baseball on a loop.
 *
 * All three shapes are built from the same skeleton (one M + eight cubic
 * segments) so the browser can interpolate the path `d` attribute directly.
 * Each shape is described by eight anchor points with an outgoing and incoming
 * tangent; `toPath` turns that into C commands.
 */

type Pt = [number, number];
interface Anchor { p: Pt; out: Pt; in: Pt }

const C = 12; // centre of the 24×24 box

function toPath(anchors: Anchor[]): string {
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(anchors[0].p[0])} ${f(anchors[0].p[1])}`;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    const b = anchors[(i + 1) % anchors.length];
    d += ` C${f(a.out[0])} ${f(a.out[1])} ${f(b.in[0])} ${f(b.in[1])} ${f(b.p[0])} ${f(b.p[1])}`;
  }
  return d + ' Z';
}

/** Circle of radius r as eight cubic arcs (kappa for 45° segments). */
function ball(r: number): Anchor[] {
  const k = (4 / 3) * Math.tan(Math.PI / 16) * r;
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const p: Pt = [C + r * Math.cos(a), C + r * Math.sin(a)];
    const t: Pt = [-Math.sin(a), Math.cos(a)]; // tangent, counter-clockwise on screen
    return { p, out: [p[0] + t[0] * k, p[1] + t[1] * k], in: [p[0] - t[0] * k, p[1] - t[1] * k] };
  });
}

/** Straight-edged polygon: controls sit a third of the way along each edge. */
function polygon(points: Pt[]): Anchor[] {
  const n = points.length;
  return points.map((p, i) => {
    const next = points[(i + 1) % n];
    const prev = points[(i - 1 + n) % n];
    return {
      p,
      out: [p[0] + (next[0] - p[0]) / 3, p[1] + (next[1] - p[1]) / 3],
      in: [p[0] + (prev[0] - p[0]) / 3, p[1] + (prev[1] - p[1]) / 3],
    };
  });
}

/** Bat along a diagonal: knob bottom-left, barrel top-right. Eight points
 *  walk clockwise from the knob's top edge round the barrel and back. */
function bat(): Anchor[] {
  // (t along the axis, w half-width) — knob, handle, barrel, tip.
  const top: Pt[] = [[-9.5, 2.0], [-5, 1.2], [2, 2.6], [9.5, 3.0]];
  const bottom: Pt[] = [[9.5, -3.0], [2, -2.6], [-5, -1.2], [-9.5, -2.0]];
  const rot = -Math.PI / 4;
  const place = ([t, w]: Pt): Pt => [
    C + t * Math.cos(rot) - w * Math.sin(rot),
    C + t * Math.sin(rot) + w * Math.cos(rot),
  ];
  return polygon([...top, ...bottom].map(place));
}

/** The bag: a square on point (like the infield), corners + edge midpoints. */
function base(): Anchor[] {
  const r = 9;
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const corner = i % 2 === 0;
    const d = corner ? r : r * Math.SQRT1_2;
    pts.push([C + d * Math.cos(a), C + d * Math.sin(a)]);
  }
  return polygon(pts);
}

const BALL = toPath(ball(9));
const BAT = toPath(bat());
const BASE = toPath(base());

// Hold each shape, then morph. 0.9 s per state, 0.5 s per morph.
const VALUES = [BALL, BALL, BAT, BAT, BASE, BASE, BALL].join(';');
const KEY_TIMES = '0;0.21;0.33;0.54;0.66;0.87;1';
const SPLINES = Array(6).fill('0.4 0 0.2 1').join(';');

// Ball seams follow the morph by fading out as soon as the ball leaves.
const SEAM_OPACITY = '1;1;0;0;0;0;1';

interface Props {
  size?: number;
  className?: string;
  color?: string;
  label?: string;
}

export default function BallBatBaseLoader({ size = 16, className = '', color = 'currentColor', label = 'Loading' }: Props) {
  const still = prefersReducedMotion();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label={label}
      style={{ color }}
    >
      <g>
        {!still && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 12 12"
            to="360 12 12"
            dur="6s"
            repeatCount="indefinite"
          />
        )}
        <path d={BALL} fill="currentColor">
          {!still && (
            <animate
              attributeName="d"
              dur="4.2s"
              repeatCount="indefinite"
              values={VALUES}
              keyTimes={KEY_TIMES}
              calcMode="spline"
              keySplines={SPLINES}
            />
          )}
        </path>
        {/* Seams: two arcs, visible only while the shape is a ball. */}
        <g fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity={1}>
          {!still && (
            <animate attributeName="opacity" dur="4.2s" repeatCount="indefinite" values={SEAM_OPACITY} keyTimes={KEY_TIMES} />
          )}
          <path d="M6.2 5.4c2.2 2.2 2.2 11 0 13.2" />
          <path d="M17.8 5.4c-2.2 2.2-2.2 11 0 13.2" />
        </g>
      </g>
    </svg>
  );
}
