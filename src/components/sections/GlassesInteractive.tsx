"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Spotlight } from "@/components/ui/spotlight";

const S = 0.025;

const FEATURES = [
  { label: "Stereo Cameras",     sub: "Depth perception at 30 fps",    color: "#2997ff", x: "28%", y: "38%" },
  { label: "YOLOv8 Detection",   sub: "Real-time object recognition",  color: "#30d158", x: "62%", y: "38%" },
  { label: "Capacitive Buttons", sub: "One-touch voice & mode toggle", color: "#ff375f", x: "78%", y: "52%" },
  { label: "Jetson Orin Nano",   sub: "Edge AI — 40 TOPS on-device",   color: "#76b900", x: "20%", y: "60%" },
  { label: "Status LED",         sub: "System state at a glance",       color: "#5e5ce6", x: "50%", y: "30%" },
];

type Box = { x: number; y: number; w: number; h: number; label: string; conf: number };

const PANELS = [
  {
    id: "detect", title: "Object Detection", chip: "YOLOv8 · 60 FPS · On-device",
    color: "#30d158", ink: "#04140a",
    scene: "/images/scenes/detect.jpg?v=2",
    caption: "Lab environment scanned. Workstation with three monitors and chairs ahead — obstacle zone flagged. Robotic cell and whiteboard on the right. Aisle on the right is clear.",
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
    ] as Box[],
  },
  {
    id: "ocr", title: "Text Recognition", chip: "OCR · Gemini Vision · Live",
    color: "#ffd60a", ink: "#1a1400",
    scene: "/images/scenes/read.jpg",
    caption: "Text detected. Room 430, Lecture Hall H5. Poster: Visionaries of Space — Defining Interior Architecture.",
    regions: [{ x: 0.135, y: 0.21, w: 0.115, h: 0.25 }, { x: 0.43, y: 0.13, w: 0.235, h: 0.58 }],
    ocr: ["ROOM 430 · LECTURE HALL H5", "“Visionaries of Space —", "Defining Interior Architecture"],
  },
  {
    id: "navigate", title: "Path Navigation", chip: "Depth + IMU · Turn-by-turn",
    color: "#0a84ff", ink: "#ffffff",
    scene: "/images/scenes/navigate.jpg?v=2",
    caption: "Route active. Continue along the walkway, then turn right and walk 100 metres to your destination.",
  },
];

/* ── helpers ─────────────────────────────────────────────────────────────── */
function applyMat(obj: THREE.Object3D, mat: THREE.Material) {
  obj.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).material = mat; });
}

