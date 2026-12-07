import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { CropDeclaration } from "../types";

export const CropDeclarationsPage: React.FC = () => {
  const [items, setItems] = useState<CropDeclaration[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<CropDeclaration[]>("/admin/crop-declarations").then(setItems).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Seasonal Crop Declarations</h2>
        <p className="text-sm text-slate-600">
          Collected once per land parcel per season, remembered on repeat calls, with full correction history preserved.
        </p>
      </div>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Farmer ID</th>
              <th className="p-3">Land ID</th>
              <th className="p-3">Season</th>
              <th className="p-3">Current Crop</th>
              <th className="p-3">Source</th>
              <th className="p-3">Version</th>
              <th className="p-3">History Trail</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id} className="border-b border-slate-100">
                <td className="p-3">#{d.farmer_id}</td>
                <td className="p-3">#{d.land_parcel_id}</td>
                <td className="p-3 font-mono text-xs">{d.season?.code || d.season_id}</td>
                <td className="p-3 font-semibold text-emerald-700">{d.crop?.name_en || d.crop_id}</td>
                <td className="p-3 text-xs font-mono">{d.source}</td>
                <td className="p-3">v{d.version}</td>
                <td className="p-3 text-xs text-slate-600">
                  {d.history.map((h) => `v${h.version}:${h.action}(${h.crop?.code || ""})`).join(" → ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
