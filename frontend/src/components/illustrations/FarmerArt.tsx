import React from "react";

export interface IllustrationProps {
  label: string;
  className?: string;
}

export const FarmerArt: React.FC<IllustrationProps> = ({
  label,
  className = "w-24 h-24 sm:w-28 sm:h-28",
}) => (
  <img
    src="/logos/KisanCall_Farmer_Selection.svg"
    alt={label}
    className={`object-contain select-none ${className}`}
    draggable={false}
  />
);