/* Returns the 3 button meshes so they can be raycasted */
function addProcedural(glasses: THREE.Group): THREE.Mesh[] {
  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x080808, metalness: 0.55, roughness: 0.4 });
  const camLensMat = new THREE.MeshStandardMaterial({ color: 0x0e2233, metalness: 0.92, roughness: 0.08, emissive: 0x061120, emissiveIntensity: 1.2 });
  const ringMat    = new THREE.MeshStandardMaterial({ color: 0x282830, metalness: 0.7,  roughness: 0.2  });
  const ribbonMat  = new THREE.MeshStandardMaterial({ color: 0xe69c1e, metalness: 0.1,  roughness: 0.65 });
  const metalMat   = new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 0.85, roughness: 0.22 });

  // Stereo cameras on mount
  const MOUNT_Y = 0.60; const MOUNT_Z = 0.1125;
  for (const cx of [-0.625, 0.625]) {
    const grp = new THREE.Group();
    grp.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.44*S*40, 0.38*S*40, 0.30*S*40), camBodyMat)));
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.072, 32), ringMat);
    ring.rotation.x = Math.PI/2; ring.position.z = 0.185; grp.add(ring);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.058, 32), camLensMat);
    lens.rotation.x = Math.PI/2; lens.position.z = 0.222; grp.add(lens);
    for (const [dx, dy] of [[-0.165,0.14],[0.165,0.14],[-0.165,-0.14],[0.165,-0.14]] as [number,number][]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), metalMat);
      sc.rotation.x = Math.PI/2; sc.position.set(dx, dy, 0.18); grp.add(sc);
    }
    grp.position.set(cx, MOUNT_Y, MOUNT_Z + 0.165); glasses.add(grp);
  }
  // ARM accents — matched to arm X = 1.75
  const ARM_X = 1.75; const ARM_Y = 0.0;
  const ARM_OUTER_X = ARM_X + 0.16;

  // 3 clickable capacitive buttons
  const PANEL_COLORS = [0x30d158, 0xffd60a, 0x0a84ff];
  const buttonMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: PANEL_COLORS[i], metalness: 0.28, roughness: 0.38,
      emissive: PANEL_COLORS[i], emissiveIntensity: 0.8,
    });
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.10, 24), mat);
    btn.rotation.z = Math.PI / 2;
    btn.position.set(ARM_OUTER_X + 0.02, ARM_Y, -0.3 - i * 0.48);
    glasses.add(btn);
    buttonMeshes.push(btn);
  }

  // Flex cables routed flat along the arm (front hinge → back), near the top edge
  for (let i = 0; i < 2; i++) {
    const yo = 0.30 - i * 0.13;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 1.9), ribbonMat);
    strip.position.set(ARM_X + 0.155, yo, -1.05); glasses.add(strip);
  }
  // connector block where the cables meet the frame at the hinge
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.16), camBodyMat);
  plug.position.set(ARM_X + 0.10, 0.235, 0.04); glasses.add(plug);

  // Nose bridge + top screws
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), ringMat);
  nose.position.set(0, -0.52, 0.04); glasses.add(nose);
  for (let i = 0; i < 6; i++) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 8), metalMat);
    sc.rotation.x = Math.PI/2; sc.position.set(-1.75 + i*0.70, 0.58, 0.175); glasses.add(sc);
  }

  return buttonMeshes;
}

/* ── Waveform ────────────────────────────────────────────────────────────── */
function Waveform({ color }: { color: string }) {
  return (
    <div className="flex h-5 items-center gap-[2px]">
      {Array.from({ length: 18 }).map((_, i) => (
        <motion.span key={i} className="block w-[2px] rounded-full" style={{ background: color }}
          animate={{ height: [3, 3 + ((i % 5) + 1) * 3, 3] }}
          transition={{ duration: 0.55 + (i%4)*0.12, repeat: Infinity, ease: "easeInOut", delay: i*0.04 }}
        />
      ))}
    </div>
  );
}

