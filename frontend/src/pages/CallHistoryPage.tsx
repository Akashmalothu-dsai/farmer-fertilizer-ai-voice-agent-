import React, { useEffect, useState } from "react";
import { api } from "../services/api";

interface CallRow {
  id: number;
  call_sid: string;
  channel: string;
  caller_mobile: string | null;
  language: string;
  state: string;
  status: string;
  otp_verified: boolean;
  booking_id: number | null;
  started_at: string;
  transcript_json: Array<{ speaker: string; text: string; state: string; timestamp: string }>;
}

export const CallHistoryPage: React.FC = () => {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [selected, setSelected] = useState<CallRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<CallRow[]>("/admin/call-sessions").then(setCalls).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Telephone Call History</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Call SID</th>
                <th className="p-3">Channel</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">State</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className={`border-b border-slate-100 cursor-pointer hover:bg-emerald-50 ${
                    selected?.id === c.id ? "bg-emerald-50" : ""
                  }`}
                >
                  <td className="p-3 font-mono text-xs">{c.call_sid}</td>
                  <td className="p-3 text-xs">{c.channel}</td>
                  <td className="p-3 font-mono text-xs">{c.caller_mobile || "—"}</td>
                  <td className="p-3 font-mono text-xs">{c.state}</td>
                  <td className="p-3 font-semibold text-xs">{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Transcript {selected ? `(${selected.call_sid})` : ""}
          </h3>
          {!selected ? (
            <div className="text-sm text-slate-400">Select a call row to view its transcript.</div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {selected.transcript_json.map((t, idx) => (
                <div key={idx} className="text-xs p-2 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-600">{t.speaker} • {t.state}</div>
                  <div className="text-slate-900 mt-0.5">{t.text}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
