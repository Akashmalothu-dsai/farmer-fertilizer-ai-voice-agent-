import React, { useEffect, useState } from "react";
import { Card, DataTable, Notice } from "../components/ui";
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get<CallRow[]>("/admin/call-sessions")
      .then((d) => {
        setCalls(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = calls.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.call_sid.toLowerCase().includes(q) ||
      (c.caller_mobile || "").includes(q) ||
      c.state.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink">Telephone Call History</h1>
        <p className="text-[14px] text-ink-2">Inspect completed, active, and rejected IVR sessions.</p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by Call SID, mobile, state, or status..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No call sessions recorded yet.">
            <table className="w-full text-[13px] text-left border-collapse">
              <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
                <tr className="h-11">
                  <th className="px-4 font-semibold">Call SID</th>
                  <th className="px-4 font-semibold">Channel</th>
                  <th className="px-4 font-semibold">Mobile</th>
                  <th className="px-4 font-semibold">State</th>
                  <th className="px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className={`h-11 border-b border-line cursor-pointer hover:bg-brand-soft/50 ${
                      selected?.id === c.id ? "bg-brand-soft" : ""
                    }`}
                  >
                    <td className="px-4 font-mono">{c.call_sid}</td>
                    <td className="px-4">{c.channel}</td>
                    <td className="px-4 font-mono">{c.caller_mobile || "—"}</td>
                    <td className="px-4 font-mono">{c.state}</td>
                    <td className="px-4 font-semibold">{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>

        <Card padding="md" className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-[15px] font-bold text-ink">
            Transcript {selected ? `(${selected.call_sid})` : ""}
          </h2>
          {!selected ? (
            <div className="text-[14px] text-ink-2">Select a call row to view its transcript.</div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {selected.transcript_json.map((t, idx) => (
                <div key={idx} className="text-[13px] p-3 rounded-lg bg-surface-2 border border-line">
                  <div className="font-mono font-semibold text-ink-2">
                    {t.speaker} ({t.state})
                  </div>
                  <div className="text-ink mt-1 leading-relaxed">{t.text}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
