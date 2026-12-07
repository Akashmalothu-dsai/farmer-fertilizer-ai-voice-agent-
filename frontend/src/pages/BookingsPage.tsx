import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Booking } from "../types";

export const BookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api.get<Booking[]>("/admin/bookings").then(setBookings).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const handleCancel = async (id: number) => {
    setError(null);
    try {
      await api.post(`/bookings/${id}/cancel`, { reason: "Cancelled from Admin Dashboard" });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Booking Management</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Booking ID</th>
              <th className="p-3">Farmer</th>
              <th className="p-3">Survey #</th>
              <th className="p-3">Fertilizer</th>
              <th className="p-3">Bags</th>
              <th className="p-3">Assigned Dealer</th>
              <th className="p-3">Status</th>
              <th className="p-3">Booked At (IST)</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-b border-slate-100">
                <td className="p-3 font-mono font-bold text-xs">{b.booking_reference}</td>
                <td className="p-3 font-semibold">{b.farmer_name || `#${b.farmer_id}`}</td>
                <td className="p-3 font-mono">{b.survey_number || b.land_parcel_id}</td>
                <td className="p-3">{b.fertilizer_name || b.fertilizer_id}</td>
                <td className="p-3 font-bold">{b.quantity_bags}</td>
                <td className="p-3">{b.dealer_name || b.dealer_id}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      b.status === "CONFIRMED"
                        ? "bg-emerald-100 text-emerald-800"
                        : b.status === "CANCELLED"
                        ? "bg-slate-200 text-slate-700"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {b.status}
                  </span>
                </td>
                <td className="p-3 text-xs">
                  {new Date(b.booked_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </td>
                <td className="p-3">
                  {b.status === "CONFIRMED" && (
                    <button
                      onClick={() => handleCancel(b.id)}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      Cancel & Release Stock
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
