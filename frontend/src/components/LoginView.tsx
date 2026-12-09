import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Eye, EyeOff, Lock } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { Logo } from "./Logo";
import { Button, Card, Notice } from "./ui";

const DEMO_ACCOUNTS = [
  { label: "Super Admin", user: "superadmin", pass: "Admin@123" },
  { label: "Dept Admin", user: "deptadmin", pass: "Dept@123" },
  { label: "Dealer (DLR-001)", user: "dealer1", pass: "Dealer@123" },
  { label: "Operator", user: "operator1", pass: "Operator@123" },
];

export const LoginView: React.FC = () => {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    ((location.state as { from?: string } | null)?.from) || "/admin/overview";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showDemoLogins = import.meta.env.VITE_SHOW_DEMO_LOGINS !== "false";

  if (!loading && user) {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
      navigate(fromPath, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid username or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="theme-admin min-h-dvh w-full bg-bg text-ink grid grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Panel (hidden below 1024px) */}
      <aside className="hidden lg:flex bg-side text-white p-12 flex-col justify-between">
        <Logo size={52} withWordmark wordmarkTone="dark" />
        <div className="space-y-3 max-w-md">
          <h1 className="font-display text-[32px] font-bold leading-tight text-white">
            Manage fertilizer bookings
          </h1>
          <p className="text-[16px] text-white/80 leading-relaxed">
            Review farmer registrations, crop declarations, eligibility rules, dealer stock, and live telephone sessions.
          </p>
        </div>
        <div className="text-[13px] text-white/60">
          KisanCall Operations Portal
        </div>
      </aside>

      {/* Right Centered Form */}
      <main className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="lg:hidden">
              <Logo size={36} withWordmark />
            </div>
            <Button
              variant="ghost"
              size="md"
              onClick={() => navigate("/")}
              className="ml-auto text-ink-2"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              <span>Change role</span>
            </Button>
          </div>

          <Card padding="lg" className="space-y-5">
            <div>
              <h2 className="font-display text-[24px] font-bold text-ink leading-tight">
                Administrator Log In
              </h2>
              <p className="text-[14px] text-ink-2 mt-1">
                Sign in with your department, dealer, or operator credentials.
              </p>
            </div>

            {error && <Notice tone="error">{error}</Notice>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-[14px] font-semibold text-ink mb-1.5"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="Enter username"
                  className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line rounded-[var(--radius-control)] text-[15px] text-ink"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[14px] font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className="w-full min-h-[44px] pl-3 pr-12 py-2 bg-surface border border-line rounded-[var(--radius-control)] text-[15px] text-ink"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-ink-2 hover:text-ink hover:bg-surface-2 inline-flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                {!submitting && <Lock className="w-4 h-4" aria-hidden="true" />}
                <span>{submitting ? "Logging in..." : "Log in"}</span>
              </Button>
            </form>
          </Card>

          {showDemoLogins && (
            <Card padding="md" className="space-y-2.5">
              <div className="text-[13px] font-semibold text-ink-2">Demo logins</div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.user}
                    type="button"
                    onClick={() => {
                      setUsername(acc.user);
                      setPassword(acc.pass);
                    }}
                    className="min-h-[44px] text-left px-3 py-2 rounded-[var(--radius-control)] border border-line bg-surface-2 hover:border-brand hover:bg-brand-soft/60 text-[13px] cursor-pointer"
                  >
                    <div className="font-semibold text-ink">{acc.label}</div>
                    <div className="font-mono text-ink-2">{acc.user}</div>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};
