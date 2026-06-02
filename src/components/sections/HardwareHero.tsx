"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// SVG viewBox matches image natural ratio (≈ 75 × 100 for portrait 3:4)
const VW = 75;
const VH = 100;

// Bounding boxes in SVG units — calibrated to the prototype photo
const JETSON  = { x1: 2,  y1: 18, x2: 38, y2: 57, color: "#76b900", label: "JETSON ORIN NANO",  sub: "1024-core Ampere · NVDLA · 8 GB" };
const GLASSES = { x1: 33, y1: 29, x2: 73, y2: 64, color: "#00d4ff", label: "SMART GLASSES",     sub: "Dual IMX219 · YOLOv8 TRT @ 60 FPS" };
const CAMS    = [
  { cx: 38, cy: 43, label: "CAM-L", delay: 2.2 },
  { cx: 59, cy: 43, label: "CAM-R", delay: 2.5 },
];
const CL = 3.2; // corner bracket arm length

function HudBox({ x1, y1, x2, y2, color, label, sub, delay = 1.5 }: typeof JETSON & { delay?: number }) {
  const corners = [
    `M${x1},${y1 + CL} L${x1},${y1} L${x1 + CL},${y1}`,
    `M${x2 - CL},${y1} L${x2},${y1} L${x2},${y1 + CL}`,
    `M${x1},${y2 - CL} L${x1},${y2} L${x1 + CL},${y2}`,
    `M${x2 - CL},${y2} L${x2},${y2} L${x2},${y2 - CL}`,
  ].join(" ");

  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay }}>
      <path d={corners} stroke={color} fill="none" strokeWidth="0.55" />
      <rect x={x1} y={y1 - 7} width={Math.min(x2 - x1, 38)} height={7}
        fill={`${color}18`} rx="0.4" />
      <text x={x1 + 1} y={y1 - 3.8} fontSize="2.3" fill={color} fontFamily="monospace" fontWeight="bold">
        {label}
      </text>
      <text x={x1 + 1} y={y1 - 0.9} fontSize="1.6" fill={color} opacity={0.7} fontFamily="monospace">
        {sub}
      </text>
      <text x={x2 - 13} y={y1 - 3.8} fontSize="1.7" fill={color} fontFamily="monospace" fontWeight="bold">
        ● LIVE
      </text>
      {/* Dashed fill */}
      <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1}
        stroke={color} strokeOpacity={0.1} strokeDasharray="1.5 2"
        fill="none" strokeWidth="0.25" />
    </motion.g>
  );
}

function CamPing({ cx, cy, delay }: { cx: number; cy: number; delay: number }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>
      <circle cx={cx} cy={cy} r="1.1" fill="#ffd700" />
      <motion.circle cx={cx} cy={cy} r="2" stroke="#ffd700" strokeWidth="0.35" fill="none"
        animate={{ r: [2, 4.5, 2], opacity: [0.9, 0, 0.9] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }} />
    </motion.g>
  );
}

