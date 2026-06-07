"use client";

import dynamic from "next/dynamic";

const HeroCanvas = dynamic(() => import("@/components/HeroCanvas"), {
  ssr: false,
  loading: () => null,
});

const GlassesInteractive = dynamic(
  () => import("@/components/sections/GlassesInteractive"),
  { ssr: false, loading: () => null }
);

const JetsonShowcase = dynamic(
  () => import("@/components/sections/JetsonShowcase"),
  { ssr: false, loading: () => null }
);

const AutoTour = dynamic(() => import("@/components/AutoTour"), {
  ssr: false,
  loading: () => null,
});

export function CanvasBackground() {
  return <HeroCanvas />;
}

export function GlassesSection() {
  return <GlassesInteractive />;
}

export function JetsonSection() {
  return <JetsonShowcase />;
}

export function AutoShowcase() {
  return <AutoTour />;
}
