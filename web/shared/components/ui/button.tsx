import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "terracotta";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
};

const variants = {
  primary:
    "border border-forest/25 bg-forest text-white shadow-soft hover:-translate-y-0.5 hover:bg-forest-strong hover:shadow-lift",
  secondary:
    "border border-ink/20 bg-surface text-ink shadow-soft hover:-translate-y-0.5 hover:bg-sun-soft hover:shadow-lift",
  ghost: "border border-transparent text-forest-text hover:bg-sun-soft",
  terracotta:
    "border border-brand/25 bg-brand text-white shadow-soft hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift",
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
