import React from "react";
import { Card } from "./Card";
import { Notice } from "./Notice";

export interface DataTableProps {
  loading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
}

export const DataTable: React.FC<DataTableProps> = ({
  loading = false,
  error = null,
  isEmpty = false,
  emptyMessage = "No records found.",
  children,
}) => {
  if (error) {
    return <Notice tone="error">{error}</Notice>;
  }

  if (loading) {
    return (
      <Card padding="lg">
        <div className="space-y-2.5">
          <div className="h-4 w-40 rounded bg-surface-2" />
          <div className="h-10 w-full rounded bg-surface-2" />
          <div className="h-10 w-full rounded bg-surface-2" />
          <div className="h-10 w-full rounded bg-surface-2" />
        </div>
      </Card>
    );
  }

  if (isEmpty) {
    return (
      <Card padding="lg">
        <p className="text-[14px] text-ink-2 text-center py-6">{emptyMessage}</p>
      </Card>
    );
  }

  return (
    <div className="bg-surface border border-line rounded-[var(--radius-card)] overflow-hidden">
      <div className="overflow-x-auto max-h-[70vh]">{children}</div>
    </div>
  );
};
