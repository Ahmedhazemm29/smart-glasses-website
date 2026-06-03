"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";

const S = 0.025;

const PHASES = [
  { id: "intro",    dur: 6000,  color: "#2997ff", rimHex: 0x2997ff },
  { id: "detect",  dur: 10000, color: "#30d158", rimHex: 0x30d158 },
  { id: "ocr",     dur: 10000, color: "#ffd60a", rimHex: 0xffd60a },
  { id: "navigate",dur: 10000, color: "#0a84ff", rimHex: 0x0a84ff },
] as const;

type PhaseIdx = 0 | 1 | 2 | 3;

const FEATURES = [
  {
    title: "Object Detection",
    chip: "YOLOv8 · 60 FPS · On-device",
    color: "#30d158", ink: "#04140a",
    scene: "/images/scenes/detect.jpg",
    caption: "Lab environment scanned. Chairs, monitors, and desk detected. Clear path between rows.",
    boxes: [
      { x: 0.02, y: 0.30, w: 0.12, h: 0.32, label: "monitor", conf: 0.97 },
      { x: 0.16, y: 0.27, w: 0.22, h: 0.35, label: "monitor", conf: 0.95 },
      { x: 0.37, y: 0.23, w: 0.20, h: 0.38, label: "monitor", conf: 0.92 },
      { x: 0.02, y: 0.54, w: 0.86, h: 0.18, label: "desk",    conf: 0.98 },
      { x: 0.44, y: 0.50, w: 0.15, h: 0.43, label: "chair",   conf: 0.96 },
      { x: 0.59, y: 0.46, w: 0.14, h: 0.42, label: "chair",   conf: 0.94 },
      { x: 0.74, y: 0.40, w: 0.12, h: 0.36, label: "chair",   conf: 0.91 },
    ],
  },
  {
    title: "Text Recognition",
    chip: "OCR · Gemini Vision · Live",
    color: "#ffd60a", ink: "#1a1400",
    scene: "/images/scenes/read.jpg",
    caption: "Text detected: Room 430, Lecture Hall H5. Poster content fully recognized.",
    regions: [{ x: 0.135, y: 0.21, w: 0.115, h: 0.25 }, { x: 0.43, y: 0.13, w: 0.235, h: 0.58 }],
    ocr: ["ROOM 430 · LECTURE HALL H5", "“Visionaries of Space —", "Defining Interior Architecture"],
  },
  {
    title: "Path Navigation",
    chip: "Depth + IMU · Turn-by-turn",
    color: "#0a84ff", ink: "#ffffff",
    scene: "/images/scenes/navigate.jpg",
    caption: "Staircase ahead, descending. Handrail on your right. 12 steps — proceed slowly.",
  },
];

/* ── Three.js helpers ────────────────────────────────────────────────────── */
function applyMat(obj: THREE.Object3D, mat: THREE.Material) {
  obj.traverse(c => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).material = mat; });
}