export default function HardwareHero() {
  const sectionRef  = useRef<HTMLElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);

  // Mouse 3-D tilt
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const rotateY = useTransform(mouseX, [0, 1], [-7, 7]);
  const rotateX = useTransform(mouseY, [0, 1], [6, -6]);
  const srx = useSpring(rotateX, { stiffness: 80, damping: 20 });
  const sry = useSpring(rotateY, { stiffness: 80, damping: 20 });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    const imgWrap  = imageWrapRef.current;
    if (!section || !imgWrap) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 2,
      },
    });

    // Act I: zoom into glasses (right-centre of photo)
    tl.to(imgWrap, { scale: 1.75, xPercent: -16, yPercent: -4, ease: "power2.inOut" }, 0);
    // Brief hold on glasses
    tl.to(imgWrap, {}, 0.28);
    // Act II: pan to Jetson (left side of photo)
    tl.to(imgWrap, { scale: 1.75, xPercent: 22, yPercent: -10, ease: "power2.inOut" }, 0.35);
    // Brief hold on Jetson
    tl.to(imgWrap, {}, 0.62);
    // Act III: pull back to reveal full system
    tl.to(imgWrap, { scale: 0.92, xPercent: 0, yPercent: 0, opacity: 0.6, ease: "power2.inOut" }, 0.70);

    return () => ScrollTrigger.getAll().forEach((t) => t.kill());
  }, []);

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - r.left) / r.width);
    mouseY.set((e.clientY - r.top)  / r.height);
  };

  return (
    <section ref={sectionRef} className="relative" style={{ height: "350vh" }}>
      <div
        className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden"
        onMouseMove={onMouseMove}
      >
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="absolute inset-x-0 top-0 z-30 flex items-end justify-between border-b border-cyan-900/20 px-8 py-5"
        >
          <div>
            <p className="mb-0.5 text-xs uppercase tracking-widest text-cyan-500">Prototype v1.0</p>
            <h2 className="text-4xl font-bold text-white">The Hardware</h2>
          </div>
          <p className="text-right font-mono text-xs text-slate-600">
            Scroll to explore ↓
          </p>
        </motion.div>

        {/* Photo — GSAP (outer) + Framer Motion tilt (inner) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
        >
          <div ref={imageWrapRef} style={{ willChange: "transform" }}>
            <motion.div
              style={{ rotateX: srx, rotateY: sry, transformPerspective: 1400 }}
              className="relative"
            >
              <div className="relative w-[min(88vw,470px)]">
                {/* Cyan glow behind image */}
                <div className="absolute inset-0 rounded-2xl bg-cyan-500/6 blur-2xl" />

                <Image
                  src="/images/hardware.jpg"
                  alt="Smart Glasses + NVIDIA Jetson Orin Nano prototype"
                  width={833}
                  height={1111}
                  className="relative w-full h-auto rounded-2xl border border-white/10 shadow-2xl"
                  priority
                />

                {/* SVG HUD overlay */}
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox={`0 0 ${VW} ${VH}`}
                  preserveAspectRatio="none"
                >
                  {/* Glasses scan line */}
                  <motion.line
                    x1={GLASSES.x1} x2={GLASSES.x2}
                    stroke="#00d4ff" strokeWidth="0.22" strokeOpacity={0.55}
                    animate={{
                      y1: [GLASSES.y1, GLASSES.y2, GLASSES.y1],
                      y2: [GLASSES.y1, GLASSES.y2, GLASSES.y1],
                    }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: "linear", delay: 2 }}
                  />

                  <HudBox {...JETSON}  delay={1.0} />
                  <HudBox {...GLASSES} delay={1.4} />

                  {CAMS.map((c) => <CamPing key={c.label} {...c} />)}

                  {/* FPC cable path: Jetson→Glasses */}
                  <motion.path
                    d={`M${(JETSON.x1 + JETSON.x2) / 2},${JETSON.y2}
                        Q${VW * 0.45},${VH * 0.80}
                        ${(GLASSES.x1 + GLASSES.x2) / 2},${GLASSES.y2}`}
                    stroke="#ffd700" strokeWidth="0.55" strokeOpacity={0.6}
                    fill="none" strokeDasharray="2 1.5"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.75 }}
                    transition={{ duration: 1.4, delay: 2.8, ease: "easeInOut" }}
                  />
                  <motion.text
                    x={VW * 0.28} y={VH * 0.84}
                    fontSize="1.7" fill="#ffd700" fontFamily="monospace"
                    initial={{ opacity: 0 }} animate={{ opacity: 0.8 }}
                    transition={{ delay: 3.5 }}
                  >
                    FPC · CSI-2 Camera Interface
                  </motion.text>
                </svg>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Footer bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="absolute inset-x-0 bottom-0 z-30 flex items-start justify-between border-t border-cyan-900/20 px-8 py-5"
        >
          {[["60 FPS", "Inference"], ["< 50 ms", "Detection"], ["2 Models", "TRT Engines"], ["360°", "Depth Field"]].map(([v, l]) => (
            <div key={l} className="text-center">
              <div className="text-lg font-bold text-cyan-400">{v}</div>
              <div className="text-xs uppercase tracking-widest text-slate-600">{l}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
