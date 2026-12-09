import React from "react";
import type { LanguageCode } from "../../i18n";

export interface LanguageSwitchProps {
  value: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  disabled?: boolean;
  labels: Record<LanguageCode, string>;
}

const ORDER: LanguageCode[] = ["en", "te", "hi"];

export const LanguageSwitch: React.FC<LanguageSwitchProps> = ({
  value,
  onChange,
  disabled = false,
  labels,
}) => {
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center p-1 rounded-[var(--radius-control)] bg-surface-2 border border-line gap-1"
    >
      {ORDER.map((code) => {
        const active = value === code;
        return (
          <button
            key={code}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(code)}
            className={`min-h-[44px] px-3 sm:px-3.5 rounded-[8px] text-[14px] sm:text-[15px] font-semibold transition-colors duration-100 cursor-pointer disabled:opacity-50 ${
              active
                ? "bg-brand text-white"
                : "text-ink hover:bg-surface"
            }`}
          >
            {labels[code]}
          </button>
        );
      })}
    </div>
  );
};
