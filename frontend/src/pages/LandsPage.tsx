import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button, Card, DataTable, Notice } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { Farmer, LandParcel } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const LandsPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "DEPARTMENT_ADMIN";
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    farmer_id: 1,
    survey_number: "",
    acreage: "2.00",
    village: "",
    latitude: "16.43",
    longitude: "80.26",
    soil_type: "Black Cotton",
    irrigation_type: "Canal",
  });

  const load = () => {
    setLoading(true);
    api
      .get<LandParcel[]>("/admin/lands")
      .then((d) => {
        setLands(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api
      .get<Farmer[]>("/admin/farmers")
      .then((fList) => {
        setFarmers(fList);
        if (fList[0]) {
          setForm((prev) => ({
            ...prev,
            farmer_id: fList.some((x) => x.id === prev.farmer_id) ? prev.farmer_id : fList[0].id,
          }));
        }
      })
      .catch(() => {});
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/lands", {
        ...form,
        farmer_id: Number(form.farmer_id),
        acreage: Number(form.acreage),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      });
      setForm({ ...form, survey_number: "" });
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create land parcel");
    }
  };

  const farmerName = (id: number) =>
    farmers.find((f) => f.id === id)?.full_name || `Farmer #${id}`;

  const filtered = lands.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.survey_number.toLowerCase().includes(q) ||
      l.village.toLowerCase().includes(q) ||
      farmerName(l.farmer_id).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Land Parcel Registry</h1>
          <p className="text-[14px] text-ink-2">Survey numbers, acreage, coordinates, and crop history.</p>
        </div>
        {canManage && (
          <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? "Close form" : "Add Land Parcel"}</span>
          </Button>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {canManage && showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.farmer_registration_id} — {f.full_name}
                </option>
              ))}
            </select>
            <input placeholder="Survey Number" value={form.survey_number} onChange={(e) => setForm({ ...form, survey_number: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Acreage" type="number" step="0.01" value={form.acreage} onChange={(e) => setForm({ ...form, acreage: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Latitude" type="number" step="0.0001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Longitude" type="number" step="0.0001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Soil Type" value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })} className={INPUT_CLASS} />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Parcel
            </Button>
          </form>
        </Card>
      )}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by survey number, farmer, or village..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No land parcels found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Farmer</th>
              <th className="px-4 font-semibold">Survey #</th>
              <th className="px-4 font-semibold">Acreage</th>
              <th className="px-4 font-semibold">Village</th>
              <th className="px-4 font-semibold">Soil / Irrigation</th>
              <th className="px-4 font-semibold">Official Crop History</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} className="h-11 border-b border-line">
                <td className="px-4 font-medium text-ink">{farmerName(l.farmer_id)}</td>
                <td className="px-4 font-mono font-semibold">{l.survey_number}</td>
                <td className="px-4 font-mono">{l.acreage} ac</td>
                <td className="px-4 text-ink-2">{l.village}</td>
                <td className="px-4 text-ink-2">
                  {l.soil_type || "—"} / {l.irrigation_type || "—"}
                </td>
                <td className="px-4 text-ink-2">
                  {l.history_records.map((h) => `${h.previous_crop} (${h.agricultural_season})`).join(", ") || "None"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
