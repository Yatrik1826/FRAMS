import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";

const TopBar = () => {
  const { user, clearAuth } = useAuthStore();
  const { toggleTheme, theme } = useUIStore();

  return (
    <header className="mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}>
      <div>
        <h1 className="text-xl font-bold">Face Attendance Pro</h1>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Welcome {user?.name} ({user?.role})
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: "var(--brand-soft)", color: "var(--brand)" }} onClick={toggleTheme}>
          {theme === "light" ? "Dark" : "Light"} mode
        </button>
        <button className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700" onClick={clearAuth}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default TopBar;
