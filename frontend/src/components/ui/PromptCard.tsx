import React from "react";
import { Volume2 } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusPill, type StatusTone } from "./StatusPill";

export interface PromptCardProps {
  promptText: string;
  hidePromptBody?: boolean;
  statusLabel: string;
  statusTone?: StatusTone;
  statusIcon: React.ReactNode;
  voiceModeCaption?: string;
  listenLabel: string;
  onListen?: () => void;
  canListen?: boolean;
  children?: React.ReactNode;
}

export const PromptCard: React.FC<PromptCardProps> = ({
  promptText,
  hidePromptBody = false,
  statusLabel,
  statusTone = "neutral",
  statusIcon,
  voiceModeCaption,
  listenLabel,
  onListen,
  canListen = true,
  children,
}) => {
  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={statusTone} icon={statusIcon}>
            {statusLabel}
          </StatusPill>
          {voiceModeCaption && (
            <span className="text-[13px] text-ink-2">{voiceModeCaption}</span>
          )}
        </div>

        {onListen && canListen && (
          <Button
            variant="secondary"
            size="md"
            onClick={onListen}
            aria-label={listenLabel}
          >
            <Volume2 className="w-4 h-4 text-brand" aria-hidden="true" />
            <span>{listenLabel}</span>
          </Button>
        )}
      </div>

      {!hidePromptBody && (
        <div role="status" aria-live="polite" className="animate-step-fade">
          <p className="text-[22px] sm:text-[26px] xl:text-[28px] font-medium text-ink leading-[1.7] break-words">
            {promptText}
          </p>
        </div>
      )}

      {children}
    </Card>
  );
};
