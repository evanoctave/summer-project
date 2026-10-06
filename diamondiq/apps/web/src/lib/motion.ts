import { useEffect, useRef, useState, useLayoutEffect, type RefObject } from 'react';

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from 0 to `target` once; snaps instantly under reduced motion.
 *  Re-runs when `target` changes so a season switch re-ticks the number. */
export function useCountUp(target: number, duration = 900, decimals = 0): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const from = 0;
    const factor = Math.pow(10, decimals);
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // ease-out cubic — fast start, settles on the number
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round((from + (target - from) * eased) * factor) / factor);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, decimals]);

  return value;
}

/** Adds `is-visible` the first time the element scrolls into view. */
export function useReveal<T extends HTMLElement>(threshold = 0.15): { ref: RefObject<T>; visible: boolean } {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, visible]);

  return { ref, visible };
}

/** Measures the selected child of a container so a sliding indicator can
 *  follow it. Returns `{ left, width }` in px relative to the container. */
export function useIndicator<T extends HTMLElement>(
  containerRef: RefObject<T>,
  selectedKey: string
): { left: number; width: number; ready: boolean } {
  const [rect, setRect] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const el = container.querySelector<HTMLElement>(`[data-key="${CSS.escape(selectedKey)}"]`);
      if (!el) return;
      setRect({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, selectedKey]);

  return rect;
}

/** Returns true for one tick whenever `value` changes, so a cell can flash. */
export function useFlashOnChange<T>(value: T, ms = 1200): boolean {
  const [flash, setFlash] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    if (prev.current !== value) {
      prev.current = value;
      setFlash(true);
      const t = setTimeout(() => setFlash(false), ms);
      return () => clearTimeout(t);
    }
  }, [value, ms]);
  return flash;
}
