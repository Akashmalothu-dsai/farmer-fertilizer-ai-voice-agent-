import React, { useEffect, useState } from "react";
import { Button, Card, DataTable, Notice } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { Dealer, DealerInventory, FertilizerProduct } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const InventoryPage: React.FC = () => {
  const { user } = useAuth();
  const canUpdate =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "DEPARTMENT_ADMIN" ||
    user?.role === "DEALER";
  const [inventory, setInventory] = useState<DealerInventory[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ dealer_id: 1, fertilizer_id: 1, total_stock: "150" });

  const load = () => {
    setLoading(true);
    api
      .get<DealerInventory[]>("/admin/inventory")
      .then((inv) => {
        setInventory(inv);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api
      .get<Dealer[]>("/admin/dealers")
      .then((d) => {
        setDealers(d);
        if (d[0]) setForm((prev) => ({ ...prev, dealer_id: d[0].id }));
      })
      .catch(() => {});
    api
      .get<FertilizerProduct[]>("/fertilizers")
      .then((f) => {
        setFertilizers(f);
        if (f[0]) setForm((prev) => ({ ...prev, fertilizer_id: f[0].id }));
      })
      .catch(() => {});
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update inventory");
    }
  };

  const dealerName = (id: number) =>
    dealers.find((d) => d.id === id)?.shop_name || `Dealer #${id}`;

  const filtered = inventory.filter((inv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      dealerName(inv.dealer_id).toLowerCase().includes(q) ||
      (inv.fertilizer?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink">
          Dealer Inventory Management
        </h1>
        <p className="text-[14px] text-ink-2">Total, reserved, and available fertilizer stock per dealer.</p>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {canUpdate && (
        <Card padding="md">
          <form onSubmit={handleUpdate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select value={form.dealer_id} onChange={(e) => setForm({ ...form, dealer_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {dealers.map((d) => (
                <option key={d.id} value={d.id}>{d.shop_name}</option>
              ))}
            </select>
            <select value={form.fertilizer_id} onChange={(e) => setForm({ ...form, fertilizer_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {fertilizers.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
            <input type="number" min="0" placeholder="Total Stock" value={form.total_stock} onChange={(e) => setForm({ ...form, total_stock: e.target.value })} className={INPUT_CLASS} required />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Update Total Stock
            </Button>
          </form>
        </Card>
      )}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by dealer or fertilizer..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No inventory records found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Dealer</th>
              <th className="px-4 font-semibold">Fertilizer</th>
              <th className="px-4 font-semibold">Total Stock</th>
              <th className="px-4 font-semibold">Reserved</th>
              <th className="px-4 font-semibold">Available</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => (
              <tr key={inv.id} className="h-11 border-b border-line">
                <td className="px-4 font-semibold text-ink">{dealerName(inv.dealer_id)}</td>
                <td className="px-4">{inv.fertilizer?.name || `#${inv.fertilizer_id}`}</td>
                <td className="px-4 font-mono">{inv.total_stock}</td>
                <td className="px-4 font-mono text-warn-ink font-semibold">{inv.reserved_stock}</td>
                <td className="px-4 font-mono text-brand font-bold">{inv.available_stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
