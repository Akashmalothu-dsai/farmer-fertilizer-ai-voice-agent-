import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeftRight,
  Bell,
  Building2,
  Calculator,
  ChevronRight,
  ClipboardList,
  LogOut,
  MapPin,
  Menu,
  Package,
  PhoneCall,
  PhoneForwarded,
  ShieldCheck,
  Sprout,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import type { RoleName } from "../types";
import { Logo } from "./Logo";

interface NavItem {
  path: string;
  label: string;
  group: "Operations" | "Registry & Rules" | "System";
  icon: React.ComponentType<{ className?: string }>;
  roles?: RoleName[];
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { path: "/admin/overview", label: "Overview", group: "Operations", icon: Activity },
  { path: "/admin/bookings", label: "Bookings", group: "Operations", icon: ClipboardList },
  { path: "/admin/dealers", label: "Dealers", group: "Operations", icon: Building2 },
  { path: "/admin/inventory", label: "Dealer Inventory", group: "Operations", icon: Warehouse },
  { path: "/admin/fertilizers", label: "Fertilizers", group: "Operations", icon: Package },
  {
    path: "/admin/farmers",
    label: "Farmers",
    group: "Registry & Rules",
    icon: Users,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/lands",
    label: "Land Parcels",
    group: "Registry & Rules",
    icon: MapPin,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/crops",
    label: "Crop Declarations",
    group: "Registry & Rules",
    icon: Sprout,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/eligibility",
    label: "Eligibility Rules",
    group: "Registry & Rules",
    icon: Calculator,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/notifications",
    label: "Notifications",
    group: "System",
    icon: Bell,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/calls",
    label: "Call History",
    group: "System",
    icon: PhoneForwarded,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    path: "/admin/users",
    label: "Users & Roles",
    group: "System",
    icon: ShieldCheck,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN"],
  },
  { path: "/admin/console", label: "Call Console", group: "System", icon: PhoneCall },
];

const GROUPS: Array<NavItem["group"]> = ["Operations", "Registry & Rules", "System"];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modes, setModes] = useState<{
    telephony: string;
    voice: string;
    sms: string;
    otp: string;
  }>();

  const drawerRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = "en";
    api
      .get<{ modes: { telephony: string; voice: string; sms: string; otp: string } }>("/health")
      .then((res) => setModes(res.modes))
      .catch(() => {});
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Escape key & focus trap for mobile drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const container = drawerRef.current;
    const focusables = container
      ? Array.from(
          container.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
      : [];
    focusables[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const visibleItems = ADMIN_NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const currentItem =
    ADMIN_NAV_ITEMS.find((item) => location.pathname === item.path) || ADMIN_NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const renderNavContent = (mode: "expanded" | "rail" | "drawer") => {
    const isRail = mode === "rail";
    return (
      <div className="flex flex-col h-full bg-side text-white">
        <div
          className={`h-14 border-b border-white/10 flex items-center shrink-0 ${
            isRail ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {isRail ? (
            <Logo size={32} />
          ) : (
            <Logo size={32} withWordmark wordmarkTone="dark" />
          )}
          {mode === "drawer" && (
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                menuBtnRef.current?.focus();
              }}
              aria-label="Close navigation drawer"
              className="min-h-[40px] min-w-[40px] rounded-lg text-white/80 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Administrator navigation" className="flex-1 py-3 px-2 space-y-4 overflow-y-auto">
          {GROUPS.map((group) => {
            const items = visibleItems.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="space-y-1">
                {!isRail && (
                  <div className="px-3 text-[11px] font-semibold text-white/50 tracking-wide">
                    {group}
                  </div>
                )}
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={isRail ? item.label : undefined}
                      aria-label={item.label}
                      className={({ isActive }) =>
                        `min-h-[40px] flex items-center gap-3 rounded-lg text-[14px] font-medium transition-colors ${
                          isRail ? "justify-center px-2" : "px-3"
                        } ${
                          isActive
                            ? "bg-white/12 text-brand-soft border-l-4 border-brand-soft"
                            : "text-white/75 hover:bg-white/8 hover:text-white border-l-4 border-transparent"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isRail && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          {user && (
            <div className={isRail ? "flex justify-center" : "space-y-1.5"}>
              {isRail ? (
                <div
                  title={`${user.full_name} (${user.role})`}
                  className="w-9 h-9 rounded-full bg-white/15 text-brand-soft font-bold text-[13px] flex items-center justify-center"
                >
                  {user.full_name.slice(0, 2).toUpperCase()}
                </div>
              ) : (
                <>
                  <div className="text-[14px] font-semibold text-white truncate">
                    {user.full_name}
                  </div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white/10 text-brand-soft text-[12px] font-semibold">
                    {user.role}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="theme-admin h-dvh w-screen overflow-hidden flex bg-bg text-ink">
      {/* >= 1280px: 248px expanded sidebar */}
      <aside className="hidden xl:block w-[248px] shrink-0 h-full border-r border-side">
        {renderNavContent("expanded")}
      </aside>

      {/* 1024px - 1279px: 64px icon rail */}
      <aside className="hidden lg:block xl:hidden w-16 shrink-0 h-full border-r border-side">
        {renderNavContent("rail")}
      </aside>

      {/* < 1024px: mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-ink/40"
            aria-hidden="true"
            onClick={() => {
              setDrawerOpen(false);
              menuBtnRef.current?.focus();
            }}
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Administrator navigation menu"
            className="relative w-72 max-w-[85vw] h-full z-10 shadow-lg"
          >
            {renderNavContent("drawer")}
          </aside>
        </div>
      )}

      {/* Right Column: Top Bar + Full-Width Scrolling Main */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <header className="h-14 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg border border-line bg-surface-2 text-ink inline-flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[14px] whitespace-nowrap">
              <span className="hidden sm:inline text-ink-2">Admin</span>
              <ChevronRight className="hidden sm:inline w-4 h-4 text-ink-2 shrink-0" aria-hidden="true" />
              <span className="font-display font-bold text-ink">
                {currentItem.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {modes && (
              <div className="hidden lg:flex items-center gap-1" aria-label="Integration modes">
                <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-[11px] font-medium text-ink-2">
                  tel: {modes.telephony}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-[11px] font-medium text-ink-2">
                  voice: {modes.voice}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-[11px] font-medium text-ink-2">
                  sms: {modes.sms}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-[11px] font-medium text-ink-2">
                  otp: {modes.otp}
                </span>
              </div>
            )}

            {user && (
              <div className="hidden xl:flex items-center gap-1.5 text-[13px] border-l border-line pl-2.5">
                <span className="font-semibold text-ink max-w-[140px] truncate">{user.full_name}</span>
                <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-ink-2 text-[11px] font-semibold">
                  {user.role}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate("/")}
              className="min-h-[40px] px-3 rounded-lg border border-line bg-surface hover:bg-surface-2 text-[13px] font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Change role</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3 rounded-lg border border-line bg-surface hover:bg-danger-soft text-[13px] font-semibold text-danger inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6">
          <div className="w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
