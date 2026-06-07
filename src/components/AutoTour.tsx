"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/* ──────────────────────────────────────────────────────────────────────────
   AutoTour — a hands-free "attract mode" for the homepage.

   It walks the page section-by-section like a narrated slideshow:
   • normal sections  → ease in, DWELL while their animations play, advance
   • pinned sections  → GLIDE slowly through the whole scroll range so every
                        scroll-driven beat (e.g. the Jetson's 6 specs) reveals
   • at the end       → ease back to the top and loop

   Sections opt in via DOM attributes:
     data-tour="id"            mark an element as a stop (document order)
     data-tour-dwell="ms"      hold time for a normal stop (default 6000)
     data-tour-glide="ms"      treat as pinned: glide top→bottom over this time

   Any real user input (wheel / touch / key / click — NOT mousemove) softly
   pauses the tour; it resumes from the nearest section after a few idle
   seconds. The floating pill toggles the whole thing on/off.
─────────────────────────────────────────────────────────────────────────── */

const RESUME_MS = 6000; // idle time before auto-resuming after interaction
const APPROACH_MS = 1500; // ease-to-next-section duration
const RETURN_MS = 2400; // scroll-back-to-top duration at loop end
const GLIDE_TAIL_MS = 1300; // hold at the end of a pinned glide

type Stop = { el: HTMLElement; glide: number | null; dwell: number };
type Phase = "approach" | "glide" | "dwell" | "return";

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function AutoTour() {
  const [running, setRunning] = useState(true);
  const [soft, setSoft] = useState(false); // soft-paused (user interacting)

  const runningRef = useRef(true);
  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  // All mutable loop state lives in one ref so the rAF loop never goes stale.
  const s = useRef({
    raf: 0,
    started: false,
    stops: [] as Stop[],
    idx: 0,
    phase: "approach" as Phase,
    phaseStart: 0,
    fromY: 0,
    toY: 0,
    dur: APPROACH_MS,
    dwellMs: 0,
    resumeAt: 0,
    wasSoft: false,
  });

  useEffect(() => {
    const st = s.current;
    const docEl = document.documentElement;
    const prevBehavior = docEl.style.scrollBehavior;
    docEl.style.scrollBehavior = "auto"; // we drive the scroll ourselves

    const maxScroll = () => Math.max(0, docEl.scrollHeight - window.innerHeight);
    const clamp = (y: number) => Math.min(maxScroll(), Math.max(0, y));
    const docTop = (el: HTMLElement) =>
      el.getBoundingClientRect().top + window.scrollY;

    // center the section in the viewport (shows the middle of tall sections)
    const stopTargetY = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return clamp(r.top + window.scrollY - (window.innerHeight - r.height) / 2);
    };
    // a pinned section pins from its top; progress 1 is at bottom − one screen
    const glideStartY = (el: HTMLElement) => clamp(docTop(el));
    const glideEndY = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return clamp(r.bottom + window.scrollY - window.innerHeight);
    };

    const collect = () => {
      const els = Array.from(
        document.querySelectorAll<HTMLElement>("[data-tour]")
      );
      st.stops = els.map((el) => ({
        el,
        glide: el.dataset.tourGlide ? parseInt(el.dataset.tourGlide, 10) : null,
        dwell: el.dataset.tourDwell ? parseInt(el.dataset.tourDwell, 10) : 6000,
      }));
    };

    const beginStep = (i: number) => {
      const stop = st.stops[i];
      if (!stop) return;
      st.idx = i;
      st.fromY = window.scrollY;
      st.toY = stop.glide != null ? glideStartY(stop.el) : stopTargetY(stop.el);
      st.dur = APPROACH_MS;
      st.dwellMs = stop.dwell;
      st.phase = "approach";
      st.phaseStart = performance.now();
    };

    const beginReturn = () => {
      st.fromY = window.scrollY;
      st.toY = 0;
      st.dur = RETURN_MS;
      st.phase = "return";
      st.phaseStart = performance.now();
    };

    // when resuming after a user nudge, continue from whichever section is closest
    const nearestStep = () => {
      const y = window.scrollY;
      let best = 0;
      let bd = Infinity;
      st.stops.forEach((stop, i) => {
        const ty = stop.glide != null ? glideStartY(stop.el) : stopTargetY(stop.el);
        const d = Math.abs(ty - y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };

    const tick = (now: number) => {
      st.raf = requestAnimationFrame(tick);
      if (!st.started || !runningRef.current) return;

      // soft-paused while the user is interacting
      if (now < st.resumeAt) {
        st.wasSoft = true;
        return;
      }
      if (st.wasSoft) {
        st.wasSoft = false;
        setSoft(false);
        beginStep(nearestStep());
        return;
      }

      const stop = st.stops[st.idx];
      if (!stop) return;
      const t = st.dur > 0 ? Math.min(1, (now - st.phaseStart) / st.dur) : 1;

      if (st.phase === "approach") {
        window.scrollTo(0, st.fromY + (st.toY - st.fromY) * easeInOut(t));
        if (t >= 1) {
          if (stop.glide != null) {
            st.fromY = window.scrollY;
            st.toY = glideEndY(stop.el);
            st.dur = stop.glide;
            st.phase = "glide";
            st.phaseStart = now;
          } else {
            st.phase = "dwell";
            st.phaseStart = now;
          }
        }
      } else if (st.phase === "glide") {
        // steady linear sweep so each scroll-driven beat gets equal time
        window.scrollTo(0, st.fromY + (st.toY - st.fromY) * t);
        if (t >= 1) {
          st.phase = "dwell";
          st.dwellMs = GLIDE_TAIL_MS;
          st.phaseStart = now;
        }
      } else if (st.phase === "dwell") {
        if (now - st.phaseStart >= st.dwellMs) {
          if (st.idx >= st.stops.length - 1) beginReturn();
          else beginStep(st.idx + 1);
        }
      } else if (st.phase === "return") {
        window.scrollTo(0, st.fromY + (st.toY - st.fromY) * easeInOut(t));
        if (t >= 1) beginStep(0);
      }
    };

    const onInteract = () => {
      st.resumeAt = performance.now() + RESUME_MS;
      if (!st.wasSoft) setSoft(true);
    };

    window.addEventListener("wheel", onInteract, { passive: true });
    window.addEventListener("touchstart", onInteract, { passive: true });
    window.addEventListener("touchmove", onInteract, { passive: true });
    window.addEventListener("keydown", onInteract);
    window.addEventListener("mousedown", onInteract);

    // start once layout + ScrollTrigger (Jetson pin) have settled
    const startTimer = window.setTimeout(() => {
      collect();
      if (st.stops.length) {
        st.started = true;
        beginStep(0);
      }
    }, 900);

    st.raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(st.raf);
      clearTimeout(startTimer);
      window.removeEventListener("wheel", onInteract);
      window.removeEventListener("touchstart", onInteract);
      window.removeEventListener("touchmove", onInteract);
      window.removeEventListener("keydown", onInteract);
      window.removeEventListener("mousedown", onInteract);
      docEl.style.scrollBehavior = prevBehavior;
    };
  }, []);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRunning((r) => {
      const next = !r;
      runningRef.current = next;
      if (next) {
        // resume immediately, re-anchored to the nearest section
        s.current.resumeAt = 0;
        s.current.wasSoft = true;
        setSoft(false);
      }
      return next;
    });
  };

  const label = !running ? "Tour off" : soft ? "Paused" : "Auto tour";
  const dot = !running ? "#86868b" : soft ? "#ff9f0a" : "#2997ff";
  const live = running && !soft;

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[60] flex items-center">
      <button
        onMouseDown={(e) => e.stopPropagation()}
        onClick={toggle}
        aria-label="Toggle automatic showcase tour"
        className="pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md transition hover:bg-white/10"
        style={{ background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.10)" }}
      >
        <motion.span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: dot }}
          animate={live ? { opacity: [1, 0.25, 1], scale: [1, 1.5, 1] } : { opacity: 0.5 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <span className="text-white/65">{label}</span>
      </button>
    </div>
  );
}
