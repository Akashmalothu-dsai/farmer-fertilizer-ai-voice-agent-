import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { FertilizerProduct } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const FertilizersPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "DEPARTMENT_ADMIN";
  const [items, setItems] = useState<FertilizerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    code: "",
    name: "",
    unit: "bag",
    bag_weight_kg: "50",
    dtmf_option: "4",
  });

  const load = () => {
    setLoading(true);
    api
      .get<FertilizerProduct[]>("/admin/fertilizers")
      .then((data) => {
        setItems(data);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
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
      setForm({
        code: "",
        name: "",
        unit: "bag",
        bag_weight_kg: "50",
        dtmf_option: String(items.length + 1),
      });
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add fertilizer");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Fertilizer Catalogue</h1>
          <p className="text-[14px] text-ink-2">Products and DTMF options available for farmer booking.</p>
        </div>
        {canManage && (
          <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? "Close form" : "Add Fertilizer"}</span>
          </Button>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {canManage && showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input placeholder="Code (NPK)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Name (NPK 19-19-19)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={INPUT_CLASS} required />
            <input type="number" placeholder="Bag Weight (kg)" value={form.bag_weight_kg} onChange={(e) => setForm({ ...form, bag_weight_kg: e.target.value })} className={INPUT_CLASS} required />
            <input type="number" placeholder="DTMF Key" value={form.dtmf_option} onChange={(e) => setForm({ ...form, dtmf_option: e.target.value })} className={INPUT_CLASS} required />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Fertilizer
            </Button>
          </form>
        </Card>
      )}

      <DataTable loading={loading} isEmpty={items.length === 0} emptyMessage="No fertilizers configured.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">DTMF Key</th>
              <th className="px-4 font-semibold">Code</th>
              <th className="px-4 font-semibold">Name</th>
              <th className="px-4 font-semibold">Weight / Unit</th>
              <th className="px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono font-bold">{f.dtmf_option}</td>
                <td className="px-4 font-mono">{f.code}</td>
                <td className="px-4 font-semibold text-ink">{f.name}</td>
                <td className="px-4">{f.bag_weight_kg} kg / {f.unit}</td>
                <td className="px-4">
                  <StatusPill
                    tone={f.is_active ? "brand" : "neutral"}
                    icon={f.is_active ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  >
                    {f.is_active ? "ACTIVE" : "INACTIVE"}
                  </StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
