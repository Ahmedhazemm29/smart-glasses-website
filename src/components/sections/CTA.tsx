"use client";

import { motion } from "framer-motion";

export default function CTA() {
  return (
    <section data-tour="cta" data-tour-dwell="7000" className="relative py-40 px-6">
      {/* Glow backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-96 w-96 rounded-full bg-cyan-900/15 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-3xl text-center">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[13px] font-medium tracking-tight text-[#86868b] backdrop-blur-md"
        >
          Open Source · Mechatronics Engineering Project
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-gradient display mb-6 text-5xl font-semibold leading-[1.05] md:text-7xl"
        >
          Technology that
          <br />
          sees for you.
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, delay: 0.25 }}
          className="mx-auto mb-12 max-w-xl text-lg leading-relaxed text-[#86868b]"
        >
          A complete edge-AI assistive system — from raw stereo frames to spoken
          guidance — running entirely on device. No cloud. No latency. Just you
          and the world.
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href="https://github.com/mayahosssam/mechatronics_project"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-8 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#0077ed] hover:scale-[1.03]"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
            </svg>
            View on GitHub
          </a>

          <a
            href="#features"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-8 py-3.5 text-sm font-semibold text-[#f5f5f7] transition-all duration-300 hover:bg-white/10"
          >
            Back to top
          </a>
        </motion.div>

        {/* Divider */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.6 }}
          className="mt-20 border-t border-white/5 pt-10"
        >
          <div className="flex flex-wrap items-center justify-center gap-8 text-xs text-slate-600">
            <span>Semester 6 Mechatronics Project</span>
            <span className="h-1 w-1 rounded-full bg-slate-700" />
            <span>Python · PyTorch · TensorRT · NVIDIA VPI</span>
            <span className="h-1 w-1 rounded-full bg-slate-700" />
            <span>Jetson Orin Nano · IMX219 · BMI160</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
