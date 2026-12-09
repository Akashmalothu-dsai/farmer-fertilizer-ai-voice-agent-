import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Farmer } from "../types";

export const FarmersPage: React.FC = () => {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    farmer_registration_id: "",
    full_name: "",
    mobile_number: "",
    village: "",
    mandal: "",
    district: "",
    status: "ACTIVE",
    registration_date: "2026-06-01",
  });

  const load = () => {
    api.get<Farmer[]>("/admin/farmers").then(setFarmers).catch((e) => setError(e.message));
  };

  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/farmers", form);
      setForm({ ...form, farmer_registration_id: "", full_name: "", mobile_number: "" });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStatus = async (f: Farmer) => {
    setError(null);
    try {
      await api.put(`/admin/farmers/${f.id}`, {
        status: f.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      });
      load();
    } catch (err: any) {
      setError(err.message || "Failed to update farmer status");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Farmer Registry Management</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <input placeholder="Reg ID (FR-2026-0008)" value={form.farmer_registration_id} onChange={(e) => setForm({ ...form, farmer_registration_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Mobile (10 digits)" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Mandal" value={form.mandal} onChange={(e) => setForm({ ...form, mandal: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="date" value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Add Farmer
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Reg ID</th>
              <th className="p-3">Name</th>
              <th className="p-3">Mobile</th>
              <th className="p-3">Location</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {farmers.map((f) => (
              <tr key={f.id} className="border-b border-slate-100">
                <td className="p-3 font-mono text-xs">{f.farmer_registration_id}</td>
                <td className="p-3 font-semibold">{f.full_name}</td>
                <td className="p-3 font-mono">{f.mobile_number}</td>
                <td className="p-3">{f.village}, {f.mandal}, {f.district}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${f.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                    {f.status}
                  </span>
                </td>
                <td className="p-3">
                  <button onClick={() => toggleStatus(f)} className="text-xs font-semibold text-emerald-700 hover:underline">
                    Set {f.status === "ACTIVE" ? "Inactive" : "Active"}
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
