import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { Farmer } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const FarmersPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "DEPARTMENT_ADMIN";
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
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
    setLoading(true);
    api
      .get<Farmer[]>("/admin/farmers")
      .then((d) => {
        setFarmers(d);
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
      await api.post("/admin/farmers", form);
      setForm({ ...form, farmer_registration_id: "", full_name: "", mobile_number: "" });
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create farmer");
    }
  };

  const toggleStatus = async (f: Farmer) => {
    setError(null);
    try {
      await api.put(`/admin/farmers/${f.id}`, {
        status: f.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      });
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update farmer status");
    }
  };

  const filtered = farmers.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.farmer_registration_id.toLowerCase().includes(q) ||
      f.full_name.toLowerCase().includes(q) ||
      f.mobile_number.includes(q) ||
      f.village.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">
            Farmer Registry Management
          </h1>
          <p className="text-[14px] text-ink-2">Registered farmers, mobile numbers, and active status.</p>
        </div>
        {canManage && (
          <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? "Close form" : "Add Farmer"}</span>
          </Button>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {canManage && showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input placeholder="Reg ID (FR-2026-0008)" value={form.farmer_registration_id} onChange={(e) => setForm({ ...form, farmer_registration_id: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Mobile (10 digits)" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Mandal" value={form.mandal} onChange={(e) => setForm({ ...form, mandal: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={INPUT_CLASS} required />
            <input type="date" value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} className={INPUT_CLASS} required />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Farmer
            </Button>
          </form>
        </Card>
      )}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by registration ID, name, mobile, or village..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No farmers match your filter.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Reg ID</th>
              <th className="px-4 font-semibold">Name</th>
              <th className="px-4 font-semibold">Mobile</th>
              <th className="px-4 font-semibold">Location</th>
              <th className="px-4 font-semibold">Status</th>
              {canManage && <th className="px-4 font-semibold">Action</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((f) => (
              <tr key={f.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono">{f.farmer_registration_id}</td>
                <td className="px-4 font-semibold text-ink">{f.full_name}</td>
                <td className="px-4 font-mono">{f.mobile_number}</td>
                <td className="px-4 text-ink-2">{f.village}, {f.mandal}, {f.district}</td>
                <td className="px-4">
                  <StatusPill
                    tone={f.status === "ACTIVE" ? "brand" : "danger"}
                    icon={f.status === "ACTIVE" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  >
                    {f.status}
                  </StatusPill>
                </td>
                {canManage && (
                  <td className="px-4">
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => void toggleStatus(f)}
                      className="text-brand min-h-[36px] text-[13px]"
                    >
                      Set {f.status === "ACTIVE" ? "Inactive" : "Active"}
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
