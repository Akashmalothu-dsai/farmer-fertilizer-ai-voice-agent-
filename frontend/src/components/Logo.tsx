import React from "react";

export interface LogoProps {
  size?: number;
  animated?: boolean;
  withWordmark?: boolean;
  wordmarkTone?: "light" | "dark";
  layout?: "row" | "stacked";
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 40,
  animated = false,
  withWordmark = false,
  wordmarkTone = "light",
  layout = "row",
  className = "",
}) => {
  const kisanColor = wordmarkTone === "dark" ? "text-white" : "text-ink";
  const callColor = wordmarkTone === "dark" ? "text-brand-soft" : "text-brand";

  if (withWordmark && layout === "row" && wordmarkTone === "light" && !animated) {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        <img
          src="/logos/KisanCall_Logo_Wordmark.svg"
          alt="KisanCall"
          style={{ height: size, width: "auto" }}
          className="object-contain"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center select-none ${
        layout === "stacked" ? "flex-col gap-4" : "gap-2.5"
      } ${className}`}
    >
      <img
        src="/logos/KisanCall_Logo.svg"
        alt="KisanCall logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 object-contain"
        draggable={false}
      />

      {withWordmark && (
        <span
          className={`font-display font-bold tracking-tight leading-none ${
            size >= 64 ? "text-[34px] sm:text-[40px]" : "text-[20px] sm:text-[22px]"
          } ${animated ? "kc-logo-wordmark" : ""}`}
        >
          <span className={kisanColor}>Kisan</span>
          <span className={callColor}>Call</span>
        </span>
      )}
    </div>
  );
};
