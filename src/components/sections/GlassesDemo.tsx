"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

/* ──────────────────────────────────────────────────────────────────────────
   "Through the lens" — one cinematic device viewport that plays like a video.
   It auto-cycles three chapters (Detect → Read → Navigate); the mode pills
   (the glasses' three physical buttons) act as chapter controls + replay.
   Each chapter paints its own AI overlay onto a real campus scene with a
   typed voice caption.
─────────────────────────────────────────────────────────────────────────── */

type Box = { x: number; y: number; w: number; h: number; label: string; conf: number };

type Mode = {
  id: "detect" | "read" | "navigate";
  label: string;
  chip: string;
  color: string;
  ink: string;       // label text color on top of `color`
  scene: string;
  alt: string;
  caption: string;
  dur: number;       // ms this chapter holds before auto-advancing
  boxes?: Box[];
  regions?: { x: number; y: number; w: number; h: number }[];
  ocr?: string[];
};

const MODES: Mode[] = [
  {
    id: "detect",
    label: "Detect",
    chip: "Object Detection · YOLOv8",
    color: "#30d158",
    ink: "#04140a",
    scene: "/images/scenes/detect.jpg?v=2",
    alt: "Mechatronics lab with a row of monitors, chairs and a robot cell",
    caption: "Lab environment mapped. Workstation with three monitors and chairs directly ahead — obstacle zone. Robotic cell and whiteboard to your right. Aisle on the right is clear — proceed with caution.",
    dur: 7000,
    boxes: [
      { x: 0.015, y: 0.580, w: 0.145, h: 0.225, label: "monitor",    conf: 0.96 },
      { x: 0.190, y: 0.565, w: 0.135, h: 0.215, label: "monitor",    conf: 0.95 },
      { x: 0.345, y: 0.545, w: 0.115, h: 0.190, label: "monitor",    conf: 0.93 },
      { x: 0.285, y: 0.570, w: 0.150, h: 0.330, label: "chair",      conf: 0.96 },
      { x: 0.425, y: 0.550, w: 0.145, h: 0.330, label: "chair",      conf: 0.95 },
      { x: 0.555, y: 0.520, w: 0.140, h: 0.310, label: "chair",      conf: 0.94 },
      { x: 0.875, y: 0.450, w: 0.090, h: 0.205, label: "chair",      conf: 0.86 },
      { x: 0.000, y: 0.630, w: 0.660, h: 0.160, label: "desk",       conf: 0.97 },
      { x: 0.690, y: 0.380, w: 0.075, h: 0.210, label: "robot arm",  conf: 0.90 },
      { x: 0.885, y: 0.310, w: 0.110, h: 0.135, label: "whiteboard", conf: 0.89 },
    ],
  },
  {
    id: "read",
    label: "Read",
    chip: "Text Recognition · OCR",
    color: "#ffd60a",
    ink: "#1a1400",
    scene: "/images/scenes/read.jpg",
    alt: "Lecture hall door with a poster and room signage",
    caption: "Text detected. Room 430, Lecture Hall H5. Poster reads: Visionaries of Space — Defining Interior Architecture.",
    dur: 7500,
    regions: [
      { x: 0.135, y: 0.21, w: 0.115, h: 0.25 }, // room sign 430 / H5
      { x: 0.43, y: 0.13, w: 0.235, h: 0.58 },  // door poster
    ],
    ocr: ["ROOM 430 · LECTURE HALL H5", "“Visionaries of Space —", "Defining Interior Architecture”"],
  },
  {
    id: "navigate",
    label: "Navigate",
    chip: "Path Guidance · Depth + IMU",
    color: "#0a84ff",
    ink: "#ffffff",
    scene: "/images/scenes/navigate.jpg?v=2",
    alt: "Campus walkway leading toward the Mechatronics building",
    caption: "Route active. Continue along the walkway, then turn right and walk 100 metres to reach your destination.",
    dur: 7500,
  },
];

/* ── tiny typewriter hook ─────────────────────────────────────────────────── */
function useTyper(text: string, speed = 26) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (!text) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return n;
}

