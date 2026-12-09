import React from "react";
import { Delete } from "lucide-react";

export interface DigitReadoutProps {
  label: string;
  value: string;
  placeholder?: string;
  onBackspace?: () => void;
  backspaceLabel?: string;
  otpLength?: number;
}

export const DigitReadout: React.FC<DigitReadoutProps> = ({
  label,
  value,
  placeholder = "—",
  onBackspace,
  backspaceLabel = "Backspace",
  otpLength,
}) => {
  return (
    <div className="bg-surface-2 border border-line rounded-[var(--radius-control)] px-4 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-ink-2 mb-1">{label}</div>
        {otpLength ? (
          <div className="grid grid-cols-6 gap-1.5 max-w-[260px]" aria-label={`${label}: ${value || "empty"}`}>
            {Array.from({ length: otpLength }).map((_, idx) => {
              const char = value[idx] || "";
              return (
                <div
                  key={idx}
                  className={`h-11 rounded-lg border font-mono text-[22px] font-semibold flex items-center justify-center ${
                    char
                      ? "bg-surface border-brand text-ink"
                      : "bg-surface border-line text-ink-2"
                  }`}
                >
                  {char || "•"}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="font-mono text-[28px] sm:text-[32px] font-semibold text-ink tabular-nums leading-tight break-all">
            {value || placeholder}
          </div>
        )}
      </div>

      {onBackspace && (
        <button
          type="button"
          onClick={onBackspace}
          disabled={!value}
          aria-label={backspaceLabel}
          className="min-h-[48px] min-w-[48px] rounded-[var(--radius-control)] bg-surface border border-line text-ink inline-flex items-center justify-center hover:bg-line/30 active:scale-[0.97] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Delete className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