function buildGlasses(glasses: THREE.Group) {
  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x080808, metalness: 0.55, roughness: 0.4 });
  const camLensMat = new THREE.MeshStandardMaterial({ color: 0x0e2233, metalness: 0.92, roughness: 0.08, emissive: 0x061120, emissiveIntensity: 1.2 });
  const ringMat    = new THREE.MeshStandardMaterial({ color: 0x282830, metalness: 0.7, roughness: 0.2 });
  const ribbonMat  = new THREE.MeshStandardMaterial({ color: 0xe69c1e, metalness: 0.1, roughness: 0.65 });
  const metalMat   = new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 0.85, roughness: 0.22 });
  const ledMat     = new THREE.MeshStandardMaterial({ color: 0x2997ff, emissive: 0x2997ff, emissiveIntensity: 3 });
  const PANEL_COLORS = [0x30d158, 0xffd60a, 0x0a84ff];

  // Stereo cameras
  const MOUNT_Y = 0.78; const MOUNT_Z = 0.1125;
  for (const cx of [-0.625, 0.625]) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.44*S*40, 0.38*S*40, 0.30*S*40), camBodyMat));
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.155,0.155,0.072,32), ringMat);
    ring.rotation.x = Math.PI/2; ring.position.z = 0.185; grp.add(ring);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.108,0.108,0.058,32), camLensMat);
    lens.rotation.x = Math.PI/2; lens.position.z = 0.222; grp.add(lens);
    for (const [dx,dy] of [[-0.165,0.14],[0.165,0.14],[-0.165,-0.14],[0.165,-0.14]] as [number,number][]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.05,8), metalMat);
      sc.rotation.x = Math.PI/2; sc.position.set(dx,dy,0.18); grp.add(sc);
    }
    grp.position.set(cx, MOUNT_Y, MOUNT_Z+0.165); glasses.add(grp);
  }

  // LED
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05,12,12), ledMat);
  led.position.set(0, MOUNT_Y+0.18, MOUNT_Z+0.06); glasses.add(led);

  // Arm accents
  const ARM_X = 1.75; const ARM_OUTER_X = ARM_X + 0.16;
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: PANEL_COLORS[i], emissive: PANEL_COLORS[i], emissiveIntensity: 1.2, metalness: 0.3, roughness: 0.4 });
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,0.10,24), mat);
    btn.rotation.z = Math.PI/2; btn.position.set(ARM_OUTER_X+0.02, 0, -0.3-i*0.48); glasses.add(btn);
  }
  for (let i = 0; i < 2; i++) {
    const xo = ARM_X+0.22+i*0.09;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07,0.95,0.022), ribbonMat);
    strip.position.set(xo,-0.55,-0.18); strip.rotation.z = -0.04*(i+1); glasses.add(strip);
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.16,0.11,0.065), camBodyMat);
    plug.position.set(xo,-1.03,-0.18); glasses.add(plug);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24,0.28,0.12), ringMat);
  nose.position.set(0,-0.52,0.04); glasses.add(nose);
  for (let i = 0; i < 6; i++) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.05,8), metalMat);
    sc.rotation.x = Math.PI/2; sc.position.set(-1.75+i*0.70,0.58,0.175); glasses.add(sc);
  }
}

/* ── AI overlays ─────────────────────────────────────────────────────────── */
type Box = { x:number; y:number; w:number; h:number; label:string; conf:number };

