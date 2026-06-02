"use client";

// ── Core-technology logos (clean line icons, inherit currentColor) ───────────

type IconProps = { className?: string };

export function IconDetection({ className }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {/* viewfinder corners */}
      <path d="M9 17V11a2 2 0 0 1 2-2h6" />
      <path d="M39 17V11a2 2 0 0 0-2-2h-6" />
      <path d="M9 31v6a2 2 0 0 0 2 2h6" />
      <path d="M39 31v6a2 2 0 0 1-2 2h-6" />
      {/* detected object box */}
      <rect x="18.5" y="18.5" width="11" height="11" rx="2" fill="currentColor" fillOpacity={0.12} />
      <circle cx="24" cy="24" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconDepth({ className }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {/* stacked isometric depth planes */}
      <path d="M24 8 38 16 24 24 10 16Z" fill="currentColor" fillOpacity={0.16} />
      <path d="M10 23 24 31 38 23" />
      <path d="M10 30 24 38 38 30" />
    </svg>
  );
}

export function IconVoice({ className }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}
      stroke="currentColor" strokeWidth={3} strokeLinecap="round">
      {/* waveform */}
      <path d="M11 24v0" />
      <path d="M17 18v12" />
      <path d="M23 12v24" />
      <path d="M29 16v16" />
      <path d="M35 20v8" />
      <path d="M41 23v2" />
    </svg>
  );
}

export function IconOCR({ className }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="11" y="8" width="26" height="32" rx="3" fill="currentColor" fillOpacity={0.08} />
      <path d="M17 17h14" />
      <path d="M17 23h14" />
      <path d="M17 29h9" />
      {/* scan bar */}
      <path d="M7 24h34" stroke="currentColor" strokeWidth={2.4} opacity={0.55} />
    </svg>
  );
}

// ── Pipeline step artwork (gradient duotone, colored per-step) ───────────────

type ArtProps = { color: string; className?: string };

export function ArtCapture({ color, className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 150" fill="none" className={className}>
      <defs>
        <linearGradient id="cap-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.35} />
          <stop offset="1" stopColor={color} stopOpacity={0.05} />
        </linearGradient>
      </defs>
      {/* framed scene */}
      <rect x="86" y="24" width="120" height="86" rx="8" fill="url(#cap-g)" stroke={color} strokeOpacity={0.5} />
      {/* subject silhouette + detection box */}
      <rect x="120" y="50" width="40" height="48" rx="4" stroke={color} strokeOpacity={0.9} strokeDasharray="3 3" />
      <circle cx="140" cy="62" r="8" fill={color} fillOpacity={0.5} />
      <path d="M128 96c2-12 22-12 24 0" fill={color} fillOpacity={0.35} />
      {/* depth grid */}
      <path d="M92 92h108M92 100h108" stroke={color} strokeOpacity={0.18} />
      {/* two stereo cameras */}
      {[34, 34].map((_, i) => (
        <g key={i} transform={`translate(${22 + i * 0},${42 + i * 36})`}>
          <rect x="0" y="0" width="44" height="30" rx="6" fill="#0c0c10" stroke={color} strokeOpacity={0.6} />
          <circle cx="22" cy="15" r="8" stroke={color} strokeOpacity={0.9} />
          <circle cx="22" cy="15" r="3" fill={color} />
        </g>
      ))}
      {/* link lines camera → scene */}
      <path d="M66 57 86 60M66 93 86 84" stroke={color} strokeOpacity={0.4} strokeDasharray="2 3" />
      {/* fps tag */}
      <rect x="150" y="30" width="44" height="16" rx="8" fill="#0c0c10" stroke={color} strokeOpacity={0.5} />
      <text x="172" y="41" textAnchor="middle" fontSize="9" fontFamily="monospace" fill={color}>60 FPS</text>
    </svg>
  );
}

export function ArtProcess({ color, className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 150" fill="none" className={className}>
      <defs>
        <linearGradient id="proc-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.4} />
          <stop offset="1" stopColor={color} stopOpacity={0.06} />
        </linearGradient>
      </defs>
      {/* SoC chip */}
      <rect x="80" y="40" width="80" height="70" rx="10" fill="url(#proc-g)" stroke={color} strokeOpacity={0.6} />
      <rect x="98" y="58" width="44" height="34" rx="5" stroke={color} strokeOpacity={0.7} />
      <text x="120" y="80" textAnchor="middle" fontSize="11" fontFamily="monospace" fill={color}>AI</text>
      {/* chip pins */}
      {[...Array(6)].map((_, i) => (
        <g key={i}>
          <path d={`M${92 + i * 12} 40v-9`} stroke={color} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
          <path d={`M${92 + i * 12} 110v9`} stroke={color} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      {[...Array(5)].map((_, i) => (
        <g key={i}>
          <path d={`M80 ${54 + i * 12}h-9`} stroke={color} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
          <path d={`M160 ${54 + i * 12}h9`} stroke={color} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      {/* neural nodes */}
      {[[40, 50], [40, 100], [200, 60], [200, 95]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill={color} fillOpacity={0.7} />
      ))}
      <path d="M45 50 98 66M45 100 98 86M160 70 195 62M160 86 195 93" stroke={color} strokeOpacity={0.3} />
      {/* floating bounding boxes */}
      <rect x="170" y="22" width="26" height="20" rx="3" stroke={color} strokeOpacity={0.8} strokeDasharray="3 2" />
      <rect x="36" y="118" width="30" height="18" rx="3" stroke={color} strokeOpacity={0.6} strokeDasharray="3 2" />
    </svg>
  );
}

export function ArtVoice({ color, className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 150" fill="none" className={className}>
      <defs>
        <linearGradient id="voice-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.4} />
          <stop offset="1" stopColor={color} stopOpacity={0.06} />
        </linearGradient>
      </defs>
      {/* speaker */}
      <path d="M60 60h16l20-16v62L76 90H60a4 4 0 0 1-4-4V64a4 4 0 0 1 4-4Z"
        fill="url(#voice-g)" stroke={color} strokeOpacity={0.7} strokeLinejoin="round" />
      {/* sound arcs */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${104 + i * 14} ${60 - i * 8}a${20 + i * 12} ${20 + i * 12} 0 0 1 0 ${40 + i * 16}`}
          stroke={color} strokeOpacity={0.7 - i * 0.18} strokeWidth={2.5} strokeLinecap="round" />
      ))}
      {/* route path with waypoints */}
      <path d="M150 120 C170 120 170 96 188 96 S214 70 214 50" stroke={color} strokeOpacity={0.4} strokeDasharray="4 4" />
      <circle cx="150" cy="120" r="4" fill={color} />
      <path d="M214 38c-6 0-9 5-9 10 0 6 9 14 9 14s9-8 9-14c0-5-3-10-9-10Z"
        fill={color} fillOpacity={0.6} stroke={color} strokeOpacity={0.8} strokeLinejoin="round" />
    </svg>
  );
}
