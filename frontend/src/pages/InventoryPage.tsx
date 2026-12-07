import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Dealer, DealerInventory, FertilizerProduct } from "../types";

export const InventoryPage: React.FC = () => {
  const [inventory, setInventory] = useState<DealerInventory[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ dealer_id: 1, fertilizer_id: 1, total_stock: "150" });

  const load = () => {
    api.get<DealerInventory[]>("/admin/inventory").then(setInventory).catch((e) => setError(e.message));
    api.get<Dealer[]>("/admin/dealers").then((d) => {
      setDealers(d);
      if (d[0]) setForm((prev) => ({ ...prev, dealer_id: d[0].id }));
    }).catch(() => {});
    api.get<FertilizerProduct[]>("/fertilizers").then((f) => {
      setFertilizers(f);
      if (f[0]) setForm((prev) => ({ ...prev, fertilizer_id: f[0].id }));
    }).catch(() => {});
  };
  useEffect(load, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.put("/admin/inventory", {
        dealer_id: Number(form.dealer_id),
        fertilizer_id: Number(form.fertilizer_id),
        total_stock: Number(form.total_stock),
      });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const dealerName = (id: number) => dealers.find((d) => d.id === id)?.shop_name || `Dealer #${id}`;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Dealer Inventory Management</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleUpdate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <select value={form.dealer_id} onChange={(e) => setForm({ ...form, dealer_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {dealers.map((d) => <option key={d.id} value={d.id}>{d.shop_name}</option>)}
        </select>
        <select value={form.fertilizer_id} onChange={(e) => setForm({ ...form, fertilizer_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {fertilizers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <input type="number" min="0" placeholder="Total Stock" value={form.total_stock} onChange={(e) => setForm({ ...form, total_stock: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Update Total Stock
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Dealer</th>
              <th className="p-3">Fertilizer</th>
              <th className="p-3">Total Stock</th>
              <th className="p-3">Reserved</th>
              <th className="p-3">Available</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((inv) => (
              <tr key={inv.id} className="border-b border-slate-100">
                <td className="p-3 font-semibold">{dealerName(inv.dealer_id)}</td>
                <td className="p-3">{inv.fertilizer?.name || `#${inv.fertilizer_id}`}</td>
                <td className="p-3">{inv.total_stock}</td>
                <td className="p-3 text-amber-700 font-medium">{inv.reserved_stock}</td>
                <td className="p-3 text-emerald-700 font-bold">{inv.available_stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
