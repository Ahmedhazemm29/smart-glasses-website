"use client";

import dynamic from "next/dynamic";

const KioskView = dynamic(() => import("@/components/KioskView"), {
  ssr: false,
  loading: () => <div className="h-screen w-screen bg-black" />,
});

export default function KioskPage() {
  return (
    <div className="h-screen w-screen overflow-hidden bg-black">
      <KioskView />
    </div>
  );
}
