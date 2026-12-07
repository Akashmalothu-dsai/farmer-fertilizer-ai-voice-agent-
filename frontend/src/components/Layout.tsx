import React from "react";
import {
  Activity,
  Bell,
  Building2,
  Calculator,
  ClipboardList,
  LogOut,
  MapPin,
  Package,
  PhoneCall,
  PhoneForwarded,
  ShieldCheck,
  Sprout,
  Users,
  Warehouse,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export type PageKey =
  | "simulator"
  | "overview"
  | "farmers"
  | "lands"
  | "crops"
  | "eligibility"
  | "fertilizers"
  | "dealers"
  | "inventory"
  | "bookings"
  | "notifications"
  | "calls"
  | "users";

interface NavItem {
  key: PageKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { key: "simulator", label: "Telephone Simulator", icon: PhoneCall },
  { key: "overview", label: "Overview", icon: Activity },
  {
    key: "farmers",
    label: "Farmer Management",
    icon: Users,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    key: "lands",
    label: "Land Parcels",
    icon: MapPin,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    key: "crops",
    label: "Crop Declarations",
    icon: Sprout,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    key: "eligibility",
    label: "Eligibility Rules",
    icon: Calculator,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  { key: "fertilizers", label: "Fertilizer Catalogue", icon: Package },
  { key: "dealers", label: "Dealers", icon: Building2 },
  { key: "inventory", label: "Dealer Inventory", icon: Warehouse },
  { key: "bookings", label: "Bookings", icon: ClipboardList },
  {
    key: "notifications",
    label: "Notification History",
    icon: Bell,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    key: "calls",
    label: "Call History",
    icon: PhoneForwarded,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  },
  {
    key: "users",
    label: "Users & Roles",
    icon: ShieldCheck,
    roles: ["SUPER_ADMIN", "DEPARTMENT_ADMIN"],
  },
];

interface Props {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  modes?: { telephony: string; voice: string; sms: string; otp: string };
  children: React.ReactNode;
}

export const Layout: React.FC<Props> = ({
  activePage,
  onNavigate,
  modes,
  children,
}) => {
  const { user, logout } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!item.roles) return true;
    if (!user) return item.key === "simulator";
    return item.roles.includes(user.role);
  });

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-emerald-950 text-emerald-50 flex flex-col shrink-0">
        <div className="p-5 border-b border-emerald-900">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-500 text-emerald-950 flex items-center justify-center font-bold">
              KU
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-white">
                KisanUrvarak IVR
              </h1>
              <p className="text-xs text-emerald-300">Fertilizer Booking Demo</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-emerald-200 hover:bg-emerald-900/70 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-900 space-y-3 text-xs">
          {modes && (
            <div className="bg-emerald-900/60 rounded-lg p-2.5 space-y-1">
              <div className="text-emerald-300 font-semibold uppercase tracking-wider text-[10px]">
                Active Integration Modes
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px]">
                <span>Telephony: <b className="text-white">{modes.telephony}</b></span>
                <span>Voice: <b className="text-white">{modes.voice}</b></span>
                <span>SMS: <b className="text-white">{modes.sms}</b></span>
                <span>OTP: <b className="text-white">{modes.otp}</b></span>
              </div>
            </div>
          )}

          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{user.full_name}</div>
                <div className="text-emerald-300 text-[11px]">{user.role}</div>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-lg hover:bg-emerald-900 text-emerald-200 hover:text-white"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNavigate("overview")}
              className="w-full py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-medium text-center"
            >
              Sign In to Admin Portal
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6">{children}</div>
      </main>
    </div>
  );
};
