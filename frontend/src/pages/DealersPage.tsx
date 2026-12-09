import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Dealer } from "../types";

export const DealersPage: React.FC = () => {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    dealer_code: "",
    shop_name: "",
    contact_name: "",
    mobile_number: "",
    address: "",
    village: "",
    district: "",
    latitude: "16.43",
    longitude: "80.27",
    service_radius_km: "25",
  });

  const load = () => {
    api.get<Dealer[]>("/admin/dealers").then(setDealers).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/dealers", {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        service_radius_km: Number(form.service_radius_km),
      });
      setForm({ ...form, dealer_code: "", shop_name: "" });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleActive = async (d: Dealer) => {
    setError(null);
    try {
      await api.put(`/admin/dealers/${d.id}`, { is_active: !d.is_active });
      load();
    } catch (err: any) {
      setError(err.message || "Failed to update dealer status");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Dealer Management</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-5 gap-3">
        <input placeholder="Code (DLR-005)" value={form.dealer_code} onChange={(e) => setForm({ ...form, dealer_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Shop Name" value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Contact Name" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Mobile" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" step="0.0001" placeholder="Lat" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" step="0.0001" placeholder="Lon" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" step="1" min="1" placeholder="Radius (km)" value={form.service_radius_km} onChange={(e) => setForm({ ...form, service_radius_km: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Add Dealer
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Shop Name</th>
              <th className="p-3">Contact / Mobile</th>
              <th className="p-3">Location</th>
              <th className="p-3">Radius</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {dealers.map((d) => (
              <tr key={d.id} className="border-b border-slate-100">
                <td className="p-3 font-mono text-xs">{d.dealer_code}</td>
                <td className="p-3 font-semibold">{d.shop_name}</td>
                <td className="p-3 text-xs">{d.contact_name} ({d.mobile_number})</td>
                <td className="p-3 text-xs">{d.village}, {d.district} ({d.latitude.toFixed(3)}, {d.longitude.toFixed(3)})</td>
                <td className="p-3">{d.service_radius_km} km</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${d.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                    {d.is_active ? "ACTIVE" : "INACTIVE"}
                  </span>
                </td>
                <td className="p-3">
                  <button onClick={() => toggleActive(d)} className="text-xs font-semibold text-emerald-700 hover:underline">
                    {d.is_active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
