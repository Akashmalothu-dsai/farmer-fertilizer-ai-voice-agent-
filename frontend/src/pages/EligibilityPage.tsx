import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button, Card, DataTable, Notice } from "../components/ui";
import { api } from "../services/api";
import type { CropCatalog, EligibilityPolicy, FertilizerProduct, Season } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const EligibilityPage: React.FC = () => {
  const [policies, setPolicies] = useState<EligibilityPolicy[]>([]);
  const [crops, setCrops] = useState<CropCatalog[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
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
<<<<<<< HEAD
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
=======
    setLoading(true);
    api
      .get<EligibilityPolicy[]>("/admin/eligibility-policies")
      .then((d) => {
        setPolicies(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api.get<CropCatalog[]>("/crops").then(setCrops).catch(() => {});
    api
      .get<Season[]>("/seasons")
      .then((s) => {
        setSeasons(s);
        const cur = s.find((x) => x.is_current);
        if (cur) setForm((prev) => ({ ...prev, season_id: cur.id }));
      })
      .catch(() => {});
    api.get<FertilizerProduct[]>("/fertilizers").then(setFertilizers).catch(() => {});
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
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
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create policy");
    }
  };

  return (
<<<<<<< HEAD
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
        <b>Illustrative Demonstration Rules:</b> Configured per-acre fertilizer allowances below are synthetic hackathon defaults. All calculations are executed exclusively in the FastAPI backend (<code>FertilizerEligibilityService</code>) — never by the LLM or voice layer.
=======
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">
            Fertilizer Eligibility Policies
          </h1>
          <p className="text-[14px] text-ink-2">Per-acre crop and fertilizer rules executed by the backend.</p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? "Close form" : "Add Policy"}</span>
        </Button>
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
      </div>

      <Notice tone="warn" title="Illustrative Demonstration Rules">
        Configured per-acre fertilizer allowances below are synthetic hackathon defaults. All calculations are executed exclusively in the FastAPI backend (FertilizerEligibilityService).
      </Notice>

<<<<<<< HEAD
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
=======
      {error && <Notice tone="error">{error}</Notice>}
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556

      {showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input placeholder="Policy Version" value={form.policy_version} onChange={(e) => setForm({ ...form, policy_version: e.target.value })} className={INPUT_CLASS} required />
            <select value={form.crop_id} onChange={(e) => setForm({ ...form, crop_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {crops.map((c) => (
                <option key={c.id} value={c.id}>{c.name_en}</option>
              ))}
            </select>
            <select value={form.season_id} onChange={(e) => setForm({ ...form, season_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>{s.code}</option>
              ))}
            </select>
            <select value={form.fertilizer_id} onChange={(e) => setForm({ ...form, fertilizer_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {fertilizers.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
            <input type="number" step="0.5" placeholder="Bags / acre" value={form.bags_per_acre} onChange={(e) => setForm({ ...form, bags_per_acre: e.target.value })} className={INPUT_CLASS} required />
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save Policy
            </Button>
          </form>
        </Card>
      )}

      <DataTable loading={loading} isEmpty={policies.length === 0} emptyMessage="No eligibility policies found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Version</th>
              <th className="px-4 font-semibold">Season</th>
              <th className="px-4 font-semibold">Crop</th>
              <th className="px-4 font-semibold">Fertilizer</th>
              <th className="px-4 font-semibold">Bags / Acre</th>
              <th className="px-4 font-semibold">Max / Parcel</th>
              <th className="px-4 font-semibold">Type</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono">{p.policy_version}</td>
                <td className="px-4 font-mono">{p.season_code}</td>
                <td className="px-4 font-semibold text-ink">{p.crop_name}</td>
                <td className="px-4">{p.fertilizer_name}</td>
                <td className="px-4 font-mono font-bold text-brand">{p.bags_per_acre}</td>
                <td className="px-4 font-mono">{p.max_bags_per_parcel ?? "No cap"}</td>
                <td className="px-4 text-ink-2">{p.is_illustrative ? "Illustrative Demo" : "Official"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
