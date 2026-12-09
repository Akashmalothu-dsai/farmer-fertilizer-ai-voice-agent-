import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

function getRouteSection(pathname: string): string {
  if (pathname === "/") return "role";
  if (pathname === "/farmer") return "farmer-lang";
  if (pathname.startsWith("/farmer/call")) return "farmer-call";
  if (pathname.startsWith("/admin/login")) return "admin-login";
  if (pathname.startsWith("/admin")) return "admin";
  return "other";
}

export const PageTransitionLoader: React.FC = () => {
  const location = useLocation();
  const prevPathRef = useRef<string | null>(null);
  const [transition, setTransition] = useState<{
    key: number;
    major: boolean;
  } | null>(null);

  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = location.pathname;

    if (prevPath === null || prevPath === location.pathname) {
      return;
    }

    const major = getRouteSection(prevPath) !== getRouteSection(location.pathname);
    const nextKey = Date.now() + Math.random();
    setTransition({ key: nextKey, major });

    const timer = window.setTimeout(() => {
      setTransition((cur) => (cur?.key === nextKey ? null : cur));
    }, major ? 350 : 320);

    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  if (!transition) return null;

  return (
    <div
      key={transition.key}
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none"
    >
      {/* Sleek top progress hairline on every route change */}
      <div className="fixed top-0 inset-x-0 h-[3px] bg-brand kc-route-bar" />

      {/* Quick logo zoom pulse only when switching between major experiences */}
      {transition.major && (
        <div className="fixed inset-0 flex items-center justify-center bg-bg/30 kc-route-backdrop">
          <div className="w-20 h-20 rounded-2xl bg-surface border border-line shadow-sm flex items-center justify-center kc-route-badge">
            <img
              src="/logos/KisanCall_Logo.svg"
              alt=""
              className="w-12 h-12 object-contain"
              draggable={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};