/* ── animated voice waveform ──────────────────────────────────────────────── */
function Waveform({ color }: { color: string }) {
  return (
    <div className="flex h-5 items-center gap-[2px]">
      {Array.from({ length: 22 }).map((_, i) => (
        <motion.span
          key={i}
          className="block w-[2px] rounded-full"
          style={{ background: color }}
          animate={{ height: [4, 4 + ((i % 5) + 1) * 3, 4] }}
          transition={{ duration: 0.55 + (i % 4) * 0.12, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }}
        />
      ))}
    </div>
  );
}

/* ── DETECT overlay: scan sweep + bounding boxes ──────────────────────────── */
function DetectOverlay({ boxes, color, ink }: { boxes: Box[]; color: string; ink: string }) {
  return (
    <div className="absolute inset-0">
      <motion.div
        className="absolute left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(90deg,transparent,${color},transparent)`, boxShadow: `0 0 14px ${color}` }}
        initial={{ top: "0%", opacity: 0 }}
        animate={{ top: ["0%", "100%"], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.3, ease: "easeInOut" }}
      />
      {boxes.map((b, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.45 + i * 0.22, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="absolute inset-0 rounded-[3px]" style={{ border: `2px solid ${color}`, boxShadow: `0 0 14px ${color}55, inset 0 0 10px ${color}22` }} />
          <div
            className="absolute -top-[20px] left-0 flex items-center gap-1 whitespace-nowrap rounded-[3px] px-1.5 py-[2px] text-[10px] font-semibold leading-none"
            style={{ background: color, color: ink }}
          >
            {b.label}
            <span className="opacity-70">{b.conf.toFixed(2)}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ── READ overlay: region highlights + vertical scan + OCR readout ────────── */
function ReadOverlay({ regions, color, ocr }: { regions: { x: number; y: number; w: number; h: number }[]; color: string; ocr: string[] }) {
  const poster = regions[regions.length - 1];
  return (
    <div className="absolute inset-0">
      {regions.map((r, i) => (
        <motion.div
          key={i}
          className="absolute rounded-[3px]"
          style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, border: `2px dashed ${color}`, boxShadow: `0 0 14px ${color}44` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 + i * 0.2, duration: 0.4 }}
        />
      ))}
      <motion.div
        className="absolute h-[3px]"
        style={{ left: `${poster.x * 100}%`, width: `${poster.w * 100}%`, background: color, boxShadow: `0 0 12px ${color}` }}
        initial={{ top: `${poster.y * 100}%`, opacity: 0 }}
        animate={{ top: [`${poster.y * 100}%`, `${(poster.y + poster.h) * 100}%`], opacity: [0, 1, 1, 0] }}
        transition={{ delay: 0.6, duration: 1.7, ease: "linear" }}
      />
      <motion.div
        className="absolute left-[3%] bottom-[20%] max-w-[42%] rounded-lg p-3 text-left backdrop-blur-md"
        style={{ background: "rgba(8,10,14,0.72)", border: `1px solid ${color}55` }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.7, duration: 0.5 }}
      >
        <div className="mb-1 text-[9px] uppercase tracking-[0.2em]" style={{ color }}>OCR · text recognized</div>
        {ocr.map((l, i) => (
          <div key={i} className="text-[11px] leading-snug text-white/90 md:text-[13px]">{l}</div>
        ))}
      </motion.div>
    </div>
  );
}

/* ── NAVIGATE overlay: forward-then-left route + cues ─────────────────────── */
function NavigateOverlay({ color }: { color: string }) {
  // viewBox 0..160 × 0..100 — hug the walkway from the viewer, then turn right across the plaza
  const PATH = "M92 99 L90 86 L88 78 Q89 74 112 74 L132 74";
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {/* soft base path */}
        <path d={PATH} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={7} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {/* drawn-in path */}
        <motion.path
          d={PATH} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round"
          vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 1.5, ease: "easeInOut" }}
        />
        {/* forward chevrons (point up) on the walkway segment */}
        {[90, 80].map((cy, i) => {
          const cx = cy === 90 ? 91 : 89;
          return (
            <motion.path
              key={`f${i}`}
              d={`M${cx - 5} ${cy + 3} L${cx} ${cy - 3} L${cx + 5} ${cy + 3}`}
              fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              animate={{ opacity: [0.15, 1, 0.15] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
            />
          );
        })}
        {/* turn chevrons (point right) along the bend */}
        {[104, 120].map((cx, i) => (
          <motion.path
            key={`r${i}`}
            d={`M${cx - 3} 69 L${cx + 3} 74 L${cx - 3} 79`}
            fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            animate={{ opacity: [0.15, 1, 0.15] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 + i * 0.3 }}
          />
        ))}
      </svg>

      {/* distance pill on the forward segment */}
      <motion.div
        className="absolute left-[54%] top-[80%] -translate-x-1/2 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide backdrop-blur-md"
        style={{ background: "rgba(8,10,14,0.72)", border: `1px solid ${color}66`, color }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.5 }}
      >
        100 m
      </motion.div>

      {/* turn-right callout near the bend */}
      <motion.div
        className="absolute left-[62%] top-[62%] -translate-x-1/2 flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md"
        style={{ background: "rgba(8,10,14,0.72)", border: `1px solid ${color}66`, color }}
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.1, duration: 0.5 }}
      >
        turn right →
      </motion.div>

      {/* destination pulse at the path end (right) */}
      <motion.div
        className="absolute"
        style={{ left: "82.5%", top: "74%" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
      >
        <span className="relative flex h-4 w-4 -translate-x-1/2 -translate-y-1/2">
          <motion.span
            className="absolute inline-flex h-full w-full rounded-full"
            style={{ background: color }}
            animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
          <span className="relative inline-flex h-4 w-4 rounded-full" style={{ background: color }} />
        </span>
      </motion.div>
    </div>
  );
}

