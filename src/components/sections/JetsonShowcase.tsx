"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// ── Spec callouts revealed one-by-one as the user scrolls ────────────────────
const FEATURES = [
  {
    n: "01",
    title: "1024-Core Ampere GPU",
    spec: "32 Tensor Cores",
    desc: "NVIDIA Ampere architecture — massively parallel inference for real-time vision at the edge.",
    color: "#76b900",
  },
  {
    n: "02",
    title: "67 INT8 TOPS",
    spec: "Super Mode Unlocked",
    desc: "1.7× the throughput of the original — enough to run YOLO + stereo depth + OCR concurrently.",
    color: "#00d4ff",
  },
  {
    n: "03",
    title: "6-Core Arm Cortex-A78AE",
    spec: "1.7 GHz · 64-bit",
    desc: "Drives the control loop, voice pipeline and sensor fusion without breaking a sweat.",
    color: "#c084fc",
  },
  {
    n: "04",
    title: "8 GB LPDDR5",
    spec: "102 GB/s Bandwidth",
    desc: "Keeps multiple TensorRT engines resident in memory for zero-reload model switching.",
    color: "#ffd700",
  },
  {
    n: "05",
    title: "7W – 25W",
    spec: "Configurable Power",
    desc: "Runs all day on a pocket battery — engineered for wearable, untethered operation.",
    color: "#00ffaa",
  },
  {
    n: "06",
    title: "Rich I/O",
    spec: "USB 3.2 · GbE · 40-pin GPIO",
    desc: "CSI-2 camera lanes feed the stereo IMX219 sensors straight into the GPU.",
    color: "#ff6b9d",
  },
];

// ── Build a recognisable Jetson Orin Nano dev-kit from primitives ────────────
function buildJetson(): THREE.Group {
  const g = new THREE.Group();

  const pcb     = new THREE.MeshStandardMaterial({ color: 0x0c2a16, metalness: 0.4, roughness: 0.6 });
  const pcbTop  = new THREE.MeshStandardMaterial({ color: 0x114a26, metalness: 0.5, roughness: 0.5 });
  const silver  = new THREE.MeshStandardMaterial({ color: 0xc2c8cf, metalness: 0.95, roughness: 0.28 });
  const dark    = new THREE.MeshStandardMaterial({ color: 0x23272e, metalness: 0.7, roughness: 0.42 });
  const black   = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.3, roughness: 0.7 });
  const gold    = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.35 });
  const nvGreen = new THREE.MeshStandardMaterial({
    color: 0x76b900, metalness: 0.3, roughness: 0.5,
    emissive: 0x2c4500, emissiveIntensity: 0.6,
  });

  // Carrier board
  const board = new THREE.Mesh(new THREE.BoxGeometry(7, 0.22, 5.4), pcb);
  g.add(board);
  const top = new THREE.Mesh(new THREE.BoxGeometry(6.82, 0.04, 5.22), pcbTop);
  top.position.y = 0.13;
  g.add(top);

  // Heatsink base block
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.5, 3.7), silver);
  hsBase.position.set(-0.4, 0.36, 0);
  g.add(hsBase);

  // Heatsink fins
  const FIN = 15;
  for (let i = 0; i < FIN; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 0.1), silver);
    fin.position.set(-0.4, 1.1, -1.7 + (i / (FIN - 1)) * 3.4);
    g.add(fin);
  }

  // Fan housing + rim
  const fanBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 3.2), dark);
  fanBox.position.set(-0.4, 1.95, 0);
  g.add(fanBox);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 12, 40), dark);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.4, 2.25, 0);
  g.add(rim);

  // Spinning fan (referenced in animation via userData)
  const fan = new THREE.Group();
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), black));
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.42), bladeMat);
    blade.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
    blade.rotation.set(0, a, 0.42);
    fan.add(blade);
  }
  fan.position.set(-0.4, 2.25, 0);
  g.add(fan);
  g.userData.fan = fan;

  // NVIDIA green accent strip
  const accent = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.07, 0.22), nvGreen);
  accent.position.set(-0.4, 0.63, 1.92);
  g.add(accent);
  g.userData.accent = nvGreen;

  // Rear I/O port stack (metallic)
  const ports: [number, number, number, number][] = [
    // [x, width, height, depth]
    [-2.7, 0.7, 0.45, 0.55],
    [-1.7, 0.55, 0.4, 0.7],
    [-0.5, 0.85, 0.55, 0.95],
    [0.8, 0.9, 0.5, 0.95],
    [2.0, 0.9, 0.5, 0.95],
    [3.0, 0.55, 0.42, 0.7],
  ];
  ports.forEach(([x, w, h, d]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), silver);
    p.position.set(x, 0.33 + h / 2 - 0.11, -2.45);
    g.add(p);
  });

  // 40-pin GPIO header (black base + gold pins)
  const header = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 0.36), black);
  header.position.set(-1.2, 0.34, 2.42);
  g.add(header);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 20; c++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), gold);
      pin.position.set(-2.6 + c * 0.147, 0.52, 2.34 + r * 0.16);
      g.add(pin);
    }
  }

  // Corner standoffs
  ([[-3.2, -2.4], [3.2, -2.4], [-3.2, 2.4], [3.2, 2.4]] as [number, number][]).forEach(
    ([x, z]) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), dark);
      s.position.set(x, 0.18, z);
      g.add(s);
    }
  );

  // Scattered SMD components for realism (front-right strip, clear of heatsink)
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 + Math.random() * 0.28, 0.08, 0.18 + Math.random() * 0.18),
      black
    );
    c.position.set(2.0 + Math.random() * 1.0, 0.16, -1.6 + Math.random() * 3.2);
    g.add(c);
  }

  return g;
}

