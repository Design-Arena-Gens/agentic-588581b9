"use client";
import { useGameStore } from "../store/useGameStore";
import { useEffect, useRef, useState } from "react";

export default function HUD() {
  const speed = useGameStore((s) => s.speed);
  const altitude = useGameStore((s) => s.altitude);
  const headingDeg = useGameStore((s) => s.headingDeg);
  const ringsCleared = useGameStore((s) => s.ringsCleared);
  const totalRings = useGameStore((s) => s.totalRings);
  const [horizonRotate, setHorizonRotate] = useState(0);
  const lastHeading = useRef(headingDeg);

  useEffect(() => {
    // Smooth horizon rotation based on heading changes
    const diff = ((headingDeg - lastHeading.current + 540) % 360) - 180;
    lastHeading.current = headingDeg;
    setHorizonRotate((prev) => prev + diff * 0.2);
  }, [headingDeg]);

  return (
    <div className="hud-root">
      <div className="hud">
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Flight Telemetry</div>
        <div className="row"><span>Speed:</span><strong>{speed.toFixed(0)} kn</strong></div>
        <div className="row"><span>Altitude:</span><strong>{altitude.toFixed(0)} m</strong></div>
        <div className="row"><span>Heading:</span><strong>{headingDeg.toFixed(0)}°</strong></div>
        <div style={{ marginTop: 8, opacity: 0.8 }}>
          <span className="key">W/S</span> pitch <span className="key">A/D</span> yaw <span className="key">Q/E</span> roll <span className="key">Shift/Space</span> throttle
        </div>
      </div>
      <div className="score">Rings: <strong>{ringsCleared}/{totalRings}</strong></div>
      <div className="center-hint">Click to lock mouse. Move to look. Press Esc to release.</div>
      <div className="crosshair" />
      <div className="horizon" style={{ transform: `translateY(-50%) rotate(${horizonRotate}deg)` }} />
    </div>
  );
}
