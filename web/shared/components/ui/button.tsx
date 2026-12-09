import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "terracotta";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
};

const variants = {
  primary:
    "border-2 border-forest bg-forest text-white shadow-[3px_3px_0_var(--sun-soft)] hover:-translate-y-0.5 hover:bg-forest-strong",
  secondary:
    "border-2 border-ink bg-surface text-ink hover:-translate-y-0.5 hover:bg-sun-soft",
  ghost: "border-2 border-transparent text-forest-text hover:bg-sun-soft",
  terracotta:
    "border-2 border-brand bg-brand text-white shadow-[3px_3px_0_var(--sun-soft)] hover:-translate-y-0.5 hover:bg-brand-strong",
};

const sizes = {
  sm: "min-h-11 px-4 py-2 text-sm",
  md: "min-h-11 px-5 py-2.5 text-sm",
  lg: "min-h-12 px-6 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-[transform,background-color,box-shadow] duration-ui ease-editorial active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    />
  );
}
