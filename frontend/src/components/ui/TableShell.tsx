import React from "react";

export interface TableShellProps {
  children: React.ReactNode;
  className?: string;
}

export const TableShell: React.FC<TableShellProps> = ({ children, className = "" }) => {
  return (
    <div
      className={`bg-surface border border-line rounded-[var(--radius-card)] overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto max-h-[70vh]">
        {children}
      </div>
    </div>
  );
};
