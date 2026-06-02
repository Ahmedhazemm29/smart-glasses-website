"use client";

// Premium aurora background — true black with soft, slowly drifting color
// glows and a faint film grain. No particles, no "space" vibe — the
// Linear / Apple gradient-mesh aesthetic.
export default function HeroCanvas() {
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: -10, background: "#000000" }}>
      {/* Aurora glow 1 — Apple blue, upper-left */}
      <div
        className="absolute rounded-full"
        style={{
          top: "-20%",
          left: "-10%",
          width: "60vw",
          height: "60vw",
          background: "radial-gradient(circle, rgba(41,151,255,0.30) 0%, transparent 65%)",
          filter: "blur(80px)",
          animation: "drift-a 26s ease-in-out infinite",
        }}
      />

      {/* Aurora glow 2 — indigo/violet, lower-right */}
      <div
        className="absolute rounded-full"
        style={{
          bottom: "-25%",
          right: "-15%",
          width: "65vw",
          height: "65vw",
          background: "radial-gradient(circle, rgba(94,92,230,0.24) 0%, transparent 65%)",
          filter: "blur(90px)",
          animation: "drift-b 32s ease-in-out infinite",
        }}
      />

      {/* Aurora glow 3 — faint teal, center drift */}
      <div
        className="absolute rounded-full"
        style={{
          top: "25%",
          left: "30%",
          width: "45vw",
          height: "45vw",
          background: "radial-gradient(circle, rgba(0,170,200,0.14) 0%, transparent 70%)",
          filter: "blur(100px)",
          animation: "drift-c 38s ease-in-out infinite",
        }}
      />

      {/* Vignette to deepen the edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 70% at 50% 40%, transparent 40%, rgba(0,0,0,0.65) 100%)",
        }}
      />

      {/* Faint film grain — premium matte finish */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
