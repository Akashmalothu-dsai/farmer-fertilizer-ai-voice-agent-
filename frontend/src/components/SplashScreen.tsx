import React, { useEffect, useState } from "react";
import { Logo } from "./Logo";

export interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const delay = reducedMotion ? 600 : 2200;
    const timer = window.setTimeout(onDone, delay);

    const handleKeySkip = () => {
      window.clearTimeout(timer);
      onDone();
    };

    window.addEventListener("keydown", handleKeySkip, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeySkip);
    };
  }, [onDone, reducedMotion]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="KisanCall splash screen. Click or press any key to continue."
      onClick={onDone}
      onKeyDown={onDone}
      className={`theme-farmer fixed inset-0 z-50 w-full bg-bg text-ink flex items-center justify-center p-6 cursor-pointer select-none ${
        reducedMotion ? "" : "kc-splash-overlay"
      }`}
    >
      <div className="relative flex flex-col items-center justify-center text-center">
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="kc-splash-halo absolute w-40 h-40 rounded-full bg-brand-soft pointer-events-none"
          />
        )}
        <div className={reducedMotion ? "" : "kc-splash-zoom relative z-10"}>
          <Logo size={104} animated={!reducedMotion} withWordmark layout="stacked" />
        </div>
      </div>
    </div>
  );
};