/* ── Detect overlay ──────────────────────────────────────────────────────── */
function DetectOverlay({ boxes, color, ink }: { boxes: Box[]; color: string; ink: string }) {
  return (
    <div className="absolute inset-0">
      <motion.div className="absolute left-0 right-0 h-[2px]"
        style={{ background:`linear-gradient(90deg,transparent,${color},transparent)`, boxShadow:`0 0 14px ${color}` }}
        initial={{ top:"0%", opacity:0 }} animate={{ top:["0%","100%"], opacity:[0,1,1,0] }}
        transition={{ duration:1.3, ease:"easeInOut" }}
      />
      {boxes.map((b, i) => (
        <motion.div key={i} className="absolute"
          style={{ left:`${b.x*100}%`, top:`${b.y*100}%`, width:`${b.w*100}%`, height:`${b.h*100}%` }}
          initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }}
          transition={{ delay:0.4+i*0.2, duration:0.35, ease:[0.16,1,0.3,1] }}
        >
          <div className="absolute inset-0 rounded-[3px]"
            style={{ border:`2px solid ${color}`, boxShadow:`0 0 12px ${color}55, inset 0 0 8px ${color}18` }} />
          <div className="absolute -top-[20px] left-0 flex items-center gap-1 whitespace-nowrap rounded-[3px] px-1.5 py-[2px] text-[10px] font-semibold leading-none"
            style={{ background:color, color:ink }}>
            {b.label} <span className="opacity-70">{b.conf.toFixed(2)}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ── OCR overlay ─────────────────────────────────────────────────────────── */
function OCROverlay({ color }: { color: string }) {
  const regions = [{ x:0.135, y:0.21, w:0.115, h:0.25 }, { x:0.43, y:0.13, w:0.235, h:0.58 }];
  const poster  = regions[1];
  const ocr     = ["ROOM 430 · LECTURE HALL H5", "“Visionaries of Space —", "Defining Interior Architecture"];
  return (
    <div className="absolute inset-0">
      {regions.map((r, i) => (
        <motion.div key={i} className="absolute rounded-[3px]"
          style={{ left:`${r.x*100}%`, top:`${r.y*100}%`, width:`${r.w*100}%`, height:`${r.h*100}%`,
            border:`2px dashed ${color}`, boxShadow:`0 0 14px ${color}44` }}
          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.3+i*0.2, duration:0.4 }}
        />
      ))}
      <motion.div className="absolute h-[3px]"
        style={{ left:`${poster.x*100}%`, width:`${poster.w*100}%`, background:color, boxShadow:`0 0 12px ${color}` }}
        initial={{ top:`${poster.y*100}%`, opacity:0 }}
        animate={{ top:[`${poster.y*100}%`,`${(poster.y+poster.h)*100}%`], opacity:[0,1,1,0] }}
        transition={{ delay:0.6, duration:1.7, ease:"linear" }}
      />
      <motion.div className="absolute left-[3%] bottom-[22%] max-w-[45%] rounded-lg p-3 text-left backdrop-blur-md"
        style={{ background:"rgba(8,10,14,0.75)", border:`1px solid ${color}55` }}
        initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:1.8, duration:0.5 }}
      >
        <div className="mb-1 text-[9px] uppercase tracking-[0.2em]" style={{ color }}>OCR · text recognized</div>
        {ocr.map((l, i) => <div key={i} className="text-[11px] leading-snug text-white/90 md:text-[13px]">{l}</div>)}
      </motion.div>
    </div>
  );
}

/* ── Navigate overlay ────────────────────────────────────────────────────── */
function NavOverlay({ color }: { color: string }) {
  const PATH = "M92 99 L90 86 L88 78 Q89 74 112 74 L132 74";
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={PATH} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={7} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <motion.path d={PATH} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round"
          vectorEffect="non-scaling-stroke" style={{ filter:`drop-shadow(0 0 6px ${color})` }}
          initial={{ pathLength:0, opacity:0 }} animate={{ pathLength:1, opacity:1 }}
          transition={{ delay:0.3, duration:1.5, ease:"easeInOut" }}
        />
        {/* forward chevrons (point up) */}
        {[90, 80].map((cy, i) => {
          const cx = cy === 90 ? 91 : 89;
          return (
            <motion.path key={`f${i}`} d={`M${cx-5} ${cy+3} L${cx} ${cy-3} L${cx+5} ${cy+3}`}
              fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              animate={{ opacity:[0.15,1,0.15] }} transition={{ duration:1.5, repeat:Infinity, ease:"easeInOut", delay:i*0.3 }}
            />
          );
        })}
        {/* turn chevrons (point right) */}
        {[104, 120].map((cx, i) => (
          <motion.path key={`r${i}`} d={`M${cx-3} 69 L${cx+3} 74 L${cx-3} 79`}
            fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            animate={{ opacity:[0.15,1,0.15] }} transition={{ duration:1.5, repeat:Infinity, ease:"easeInOut", delay:0.6+i*0.3 }}
          />
        ))}
      </svg>
      <motion.div className="absolute left-[54%] top-[80%] -translate-x-1/2 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide backdrop-blur-md"
        style={{ background:"rgba(8,10,14,0.72)", border:`1px solid ${color}66`, color }}
        initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.7, duration:0.5 }}
      >100 m</motion.div>
      <motion.div className="absolute left-[62%] top-[62%] -translate-x-1/2 rounded-md px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md"
        style={{ background:"rgba(8,10,14,0.72)", border:`1px solid ${color}66`, color }}
        initial={{ opacity:0, x:-12 }} animate={{ opacity:1, x:0 }} transition={{ delay:1.1, duration:0.5 }}
      >turn right →</motion.div>
      <motion.div className="absolute" style={{ left:"82.5%", top:"74%" }}
        initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1.6 }}>
        <span className="relative flex h-4 w-4 -translate-x-1/2 -translate-y-1/2">
          <motion.span className="absolute inline-flex h-full w-full rounded-full" style={{ background:color }}
            animate={{ scale:[1,2.4], opacity:[0.7,0] }} transition={{ duration:1.6, repeat:Infinity, ease:"easeOut" }} />
          <span className="relative inline-flex h-4 w-4 rounded-full" style={{ background:color }} />
        </span>
      </motion.div>
    </div>
  );
}

