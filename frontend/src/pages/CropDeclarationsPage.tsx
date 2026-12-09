import React, { useEffect, useState } from "react";
import { Card, DataTable, Notice } from "../components/ui";
import { api } from "../services/api";
import type { CropDeclaration } from "../types";

export const CropDeclarationsPage: React.FC = () => {
  const [items, setItems] = useState<CropDeclaration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get<CropDeclaration[]>("/admin/crop-declarations")
      .then((d) => {
        setItems(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(d.farmer_id).includes(q) ||
      String(d.land_parcel_id).includes(q) ||
      (d.crop?.name_en || "").toLowerCase().includes(q) ||
      (d.season?.code || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink">
          Seasonal Crop Declarations
        </h1>
        <p className="text-[14px] text-ink-2">
          Collected once per land parcel per season, remembered on repeat calls, with full correction history preserved.
        </p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      <Card padding="sm">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by crop, season, farmer ID, or land ID..."
          className="w-full min-h-[40px] bg-surface border border-line rounded-lg px-3 text-[13px] text-ink"
        />
      </Card>

      <DataTable loading={loading} isEmpty={filtered.length === 0} emptyMessage="No crop declarations recorded yet.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Farmer ID</th>
              <th className="px-4 font-semibold">Land ID</th>
              <th className="px-4 font-semibold">Season</th>
              <th className="px-4 font-semibold">Current Crop</th>
              <th className="px-4 font-semibold">Source</th>
              <th className="px-4 font-semibold">Version</th>
              <th className="px-4 font-semibold">History Trail</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono">#{d.farmer_id}</td>
                <td className="px-4 font-mono">#{d.land_parcel_id}</td>
                <td className="px-4 font-mono">{d.season?.code || d.season_id}</td>
                <td className="px-4 font-semibold text-brand">{d.crop?.name_en || d.crop_id}</td>
                <td className="px-4 font-mono">{d.source}</td>
                <td className="px-4 font-mono">v{d.version}</td>
                <td className="px-4 text-ink-2">
                  {d.history.map((h) => `v${h.version}:${h.action}(${h.crop?.code || ""})`).join(" -> ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
