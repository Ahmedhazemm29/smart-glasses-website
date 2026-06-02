"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { Spotlight } from "@/components/ui/spotlight";

/* ────────────────────────────────────────────────────────────────────────────
   Loads the REAL 3-D printed parts (front frame, stereo camera mount, arms)
   exported as GLB from the original STL/SolidWorks files, then layers
   procedural accents on top: camera lenses, red capacitive buttons, orange
   ribbon cables, status LED. Cursor follow + idle float throughout.

   Scale: 1 mm → 0.025 Three.js units  (140 mm frame ≈ 3.5 units wide)
   Arm:   exported with Ry(−90°) so Z=144 mm extends backward from the frame.
────────────────────────────────────────────────────────────────────────────── */

const S = 0.025; // mm → scene units

function applyMat(obj: THREE.Object3D, mat: THREE.Material) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).material = mat;
  });
}

function addProcedural(glasses: THREE.Group) {
  // ── Materials ──────────────────────────────────────────────────────────
  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x080808, metalness: 0.55, roughness: 0.4 });
  const camLensMat = new THREE.MeshStandardMaterial({
    color: 0x0e2233, metalness: 0.92, roughness: 0.08, emissive: 0x061120, emissiveIntensity: 1.2,
  });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x282830, metalness: 0.7, roughness: 0.2 });
  const btnMat = new THREE.MeshStandardMaterial({
    color: 0xcc1515, metalness: 0.28, roughness: 0.38, emissive: 0x880000, emissiveIntensity: 0.7,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe69c1e, metalness: 0.1, roughness: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 0.85, roughness: 0.22 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x2997ff, emissive: 0x2997ff, emissiveIntensity: 3.0 });

  // ── Camera mount front-face: 132 mm wide, cameras at ±25 mm from center ─
  // stereo_mount is centered; its front face is at Z = +4.5 mm × S = +0.1125
  // It sits at position Y ≈ 0.78 (see loader below). Add cameras relative to that.
  const MOUNT_Y = 0.78;
  const MOUNT_Z = 0.1125; // front face of mount (in mount's local frame → world)
  const CAM_XS = [-0.625, 0.625]; // ±25 mm at scale

  for (const cx of CAM_XS) {
    const grp = new THREE.Group();
    // Raised camera body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44 * S * 40, 0.38 * S * 40, 0.30 * S * 40), camBodyMat);
    grp.add(body);
    // Outer ring
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.072, 32), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.z = 0.185;
    grp.add(ring);
    // Lens glass
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.058, 32), camLensMat);
    lens.rotation.x = Math.PI / 2; lens.position.z = 0.222;
    grp.add(lens);
    // Corner screws
    for (const [dx, dy] of [[-0.165, 0.14], [0.165, 0.14], [-0.165, -0.14], [0.165, -0.14]] as [number,number][]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), metalMat);
      screw.rotation.x = Math.PI / 2; screw.position.set(dx, dy, 0.18);
      grp.add(screw);
    }
    grp.position.set(cx, MOUNT_Y, MOUNT_Z + 0.165);
    glasses.add(grp);
  }

  // Blue status LED (centre of mount, front face)
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), ledMat);
  led.position.set(0, MOUNT_Y + 0.18, MOUNT_Z + 0.06);
  glasses.add(led);

  // ── Right-side temple arm procedural accents ─────────────────────────────
  // After rotation Ry(-90°), the right arm is at position X≈+1.9, Z≈-1.8
  // The arm's OUTER face is at X = 1.9 + 6.15×S = 1.9 + 0.154 ≈ 2.054
  const ARM_X = 1.9;
  const ARM_OUTER_X = ARM_X + 0.16;
  const ARM_Y = 0.06;

  // 3 red capacitive-touch buttons, spaced 0.45 units apart along Z
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 24), btnMat);
    btn.rotation.z = Math.PI / 2;
    btn.position.set(ARM_OUTER_X + 0.02, ARM_Y, -0.35 - i * 0.45);
    glasses.add(btn);
  }

  // ── Orange FPC ribbon cables, right side ─────────────────────────────────
  const RIBBON_BASE_X = ARM_X + 0.22;
  for (let i = 0; i < 2; i++) {
    const xo = RIBBON_BASE_X + i * 0.09;
    // Main ribbon strip (flat, hanging down from the frame)
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.95, 0.022), ribbonMat
    );
    strip.position.set(xo, -0.55, -0.18);
    strip.rotation.z = -0.04 * (i + 1);
    glasses.add(strip);
    // Connector plug
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.065), camBodyMat);
    plug.position.set(xo, -1.03, -0.18);
    glasses.add(plug);
  }

  // ── Nose bridge detail ────────────────────────────────────────────────────
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), ringMat);
  nose.position.set(0, -0.52, 0.04);
  glasses.add(nose);

  // Mounting screws along the top edge of the frame
  for (let i = 0; i < 6; i++) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 8), metalMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(-1.75 + i * 0.70, 0.58, 0.175);
    glasses.add(screw);
  }
}

