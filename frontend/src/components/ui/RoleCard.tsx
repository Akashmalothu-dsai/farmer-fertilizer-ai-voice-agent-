import React from "react";
import { Volume2 } from "lucide-react";

export interface RoleCardProps {
  illustration: React.ReactNode;
  primaryTitle: string;
  secondaryTitles: string[];
  helperText: string;
  dominant?: boolean;
  onSelect: () => void;
  onSpeak: () => void;
  speakLabel: string;
}

export const RoleCard: React.FC<RoleCardProps> = ({
  illustration,
  primaryTitle,
  secondaryTitles,
  helperText,
  dominant = false,
  onSelect,
  onSpeak,
  speakLabel,
}) => {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onSelect}
        className={`w-full min-h-[200px] md:min-h-[280px] p-6 sm:p-7 rounded-[var(--radius-card)] border text-left flex flex-col justify-between gap-4 transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer ${
          dominant
            ? "bg-brand-soft border-brand text-ink hover:bg-brand-soft/85"
            : "bg-surface border-line text-ink hover:bg-surface-2"
        }`}
      >
        <div className="pr-14 flex items-center gap-4">
          <div className="shrink-0">{illustration}</div>
        </div>

        <div className="space-y-1.5">
          <div className="font-display text-[26px] sm:text-[30px] font-bold leading-[1.3] text-ink break-words">
            {primaryTitle}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-medium text-ink-2 leading-[1.6]">
            {secondaryTitles.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <p className="text-[16px] text-ink-2 leading-[1.6] pt-1 break-words">
            {helperText}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={onSpeak}
        aria-label={speakLabel}
        title={speakLabel}
        className="absolute top-5 right-5 w-12 h-12 rounded-full bg-surface border border-line text-brand hover:bg-brand-soft inline-flex items-center justify-center transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer"
      >
        <Volume2 className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
};
