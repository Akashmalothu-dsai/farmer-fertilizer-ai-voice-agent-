import React from "react";
import { CheckCircle2, ListChecks, PhoneCall } from "lucide-react";

export interface StepItem {
  key: "verify" | "choose" | "booked";
  label: string;
}

export interface StepStripProps {
  activeStep: 1 | 2 | 3;
  labels: {
    verify: string;
    choose: string;
    booked: string;
  };
}

export const StepStrip: React.FC<StepStripProps> = ({ activeStep, labels }) => {
  const steps: Array<{ num: 1 | 2 | 3; label: string; icon: React.ReactNode }> = [
    { num: 1, label: labels.verify, icon: <PhoneCall className="w-4 h-4" /> },
    { num: 2, label: labels.choose, icon: <ListChecks className="w-4 h-4" /> },
    { num: 3, label: labels.booked, icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  return (
    <nav aria-label="Booking progress" className="grid grid-cols-3 gap-2">
      {steps.map((step) => {
        const isCurrent = activeStep === step.num;
        const isDone = activeStep > step.num;
        const stateClasses = isCurrent
          ? "bg-brand-soft border-brand text-brand"
          : isDone
          ? "bg-surface border-brand/40 text-brand"
          : "bg-surface border-line text-ink-2";

        return (
          <div
            key={step.num}
            aria-current={isCurrent ? "step" : undefined}
            className={`min-h-[48px] px-2.5 py-2 rounded-[var(--radius-control)] border flex items-center justify-center gap-2 text-center ${stateClasses}`}
          >
            <span className="shrink-0" aria-hidden="true">
              {isDone ? <CheckCircle2 className="w-4 h-4 text-brand" /> : step.icon}
            </span>
            <span className="text-[14px] sm:text-[15px] font-semibold leading-snug break-words">
              {step.label}
            </span>
          </div>
        );
      })}
    </nav>
  );
};
