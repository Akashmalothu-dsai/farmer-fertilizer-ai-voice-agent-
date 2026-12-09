import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Farmer, LandParcel } from "../types";

export const LandsPage: React.FC = () => {
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [error, setError] = useState<string | null>(null);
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
    api.get<LandParcel[]>("/admin/lands").then(setLands).catch((e) => setError(e.message));
    api.get<Farmer[]>("/admin/farmers").then((fList) => {
      setFarmers(fList);
      if (fList[0]) {
        setForm((prev) => ({
          ...prev,
          farmer_id: fList.some((x) => x.id === prev.farmer_id) ? prev.farmer_id : fList[0].id,
        }));
      }
    }).catch(() => {});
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
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const farmerName = (id: number) => farmers.find((f) => f.id === id)?.full_name || `Farmer #${id}`;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Land Parcel Registry</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <select value={form.farmer_id} onChange={(e) => setForm({ ...form, farmer_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {farmers.map((f) => (
            <option key={f.id} value={f.id}>{f.farmer_registration_id} — {f.full_name}</option>
          ))}
        </select>
        <input placeholder="Survey Number" value={form.survey_number} onChange={(e) => setForm({ ...form, survey_number: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Acreage" type="number" step="0.01" value={form.acreage} onChange={(e) => setForm({ ...form, acreage: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Latitude" type="number" step="0.0001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Longitude" type="number" step="0.0001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Soil Type" value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Add Land Parcel
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Farmer</th>
              <th className="p-3">Survey #</th>
              <th className="p-3">Acreage</th>
              <th className="p-3">Village</th>
              <th className="p-3">Soil / Irrigation</th>
              <th className="p-3">Official Crop History</th>
            </tr>
          </thead>
          <tbody>
            {lands.map((l) => (
              <tr key={l.id} className="border-b border-slate-100">
                <td className="p-3 font-medium">{farmerName(l.farmer_id)}</td>
                <td className="p-3 font-mono font-semibold">{l.survey_number}</td>
                <td className="p-3">{l.acreage} ac</td>
                <td className="p-3">{l.village}</td>
                <td className="p-3 text-xs">{l.soil_type || "—"} / {l.irrigation_type || "—"}</td>
                <td className="p-3 text-xs">
                  {l.history_records.map((h) => `${h.previous_crop} (${h.agricultural_season})`).join(", ") || "None"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
