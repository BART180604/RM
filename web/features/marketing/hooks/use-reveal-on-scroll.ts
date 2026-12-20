"use client";

import { useEffect, useRef } from "react";

/**
 * Révèle en cascade les éléments [data-reveal] d'une section à son entrée
 * dans le viewport. Sans JS ou avec prefers-reduced-motion, rien n'est masqué.
 */
export function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(node.querySelectorAll<HTMLElement>("[data-reveal]"));
    for (const target of targets) {
      target.style.opacity = "0";
      target.style.transform = "translateY(16px)";
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        targets.forEach((target, index) => {
          target.animate(
            [
              { opacity: 0, transform: "translateY(16px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 760,
              delay: Math.min(index, 8) * 80,
              easing: "cubic-bezier(0.22, 0.8, 0.24, 1)",
              fill: "both",
            },
          );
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
