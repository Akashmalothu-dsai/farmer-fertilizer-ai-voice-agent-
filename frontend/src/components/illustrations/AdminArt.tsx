import React from "react";
import type { IllustrationProps } from "./FarmerArt";

export const AdminArt: React.FC<IllustrationProps> = ({
  label,
  className = "w-24 h-24 sm:w-28 sm:h-28",
}) => (
  <img
    src="/logos/KisanCall_Admin_Selection.svg"
    alt={label}
    className={`object-contain select-none ${className}`}
    draggable={false}
  />
);
