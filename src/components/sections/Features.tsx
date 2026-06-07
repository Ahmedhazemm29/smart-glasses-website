"use client";

import { motion } from "framer-motion";

const FEATURES = [
  {
    icon: "◉",
    color: "#00d4ff",
    title: "YOLOv8 Object Detection",
    body: "Dual TensorRT-accelerated YOLO models: COCO for 80 everyday classes and a custom model trained on doors, stairs, and elevators. Runs fully on-device.",
    tags: ["TensorRT", "YOLOv8 Nano", "60 FPS"],
  },
  {
    icon: "⬡",
    color: "#1a6eff",
    title: "Stereo Depth Sensing",
    body: "NVIDIA VPI stereo disparity pipeline on dual IMX219 cameras gives sub-centimeter depth accuracy. Falls back to OpenCV SGBM + WLS filtering when VPI is unavailable.",
    tags: ["NVIDIA VPI", "IMX219", "SGBM Fallback"],
  },
  {
    icon: "◈",
    color: "#00ffaa",
    title: "Voice Navigation",
    body: "Faster-Whisper speech recognition feeds a campus-aware NetworkX routing graph. BMI160 IMU counts real footsteps to track progress along each route segment.",
    tags: ["Faster-Whisper", "NetworkX", "BMI160 IMU"],
  },
  {
    icon: "⬜",
    color: "#ffd700",
    title: "AI Text Reading (OCR)",
    body: "Gemini Vision (gemini-2.0-flash) reads signs, labels, and printed text from the live camera frame, announced over non-blocking Piper TTS on a dedicated queue.",
    tags: ["Gemini 2.0", "Piper TTS", "Non-blocking"],
  },
];

const cardVariants = {
  hidden:  { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.12, ease: "easeOut" as const },
  }),
};

export default function Features() {
  return (
    <section id="features" data-tour="features" data-tour-dwell="7000" className="relative py-32 px-6">
      {/* Section label */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mb-4 text-center text-sm font-medium tracking-tight text-[#2997ff]"
      >
        Core Technology
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, delay: 0.1 }}
        className="text-gradient display mx-auto mb-16 max-w-3xl text-center text-4xl font-semibold md:text-6xl"
      >
        Built for the edge.
        <br />
        Designed for people.
      </motion.h2>

      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            custom={i}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={cardVariants}
            whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
            className="glass glow-box rounded-2xl p-7"
          >
            {/* Icon */}
            <div
              className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl text-xl"
              style={{
                color: f.color,
                background: `${f.color}15`,
                border: `1px solid ${f.color}40`,
              }}
            >
              {f.icon}
            </div>

            <h3 className="mb-3 text-xl font-semibold tracking-tight text-[#f5f5f7]">{f.title}</h3>
            <p className="mb-5 text-sm leading-relaxed text-[#86868b]">{f.body}</p>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {f.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full px-3 py-0.5 text-xs font-medium"
                  style={{
                    color: f.color,
                    background: `${f.color}12`,
                    border: `1px solid ${f.color}30`,
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Architecture note */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7 }}
        className="mx-auto mt-14 max-w-2xl rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 text-center"
      >
        <p className="text-sm leading-relaxed text-[#6e6e73]">
          Three concurrent threads —{" "}
          <span className="text-[#f5f5f7]">capture</span>,{" "}
          <span className="text-[#f5f5f7]">depth</span>, and{" "}
          <span className="text-[#f5f5f7]">detection</span> — run in parallel
          under a single lock-guarded shared state. All parameters live in a
          single{" "}
          <code className="rounded bg-white/5 px-1 py-0.5 text-[#5ab0ff]">
            config.py
          </code>{" "}
          source of truth.
        </p>
      </motion.div>
    </section>
  );
}
