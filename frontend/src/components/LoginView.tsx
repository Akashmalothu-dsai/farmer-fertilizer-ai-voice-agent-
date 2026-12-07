import React, { useState } from "react";
import { Lock, Shield } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const DEMO_ACCOUNTS = [
  { label: "Super Admin", user: "superadmin", pass: "Admin@123" },
  { label: "Dept Admin", user: "deptadmin", pass: "Dept@123" },
  { label: "Dealer (DLR-001)", user: "dealer1", pass: "Dealer@123" },
  { label: "Operator", user: "operator1", pass: "Operator@123" },
];

export const LoginView: React.FC<{ onGoSimulator?: () => void }> = ({ onGoSimulator }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState("superadmin");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Admin & Dealer Portal Login</h2>
          <p className="text-xs text-slate-500">Role-based access for demonstration</p>
        </div>
      </div>

      <div className="mb-5">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Quick Demo Credentials
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.user}
              type="button"
              onClick={() => {
                setUsername(acc.user);
                setPassword(acc.pass);
              }}
              className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-xs transition"
            >
              <div className="font-semibold text-slate-800">{acc.label}</div>
              <div className="text-slate-500">{acc.user}</div>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-sm disabled:opacity-60"
        >
          <Lock className="w-4 h-4" />
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      {onGoSimulator && (
        <button
          type="button"
          onClick={onGoSimulator}
          className="mt-4 w-full py-2 text-sm text-emerald-700 font-medium hover:underline"
        >
          Go directly to Telephone Simulator →
        </button>
      )}
    </div>
  );
};
