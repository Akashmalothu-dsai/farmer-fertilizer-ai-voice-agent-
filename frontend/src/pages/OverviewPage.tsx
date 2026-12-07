import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { DashboardStats } from "../types";

export const OverviewPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<DashboardStats>("/admin/stats").then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="p-4 bg-red-50 text-red-700 rounded-xl">{error}</div>;
  if (!stats) return <div className="text-sm text-slate-500">Loading dashboard metrics...</div>;

  const cards = [
    { label: "Total Farmers", value: stats.total_farmers, sub: `${stats.active_farmers} active` },
    { label: "Total Bookings", value: stats.total_bookings, sub: `${stats.confirmed_bookings} confirmed` },
    { label: "Total Bags Booked", value: stats.total_bags_booked, sub: "Confirmed bags" },
    { label: "Available Stock", value: stats.total_available_stock, sub: "Across active dealers" },
    { label: "Failed Bookings", value: stats.failed_bookings, sub: `${stats.cancelled_bookings} cancelled` },
    { label: "Pending Notifications", value: stats.pending_notifications, sub: "SMS queue / failed" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Operations Overview</h2>
          <p className="text-sm text-slate-600">
            Timezone: <b>{stats.integration_modes.timezone}</b> • Environment:{" "}
            <b>{stats.integration_modes.app_env}</b>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {Object.entries(stats.integration_modes)
            .filter(([k]) => k.endsWith("_mode"))
            .map(([k, v]) => (
              <span
                key={k}
                className={`px-3 py-1 rounded-full font-semibold ${
                  v === "mock"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-emerald-100 text-emerald-900"
                }`}
              >
                {k.replace("_mode", "").toUpperCase()}: {String(v).toUpperCase()}
              </span>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">{c.label}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{c.value}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-base font-bold text-slate-900 mb-3">Dealer-wise Workload & Stock</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 pr-4">Shop Name</th>
                <th className="py-2 pr-4">District</th>
                <th className="py-2 pr-4">Confirmed Bookings</th>
                <th className="py-2 pr-4">Bags Booked</th>
                <th className="py-2 pr-4">Available Stock</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.dealer_workload.map((d) => (
                <tr key={d.dealer_id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-4 font-mono text-xs">{d.dealer_code}</td>
                  <td className="py-2.5 pr-4 font-semibold">{d.shop_name}</td>
                  <td className="py-2.5 pr-4">{d.district}</td>
                  <td className="py-2.5 pr-4">{d.confirmed_bookings}</td>
                  <td className="py-2.5 pr-4">{d.bags_booked}</td>
                  <td className="py-2.5 pr-4 font-semibold text-emerald-700">{d.available_stock}</td>
                  <td className="py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        d.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {d.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
