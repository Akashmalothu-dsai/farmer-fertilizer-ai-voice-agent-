import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
import { api } from "../services/api";
import type { Booking } from "../types";

export const BookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const load = () => {
    setLoading(true);
    api
      .get<Booking[]>("/admin/bookings")
      .then((data) => {
        setBookings(data);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleCancel = async (id: number) => {
    setError(null);
    try {
      await api.post(`/bookings/${id}/cancel`, { reason: "Cancelled from Admin Dashboard" });
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to cancel booking");
    }
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.booking_reference.toLowerCase().includes(q) ||
      (b.farmer_name || "").toLowerCase().includes(q) ||
      (b.dealer_name || "").toLowerCase().includes(q) ||
      (b.survey_number || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Booking Management</h1>
          <p className="text-[14px] text-ink-2">Confirmed, cancelled, and failed fertilizer bookings.</p>
        </div>
        <Button variant="secondary" size="md" onClick={load} className="w-full sm:w-auto">
          Refresh
        </Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by reference, farmer, dealer, survey..."
          className="flex-1 min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink sm:w-44"
        >
          <option value="ALL">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="FAILED">Failed</option>
        </select>
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No matching bookings found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Booking ID</th>
              <th className="px-4 font-semibold">Farmer</th>
              <th className="px-4 font-semibold">Survey #</th>
              <th className="px-4 font-semibold">Fertilizer</th>
              <th className="px-4 font-semibold">Bags</th>
              <th className="px-4 font-semibold">Assigned Dealer</th>
              <th className="px-4 font-semibold">Status</th>
              <th className="px-4 font-semibold">Booked At (IST)</th>
              <th className="px-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono font-semibold">{b.booking_reference}</td>
                <td className="px-4 font-semibold text-ink">{b.farmer_name || `#${b.farmer_id}`}</td>
                <td className="px-4 font-mono">{b.survey_number || b.land_parcel_id}</td>
                <td className="px-4">{b.fertilizer_name || b.fertilizer_id}</td>
                <td className="px-4 font-mono font-semibold">{b.quantity_bags}</td>
                <td className="px-4 text-ink-2">{b.dealer_name || b.dealer_id}</td>
                <td className="px-4">
                  <StatusPill
                    tone={
                      b.status === "CONFIRMED"
                        ? "brand"
                        : b.status === "CANCELLED"
                        ? "neutral"
                        : "danger"
                    }
                    icon={
                      b.status === "CONFIRMED" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : b.status === "CANCELLED" ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {b.status}
                  </StatusPill>
                </td>
                <td className="px-4 text-ink-2">
                  {new Date(b.booked_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </td>
                <td className="px-4">
                  {b.status === "CONFIRMED" && (
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => void handleCancel(b.id)}
                      className="text-danger min-h-[36px] text-[13px]"
                    >
                      Cancel & Release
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
