import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  createNavigationGlass,
  glideRect,
  type GlassRect,
} from "@/lib/navigation-glass";

type Layout = "mobile" | "desktop";
type Handoff = { rect: GlassRect; width: number; time: number };
const handoffs: Partial<Record<Layout, Handoff>> = {};
const same = (a: GlassRect | null, b: GlassRect | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.x - b.x) +
      Math.abs(a.y - b.y) +
      Math.abs(a.w - b.w) +
      Math.abs(a.h - b.h) <
      0.5);
/** Route-owned active links; one moving glass capsule for each responsive layout. */
export function LiquidNavigation({
  layout,
  className,
  label,
  children,
}: {
  layout: Layout;
  className: string;
  label: string;
  children: ReactNode;
}) {
  const navRef = useRef<HTMLElement>(null);
  const capsuleRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const nav = navRef.current!,
      capsule = capsuleRef.current!,
      canvas = canvasRef.current!;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof createNavigationGlass> = null;
    let current: GlassRect | null = null,
      target: GlassRect | null = null,
      from: GlassRect | null = null;
    let start = 0,
      frame = 0,
      visible = true,
      disposed = false,
      initialized = false;
    let lastWidth = 0;
    let lastHeight = 0;
    let geometryDirty = true;
    let measured: GlassRect | null = null;
    let pointer: [number, number] | null = null;
    // Never create a graphics context for the hidden responsive peer.
    let attempted = false;
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const schedule = () => {
      if (!disposed && visible && !document.hidden && !frame)
        frame = requestAnimationFrame(draw);
    };
    const measure = (): GlassRect | null => {
      const el = nav.querySelector<HTMLElement>("[data-liquid-active]");
      if (!el || !el.offsetWidth || !el.offsetHeight) return null;
      // offset geometry ignores the tactile press transform.
      return {
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
      };
    };
    const draw = (now: number) => {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      if (geometryDirty) {
        lastWidth = nav.clientWidth;
        lastHeight = nav.clientHeight;
        measured = measure();
        geometryDirty = false;
      }
      const w = lastWidth,
        h = lastHeight;
      if (!w || !h) return;
      const next = measured;
      if (!initialized) {
        initialized = true;
        const previous = handoffs[layout];
        delete handoffs[layout];
        current =
          previous &&
          now - previous.time < 850 &&
          Math.abs(previous.width - w) < 4 &&
          !media.matches
            ? previous.rect
            : next;
        target = current;
      }
      // Sample the running animation before retargeting, so rapid taps never jump.
      if (from && target) {
        const step = glideRect(from, target, now - start, media.matches);
        current = step.rect;
        if (step.complete) from = null;
      }
      if (!same(next, target)) {
        target = next;
        if (current && next && !media.matches) {
          from = current;
          start = now;
        } else {
          current = next;
          from = null;
        }
      }
      if (current) {
        capsule.style.transform = `translate3d(${current.x}px,${current.y}px,0)`;
        capsule.style.width = `${current.w}px`;
        capsule.style.height = `${current.h}px`;
        capsule.hidden = false;
      } else capsule.hidden = true;
      nav.dataset["liquidPositioned"] = "";
      if (!attempted) {
        attempted = true;
        try {
          renderer = createNavigationGlass(canvas);
        } catch {
          renderer = null;
        }
      }
      if (renderer) {
        try {
          if (
            renderer.draw(
              w,
              h,
              current,
              media.matches ? null : pointer,
              layout === "desktop",
            )
          )
            nav.dataset["liquidReady"] = "";
          else delete nav.dataset["liquidReady"];
        } catch {
          delete nav.dataset["liquidReady"];
          renderer.destroy();
          renderer = null;
        }
      }
      if (from) schedule();
    };
    const invalidate = () => {
      geometryDirty = true;
      schedule();
    };
    const resize = new ResizeObserver(invalidate);
    resize.observe(nav);
    nav.querySelectorAll("a").forEach((el) => resize.observe(el));
    const changes = new MutationObserver(invalidate);
    changes.observe(nav, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-liquid-active"],
    });
    changes.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-text-size"],
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) schedule();
      else stop();
    });
    intersection.observe(nav);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || media.matches) return;
      const r = nav.getBoundingClientRect();
      pointer = [
        e.clientX - r.left - nav.clientLeft,
        e.clientY - r.top - nav.clientTop,
      ];
      schedule();
    };
    const leave = () => {
      pointer = null;
      schedule();
    };
    const visibility = () => {
      if (document.hidden) stop();
      else schedule();
    };
    const loss = (e: Event) => {
      e.preventDefault();
      delete nav.dataset["liquidReady"];
    };
    const restore = () => {
      renderer?.destroy();
      renderer = null;
      attempted = false;
      schedule();
    };
    nav.addEventListener("pointermove", move, { passive: true });
    nav.addEventListener("pointerleave", leave);
    canvas.addEventListener("webglcontextlost", loss);
    canvas.addEventListener("webglcontextrestored", restore);
    document.addEventListener("visibilitychange", visibility);
    media.addEventListener("change", schedule);
    // First frame before paint prevents a CSS-to-canvas highlight flash.
    draw(performance.now());
    return () => {
      if (initialized && current && lastWidth)
        handoffs[layout] = {
          rect: current,
          width: lastWidth,
          time: performance.now(),
        };
      disposed = true;
      stop();
      resize.disconnect();
      changes.disconnect();
      intersection.disconnect();
      nav.removeEventListener("pointermove", move);
      nav.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", loss);
      canvas.removeEventListener("webglcontextrestored", restore);
      document.removeEventListener("visibilitychange", visibility);
      media.removeEventListener("change", schedule);
      renderer?.destroy(true);
      delete nav.dataset["liquidReady"];
      delete nav.dataset["liquidPositioned"];
    };
  }, [layout]);
  return (
    <nav
      ref={navRef}
      aria-label={label}
      className={`liquid-navigation liquid-navigation--${layout} ${className}`}
    >
      <span
        ref={capsuleRef}
        className="liquid-navigation-capsule"
        aria-hidden="true"
        hidden
      />
      <canvas
        ref={canvasRef}
        className="liquid-navigation-canvas"
        aria-hidden="true"
      />
      {children}
    </nav>
  );
}
