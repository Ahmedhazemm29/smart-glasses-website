"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const WORDS = ["See.", "Hear.", "Navigate.", "Understand."];

export default function Hero() {
  const [wordIdx, setWordIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setWordIdx((i) => (i + 1) % WORDS.length);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center">
      {/* Scan line effect */}
      <div
        className="pointer-events-none absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent"
        style={{ animation: "scan-line 6s linear infinite", top: 0 }}
      />

      {/* Badge */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-medium tracking-widest text-cyan-400 uppercase"
      >
        <span
          className="h-1.5 w-1.5 rounded-full bg-cyan-400"
          style={{ animation: "pulse-ring 1.5s ease-out infinite" }}
        />
        Live on NVIDIA Jetson Orin Nano
      </motion.div>

      {/* Headline */}
      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.35 }}
        className="glow-cyan text-6xl font-bold tracking-tight text-white md:text-8xl lg:text-9xl"
      >
        Smart Glasses
      </motion.h1>

      {/* Animated word */}
      <div className="mt-4 h-16 overflow-hidden">
        <motion.p
          key={wordIdx}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="text-4xl font-light text-cyan-400 md:text-5xl"
        >
          {WORDS[wordIdx]}
        </motion.p>
      </div>

      {/* Sub-headline */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.6 }}
        className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-400 md:text-xl"
      >
        Real-time AI-powered assistive technology for the visually impaired.
        YOLOv8 detection · stereo depth sensing · voice navigation · OCR — all
        running at the edge.
      </motion.p>

      {/* CTA buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.8 }}
        className="mt-12 flex flex-wrap items-center justify-center gap-4"
      >
        <a
          href="#features"
          className="glow-box rounded-full border border-cyan-500/50 bg-cyan-500/10 px-8 py-3 text-sm font-semibold tracking-wide text-cyan-300 transition-all duration-300 hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-white"
        >
          Explore Features
        </a>
        <a
          href="#how-it-works"
          className="rounded-full border border-white/10 bg-white/5 px-8 py-3 text-sm font-semibold tracking-wide text-slate-300 transition-all duration-300 hover:border-white/25 hover:bg-white/10 hover:text-white"
        >
          How It Works
        </a>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 1.1 }}
        className="mt-20 flex flex-wrap justify-center gap-10 border-t border-white/5 pt-10"
      >
        {[
          ["60 FPS", "Real-time inference"],
          ["< 50ms", "Detection latency"],
          ["2 Models", "COCO + Custom"],
          ["360°", "Stereo depth field"],
        ].map(([value, label]) => (
          <div key={label} className="text-center">
            <div className="text-2xl font-bold text-cyan-400">{value}</div>
            <div className="mt-1 text-xs uppercase tracking-widest text-slate-500">{label}</div>
          </div>
        ))}
      </motion.div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.5 }}
        className="absolute bottom-8 flex flex-col items-center gap-2"
      >
        <span className="text-xs uppercase tracking-widest text-slate-600">Scroll</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="h-6 w-6 rounded-full border border-slate-700 p-1"
        >
          <div className="h-full w-full rounded-full bg-cyan-500/40" />
        </motion.div>
      </motion.div>
    </section>
  );
}