function DetectOverlay({ boxes, color, ink }: { boxes: Box[]; color: string; ink: string }) {
  return (
    <div className="absolute inset-0">
      <motion.div className="absolute left-0 right-0 h-[2px]"
        style={{ background:`linear-gradient(90deg,transparent,${color},transparent)`, boxShadow:`0 0 16px ${color}` }}
        initial={{ top:"0%", opacity:0 }} animate={{ top:["0%","100%"], opacity:[0,1,1,0] }}
        transition={{ duration:1.6, ease:"easeInOut" }}
      />
      {boxes.map((b,i) => (
        <motion.div key={i} className="absolute"
          style={{ left:`${b.x*100}%`, top:`${b.y*100}%`, width:`${b.w*100}%`, height:`${b.h*100}%` }}
          initial={{ opacity:0, scale:0.88 }} animate={{ opacity:1, scale:1 }}
          transition={{ delay:0.5+i*0.18, duration:0.35, ease:[0.16,1,0.3,1] }}
        >
          <div className="absolute inset-0 rounded-[3px]"
            style={{ border:`2px solid ${color}`, boxShadow:`0 0 14px ${color}55, inset 0 0 10px ${color}18` }} />
          <div className="absolute -top-[22px] left-0 flex items-center gap-1 whitespace-nowrap rounded-[3px] px-1.5 py-[2px] text-[11px] font-bold leading-none"
            style={{ background:color, color:ink }}>
            {b.label} <span className="opacity-70">{b.conf.toFixed(2)}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function OCROverlay({ color }: { color: string }) {
  const regions = [{ x:0.135, y:0.21, w:0.115, h:0.25 }, { x:0.43, y:0.13, w:0.235, h:0.58 }];
  const poster = regions[1];
  const ocr = ["ROOM 430 · LECTURE HALL H5", "“Visionaries of Space —", "Defining Interior Architecture"];
  return (
    <div className="absolute inset-0">
      {regions.map((r,i) => (
        <motion.div key={i} className="absolute rounded-[3px]"
          style={{ left:`${r.x*100}%`, top:`${r.y*100}%`, width:`${r.w*100}%`, height:`${r.h*100}%`, border:`2px dashed ${color}`, boxShadow:`0 0 14px ${color}44` }}
          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.3+i*0.2, duration:0.4 }} />
      ))}
      <motion.div className="absolute h-[3px]"
        style={{ left:`${poster.x*100}%`, width:`${poster.w*100}%`, background:color, boxShadow:`0 0 12px ${color}` }}
        initial={{ top:`${poster.y*100}%`, opacity:0 }}
        animate={{ top:[`${poster.y*100}%`,`${(poster.y+poster.h)*100}%`], opacity:[0,1,1,0] }}
        transition={{ delay:0.6, duration:1.7, ease:"linear" }}
      />
      <motion.div className="absolute left-[3%] bottom-[20%] max-w-[46%] rounded-lg p-3 backdrop-blur-md"
        style={{ background:"rgba(8,10,14,0.8)", border:`1px solid ${color}55` }}
        initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:1.9, duration:0.5 }}
      >
        <div className="mb-1 text-[9px] uppercase tracking-[0.2em]" style={{ color }}>OCR · recognized</div>
        {ocr.map((l,i) => <div key={i} className="text-[12px] leading-snug text-white/90">{l}</div>)}
      </motion.div>
    </div>
  );
}

function NavOverlay({ color }: { color: string }) {
  const PATH = "M53 6 L50 34 L48 60 L47 82 L49 96";
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={PATH} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={7} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <motion.path d={PATH} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round"
          vectorEffect="non-scaling-stroke" style={{ filter:`drop-shadow(0 0 8px ${color})` }}
          initial={{ pathLength:0, opacity:0 }} animate={{ pathLength:1, opacity:1 }}
          transition={{ delay:0.3, duration:1.6, ease:"easeInOut" }}
        />
        {[{cx:50,cy:30},{cx:48,cy:55},{cx:48,cy:80}].map(({cx,cy},i) => (
          <motion.path key={i} d={`M${cx-5} ${cy-3} L${cx} ${cy+3} L${cx+5} ${cy-3}`}
            fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            animate={{ opacity:[0.15,1,0.15] }} transition={{ duration:1.5, repeat:Infinity, ease:"easeInOut", delay:i*0.3 }}
          />
        ))}
      </svg>
      <motion.div className="absolute right-[6%] top-[26%] rounded-md px-3 py-1.5 text-[11px] font-bold backdrop-blur-md"
        style={{ background:"rgba(8,10,14,0.7)", border:`1px solid ${color}66`, color }}
        initial={{ opacity:0, x:12 }} animate={{ opacity:1, x:0 }} transition={{ delay:1.2, duration:0.5 }}
      >handrail · right</motion.div>
      <motion.div className="absolute" style={{ left:"30%", top:"90%" }}
        initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1.6 }}>
        <span className="relative flex h-5 w-5 -translate-x-1/2 -translate-y-1/2">
          <motion.span className="absolute inline-flex h-full w-full rounded-full" style={{ background:color }}
            animate={{ scale:[1,2.8], opacity:[0.7,0] }} transition={{ duration:1.6, repeat:Infinity, ease:"easeOut" }} />
          <span className="relative inline-flex h-5 w-5 rounded-full" style={{ background:color }} />
        </span>
      </motion.div>
    </div>
  );
}

/* ── Waveform ────────────────────────────────────────────────────────────── */
function Waveform({ color }: { color: string }) {
  return (
    <div className="flex h-6 items-center gap-[3px]">
      {Array.from({ length: 20 }).map((_,i) => (
        <motion.span key={i} className="block w-[3px] rounded-full" style={{ background:color }}
          animate={{ height:[3,3+((i%5)+1)*4,3] }}
          transition={{ duration:0.55+(i%4)*0.12, repeat:Infinity, ease:"easeInOut", delay:i*0.04 }}
        />
      ))}
    </div>
  );
}

