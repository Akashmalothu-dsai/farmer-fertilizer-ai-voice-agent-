import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Dealer } from "../types";

interface RoleItem {
  id: number;
  name: string;
  description: string;
}

interface UserRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  dealer_id: number | null;
  is_active: boolean;
}

export const UsersRolesPage: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    username: "",
    email: "",
    full_name: "",
    password: "",
    role_id: 1,
    dealer_id: "",
  });

  const load = () => {
    api.get<UserRow[]>("/admin/users").then(setUsers).catch((e) => setError(e.message));
    api.get<RoleItem[]>("/admin/roles").then((r) => {
      setRoles(r);
      if (r[0]) setForm((prev) => ({ ...prev, role_id: r[0].id }));
    }).catch(() => {});
    api.get<Dealer[]>("/admin/dealers").then(setDealers).catch(() => {});
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/users", {
        username: form.username,
        email: form.email,
        full_name: form.full_name,
        password: form.password,
        role_id: Number(form.role_id),
        dealer_id: form.dealer_id ? Number(form.dealer_id) : null,
      });
      setForm({ ...form, username: "", email: "", full_name: "", password: "" });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">User & Role Management</h2>
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {roles.map((r) => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3">
            <div className="font-bold text-xs text-emerald-700">{r.name}</div>
            <div className="text-xs text-slate-600 mt-0.5">{r.description}</div>
          </div>
        ))}
      </div>

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-7 gap-3">
        <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
        <select value={form.role_id} onChange={(e) => setForm({ ...form, role_id: Number(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select value={form.dealer_id} onChange={(e) => setForm({ ...form, dealer_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">Global (No Dealer)</option>
          {dealers.map((d) => <option key={d.id} value={d.id}>{d.dealer_code} — {d.shop_name}</option>)}
        </select>
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm px-4 py-2">
          Create User
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Username</th>
              <th className="p-3">Full Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Dealer Scope</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="p-3 font-mono font-semibold">{u.username}</td>
                <td className="p-3">{u.full_name}</td>
                <td className="p-3 text-xs">{u.email}</td>
                <td className="p-3 font-mono text-xs text-emerald-700">{u.role}</td>
                <td className="p-3 text-xs">
                  {u.dealer_id ? dealers.find((d) => d.id === u.dealer_id)?.shop_name || `#${u.dealer_id}` : "Global"}
                </td>
                <td className="p-3 text-xs">{u.is_active ? "ACTIVE" : "INACTIVE"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
