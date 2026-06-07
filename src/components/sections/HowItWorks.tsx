"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const STEPS = [
  {
    number: "01",
    title: "Cameras Capture the Scene",
    body: "Dual IMX219 cameras stream at 960×540 @ 60 fps via GStreamer. The left frame drives object detection; both frames feed the stereo depth pipeline simultaneously.",
    detail: "GStreamer · 60 FPS · 960×540",
    color: "#00d4ff",
  },
  {
    number: "02",
    title: "Edge AI Processes in Real-Time",
    body: "YOLOv8 TensorRT models detect objects and landmarks. NVIDIA VPI computes a stereo disparity map. Detections below the danger threshold trigger priority TTS alerts.",
    detail: "TensorRT · NVIDIA VPI · YOLOv8",
    color: "#1a6eff",
  },
  {
    number: "03",
    title: "Voice Guides You Safely",
    body: "Piper TTS delivers non-blocking audio through a priority queue — urgent warnings interrupt ongoing speech. The user can speak commands for navigation, OCR, or mode changes.",
    detail: "Piper TTS · Faster-Whisper · 3 buttons",
    color: "#00ffaa",
  },
];

export default function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <section id="how-it-works" ref={ref} data-tour="how" data-tour-dwell="8000" className="relative py-32 px-6">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-900/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6 }}
        className="mb-4 text-center text-sm font-medium tracking-tight text-[#2997ff]"
      >
        The Pipeline
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7, delay: 0.1 }}
        className="text-gradient display mb-20 text-center text-4xl font-semibold md:text-6xl"
      >
        How it works
      </motion.h2>

      <div className="relative mx-auto max-w-4xl">
        {/* Vertical connector line */}
        <div className="absolute left-[3.25rem] top-12 hidden h-[calc(100%-6rem)] w-px bg-gradient-to-b from-cyan-500/40 via-blue-500/20 to-transparent md:block" />

        {STEPS.map((step, i) => (
          <motion.div
            key={step.number}
            initial={{ opacity: 0, x: -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.2 + i * 0.2 }}
            className="relative mb-12 flex items-start gap-8 last:mb-0"
          >
            {/* Number circle */}
            <div
              className="relative z-10 flex h-[6.5rem] w-[6.5rem] shrink-0 flex-col items-center justify-center rounded-2xl text-center"
              style={{
                background: `${step.color}10`,
                border: `1px solid ${step.color}35`,
                boxShadow: `0 0 24px ${step.color}12`,
              }}
            >
              <span
                className="text-2xl font-bold tabular-nums"
                style={{ color: step.color }}
              >
                {step.number}
              </span>
            </div>

            {/* Content */}
            <div className="flex-1 pt-3">
              <h3 className="mb-2 text-2xl font-semibold tracking-tight text-[#f5f5f7]">{step.title}</h3>
              <p className="mb-4 text-base leading-relaxed text-[#86868b]">{step.body}</p>
              <span
                className="inline-flex items-center rounded-full px-3 py-0.5 text-xs font-mono"
                style={{
                  color: step.color,
                  background: `${step.color}10`,
                  border: `1px solid ${step.color}25`,
                }}
              >
                {step.detail}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Hardware call-out */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7, delay: 0.9 }}
        className="mx-auto mt-16 flex max-w-3xl flex-wrap items-center justify-center gap-8 rounded-2xl border border-white/5 bg-white/3 px-8 py-6"
      >
        {[
          ["NVIDIA Jetson Orin Nano", "Host Platform"],
          ["IMX219 ×2", "Stereo Cameras"],
          ["BMI160 6DOF", "IMU · I²C Bus 7"],
          ["3 GPIO Buttons", "Physical Controls"],
        ].map(([name, role]) => (
          <div key={name} className="text-center">
            <div className="text-sm font-semibold text-[#f5f5f7]">{name}</div>
            <div className="mt-0.5 text-xs text-[#6e6e73]">{role}</div>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
