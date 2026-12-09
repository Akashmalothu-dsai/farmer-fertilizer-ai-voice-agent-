import React from "react";
import { Delete, RotateCcw, Send } from "lucide-react";
import { Button } from "./Button";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"] as const;

export interface DialpadProps {
  onKeyPress: (key: string) => void;
  onBackspace?: () => void;
  onClear?: () => void;
  onSubmit?: () => void;
  disabled?: boolean;
  canSubmit?: boolean;
  canClear?: boolean;
  loading?: boolean;
  hintText?: string;
  clearLabel?: string;
  sendLabel?: string;
  backspaceLabel?: string;
  largeKeys?: boolean;
}

export const Dialpad: React.FC<DialpadProps> = ({
  onKeyPress,
  onBackspace,
  onClear,
  onSubmit,
  disabled = false,
  canSubmit = false,
  canClear = false,
  loading = false,
  hintText,
  clearLabel = "Clear",
  sendLabel = "Send",
  backspaceLabel = "Backspace",
  largeKeys = false,
}) => {
  return (
    <div className="bg-surface border border-line rounded-[var(--radius-card)] shadow-sm p-3 sm:p-3.5 space-y-2">
      {hintText && (
        <div className="flex items-center justify-between gap-2 text-[13px] text-ink-2">
          <span>{hintText}</span>
          {onBackspace && (
            <button
              type="button"
              onClick={onBackspace}
              disabled={disabled || !canClear}
              aria-label={backspaceLabel}
              className="min-h-[44px] min-w-[44px] px-3 rounded-[var(--radius-control)] border border-line bg-surface-2 text-ink inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold hover:bg-line/40 disabled:opacity-40 cursor-pointer"
            >
              <Delete className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled || loading}
            onClick={() => onKeyPress(key)}
            className={`${
              largeKeys ? "min-h-[72px] 2xl:aspect-[4/3]" : "min-h-[64px]"
            } rounded-[var(--radius-control)] border border-line bg-surface hover:bg-surface-2 hover:border-brand/60 active:scale-[0.97] transition-transform duration-100 ease-out font-mono text-[24px] font-semibold text-ink flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer`}
          >
            {key}
          </button>
        ))}
      </div>

      {(onClear || onSubmit) && (
        <div className={`grid gap-2 pt-1 ${onClear && onSubmit ? "grid-cols-2" : "grid-cols-1"}`}>
          {onClear && (
            <Button
              variant="secondary"
              size="lg"
              disabled={disabled || !canClear || loading}
              onClick={onClear}
              className="whitespace-nowrap text-[16px]"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{clearLabel}</span>
            </Button>
          )}
          {onSubmit && (
            <Button
              variant="primary"
              size="lg"
              disabled={disabled || !canSubmit || loading}
              loading={loading}
              onClick={onSubmit}
              className="whitespace-nowrap text-[16px]"
            >
              {!loading && <Send className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{sendLabel}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
