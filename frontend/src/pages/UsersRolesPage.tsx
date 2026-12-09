import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import { Button, Card, DataTable, Notice, StatusPill } from "../components/ui";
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

const INPUT_CLASS =
  "min-h-[40px] bg-surface border border-line rounded-lg px-3 py-1.5 text-[13px] text-ink";

export const UsersRolesPage: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    full_name: "",
    password: "",
    role_id: 1,
    dealer_id: "",
  });

  const load = () => {
    setLoading(true);
    api
      .get<UserRow[]>("/admin/users")
      .then((d) => {
        setUsers(d);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    api
      .get<RoleItem[]>("/admin/roles")
      .then((r) => {
        setRoles(r);
        if (r[0]) setForm((prev) => ({ ...prev, role_id: r[0].id }));
      })
      .catch(() => {});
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
      setShowForm(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">User & Role Management</h1>
          <p className="text-[14px] text-ink-2">Role-based portal accounts and dealer scope.</p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowForm((p) => !p)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? "Close form" : "Create User"}</span>
        </Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {roles.map((r) => (
          <Card key={r.id} padding="sm">
            <div className="font-semibold text-[13px] text-brand">{r.name}</div>
            <div className="text-[13px] text-ink-2 mt-0.5">{r.description}</div>
          </Card>
        ))}
      </div>

<<<<<<< HEAD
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
=======
      {showForm && (
        <Card padding="md">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={INPUT_CLASS} required />
            <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={INPUT_CLASS} required />
            <select value={form.role_id} onChange={(e) => setForm({ ...form, role_id: Number(e.target.value) })} className={INPUT_CLASS}>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
              Save User
            </Button>
          </form>
        </Card>
      )}
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556

      <DataTable loading={loading} isEmpty={users.length === 0} emptyMessage="No users found.">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
            <tr className="h-11">
              <th className="px-4 font-semibold">Username</th>
              <th className="px-4 font-semibold">Full Name</th>
              <th className="px-4 font-semibold">Email</th>
              <th className="px-4 font-semibold">Role</th>
              <th className="px-4 font-semibold">Dealer Scope</th>
              <th className="px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="h-11 border-b border-line">
                <td className="px-4 font-mono font-semibold text-ink">{u.username}</td>
                <td className="px-4">{u.full_name}</td>
                <td className="px-4 text-ink-2">{u.email}</td>
                <td className="px-4 font-mono text-brand">{u.role}</td>
                <td className="px-4 text-ink-2">
                  {u.dealer_id
                    ? dealers.find((d) => d.id === u.dealer_id)?.shop_name || `#${u.dealer_id}`
                    : "Global"}
                </td>
                <td className="px-4">
                  <StatusPill
                    tone={u.is_active ? "brand" : "neutral"}
                    icon={u.is_active ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  >
                    {u.is_active ? "ACTIVE" : "INACTIVE"}
                  </StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
};
