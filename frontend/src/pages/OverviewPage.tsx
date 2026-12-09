import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { Card, DataTable, Notice, StatusPill } from "../components/ui";
import { api } from "../services/api";
import type { Booking, DashboardStats } from "../types";

export const OverviewPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats>("/admin/stats"),
      api.get<Booking[]>("/admin/bookings").catch(() => [] as Booking[]),
    ])
      .then(([statsData, bookingsData]) => {
        setStats(statsData);
        setRecentBookings(bookingsData.slice(0, 6));
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} padding="md">
              <div className="h-4 w-28 rounded bg-surface-2 mb-2" />
              <div className="h-8 w-16 rounded bg-surface-2" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: "Confirmed Bookings",
      value: stats.confirmed_bookings,
      sub: `${stats.total_bookings} total (${stats.failed_bookings} failed)`,
    },
    {
      label: "Bags Booked",
      value: stats.total_bags_booked,
      sub: `${stats.cancelled_bookings} cancelled`,
    },
    {
      label: "Available Stock",
      value: stats.total_available_stock,
      sub: "Across active dealers",
    },
    {
      label: "Pending SMS",
      value: stats.pending_notifications,
      sub: "SMS queue / failed",
    },
    {
      label: "Active Farmers",
      value: stats.active_farmers,
      sub: `${stats.total_farmers} registered`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Operations Overview</h1>
          <p className="text-[14px] text-ink-2">
            Timezone: <strong className="text-ink">{stats.integration_modes.timezone}</strong> |{" "}
            Environment: <strong className="text-ink">{stats.integration_modes.app_env}</strong>
          </p>
        </div>
      </div>

      {/* KPI Grid */}
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
      >
        {kpis.map((c) => (
          <Card key={c.label} padding="md">
            <div className="text-[13px] font-semibold text-ink-2">{c.label}</div>
            <div className="font-mono text-[26px] font-semibold text-ink mt-1 tabular-nums">
              {c.value}
            </div>
            <div className="text-[13px] text-ink-2 mt-0.5">{c.sub}</div>
          </Card>
        ))}
      </div>

      {/* Dealer Workload & Stock */}
      <div className="space-y-2.5">
        <h2 className="font-display text-[17px] font-bold text-ink">
          Dealer Workload & Stock
        </h2>
        <DataTable isEmpty={stats.dealer_workload.length === 0} emptyMessage="No dealer records yet.">
          <table className="w-full text-[13px] text-left border-collapse">
            <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
              <tr className="h-11">
                <th className="px-4 font-semibold">Code</th>
                <th className="px-4 font-semibold">Shop Name</th>
                <th className="px-4 font-semibold">District</th>
                <th className="px-4 font-semibold">Confirmed Bookings</th>
                <th className="px-4 font-semibold">Bags Booked</th>
                <th className="px-4 font-semibold">Available Stock</th>
                <th className="px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.dealer_workload.map((d) => (
                <tr key={d.dealer_id} className="h-11 border-b border-line">
                  <td className="px-4 font-mono">{d.dealer_code}</td>
                  <td className="px-4 font-semibold text-ink">{d.shop_name}</td>
                  <td className="px-4 text-ink-2">{d.district}</td>
                  <td className="px-4 font-mono">{d.confirmed_bookings}</td>
                  <td className="px-4 font-mono">{d.bags_booked}</td>
                  <td className="px-4 font-mono font-semibold text-brand">{d.available_stock}</td>
                  <td className="px-4">
                    <StatusPill
                      tone={d.is_active ? "brand" : "neutral"}
                      icon={
                        d.is_active ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )
                      }
                    >
                      {d.is_active ? "Active" : "Inactive"}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>

      {/* Recent Bookings */}
      <div className="space-y-2.5">
        <h2 className="font-display text-[17px] font-bold text-ink">Recent Bookings</h2>
        <DataTable isEmpty={recentBookings.length === 0} emptyMessage="No bookings recorded yet.">
          <table className="w-full text-[13px] text-left border-collapse">
            <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
              <tr className="h-11">
                <th className="px-4 font-semibold">Reference</th>
                <th className="px-4 font-semibold">Farmer</th>
                <th className="px-4 font-semibold">Fertilizer</th>
                <th className="px-4 font-semibold">Bags</th>
                <th className="px-4 font-semibold">Dealer</th>
                <th className="px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b) => (
                <tr key={b.id} className="h-11 border-b border-line">
                  <td className="px-4 font-mono font-semibold">{b.booking_reference}</td>
                  <td className="px-4 text-ink">{b.farmer_name || `#${b.farmer_id}`}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
};
