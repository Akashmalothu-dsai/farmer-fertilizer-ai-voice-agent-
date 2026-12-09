import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { NotificationItem } from "../types";

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api.get<NotificationItem[]>("/admin/notifications").then(setItems).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const retry = async (id: number) => {
    setError(null);
    try {
      await api.post(`/notifications/${id}/retry`);
      load();
    } catch (err: any) {
      setError(err.message || "Failed to retry notification");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">SMS Notification History & Outbox</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Recipient</th>
              <th className="p-3">Mobile</th>
              <th className="p-3">Message</th>
              <th className="p-3">Status</th>
              <th className="p-3">Provider ID</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((n) => (
              <tr key={n.id} className="border-b border-slate-100 align-top">
                <td className="p-3 font-semibold text-xs">{n.recipient_type}</td>
                <td className="p-3 font-mono text-xs">{n.recipient_mobile}</td>
                <td className="p-3 text-xs whitespace-pre-wrap max-w-md">{n.message_text}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${n.status === "SENT" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                    {n.status}
                  </span>
                  {n.last_error && (
                    <div className="text-[11px] text-rose-600 mt-1">{n.last_error}</div>
                  )}
                </td>
                <td className="p-3 font-mono text-xs">{n.provider_message_id || "—"}</td>
                <td className="p-3">
                  {n.status === "FAILED" && (
                    <button onClick={() => retry(n.id)} className="text-xs font-semibold text-emerald-700 hover:underline">
                      Retry
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
