"use client";

import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// Simulated log entries cycling through the display
const LOG_POOL = [
  { tag: "DETECT",  color: "#00d4ff", msg: 'door (0.94) @ 1.2m — NEAR' },
  { tag: "DEPTH",   color: "#1a6eff", msg: "range: 0.8m – 14.6m" },
  { tag: "TTS",     color: "#00ffaa", msg: '"Warning: obstacle ahead"' },
  { tag: "DETECT",  color: "#00d4ff", msg: 'person (0.88) @ 0.9m — NEAR' },
  { tag: "OCR",     color: "#ffd700", msg: '"Room 201B — Computer Lab"' },
  { tag: "NAV",     color: "#c084fc", msg: "Step 2 of 4 · 12 m remaining" },
  { tag: "DETECT",  color: "#00d4ff", msg: 'stair_up (0.91) @ 3.1m — FAR' },
  { tag: "TTS",     color: "#00ffaa", msg: '"Stairs ahead on your left"' },
  { tag: "DEPTH",   color: "#1a6eff", msg: "range: 1.1m – 18.3m" },
  { tag: "DETECT",  color: "#00d4ff", msg: 'elevator (0.87) @ 5.4m — FAR' },
  { tag: "NAV",     color: "#c084fc", msg: "Turn right. Walk 20 m." },
  { tag: "OCR",     color: "#ffd700", msg: '"EXIT →"' },
];

function useSimStats() {
  const [fps,     setFps]     = useState(58);
  const [objects, setObjects] = useState(2);
  const [near,    setNear]    = useState(0.9);
  const [far,     setFar]     = useState(14.6);
  const [tts,     setTts]     = useState<"speaking" | "idle">("idle");

  useEffect(() => {
    const id = setInterval(() => {
      setFps(53 + Math.floor(Math.random() * 8));
      setObjects(Math.floor(Math.random() * 5) + 1);
      setNear(parseFloat((0.6 + Math.random() * 0.8).toFixed(1)));
      setFar(parseFloat((10 + Math.random() * 10).toFixed(1)));
      setTts(Math.random() > 0.6 ? "speaking" : "idle");
    }, 1200);
    return () => clearInterval(id);
  }, []);

  return { fps, objects, near, far, tts };
}

type LogEntry = (typeof LOG_POOL)[number] & { ts: string };

function timestamp() {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function useLogScroll(active: boolean) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const poolIdx = useRef(0);

  useEffect(() => {
    // Seed initial entries client-side only to avoid hydration mismatch
    setEntries(LOG_POOL.slice(0, 5).map((e) => ({ ...e, ts: timestamp() })));
    poolIdx.current = 5;
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const next = LOG_POOL[poolIdx.current % LOG_POOL.length];
      poolIdx.current += 1;
      setEntries((prev) => [...prev.slice(-6), { ...next, ts: timestamp() }]);
    }, 900);
    return () => clearInterval(id);
  }, [active]);

  return entries;
}

export default function LiveDashboard() {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: false, amount: 0.3 });
  const { fps, objects, near, far, tts } = useSimStats();
  const logs = useLogScroll(isInView);

  return (
    <section id="dashboard" ref={ref} data-tour="dashboard" data-tour-dwell="9000" className="relative py-32 px-6">
      {/* Background glow */}
      <div className="pointer-events-none absolute right-0 top-1/3 h-80 w-80 rounded-full bg-cyan-900/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mb-4 text-center text-sm font-medium tracking-tight text-[#2997ff]"
      >
        Live System
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, delay: 0.1 }}
        className="text-gradient display mb-16 text-center text-4xl font-semibold md:text-6xl"
      >
        See it think.
      </motion.h2>

      <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
        {/* Stat cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="col-span-1 grid grid-cols-2 gap-4 md:col-span-1"
        >
          {/* FPS */}
          <StatCard
            label="Inference FPS"
            value={fps}
            unit="fps"
            color="#00d4ff"
            bar={fps / 60}
          />
          {/* Objects */}
          <StatCard
            label="Detections"
            value={objects}
            unit="objects"
            color="#1a6eff"
            bar={objects / 6}
          />
          {/* Depth min */}
          <StatCard
            label="Nearest"
            value={near}
            unit="m"
            color={near < 1.2 ? "#ff4444" : "#ffd700"}
            bar={1 - near / 3}
          />
          {/* Depth max */}
          <StatCard
            label="Depth Max"
            value={far}
            unit="m"
            color="#00ffaa"
            bar={far / 20}
          />
        </motion.div>

        {/* Terminal log — spans 2 columns */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="glass glow-box col-span-1 overflow-hidden rounded-2xl md:col-span-2"
        >
          {/* Terminal header */}
          <div className="flex items-center gap-2 border-b border-white/5 px-5 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
            <span className="ml-3 font-mono text-xs text-slate-500">
              smart-glasses — system output
            </span>
            <span className="ml-auto flex items-center gap-1.5 text-xs">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  background: tts === "speaking" ? "#00ffaa" : "#555",
                  boxShadow:
                    tts === "speaking" ? "0 0 6px #00ffaa" : "none",
                }}
              />
              <span
                className="font-mono"
                style={{ color: tts === "speaking" ? "#00ffaa" : "#555" }}
              >
                TTS {tts}
              </span>
            </span>
          </div>

          {/* Log entries */}
          <div className="flex flex-col gap-1 p-5 font-mono text-xs">
            {logs.map((entry, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="flex items-baseline gap-3 leading-6"
              >
                <span className="text-slate-600 tabular-nums">
                  {entry.ts}
                </span>
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                  style={{ color: entry.color, background: `${entry.color}15` }}
                >
                  {entry.tag}
                </span>
                <span className="text-slate-300">{entry.msg}</span>
                {i === logs.length - 1 && (
                  <span
                    className="inline-block h-3.5 w-1 bg-cyan-400"
                    style={{ animation: "blink 1s step-end infinite" }}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <p className="mt-6 text-center text-xs text-slate-600">
        Simulated output — live data streams from the Jetson during active sessions
      </p>
    </section>
  );
}

function StatCard({
  label,
  value,
  unit,
  color,
  bar,
}: {
  label: string;
  value: number;
  unit: string;
  color: string;
  bar: number;
}) {
  return (
    <div
      className="flex flex-col justify-between rounded-xl p-4"
      style={{
        background: `${color}08`,
        border: `1px solid ${color}20`,
      }}
    >
      <div className="mb-3 text-xs uppercase tracking-widest text-slate-500">
        {label}
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums" style={{ color }}>
          {value}
          <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/5">
          <motion.div
            className="h-full rounded-full"
            style={{ background: color }}
            animate={{ width: `${Math.min(bar * 100, 100)}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
      </div>
    </div>
  );
}
