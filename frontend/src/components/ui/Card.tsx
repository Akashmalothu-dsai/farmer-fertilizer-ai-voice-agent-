import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  tone?: "surface" | "surface2" | "brandSoft";
}

const PADDING_CLASSES = {
  none: "",
  sm: "p-3 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
};

const TONE_CLASSES = {
  surface: "bg-surface border-line",
  surface2: "bg-surface-2 border-line",
  brandSoft: "bg-brand-soft border-brand/30",
};

export const Card: React.FC<CardProps> = ({
  padding = "md",
  tone = "surface",
  className = "",
  children,
  ...rest
}) => {
  return (
    <div
      className={`border rounded-[var(--radius-card)] ${TONE_CLASSES[tone]} ${PADDING_CLASSES[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