/* ── Main kiosk component ────────────────────────────────────────────────── */
export default function KioskView() {
  const mountRef  = useRef<HTMLDivElement>(null);
  const phaseRef  = useRef<PhaseIdx>(0);
  const rimRef    = useRef<THREE.DirectionalLight | null>(null);
  const [phase, setPhase]       = useState<PhaseIdx>(0);
  const [phaseKey, setPhaseKey] = useState(0);

  // keep phaseRef in sync
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // auto-advance
  useEffect(() => {
    const id = setTimeout(() => {
      const next = ((phase + 1) % PHASES.length) as PhaseIdx;
      setPhase(next);
      setPhaseKey(k => k + 1);
    }, PHASES[phase].dur);
    return () => clearTimeout(id);
  }, [phase]);

  // Three.js
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0.3, 6.5);
    camera.lookAt(0, 0, 0);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.40, roughness: 0.48 });
    const mountMat = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.48, roughness: 0.42 });
    const armMat   = new THREE.MeshStandardMaterial({ color: 0x1c1c20, metalness: 0.35, roughness: 0.52 });

    const glasses = new THREE.Group();
    scene.add(glasses);

    scene.add(new THREE.AmbientLight(0x36404e, 1.2));
    const key  = new THREE.DirectionalLight(0xffffff, 5.0); key.position.set(5, 8, 9);  scene.add(key);
    const rim  = new THREE.DirectionalLight(0x2997ff, 3.0); rim.position.set(-7, 2, -5); scene.add(rim);
    const fill = new THREE.PointLight(0x5e5ce6, 2.8, 28);   fill.position.set(3, -4, 7); scene.add(fill);
    const top  = new THREE.DirectionalLight(0xffffff, 2.0); top.position.set(0, 12, 2);  scene.add(top);
    rimRef.current = rim;

    const loader = new GLTFLoader();
    let pending = 3;
    const ARM_Z = -(144.3 / 2) * S;

    const startAnimate = () => {
      buildGlasses(glasses);
      const clock = new THREE.Clock();
      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        // smooth cinematic auto-rotate
        glasses.rotation.y  = t * 0.35;
        glasses.rotation.x  = Math.sin(t * 0.4) * 0.12;
        glasses.position.y  = Math.sin(t * 0.55) * 0.12;
        fill.intensity       = 2.8 + Math.sin(t * 1.8) * 0.6;
        // smoothly shift rim color toward current phase color
        const targetHex = PHASES[phaseRef.current].rimHex;
        rim.color.lerp(new THREE.Color(targetHex), 0.04);
        rim.intensity = 3.0 + Math.sin(t * 1.1) * 0.8;
        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener("resize", onResize);

      (container as unknown as Record<string, unknown>).__cleanup = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", onResize);
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      };
    };

    const done = () => { if (--pending === 0) startAnimate(); };

    loader.load("/models/frame.glb", (gltf) => {
      const m = gltf.scene; m.scale.setScalar(S); m.rotation.z = Math.PI;
      applyMat(m, frameMat); glasses.add(m); done();
    }, undefined, () => done());

    loader.load("/models/camera_mount.glb", (gltf) => {
      const m = gltf.scene; m.scale.setScalar(S); m.position.set(0, 0.78, 0.05);
      applyMat(m, mountMat); glasses.add(m); done();
    }, undefined, () => done());

    loader.load("/models/arm.glb", (gltf) => {
      const armR = gltf.scene; const armL = armR.clone();
      armR.scale.setScalar(S);  armR.position.set( 1.75, 0.0, ARM_Z); applyMat(armR, armMat);
      armL.scale.set(-S, S, S); armL.position.set(-1.75, 0.0, ARM_Z); applyMat(armL, armMat);
      glasses.add(armR); glasses.add(armL); done();
    }, undefined, () => done());

    return () => {
      const cleanup = (container as unknown as Record<string, unknown>).__cleanup;
      if (typeof cleanup === "function") cleanup();
      else { renderer.dispose(); if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement); }
    };
  }, []);

  const currentPhase = PHASES[phase];
  const feature = phase > 0 ? FEATURES[phase - 1] : null;
  const totalDur = PHASES[phase].dur / 1000;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black select-none">

      {/* ── Header ── */}
      <div className="relative z-20 flex items-center justify-between px-8 py-4 flex-shrink-0"
        style={{ borderBottom:"1px solid rgba(255,255,255,0.06)", background:"rgba(0,0,0,0.6)", backdropFilter:"blur(20px)" }}>
        <div className="flex items-center gap-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background:`${currentPhase.color}22`, border:`1px solid ${currentPhase.color}66` }}>
            <motion.span className="h-2.5 w-2.5 rounded-full" style={{ background: currentPhase.color }}
              animate={{ opacity:[1,0.3,1], scale:[1,1.3,1] }} transition={{ duration:1.4, repeat:Infinity }} />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-white">Smart Glasses</div>
            <div className="text-[11px] text-white/40 tracking-wide">AI-Powered Assistive Vision · Mechatronics Project</div>
          </div>
        </div>
        <div className="flex items-center gap-6 text-[12px] text-white/40">
          <span style={{ color: currentPhase.color }} className="font-semibold">{currentPhase.id === "intro" ? "Overview" : feature?.title}</span>
          <span>YOLOv8 · OCR · Depth · Voice</span>
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>LIVE</span>
          </div>
        </div>
      </div>

      {/* ── 3D canvas ── */}
      <div ref={mountRef} className="relative z-0 flex-1" style={{ minHeight: 0 }} />

      {/* ── Bottom panel ── */}
      <div className="relative z-10 flex-shrink-0" style={{ height: "38%" }}>
        <AnimatePresence mode="wait">
          {phase === 0 ? (
            /* Intro panel */
            <motion.div key="intro"
              initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:30 }}
              transition={{ duration:0.6, ease:[0.16,1,0.3,1] }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-8"
              style={{ background:"linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,5,15,0.95) 30%,rgba(0,5,15,1) 100%)" }}
            >
              <p className="text-center text-3xl font-semibold text-white md:text-4xl" style={{ letterSpacing:"-0.02em" }}>
                Technology that sees <span style={{ color:"#2997ff" }}>for you.</span>
              </p>
              <p className="max-w-xl text-center text-base text-white/50">
                Real-time AI running entirely on the glasses — no cloud, no phone, no latency.
              </p>
              <div className="flex items-center gap-4">
                {FEATURES.map((f,i) => (
                  <div key={i} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
                    style={{ background:`${f.color}18`, border:`1px solid ${f.color}44`, color:f.color }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background:f.color }} />
                    {f.title}
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            /* Feature panel */
            <motion.div key={`feat-${phase}`}
              initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:30 }}
              transition={{ duration:0.6, ease:[0.16,1,0.3,1] }}
              className="absolute inset-0 overflow-hidden"
            >
              {/* Scene image as background */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={feature!.scene} alt={feature!.title}
                className="absolute inset-0 h-full w-full object-cover opacity-60" draggable={false} />

              {/* Dark gradient overlay */}
              <div className="absolute inset-0" style={{ background:`linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.7) 100%)` }} />
              <div className="absolute inset-0" style={{ background:`linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.6) 100%)` }} />

              {/* Scanlines */}
              <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{ backgroundImage:"repeating-linear-gradient(0deg,#fff 0px,#fff 1px,transparent 1px,transparent 3px)" }} />

              {/* AI overlay on image */}
              <div key={phaseKey} className="pointer-events-none absolute inset-0">
                {phase === 1 && feature && "boxes" in feature && (
                  <DetectOverlay boxes={(feature as typeof FEATURES[0]).boxes} color={feature.color} ink={feature.ink} />
                )}
                {phase === 2 && <OCROverlay color={feature!.color} />}
                {phase === 3 && <NavOverlay color={feature!.color} />}
              </div>

              {/* Corner brackets */}
              {["left-2 top-2 border-l-2 border-t-2","right-2 top-2 border-r-2 border-t-2","left-2 bottom-10 border-l-2 border-b-2","right-2 bottom-10 border-r-2 border-b-2"].map((c,i) => (
                <span key={i} className={`pointer-events-none absolute h-5 w-5 ${c}`}
                  style={{ borderColor:feature!.color, opacity:0.6 }} />
              ))}

              {/* HUD top-left */}
              <div className="absolute left-4 top-3 flex items-center gap-2 text-[11px]">
                <motion.span className="h-2 w-2 rounded-full" style={{ background:"#ff3b30" }}
                  animate={{ opacity:[1,0.2,1] }} transition={{ duration:1.2, repeat:Infinity }} />
                <span className="tracking-[0.18em] text-white/70">REC</span>
                <span className="text-white/40">CAM 01 · STEREO</span>
              </div>

              {/* Info card — left side */}
              <div className="absolute left-6 bottom-12 flex flex-col gap-2">
                <div className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color:feature!.color }}>
                  {feature!.chip}
                </div>
                <div className="text-2xl font-bold text-white">{feature!.title}</div>
                <div className="flex items-center gap-3 mt-1">
                  <Waveform color={feature!.color} />
                  <p className="text-sm text-white/70 max-w-xs">{feature!.caption}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Progress bar ── */}
        <div className="absolute bottom-0 inset-x-0 z-30 flex gap-1 px-4 pb-2">
          {PHASES.map((p, i) => (
            <div key={p.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
              {i === phase ? (
                <motion.div className="h-full rounded-full" style={{ background: p.color }}
                  initial={{ width:"0%" }} animate={{ width:"100%" }}
                  transition={{ duration: p.dur / 1000, ease:"linear" }}
                />
              ) : (
                <div className="h-full rounded-full" style={{ background: i < phase ? p.color : "transparent" }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
