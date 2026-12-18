"use client";

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";

/**
 * Confirmation par maintien. Aucune action n'est déclenchée avant la fin du
 * délai ; un relâchement, une sortie du pointeur ou une perte de focus annule.
 * Le clavier est pris en charge avec Espace/Entrée maintenus.
 */
export function HoldConfirmButton({
  onConfirm,
  holdDuration = 900,
  children,
  className = "",
  disabled = false,
  onKeyDown,
  onKeyUp,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  onConfirm: () => void;
  holdDuration?: number;
  children: ReactNode;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);

  function cancel(): void {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    setHolding(false);
  }

  function start(): void {
    if (disabled || timer.current !== null) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, holdDuration);
  }

  useEffect(() => cancel, []);

  return (
    <button
      {...props}
      type="button"
      disabled={disabled}
      data-holding={holding}
      style={{ "--hold-duration": `${holdDuration}ms` } as CSSProperties}
      className={`motion-hold ${className}`}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if ((event.key === " " || event.key === "Enter") && !event.repeat && !event.defaultPrevented) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event);
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <span className="motion-hold__progress" aria-hidden="true" />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
