import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { CropCatalog, EligibilityPolicy, FertilizerProduct, Season } from "../types";

export const EligibilityPage: React.FC = () => {
  const [policies, setPolicies] = useState<EligibilityPolicy[]>([]);
  const [crops, setCrops] = useState<CropCatalog[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    policy_version: "DEMO-ILLUS-V2",
    crop_id: 1,
    season_id: 2,
    fertilizer_id: 1,
    bags_per_acre: "5.00",
    max_bags_per_parcel: "40",
    description: "Custom illustrative rule",
  });

  const load = () => {
    api.get<EligibilityPolicy[]>("/admin/eligibility-policies").then(setPolicies).catch((e) => setError(e.message));
    api.get<CropCatalog[]>("/crops").then((cList) => {
      setCrops(cList);
      if (cList[0]) {
        setForm((prev) => ({
          ...prev,
          crop_id: cList.some((x) => x.id === prev.crop_id) ? prev.crop_id : cList[0].id,
        }));
      }
    }).catch(() => {});
    api.get<Season[]>("/seasons").then((s) => {
      setSeasons(s);
      const cur = s.find((x) => x.is_current);
      if (cur) setForm((prev) => ({ ...prev, season_id: cur.id }));
    }).catch(() => {});
    api.get<FertilizerProduct[]>("/fertilizers").then((fList) => {
      setFertilizers(fList);
      if (fList[0]) {
        setForm((prev) => ({
          ...prev,
          fertilizer_id: fList.some((x) => x.id === prev.fertilizer_id) ? prev.fertilizer_id : fList[0].id,
        }));
      }
    }).catch(() => {});
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/eligibility-policies", {
        ...form,
        crop_id: Number(form.crop_id),
        season_id: Number(form.season_id),
        fertilizer_id: Number(form.fertilizer_id),
        bags_per_acre: Number(form.bags_per_acre),
        max_bags_per_parcel: form.max_bags_per_parcel ? Number(form.max_bags_per_parcel) : null,
      });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
        <b>Illustrative Demonstration Rules:</b> Configured per-acre fertilizer allowances below are synthetic hackathon defaults. All calculations are executed exclusively in the FastAPI backend (<code>FertilizerEligibilityService</code>) — never by the LLM or voice layer.
      </div>

      <h2 className="text-2xl font-bold text-slate-900">Fertilizer Eligibility Policies</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-6 gap-3">
        <input placeholder="Policy Version" value={form.policy_version} onChange={(e) => setForm({ ...form, policy_version: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <select value={form.crop_id} onChange={(e) => setForm({ ...form, crop_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {crops.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
        </select>
        <select value={form.season_id} onChange={(e) => setForm({ ...form, season_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {seasons.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
        </select>
        <select value={form.fertilizer_id} onChange={(e) => setForm({ ...form, fertilizer_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {fertilizers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <input type="number" step="0.5" placeholder="Bags / acre" value={form.bags_per_acre} onChange={(e) => setForm({ ...form, bags_per_acre: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input type="number" min="1" placeholder="Max / parcel" value={form.max_bags_per_parcel} onChange={(e) => setForm({ ...form, max_bags_per_parcel: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Add Policy
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Version</th>
              <th className="p-3">Season</th>
              <th className="p-3">Crop</th>
              <th className="p-3">Fertilizer</th>
              <th className="p-3">Bags / Acre</th>
              <th className="p-3">Max / Parcel</th>
              <th className="p-3">Type</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="p-3 font-mono text-xs">{p.policy_version}</td>
                <td className="p-3 font-mono text-xs">{p.season_code}</td>
                <td className="p-3 font-semibold">{p.crop_name}</td>
                <td className="p-3">{p.fertilizer_name}</td>
                <td className="p-3 font-bold text-emerald-700">{p.bags_per_acre}</td>
                <td className="p-3">{p.max_bags_per_parcel ?? "No cap"}</td>
                <td className="p-3 text-xs">{p.is_illustrative ? "Illustrative Demo" : "Official"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
