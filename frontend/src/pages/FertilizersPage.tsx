import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { FertilizerProduct } from "../types";

export const FertilizersPage: React.FC = () => {
  const [items, setItems] = useState<FertilizerProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: "",
    name: "",
    unit: "bag",
    bag_weight_kg: "50",
    dtmf_option: "4",
  });

  const load = () => {
    api.get<FertilizerProduct[]>("/fertilizers").then(setItems).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/fertilizers", {
        ...form,
        bag_weight_kg: Number(form.bag_weight_kg),
        dtmf_option: Number(form.dtmf_option),
      });
      setForm({ code: "", name: "", unit: "bag", bag_weight_kg: "50", dtmf_option: String(items.length + 1) });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Fertilizer Catalogue</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-5 gap-3">
        <input placeholder="Code (NPK)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Name (NPK 19-19-19)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" placeholder="Bag Weight (kg)" value={form.bag_weight_kg} onChange={(e) => setForm({ ...form, bag_weight_kg: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" placeholder="DTMF Key" value={form.dtmf_option} onChange={(e) => setForm({ ...form, dtmf_option: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Add Fertilizer
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">DTMF Key</th>
              <th className="p-3">Code</th>
              <th className="p-3">Name</th>
              <th className="p-3">Weight / Unit</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.id} className="border-b border-slate-100">
                <td className="p-3 font-mono font-bold">{f.dtmf_option}</td>
                <td className="p-3 font-mono text-xs">{f.code}</td>
                <td className="p-3 font-semibold">{f.name}</td>
                <td className="p-3">{f.bag_weight_kg} kg / {f.unit}</td>
                <td className="p-3">{f.is_active ? "ACTIVE" : "INACTIVE"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
