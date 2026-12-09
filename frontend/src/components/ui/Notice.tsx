import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

export type NoticeTone = "info" | "warn" | "error" | "success";

export interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<NoticeTone, { wrapper: string; icon: React.ReactNode }> = {
  info: {
    wrapper: "bg-surface-2 border-line text-ink",
    icon: <Info className="w-5 h-5 text-earth shrink-0 mt-0.5" aria-hidden="true" />,
  },
  warn: {
    wrapper: "bg-warn-soft border-warn-ink/25 text-warn-ink",
    icon: <AlertTriangle className="w-5 h-5 text-warn-ink shrink-0 mt-0.5" aria-hidden="true" />,
  },
  error: {
    wrapper: "bg-danger-soft border-danger/30 text-danger",
    icon: <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />,
  },
  success: {
    wrapper: "bg-brand-soft border-brand/30 text-brand",
    icon: <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />,
  },
};

export const Notice: React.FC<NoticeProps> = ({
  tone = "info",
  title,
  children,
  action,
  className = "",
}) => {
  const { wrapper, icon } = TONE_MAP[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-[var(--radius-control)] border p-3.5 sm:p-4 flex flex-wrap items-start justify-between gap-3 ${wrapper} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        {icon}
        <div className="text-[15px] leading-relaxed break-words min-w-0">
          {title && <div className="font-semibold mb-0.5">{title}</div>}
          <div>{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
