"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/** Déplacement doux vers le pointeur, sans modifier la mise en page. */
export function MagneticButton({
  children,
  strength = 0.16,
  max = 8,
}: {
  children: ReactNode;
  strength?: number;
  max?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  function reset(): void {
    const element = ref.current;
    if (!element) return;
    element.style.setProperty("--mx", "0px");
    element.style.setProperty("--my", "0px");
  }

  function move(event: PointerEvent<HTMLSpanElement>): void {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = ref.current;
    if (!element) return;
    const box = element.getBoundingClientRect();
    const clamp = (value: number) => Math.max(-max, Math.min(max, value));
    element.style.setProperty(
      "--mx",
      `${clamp((event.clientX - (box.left + box.width / 2)) * strength).toFixed(1)}px`,
    );
    element.style.setProperty(
      "--my",
      `${clamp((event.clientY - (box.top + box.height / 2)) * strength).toFixed(1)}px`,
    );
  }

  return (
    <span
      ref={ref}
      className="motion-magnetic"
      onPointerMove={move}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </span>
  );
}
