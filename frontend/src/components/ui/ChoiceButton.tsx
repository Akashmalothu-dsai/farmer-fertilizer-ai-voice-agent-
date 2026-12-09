import React from "react";

export interface ChoiceButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  badge: string | number;
  icon?: React.ReactNode;
  label: string;
  subLabel?: string;
  selected?: boolean;
  tone?: "default" | "brand" | "danger";
}

export const ChoiceButton: React.FC<ChoiceButtonProps> = ({
  badge,
  icon,
  label,
  subLabel,
  selected = false,
  tone = "default",
  className = "",
  disabled,
  ...rest
}) => {
  const toneClasses =
    tone === "brand"
      ? "bg-brand text-white border-brand hover:bg-brand/90"
      : tone === "danger"
      ? "bg-danger-soft text-danger border-danger/30 hover:bg-danger-soft/80"
      : selected
      ? "bg-brand-soft text-ink border-brand"
      : "bg-surface text-ink border-line hover:bg-surface-2 hover:border-brand/60";

  const badgeClasses =
    tone === "brand"
      ? "bg-white text-brand"
      : tone === "danger"
      ? "bg-danger text-white"
      : "bg-brand text-white";

  const subClasses = tone === "brand" ? "text-white/90" : "text-ink-2";

  return (
    <button
      type="button"
      disabled={disabled}
      className={`w-full min-h-[56px] p-3.5 rounded-[var(--radius-control)] border text-left flex items-center gap-3 transition-transform duration-100 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${toneClasses} ${className}`}
      {...rest}
    >
      <span
        className={`w-9 h-9 rounded-full font-mono text-[16px] font-semibold flex items-center justify-center shrink-0 ${badgeClasses}`}
      >
        {badge}
      </span>
      {icon && (
        <span className="shrink-0 flex items-center justify-center text-earth" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block text-[20px] sm:text-[22px] font-semibold leading-[1.45] break-words">
          {label}
        </span>
        {subLabel && (
          <span className={`block text-[14px] leading-relaxed break-words mt-0.5 ${subClasses}`}>
            {subLabel}
          </span>
        )}
      </span>
    </button>
  );
};
