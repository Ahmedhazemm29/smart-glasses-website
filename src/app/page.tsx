import { CanvasBackground, GlassesSection, JetsonSection, AutoShowcase } from "@/components/CanvasWrapper";
import GlassesDemo   from "@/components/sections/GlassesDemo";
import Features      from "@/components/sections/Features";
import HowItWorks    from "@/components/sections/HowItWorks";
import LiveDashboard from "@/components/sections/LiveDashboard";
import CTA           from "@/components/sections/CTA";

export default function Home() {
  return (
    <main className="relative">
      {/* Fixed depth-map particle canvas — background for every section */}
      <CanvasBackground />

      {/* Hands-free guided slideshow — auto-starts, pauses on interaction */}
      <AutoShowcase />

      {/* Subtle radial vignette */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          zIndex: -5,
          background:
            "radial-gradient(ellipse 100% 80% at 50% 50%, transparent 30%, rgba(2,5,10,0.5) 100%)",
        }}
      />

      {/* ① Cursor-following 3-D glasses hero */}
      <GlassesSection />

      {/* ①ᵇ "Through the lens" — interactive Detect / Read / Navigate showcase */}
      <GlassesDemo />

      {/* ② 3-D Jetson Orin Nano Super with scroll-driven feature reveal */}
      <JetsonSection />

      {/* ③ Feature cards */}
      <Features />

      {/* ④ Pipeline walkthrough */}
      <HowItWorks />

      {/* ⑤ Live dashboard simulation */}
      <LiveDashboard />

      {/* ⑥ CTA / footer */}
      <CTA />
    </main>
  );
}
