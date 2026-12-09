import React from "react";

export type StatusTone = "neutral" | "brand" | "warn" | "danger";

export interface StatusPillProps {
  tone?: StatusTone;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-surface-2 text-ink-2 border-line",
  brand: "bg-brand-soft text-brand border-brand/25",
  warn: "bg-warn-soft text-warn-ink border-warn-ink/20",
  danger: "bg-danger-soft text-danger border-danger/25",
};

export const StatusPill: React.FC<StatusPillProps> = ({
  tone = "neutral",
  icon,
  children,
  className = "",
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[13px] font-semibold leading-snug ${TONE_CLASSES[tone]} ${className}`}
    >
      <span className="shrink-0 flex items-center" aria-hidden="true">
        {icon}
      </span>
      <span>{children}</span>
    </span>
  );
};
