import { NavLink } from "react-router-dom";

import { useAuthStore } from "../store/authStore";
import { getRoleLabel, navigationByRole, normalizeRole } from "../utils/roles";

const Sidebar = () => {
  const user = useAuthStore((state) => state.user);
  const role = normalizeRole(user?.role);
  const links = navigationByRole[role] || navigationByRole.student;

  return (
    <aside className="card h-fit p-4 lg:sticky lg:top-6">
      <div className="rounded-[24px] bg-[color:var(--surface-strong)] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="pill">FRAMS</p>
            <h2 className="mt-4 text-[28px] font-extrabold">Campus Platform</h2>
            <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
              Attendance, identity, and review tools for academic operations.
            </p>
          </div>
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold"
            style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))", color: "white" }}
          >
            {getRoleLabel(role).slice(0, 1)}
          </div>
        </div>

        <div className="mt-6 rounded-[20px] border p-4" style={{ borderColor: "var(--line)", background: "var(--bg-muted)" }}>
          <p className="text-xs uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>
            Signed in
          </p>
          <p className="mt-2 text-base font-bold">{user?.name || "Workspace user"}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {getRoleLabel(role)}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <p className="px-2 text-xs uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>
          Navigation
        </p>
        <nav className="mt-3 space-y-2">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>
              <span>{label}</span>
              <span className="nav-link-badge" />
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-5 rounded-[22px] border p-4" style={{ borderColor: "var(--line)", background: "linear-gradient(180deg, color-mix(in srgb, var(--brand) 8%, transparent), transparent)" }}>
        <p className="text-xs uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>
          Workspace
        </p>
        <p className="mt-2 text-sm leading-6">
          Built for fast roster work, reliable records, and institution-wide consistency.
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
