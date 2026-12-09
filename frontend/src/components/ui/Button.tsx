import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white border border-brand hover:bg-brand/90",
  secondary:
    "bg-surface text-ink border border-line hover:bg-surface-2",
  danger:
    "bg-danger text-white border border-danger hover:bg-danger/90",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-surface-2",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[44px] px-4 py-2 text-[15px] font-semibold",
  lg: "min-h-[56px] px-5 py-3 text-[18px] font-semibold",
};

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] transition-transform duration-100 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
};
