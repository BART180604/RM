"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/**
 * Inclinaison pilotée par la vitesse du pointeur, pas par sa seule position :
 * un pointeur immobile ramène la surface à plat. Bornée à ±9°.
 */
export function VelocityTilt({ children }: { children: ReactNode }) {
  const surface = useRef<HTMLDivElement>(null);
  const previous = useRef<{ x: number; y: number; time: number } | null>(null);

  function reset(): void {
    const element = surface.current;
    previous.current = null;
    if (!element) return;
    element.style.setProperty("--rx", "0deg");
    element.style.setProperty("--ry", "0deg");
    element.style.setProperty("--ts", "1");
  }

  function move(event: PointerEvent<HTMLDivElement>): void {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = surface.current;
    if (!element) return;
    const now = performance.now();
    const last = previous.current;
    const elapsed = last === null ? 16 : Math.max(16, now - last.time);
    const vx = last === null ? 0 : (event.clientX - last.x) / elapsed;
    const vy = last === null ? 0 : (event.clientY - last.y) / elapsed;
    previous.current = { x: event.clientX, y: event.clientY, time: now };
    const clamp = (value: number) => Math.max(-9, Math.min(9, value));
    element.style.setProperty("--ry", `${clamp(vx * 5).toFixed(2)}deg`);
    element.style.setProperty("--rx", `${clamp(-vy * 5).toFixed(2)}deg`);
    element.style.setProperty("--ts", "1.02");
  }

  return (
    <div className="motion-tilt" onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
      <div ref={surface} className="motion-tilt__surface">
        {children}
      </div>
    </div>
  );
}
