import { NavLink } from "react-router-dom";

const links = [
  ["/dashboard", "Dashboard"],
  ["/students", "Student Management"],
  ["/face-registration", "Face Registration"],
  ["/attendance-monitoring", "Attendance Monitoring"],
  ["/reports", "Reports & Analytics"],
  ["/settings", "Settings"],
  ["/profile", "Profile"],
  ["/admin", "Admin Panel"],
];

const Sidebar = () => {
  return (
    <aside className="card h-fit w-full p-4 lg:w-64">
      <p className="mb-4 text-xs uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>
        Navigation
      </p>
      <nav className="space-y-2">
        {links.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `block rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-teal-500 text-white" : "hover:bg-teal-50"}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