/* ── bottom caption (spoken guidance) ─────────────────────────────────────── */
function Caption({ text, color }: { text: string; color: string }) {
  const n = useTyper(text, 24);
  return (
    <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
      <div
        className="mx-auto flex max-w-[94%] items-center gap-3 rounded-xl px-3 py-2.5 backdrop-blur-md"
        style={{ background: "rgba(6,8,12,0.68)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <Waveform color={color} />
        <p className="flex-1 text-left text-[12px] leading-snug text-white/90 md:text-sm">
          {text.slice(0, n)}
          <motion.span
            className="ml-[1px] inline-block h-[14px] w-[6px] -mb-[2px] align-middle"
            style={{ background: color }}
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          />
        </p>
        <span className="hidden text-[10px] uppercase tracking-[0.2em] text-white/40 sm:block">voice</span>
      </div>
    </div>
  );
}

export default function GlassesDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [playing, setPlaying] = useState(true);

  const mode = MODES[active];

  // auto-advance through chapters while in view + playing
  useEffect(() => {
    if (!playing || !inView) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % MODES.length), mode.dur);
    return () => clearTimeout(id);
  }, [active, cycle, playing, inView, mode.dur]);

  const select = (i: number) => {
    if (i === active) setCycle((c) => c + 1); // replay current
    else setActive(i);
  };

  return (
    <section ref={ref} data-tour="demo" data-tour-dwell="21000" className="relative mx-auto w-full max-w-6xl px-6 py-24 md:py-32">
      {/* heading */}
      <div className="mb-10 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-3 text-[13px] font-semibold uppercase tracking-[0.25em]"
          style={{ color: mode.color }}
        >
          Live Demo
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.05 }}
          className="text-gradient display text-4xl font-semibold md:text-6xl"
        >
          See the world the way it does.
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#86868b] md:text-lg"
        >
          Detection, reading and navigation — computed on the glasses in real time. No cloud, no latency.
        </motion.p>
      </div>

      {/* ── viewport ─────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
        style={{ boxShadow: `0 40px 120px -30px ${mode.color}33, 0 30px 60px -30px rgba(0,0,0,0.8)` }}
      >
        <div className="relative aspect-[16/10] w-full">
          {/* stacked scenes, crossfade between chapters */}
          {MODES.map((m, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <motion.img
              key={m.id}
              src={m.scene}
              alt={m.alt}
              className="absolute inset-0 h-full w-full object-cover"
              initial={false}
              animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 1.05 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              draggable={false}
            />
          ))}

          {/* faint scanlines for the "sensor feed" look */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: "repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 3px)" }}
          />
          {/* vignette */}
          <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 100% 80% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />

          {/* active AI overlay — remounts on chapter change / replay */}
          <div className="pointer-events-none absolute inset-0" key={`${active}-${cycle}`}>
            {mode.id === "detect" && <DetectOverlay boxes={mode.boxes!} color={mode.color} ink={mode.ink} />}
            {mode.id === "read" && <ReadOverlay regions={mode.regions!} color={mode.color} ocr={mode.ocr!} />}
            {mode.id === "navigate" && <NavigateOverlay color={mode.color} />}
          </div>

          {/* corner brackets */}
          {[
            "left-2 top-2 border-l-2 border-t-2",
            "right-2 top-2 border-r-2 border-t-2",
            "left-2 bottom-2 border-l-2 border-b-2",
            "right-2 bottom-2 border-r-2 border-b-2",
          ].map((c, i) => (
            <span key={i} className={`pointer-events-none absolute h-5 w-5 ${c}`} style={{ borderColor: mode.color, opacity: 0.7 }} />
          ))}

          {/* HUD top bar (also masks any residual frame edge) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-3 py-2 text-[10px] font-medium md:text-[11px]"
            style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6), transparent)" }}
          >
            <div className="flex items-center gap-2">
              <motion.span className="h-2 w-2 rounded-full" style={{ background: "#ff3b30" }} animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
              <span className="tracking-[0.2em] text-white/80">REC</span>
              <span className="text-white/40">CAM 0{active + 1} · STEREO</span>
            </div>
            <div className="flex items-center gap-2 tracking-[0.15em] text-white/50">
              <span style={{ color: mode.color }}>{mode.label.toUpperCase()}</span>
              <span className="hidden sm:inline">· 60 FPS · 67 TOPS · ON-DEVICE</span>
            </div>
          </div>

          {/* spoken caption */}
          <Caption key={`cap-${active}-${cycle}`} text={mode.caption} color={mode.color} />
        </div>
      </motion.div>

      {/* ── controls ─────────────────────────────────────────────────────── */}
      <div className="mt-6 flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {/* play / pause */}
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause" : "Play"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:bg-white/10"
          >
            {playing ? (
              <span className="flex gap-[3px]"><span className="h-3 w-[3px] rounded-full bg-current" /><span className="h-3 w-[3px] rounded-full bg-current" /></span>
            ) : (
              <span className="ml-[2px] h-0 w-0 border-y-[6px] border-l-[9px] border-y-transparent border-l-current" />
            )}
          </button>

          {/* chapter pills = the three physical buttons */}
          {MODES.map((m, i) => {
            const on = i === active;
            return (
              <button
                key={m.id}
                onClick={() => select(i)}
                className="group flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition"
                style={{
                  borderColor: on ? m.color : "rgba(255,255,255,0.12)",
                  background: on ? `${m.color}1a` : "rgba(255,255,255,0.03)",
                  color: on ? "#fff" : "#86868b",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full transition"
                  style={{ background: m.color, boxShadow: on ? `0 0 10px ${m.color}` : "none", opacity: on ? 1 : 0.5 }}
                />
                <span className="flex flex-col items-start leading-tight">
                  <span>{m.label}</span>
                  <span className="text-[10px] font-normal" style={{ color: on ? `${m.color}` : "#6e6e73" }}>{m.chip}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* scrubber */}
        <div className="flex w-full max-w-md gap-1.5">
          {MODES.map((m, i) => (
            <div key={m.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                key={`${active}-${cycle}-${i}`}
                className="h-full rounded-full"
                style={{ background: m.color }}
                initial={{ width: i < active ? "100%" : "0%" }}
                animate={{ width: i <= active ? "100%" : "0%" }}
                transition={{ duration: i === active && playing ? mode.dur / 1000 : 0, ease: "linear" }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
