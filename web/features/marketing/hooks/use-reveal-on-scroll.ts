"use client";

import { useEffect, useRef } from "react";

function fromFrame(kind: string): Keyframe {
  if (kind === "right") return { opacity: 0, transform: "translateX(28px)" };
  if (kind === "scale") return { opacity: 0, transform: "scale(0.97)" };
  if (kind === "clip") return { clipPath: "inset(0 0 100% 0)" };
  if (kind === "drift") return { opacity: 0, translate: "28px 0" };
  return { opacity: 0, transform: "translateY(16px)" };
}

/**
 * Révèle en cascade les éléments [data-reveal] d'une section à son entrée
 * dans le viewport. Les variantes `right`, `scale`, `clip` et `drift`
 * changent le mouvement ; `drift` utilise `translate` pour laisser la
 * `transform` CSS libre (objets en perspective). Sans JS ou avec
 * prefers-reduced-motion, rien n'est masqué.
 */
export function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(node.querySelectorAll<HTMLElement>("[data-reveal]"));
    const starts = targets.map((target) => fromFrame(target.dataset.reveal ?? "up"));
    const end: Keyframe = {
      opacity: 1,
      transform: "none",
      clipPath: "inset(0 0 0 0)",
      translate: "0 0",
    };

    targets.forEach((target, index) => {
      const frame = starts[index];
      if (frame.opacity !== undefined) target.style.opacity = String(frame.opacity);
      if (frame.transform !== undefined) target.style.transform = String(frame.transform);
      if (frame.clipPath !== undefined) target.style.clipPath = String(frame.clipPath);
      if (frame.translate !== undefined) target.style.setProperty("translate", String(frame.translate));
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        targets.forEach((target, index) => {
          target.animate([starts[index], end], {
            duration: 760,
            delay: Math.min(index, 8) * 80,
            easing: "cubic-bezier(0.22, 0.8, 0.24, 1)",
            fill: "both",
          });
        });
        observer.disconnect();
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return ref;
}