export default function JetsonShowcase() {
  const pinRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);          // scroll progress 0→1, read in RAF loop
  const lastIdx = useRef(0);           // throttle setState to index changes only
  const mouse = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!mountRef.current || !pinRef.current) return;
    const container = mountRef.current;
    const pinEl = pinRef.current;

    // ── Renderer (transparent — HeroCanvas particles show through) ─────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45, container.clientWidth / container.clientHeight, 0.1, 100
    );
    camera.position.set(0, 4.4, 10.5);
    camera.lookAt(0, -0.2, 0);

    // ── Lighting ───────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x4a5568, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(5, 9, 6);
    scene.add(key);
    const cyan = new THREE.PointLight(0x00d4ff, 1.3, 35);
    cyan.position.set(-7, 3, 6);
    scene.add(cyan);
    const green = new THREE.PointLight(0x76b900, 0.9, 28);
    green.position.set(5, -2, 5);
    scene.add(green);

    // ── Power-core glow beneath the heatsink ───────────────────────────────
    const core = new THREE.PointLight(0x00d4ff, 0, 6);
    core.position.set(-0.4, 0.4, 0);
    scene.add(core);

    // ── Model ──────────────────────────────────────────────────────────────
    const jetson = buildJetson();
    jetson.rotation.x = 0.34;          // tilt the top toward the camera
    jetson.scale.setScalar(0.9);
    scene.add(jetson);
    const fan = jetson.userData.fan as THREE.Group;
    const accentMat = jetson.userData.accent as THREE.MeshStandardMaterial;

    // ── Scroll driver — GSAP pin (reliable; CSS sticky breaks under
    //    the page's overflow-x:hidden). ~0.6 screen of scroll per feature. ──
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: pinEl,
      start: "top top",
      end: () => "+=" + window.innerHeight * FEATURES.length * 0.6,
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progress.current = self.progress;
        const idx = Math.min(FEATURES.length - 1, Math.floor(self.progress * FEATURES.length));
        if (idx !== lastIdx.current) {
          lastIdx.current = idx;
          setActive(idx);
        }
      },
    });
    ScrollTrigger.refresh();

    // ── Cursor parallax ──────────────────────────────────────────────────────
    const onMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 0.5;
      mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 0.3;
    };
    window.addEventListener("mousemove", onMove);

    // ── Animate ───────────────────────────────────────────────────────────
    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const t = clock.elapsedTime;
      const p = progress.current;

      // Scroll rotates the board through ~1.1 turns
      jetson.rotation.y = p * Math.PI * 2.2 + mouse.current.x;
      jetson.rotation.x = 0.34 + Math.sin(t * 0.4) * 0.04 - mouse.current.y;

      // Fan spins faster as more "power" is revealed
      fan.rotation.y += dt * (4 + p * 14);

      // Power core + accent intensify with scroll
      core.intensity = 0.4 + p * 2.6 + Math.sin(t * 3) * 0.15 * p;
      accentMat.emissiveIntensity = 0.5 + p * 1.4;

      renderer.render(scene, camera);
    };
    animate();

    // ── Resize ───────────────────────────────────────────────────────────
    const onResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
      st.kill();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const feat = FEATURES[active];

  return (
    <section data-tour="jetson" data-tour-glide="20000" className="relative">
      <div ref={pinRef} className="relative flex h-screen w-full items-center justify-center overflow-hidden">
        {/* Header */}
        <div className="absolute inset-x-0 top-0 z-30 flex items-end justify-between border-b border-cyan-900/20 px-8 py-5">
          <div>
            <p className="mb-0.5 text-xs uppercase tracking-widest text-[#76b900]">
              The Brain
            </p>
            <h2 className="text-4xl font-bold text-white">Jetson Orin Nano Super</h2>
          </div>
          <p className="text-right font-mono text-xs text-slate-600">
            Scroll to unveil ↓
          </p>
        </div>

        {/* Three.js canvas */}
        <div ref={mountRef} className="absolute inset-0 z-0" style={{ background: "transparent" }} />

        {/* Feature callout — alternates side, cross-fades on scroll */}
        <div
          className={`pointer-events-none absolute top-1/2 z-20 w-[min(86vw,340px)] -translate-y-1/2 px-2 ${
            active % 2 === 0 ? "left-6 md:left-16" : "right-6 md:right-16"
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, x: active % 2 === 0 ? -30 : 30, filter: "blur(6px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: active % 2 === 0 ? 30 : -30, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="glass rounded-2xl border p-6"
              style={{ borderColor: `${feat.color}40`, boxShadow: `0 0 40px -12px ${feat.color}` }}
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="font-mono text-3xl font-bold" style={{ color: feat.color }}>
                  {feat.n}
                </span>
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: feat.color, background: `${feat.color}1a` }}
                >
                  {feat.spec}
                </span>
              </div>
              <h3 className="mb-2 text-2xl font-bold text-white">{feat.title}</h3>
              <p className="text-sm leading-relaxed text-slate-400">{feat.desc}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Progress rail */}
        <div className="absolute bottom-10 left-1/2 z-30 flex -translate-x-1/2 gap-2.5">
          {FEATURES.map((f, i) => (
            <div
              key={f.n}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === active ? 28 : 8,
                background: i === active ? f.color : "#ffffff20",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
