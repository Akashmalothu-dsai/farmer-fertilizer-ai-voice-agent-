import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
import { api } from "../services/api";
import type { Dealer } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const DealersPage: React.FC = () => {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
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
    setLoading(true);
    api
      .get<Dealer[]>("/admin/dealers")
      .then((d) => {
        setDealers(d);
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
      await api.post("/admin/dealers", {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        service_radius_km: Number(form.service_radius_km),
      });
      setForm({ ...form, dealer_code: "", shop_name: "" });
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create dealer");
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

  const filtered = dealers.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.dealer_code.toLowerCase().includes(q) ||
      d.shop_name.toLowerCase().includes(q) ||
      d.village.toLowerCase().includes(q) ||
      d.district.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Dealer Management</h1>
          <p className="text-[14px] text-ink-2">Authorized fertilizer shops and service radii.</p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowForm((prev) => !prev)}
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? "Close form" : "Add Dealer"}</span>
        </Button>
      </div>

<<<<<<< HEAD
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
=======
      {error && <Notice tone="error">{error}</Notice>}
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556

      {showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input placeholder="Code (DLR-005)" value={form.dealer_code} onChange={(e) => setForm({ ...form, dealer_code: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Shop Name" value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Contact Name" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Mobile" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={INPUT_CLASS} required />
            <input type="number" step="0.0001" placeholder="Lat" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className={INPUT_CLASS} required />
            <input type="number" step="0.0001" placeholder="Lon" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className={INPUT_CLASS} required />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Dealer
            </Button>
          </form>
        </Card>
      )}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by code, shop name, village, or district..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No dealers found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Code</th>
              <th className="px-4 font-semibold">Shop Name</th>
              <th className="px-4 font-semibold">Contact / Mobile</th>
              <th className="px-4 font-semibold">Location</th>
              <th className="px-4 font-semibold">Radius</th>
              <th className="px-4 font-semibold">Status</th>
              <th className="px-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono">{d.dealer_code}</td>
                <td className="px-4 font-semibold text-ink">{d.shop_name}</td>
                <td className="px-4 text-ink-2">
                  {d.contact_name} ({d.mobile_number})
                </td>
                <td className="px-4 text-ink-2">
                  {d.village}, {d.district} ({d.latitude.toFixed(3)}, {d.longitude.toFixed(3)})
                </td>
                <td className="px-4 font-mono">{d.service_radius_km} km</td>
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
                    {d.is_active ? "ACTIVE" : "INACTIVE"}
                  </StatusPill>
                </td>
                <td className="px-4">
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={() => void toggleActive(d)}
                    className="text-brand min-h-[36px] text-[13px]"
                  >
                    {d.is_active ? "Deactivate" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
