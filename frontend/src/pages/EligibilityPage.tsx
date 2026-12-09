import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button, Card, DataTable, Notice } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { CropCatalog, EligibilityPolicy, FertilizerProduct, Season } from "../types";

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const EligibilityPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "DEPARTMENT_ADMIN";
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
    setLoading(true);
    api
      .get<EligibilityPolicy[]>("/admin/eligibility-policies")
      .then((d) => {
        setPolicies(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api
      .get<CropCatalog[]>("/crops")
      .then((cList) => {
        setCrops(cList);
        if (cList[0]) {
          setForm((prev) => ({
            ...prev,
            crop_id: cList.some((x) => x.id === prev.crop_id) ? prev.crop_id : cList[0].id,
          }));
        }
      })
      .catch(() => {});
    api
      .get<Season[]>("/seasons")
      .then((s) => {
        setSeasons(s);
        const cur = s.find((x) => x.is_current);
        if (cur) setForm((prev) => ({ ...prev, season_id: cur.id }));
      })
      .catch(() => {});
    api
      .get<FertilizerProduct[]>("/fertilizers")
      .then((fList) => {
        setFertilizers(fList);
        if (fList[0]) {
          setForm((prev) => ({
            ...prev,
            fertilizer_id: fList.some((x) => x.id === prev.fertilizer_id)
              ? prev.fertilizer_id
              : fList[0].id,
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
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">
            Fertilizer Eligibility Policies
          </h1>
          <p className="text-[14px] text-ink-2">Per-acre crop and fertilizer rules executed by the backend.</p>
        </div>
        {canManage && (
          <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? "Close form" : "Add Policy"}</span>
          </Button>
        )}
      </div>

      <Notice tone="warn" title="Illustrative Demonstration Rules">
        Configured per-acre fertilizer allowances below are synthetic hackathon defaults. All calculations are executed exclusively in the FastAPI backend (FertilizerEligibilityService).
      </Notice>

      {error && <Notice tone="error">{error}</Notice>}

      {canManage && showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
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
            <input type="number" step="0.5" min="0.5" placeholder="Bags / acre" value={form.bags_per_acre} onChange={(e) => setForm({ ...form, bags_per_acre: e.target.value })} className={INPUT_CLASS} required />
            <input type="number" min="1" placeholder="Max / parcel" value={form.max_bags_per_parcel} onChange={(e) => setForm({ ...form, max_bags_per_parcel: e.target.value })} className={INPUT_CLASS} />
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
