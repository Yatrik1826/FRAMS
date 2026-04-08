import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";
import { getRoleLabel } from "../utils/roles";

const pageMeta = {
  "/dashboard": {
    eyebrow: "Overview",
    title: "Dashboard",
    subtitle: "Daily attendance, roster status, and review activity.",
  },
  "/students": {
    eyebrow: "Directory",
    title: "Student Records",
    subtitle: "Manage students, branch allocation, and faculty ownership.",
  },
  "/face-registration": {
    eyebrow: "Biometrics",
    title: "Face Enrollment",
    subtitle: "Register student face data before live attendance.",
  },
  "/attendance-monitoring": {
    eyebrow: "Live Session",
    title: "Recognition Monitor",
    subtitle: "Monitor live recognition and attendance capture.",
  },
  "/reports": {
    eyebrow: "Review",
    title: "Attendance Review",
    subtitle: "Review daily records, overrides, and audit history.",
  },
  "/principal": {
    eyebrow: "Administration",
    title: "Principal Hub",
    subtitle: "Manage users, branches, student linkage, and diagnostics.",
  },
  "/profile": {
    eyebrow: "Account",
    title: "Profile & Access",
    subtitle: "Account details, password updates, and access settings.",
  },
  "/settings": {
    eyebrow: "Environment",
    title: "Settings",
    subtitle: "Workspace preferences and operating defaults.",
  },
};

const TopBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, clearAuth } = useAuthStore();
  const { toggleTheme, theme } = useUIStore();

  const page = useMemo(() => pageMeta[location.pathname] || pageMeta["/dashboard"], [location.pathname]);

  const logout = () => {
    clearAuth();
    navigate("/login", { replace: true });
  };

  return (
    <header className="mb-6 card px-5 py-5 lg:px-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
            {page.eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold lg:text-[40px]">{page.title}</h1>
          <p className="mt-3 text-sm leading-6 lg:text-base" style={{ color: "var(--muted)" }}>
            {page.subtitle}
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:min-w-[360px] lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill">{getRoleLabel(user?.role)}</span>
            <button
              className="rounded-full border px-4 py-2 text-sm font-semibold"
              style={{ borderColor: "var(--line)", background: "var(--surface-strong)" }}
              onClick={toggleTheme}
            >
              {theme === "light" ? "Switch to night mode" : "Switch to day mode"}
            </button>
            <button
              className="rounded-full px-4 py-2 text-sm font-semibold"
              style={{ background: "rgba(180,66,52,0.12)", color: "var(--danger)" }}
              onClick={logout}
            >
              Sign out
            </button>
          </div>

          <div className="panel w-full px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>
                  Signed in
                </p>
                <p className="mt-2 text-base font-bold">{user?.name || "Workspace user"}</p>
              </div>
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold"
                style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))", color: "white" }}
              >
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
