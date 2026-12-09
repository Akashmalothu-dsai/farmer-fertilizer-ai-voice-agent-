import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
import { api } from "../services/api";
import type { NotificationItem } from "../types";

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const load = () => {
    setLoading(true);
    api
      .get<NotificationItem[]>("/admin/notifications")
      .then((d) => {
        setItems(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const retry = async (id: number) => {
    setError(null);
    try {
      await api.post(`/notifications/${id}/retry`);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to retry notification");
    }
  };

  const filtered = items.filter((n) => statusFilter === "ALL" || n.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">
            SMS Notification History & Outbox
          </h1>
          <p className="text-[14px] text-ink-2">Delivery status and retry controls for farmer and dealer SMS.</p>
        </div>
        <Button variant="secondary" size="md" onClick={load} className="w-full sm:w-auto">
          Refresh
        </Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink sm:w-48"
        >
          <option value="ALL">All statuses</option>
          <option value="SENT">Sent</option>
          <option value="FAILED">Failed</option>
          <option value="PENDING">Pending</option>
        </select>
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No SMS notifications found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Recipient</th>
              <th className="px-4 font-semibold">Mobile</th>
              <th className="px-4 font-semibold">Message</th>
              <th className="px-4 font-semibold">Status</th>
              <th className="px-4 font-semibold">Provider ID</th>
              <th className="px-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((n) => (
              <tr key={n.id} className="min-h-[44px] border-b border-line align-top">
                <td className="px-4 py-3 font-semibold">{n.recipient_type}</td>
                <td className="px-4 py-3 font-mono">{n.recipient_mobile}</td>
                <td className="px-4 py-3 whitespace-pre-wrap max-w-md text-ink">{n.message_text}</td>
                <td className="px-4 py-3">
                  <StatusPill
                    tone={
                      n.status === "SENT" ? "brand" : n.status === "PENDING" ? "warn" : "danger"
                    }
                    icon={n.status === "SENT" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  >
                    {n.status}
                  </StatusPill>
                  {n.last_error && (
                    <div className="text-[12px] text-danger mt-1">{n.last_error}</div>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-ink-2">{n.provider_message_id || "—"}</td>
                <td className="px-4 py-3">
                  {n.status === "FAILED" && (
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => void retry(n.id)}
                      className="text-brand min-h-[36px] text-[13px]"
                    >
                      Retry
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
