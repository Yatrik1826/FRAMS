import { useAsync } from "../hooks/useAsync";
import { adminService } from "../services/endpoints";

const AdminPanelPage = () => {
  const stats = useAsync(async () => (await adminService.stats()).data, []);
  const logs = useAsync(async () => (await adminService.logs()).data, []);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        {Object.entries(stats.data || {}).map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs uppercase" style={{ color: "var(--muted)" }}>{label}</p>
            <p className="mt-2 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <h3 className="mb-3 text-lg font-bold">Audit Logs</h3>
        <div className="max-h-[320px] space-y-2 overflow-auto text-sm">
          {(logs.data || []).map((row) => (
            <div key={row._id} className="rounded border p-2">
              <p>{row.action}</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>{row.timestamp}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPanelPage;