/* ── Main component ──────────────────────────────────────────────────────── */
export default function GlassesInteractive() {
  const mountRef    = useRef<HTMLDivElement>(null);
  const demoRef     = useRef(false);
  const [isDemo,    setIsDemo]      = useState(false);
  const [isIdle,    setIsIdle]      = useState(false);
  const [featureIdx, setFeatureIdx] = useState(0);
  const [activePanel, setActivePanel] = useState<null | 0 | 1 | 2>(null);
  const [panelKey,    setPanelKey]    = useState(0);

  useEffect(() => {
    if (!isDemo) return;
    const id = setInterval(() => setFeatureIdx(i => (i+1) % FEATURES.length), 2200);
    return () => clearInterval(id);
  }, [isDemo]);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0.3, 6.0); // closer → bigger glasses
    camera.lookAt(0, 0, 0);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.40, roughness: 0.48 });
    const mountMat = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.48, roughness: 0.42 });
    const armMat   = new THREE.MeshStandardMaterial({ color: 0x1c1c20, metalness: 0.35, roughness: 0.52 });

    const glasses = new THREE.Group();
    scene.add(glasses);

    scene.add(new THREE.AmbientLight(0x36404e, 1.0));
    const key  = new THREE.DirectionalLight(0xffffff, 4.0); key.position.set(5, 8, 9);  scene.add(key);
    const rim  = new THREE.DirectionalLight(0x2997ff, 2.6); rim.position.set(-7, 2, -5); scene.add(rim);
    const fill = new THREE.PointLight(0x5e5ce6, 2.4, 28);   fill.position.set(3, -4, 7); scene.add(fill);
    const top  = new THREE.DirectionalLight(0xffffff, 1.6); top.position.set(0, 12, 2);  scene.add(top);

    const loader = new GLTFLoader();
    let pending  = 3;
    const ARM_Z_OFFSET = -(144.3 / 2) * S;

    const startAnimate = () => {
      const buttonMeshes = addProcedural(glasses);

      const raycaster = new THREE.Raycaster();
      const target  = { x: 0, y: 0 };
      const current = { x: 0, y: 0 };
      let lastMove  = performance.now();
      let idleShown = false;

      const canvasMouse = (e: MouseEvent) => {
        const r = container.getBoundingClientRect();
        return new THREE.Vector2(
          ((e.clientX - r.left) / r.width)  *  2 - 1,
          ((e.clientY - r.top)  / r.height) * -2 + 1,
        );
      };

      const onMove = (e: MouseEvent) => {
        target.x = (e.clientX / window.innerWidth  - 0.5) *  1.2;
        target.y = (e.clientY / window.innerHeight - 0.5) * -0.7;
        lastMove = performance.now();
        if (idleShown) { idleShown = false; setIsIdle(false); }
        raycaster.setFromCamera(canvasMouse(e), camera);
        container.style.cursor = raycaster.intersectObjects(buttonMeshes).length > 0 ? "pointer" : "default";
      };

      const onClick = (e: MouseEvent) => {
        raycaster.setFromCamera(canvasMouse(e), camera);
        const hits = raycaster.intersectObjects(buttonMeshes);
        if (hits.length > 0) {
          const idx = buttonMeshes.indexOf(hits[0].object as THREE.Mesh) as 0 | 1 | 2;
          setActivePanel(prev => (prev === idx ? null : idx));
          setPanelKey(k => k + 1);
        }
      };

      window.addEventListener("mousemove", onMove);
      container.addEventListener("click", onClick);

      const clock = new THREE.Clock();
      let rafId = 0;

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const t    = clock.getElapsedTime();
        const idle = !demoRef.current && (performance.now() - lastMove) > 3000;
        if (!idleShown && idle) { idleShown = true; setIsIdle(true); }

        if (demoRef.current || idle) {
          glasses.rotation.y += 0.007;
          glasses.rotation.x += (0 - glasses.rotation.x) * 0.03;
        } else {
          current.x += (target.x - current.x) * 0.055;
          current.y += (target.y - current.y) * 0.055;
          glasses.rotation.y = current.x + Math.sin(t * 0.28) * 0.06;
          glasses.rotation.x = current.y + Math.sin(t * 0.44) * 0.025;
        }

        glasses.position.y = Math.sin(t * 0.62) * 0.09;
        fill.intensity = 2.4 + Math.sin(t * 1.7) * 0.4;
        rim.intensity  = demoRef.current ? 2.6 + Math.sin(t * 0.9) * 1.2 : 2.6;

        // Pulse emissive on each button
        buttonMeshes.forEach((b, i) => {
          const mat = b.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.8 + Math.sin(t * 2.2 + i * 1.1) * 0.4;
        });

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
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("resize", onResize);
        container.removeEventListener("click", onClick);
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      };
    };

    const done = () => { if (--pending === 0) startAnimate(); };

    loader.load("/models/frame.glb", (gltf) => {
      const m = gltf.scene; m.scale.setScalar(S); m.rotation.z = Math.PI;
      applyMat(m, frameMat); glasses.add(m); done();
    }, undefined, (e) => { console.error("frame.glb", e); done(); });

    loader.load("/models/camera_mount.glb", (gltf) => {
      const m = gltf.scene; m.scale.setScalar(S); m.position.set(0, 0.60, 0.05);
      applyMat(m, mountMat); glasses.add(m); done();
    }, undefined, (e) => { console.error("camera_mount.glb", e); done(); });

    loader.load("/models/arm.glb", (gltf) => {
      const armR = gltf.scene; const armL = armR.clone();
      armR.scale.setScalar(S);    armR.position.set( 1.75, 0.0, ARM_Z_OFFSET); applyMat(armR, armMat);
      armL.scale.set(-S, S, S);   armL.position.set(-1.75, 0.0, ARM_Z_OFFSET); applyMat(armL, armMat);
      glasses.add(armR); glasses.add(armL); done();
    }, undefined, (e) => { console.error("arm.glb", e); done(); });

    return () => {
      const cleanup = (container as unknown as Record<string, unknown>).__cleanup;
      if (typeof cleanup === "function") cleanup();
      else { renderer.dispose(); if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement); }
    };
  }, []);

  const toggleDemo = () => {
    const next = !demoRef.current; demoRef.current = next;
    setIsDemo(next); if (next) setIsIdle(false);
  };

  const feat  = FEATURES[featureIdx];
  const panel = activePanel !== null ? PANELS[activePanel] : null;

  return (
    <section data-tour="hero" data-tour-dwell="6500" className="relative flex min-h-screen flex-col overflow-hidden">
      <Spotlight size={620} className="z-10" />

      {/* Three.js canvas — starts below title text */}
      <div ref={mountRef} className="absolute inset-x-0 bottom-0 z-0" style={{ top: "28%", background: "transparent" }} />

      {/* Demo mode feature labels */}
      <AnimatePresence mode="wait">
        {isDemo && (
          <motion.div key={featureIdx}
            initial={{ opacity:0, scale:0.85, y:8 }} animate={{ opacity:1, scale:1, y:0 }} exit={{ opacity:0, scale:0.85, y:-8 }}
            transition={{ duration:0.45, ease:[0.16,1,0.3,1] }}
            className="pointer-events-none absolute z-30"
            style={{ left: feat.x, top: feat.y, transform: "translate(-50%,-50%)" }}
          >
            <div className="flex flex-col items-center gap-1 rounded-xl px-4 py-2.5 backdrop-blur-md"
              style={{ background:`${feat.color}18`, border:`1px solid ${feat.color}55`, boxShadow:`0 0 24px ${feat.color}33` }}>
              <span className="mb-0.5 h-2 w-2 rounded-full animate-pulse" style={{ background:feat.color, boxShadow:`0 0 8px ${feat.color}` }} />
              <span className="text-sm font-semibold tracking-tight text-white">{feat.label}</span>
              <span className="text-[11px] text-white/50">{feat.sub}</span>
            </div>
            <div className="mx-auto mt-1 w-px" style={{ height:20, background:`linear-gradient(to bottom, ${feat.color}88, transparent)` }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Button hint labels — appear near the right arm */}
      <AnimatePresence>
        {!isDemo && activePanel === null && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            transition={{ delay:2.5, duration:1 }}
            className="pointer-events-none absolute z-20 flex flex-col gap-2.5"
            style={{ right:"6%", top:"62%" }}
          >
            {PANELS.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 text-[11px] font-medium"
                style={{ color: `${p.color}cc` }}>
                <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: p.color, boxShadow:`0 0 6px ${p.color}` }} />
                <span>btn {i+1} · {p.title}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title */}
      <div className="relative z-20 flex flex-col items-center gap-6 px-6 pt-28 text-center pointer-events-none select-none">
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.8 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[13px] font-medium tracking-tight text-[#86868b] backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#5e5ce6]" />
          {isIdle ? "Auto-rotating — move cursor to take control" : "Click the coloured buttons on the arm to explore"}
        </motion.div>

        <motion.h1 initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
          transition={{ duration:1, delay:0.15, ease:[0.16,1,0.3,1] }}
          className="text-gradient display text-6xl font-semibold md:text-7xl lg:text-8xl"
        >Smart Glasses</motion.h1>

        <motion.p initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:1.1, delay:0.5 }}
          className="max-w-xl text-lg font-normal leading-relaxed text-[#86868b] md:text-xl"
        >AI-powered assistive vision, running entirely at the edge.</motion.p>
      </div>

      <div className="flex-1" />

      {/* Bottom bar */}
      <div className="relative z-20 flex flex-col items-center gap-7 px-6 pb-9 select-none">
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ duration:1, delay:0.7 }}
          className="flex items-center gap-2 text-sm text-[#6e6e73] pointer-events-none"
        >
          <span>YOLOv8</span><span className="text-white/20">·</span>
          <span>Stereo Depth</span><span className="text-white/20">·</span>
          <span>Voice</span><span className="text-white/20">·</span>
          <span>Gemini Vision</span>
        </motion.div>

        <motion.button initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.9, delay:1.0 }}
          onClick={toggleDemo}
          className="flex items-center gap-2.5 rounded-full px-5 py-2 text-sm font-medium transition-all duration-300"
          style={isDemo
            ? { background:"#2997ff22", border:"1px solid #2997ff88", color:"#2997ff", boxShadow:"0 0 20px #2997ff33" }
            : { background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.12)", color:"#86868b" }}
        >
          <span className="h-2 w-2 rounded-full"
            style={isDemo ? { background:"#2997ff", boxShadow:"0 0 6px #2997ff" } : { background:"#6e6e73" }} />
          {isDemo ? "Exit Demo Mode" : "Demo Mode — Exhibition View"}
        </motion.button>

        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1.4 }}
          className="flex flex-col items-center gap-3 pointer-events-none"
        >
          <span className="text-xs font-medium tracking-tight text-[#6e6e73]">Scroll</span>
          <div className="flex h-8 w-5 items-start justify-center rounded-full border border-white/15 p-1.5">
            <motion.div animate={{ y:[0,8,0], opacity:[1,0.2,1] }} transition={{ duration:1.8, repeat:Infinity, ease:"easeInOut" }}
              className="h-1.5 w-1 rounded-full bg-white/60" />
          </div>
        </motion.div>
      </div>

      {/* ── Feature panel overlay (triggered by clicking physical buttons) ── */}
      <AnimatePresence>
        {panel && (
          <motion.div key={`backdrop-${activePanel}`}
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.25 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
            style={{ background:"rgba(0,0,0,0.90)", backdropFilter:"blur(28px)" }}
            onClick={() => setActivePanel(null)}
          >
            <motion.div key={`panel-${activePanel}`}
              initial={{ scale:0.90, y:28 }} animate={{ scale:1, y:0 }} exit={{ scale:0.90, y:28 }}
              transition={{ duration:0.4, ease:[0.16,1,0.3,1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-black"
              style={{ boxShadow:`0 40px 120px -20px ${panel.color}44` }}
              onClick={e => e.stopPropagation()}
            >
              {/* HUD top bar */}
              <div className="flex items-center justify-between px-4 py-3 text-[11px]"
                style={{ background:`linear-gradient(135deg,${panel.color}18,rgba(0,0,0,0.5))`, borderBottom:`1px solid ${panel.color}33` }}>
                <div className="flex items-center gap-3">
                  <motion.span className="h-2 w-2 rounded-full" style={{ background:"#ff3b30" }}
                    animate={{ opacity:[1,0.2,1] }} transition={{ duration:1.2, repeat:Infinity }} />
                  <span className="tracking-[0.2em] text-white/70">REC</span>
                  <span className="font-semibold" style={{ color:panel.color }}>{panel.title}</span>
                  <span className="hidden text-white/40 sm:inline">{panel.chip}</span>
                </div>
                <button onClick={() => setActivePanel(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 text-white/50 hover:text-white hover:bg-white/10 transition text-xs">
                  ✕
                </button>
              </div>

              {/* Scene + AI overlay */}
              <div key={panelKey} className="relative aspect-[16/10] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={panel.scene} alt={panel.title} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
                <div className="pointer-events-none absolute inset-0 opacity-[0.06]"
                  style={{ backgroundImage:"repeating-linear-gradient(0deg,#fff 0px,#fff 1px,transparent 1px,transparent 3px)" }} />
                <div className="pointer-events-none absolute inset-0" style={{ background:"radial-gradient(ellipse 100% 80% at 50% 45%,transparent 55%,rgba(0,0,0,0.6) 100%)" }} />
                {["left-2 top-2 border-l-2 border-t-2","right-2 top-2 border-r-2 border-t-2","left-2 bottom-2 border-l-2 border-b-2","right-2 bottom-2 border-r-2 border-b-2"].map((c,i) => (
                  <span key={i} className={`pointer-events-none absolute h-5 w-5 ${c}`} style={{ borderColor:panel.color, opacity:0.7 }} />
                ))}

                <div className="pointer-events-none absolute inset-0">
                  {activePanel === 0 && panel.boxes && <DetectOverlay boxes={panel.boxes} color={panel.color} ink={panel.ink} />}
                  {activePanel === 1 && <OCROverlay color={panel.color} />}
                  {activePanel === 2 && <NavOverlay color={panel.color} />}
                </div>

                {/* Voice caption */}
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <div className="mx-auto flex max-w-[94%] items-center gap-3 rounded-xl px-3 py-2.5 backdrop-blur-md"
                    style={{ background:"rgba(6,8,12,0.72)", border:"1px solid rgba(255,255,255,0.08)" }}>
                    <Waveform color={panel.color} />
                    <p className="flex-1 text-left text-[12px] leading-snug text-white/90 md:text-sm">{panel.caption}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
