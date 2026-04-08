import { useEffect, useState } from "react";

const storageKey = "frams-preferences";

const loadPreferences = () => {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : { compactTables: false, alerts: true, autoRefresh: true };
  } catch {
    return { compactTables: false, alerts: true, autoRefresh: true };
  }
};

const SettingsPage = () => {
  const [prefs, setPrefs] = useState(loadPreferences);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  }, [prefs]);

  const toggle = (key) => setPrefs((current) => ({ ...current, [key]: !current[key] }));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="card space-y-4 p-4">
        <div>
          <h2 className="text-xl font-bold">Workspace Settings</h2>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Tune the experience for day-to-day operation while backend environment values continue to control security and recognition behavior.
          </p>
        </div>

        {[
          ["compactTables", "Compact data tables", "Reduce spacing in tables for faster scanning during busy sessions."],
          ["alerts", "Desktop-style notifications", "Keep inline alerts enabled for important saves and attendance events."],
          ["autoRefresh", "Auto-refresh operational pages", "Preserve a live feel in reports and review workflows."],
        ].map(([key, title, note]) => (
          <button
            key={key}
            className="flex items-center justify-between rounded-2xl border p-4 text-left"
            style={{ borderColor: "var(--border)" }}
            onClick={() => toggle(key)}
          >
            <div>
              <p className="font-bold">{title}</p>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{note}</p>
            </div>
            <span className="pill">{prefs[key] ? "On" : "Off"}</span>
          </button>
        ))}
      </div>

      <div className="card space-y-3 p-4">
        <h3 className="text-lg font-bold">Backend Notes</h3>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Production controls still belong in `backend/.env`.
        </p>
        <ul className="list-disc pl-5 text-sm">
          <li>Office start time controls late marking.</li>
          <li>Recognition threshold controls unknown-face sensitivity.</li>
          <li>Default principal credentials can be changed or disabled.</li>
          <li>MongoDB and API origins should be production-specific before deployment.</li>
        </ul>
      </div>
    </div>
  );
};

export default SettingsPage;