export default function GlassesInteractive() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;

    // ── Renderer ─────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40, container.clientWidth / container.clientHeight, 0.1, 100
    );
    camera.position.set(0, 0.45, 9.5);
    camera.lookAt(0, 0.1, 0);

    // ── Materials ─────────────────────────────────────────────────────────────
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x18181c, metalness: 0.40, roughness: 0.48,
    });
    const mountMat = new THREE.MeshStandardMaterial({
      color: 0x141418, metalness: 0.48, roughness: 0.42,
    });
    const armMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c20, metalness: 0.35, roughness: 0.52,
    });

    // ── Root group that gets cursor-animated ─────────────────────────────────
    const glasses = new THREE.Group();
    scene.add(glasses);

    // ── Lighting ──────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x36404e, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 4.0);
    key.position.set(5, 8, 9); scene.add(key);
    const rim = new THREE.DirectionalLight(0x2997ff, 2.6);
    rim.position.set(-7, 2, -5); scene.add(rim);
    const fill = new THREE.PointLight(0x5e5ce6, 2.4, 28);
    fill.position.set(3, -4, 7); scene.add(fill);
    const top = new THREE.DirectionalLight(0xffffff, 1.6);
    top.position.set(0, 12, 2); scene.add(top);

    // ── Load real GLB parts ────────────────────────────────────────────────────
    const loader = new GLTFLoader();
    let pending = 3;

    // arm length / 2 at scale  →  translation to put hinge at Z=0
    const ARM_LEN_MM = 144.3;
    const ARM_Z_OFFSET = -(ARM_LEN_MM / 2) * S; // ≈ −1.804

    const startAnimate = () => {
      addProcedural(glasses);
      // Cursor tracking
      const target = { x: 0, y: 0 };
      const current = { x: 0, y: 0 };
      const onMove = (e: MouseEvent) => {
        target.x = (e.clientX / window.innerWidth - 0.5) * 1.2;
        target.y = (e.clientY / window.innerHeight - 0.5) * -0.7;
      };
      window.addEventListener("mousemove", onMove);

      const clock = new THREE.Clock();
      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        current.x += (target.x - current.x) * 0.055;
        current.y += (target.y - current.y) * 0.055;
        glasses.rotation.y = current.x + Math.sin(t * 0.28) * 0.06;
        glasses.rotation.x = current.y + Math.sin(t * 0.44) * 0.025;
        glasses.position.y = Math.sin(t * 0.62) * 0.09;
        fill.intensity = 2.4 + Math.sin(t * 1.7) * 0.4;
        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener("resize", onResize);

      // Store cleanup refs on container for useEffect return
      (container as unknown as Record<string, unknown>).__cleanup = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("resize", onResize);
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      };
    };

    const done = () => { if (--pending === 0) startAnimate(); };

    // Front frame ─────────────────────────────────────────────────────────────
    loader.load("/models/frame.glb", (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(S);
      // Center the frame vertically (it was centered in trimesh, so Y≈0 is already centroid)
      applyMat(m, frameMat);
      glasses.add(m);
      done();
    }, undefined, (e) => { console.error("frame.glb", e); done(); });

    // Stereo camera mount ─────────────────────────────────────────────────────
    // sits on top of frame: frame top = (45/2) × S = 0.5625
    // mount half-height = (30/2) × S = 0.375
    // position Y = 0.5625 + 0.375 − small overlap = 0.78
    loader.load("/models/camera_mount.glb", (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(S);
      m.position.y = 0.78;
      // mount's Z needs to match frame front face: frame front ≈ +0.163, mount front ≈ +0.113
      // shift mount forward a touch so its face is flush
      m.position.z = 0.05;
      applyMat(m, mountMat);
      glasses.add(m);
      done();
    }, undefined, (e) => { console.error("camera_mount.glb", e); done(); });

    // Temple arms ─────────────────────────────────────────────────────────────
    // After Ry(-90°) export: X=12mm(thin), Y=38mm(tall), Z=144mm(length).
    // Hinge end (originally +X=+72 mm in STL) is now at Z=+72mm after rotation.
    // Translate Z by ARM_Z_OFFSET puts hinge at Z≈0 (at frame side).
    loader.load("/models/arm.glb", (gltf) => {
      const armR = gltf.scene;                       // right side (viewer's right)
      const armL = armR.clone();                      // mirror for viewer's left

      // viewer's RIGHT arm (at +X)
      armR.scale.setScalar(S);
      armR.position.set(1.9, 0.06, ARM_Z_OFFSET);
      applyMat(armR, armMat);

      // viewer's LEFT arm: mirror by flipping X scale
      armL.scale.set(-S, S, S);
      armL.position.set(-1.9, 0.06, ARM_Z_OFFSET);
      applyMat(armL, armMat);

      glasses.add(armR);
      glasses.add(armL);
      done();
    }, undefined, (e) => { console.error("arm.glb", e); done(); });

    return () => {
      const cleanup = (container as unknown as Record<string, unknown>).__cleanup;
      if (typeof cleanup === "function") cleanup();
      else {
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden">
      <Spotlight size={620} className="z-10" />

      {/* Three.js canvas */}
      <div ref={mountRef} className="absolute inset-0 z-0" style={{ background: "transparent" }} />

      {/* Title — top */}
      <div className="relative z-20 flex flex-col items-center gap-6 px-6 pt-28 text-center pointer-events-none select-none">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[13px] font-medium tracking-tight text-[#86868b] backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#5e5ce6]" />
          Move your cursor to explore
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="text-gradient display text-6xl font-semibold md:text-7xl lg:text-8xl"
        >
          Smart Glasses
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.5 }}
          className="max-w-xl text-lg font-normal leading-relaxed text-[#86868b] md:text-xl"
        >
          AI-powered assistive vision, running entirely at the edge.
        </motion.p>
      </div>

      <div className="flex-1" />

      {/* Tech tags + scroll cue */}
      <div className="relative z-20 flex flex-col items-center gap-7 px-6 pb-9 pointer-events-none select-none">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.7 }}
          className="flex items-center gap-2 text-sm text-[#6e6e73]"
        >
          <span>YOLOv8</span><span className="text-white/20">·</span>
          <span>Stereo Depth</span><span className="text-white/20">·</span>
          <span>Voice</span><span className="text-white/20">·</span>
          <span>Gemini Vision</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
          className="flex flex-col items-center gap-3"
        >
          <span className="text-xs font-medium tracking-tight text-[#6e6e73]">Scroll</span>
          <div className="flex h-8 w-5 items-start justify-center rounded-full border border-white/15 p-1.5">
            <motion.div
              animate={{ y: [0, 8, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              className="h-1.5 w-1 rounded-full bg-white/60"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
