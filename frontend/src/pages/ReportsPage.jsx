import { useEffect, useMemo, useState } from "react";

import { attendanceService, principalService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";

const LOW_CONFIDENCE_THRESHOLD = 0.8;

const QueueCard = ({ title, rows, role, onOverride }) => (
  <div className="card p-5">
    <h3 className="text-xl font-bold">{title}</h3>
    <div className="mt-4 space-y-3">
      {rows.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--muted)" }}>No records in this queue.</p>
      ) : (
        rows.map((row) => (
          <div key={row.id} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-bold">{row.studentName}</p>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  Roll {row.rollNumber} • {row.department || "Branch N/A"} • Faculty {row.assignedFacultyName || "N/A"}
                </p>
              </div>
              <div className="text-sm font-semibold" style={{ color: "var(--muted)" }}>
                Confidence {row.confidenceScore ? `${(row.confidenceScore * 100).toFixed(1)}%` : "N/A"}
              </div>
            </div>
            {role !== "student" && (
              <div className="mt-3 flex gap-2">
                {["present", "late", "absent"].map((status) => (
                  <button key={status} className="rounded-xl border px-3 py-1.5 text-xs font-semibold" onClick={() => onOverride(row.id, status)}>
                    Mark {status}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  </div>
);

const ReportsPage = () => {
  const role = useAuthStore((state) => state.user?.role);
  const pushNotification = useUIStore((state) => state.pushNotification);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loadDaily = async () => {
    try {
      setLoading(true);
      setError("");
      const [dailyRes, logsRes] = await Promise.all([
        attendanceService.daily(date),
        role === "student" ? Promise.resolve({ data: [] }) : principalService.logs(),
      ]);
      setRows(dailyRes.data);
      setLogs(logsRes.data.filter((row) => String(row.action || "").startsWith("attendance.")));
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load attendance data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDaily();
  }, [date, role]);

  const summary = useMemo(() => {
    const present = rows.filter((row) => row.status === "present").length;
    const late = rows.filter((row) => row.status === "late").length;
    const absent = rows.filter((row) => row.status === "absent").length;
    const lowConfidence = rows.filter((row) => row.confidenceScore !== null && row.confidenceScore < LOW_CONFIDENCE_THRESHOLD).length;
    return { present, late, absent, lowConfidence, total: rows.length };
  }, [rows]);

  const lowConfidenceRows = useMemo(
    () => rows.filter((row) => row.confidenceScore !== null && row.confidenceScore < LOW_CONFIDENCE_THRESHOLD).sort((a, b) => (a.confidenceScore ?? 1) - (b.confidenceScore ?? 1)),
    [rows]
  );
  const exceptionRows = useMemo(() => rows.filter((row) => row.status === "late" || row.status === "absent"), [rows]);

  const downloadExport = async () => {
    try {
      setExporting(true);
      const response = await attendanceService.exportCsv(date);
      const blob = new Blob([response.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `attendance-${date}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to export CSV");
    } finally {
      setExporting(false);
    }
  };

  const overrideStatus = async (attendanceId, status) => {
    try {
      await attendanceService.override(attendanceId, status);
      pushNotification({ title: "Attendance updated", message: `Status changed to ${status}.` });
      await loadDaily();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update attendance");
    }
  };

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">{role === "student" ? "My Attendance Ledger" : "Reports, Confidence Review & Audit"}</h2>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              {role === "student"
                ? "A reliable ledger of attendance entries attached to your own linked profile."
                : "A control room for low-confidence recognition, attendance exceptions, and audit history."}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input className="rounded-xl border p-3" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            {role !== "student" && (
              <button disabled={exporting} className="rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={downloadExport}>
                {exporting ? "Exporting..." : "Download CSV"}
              </button>
            )}
          </div>
        </div>
      </section>

      {error && <div className="card p-4 text-sm text-red-600">{error}</div>}

      <div className="grid gap-3 md:grid-cols-4">
        <div className="card p-4"><p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Total Records</p><p className="mt-2 text-3xl font-extrabold">{summary.total}</p></div>
        <div className="card p-4"><p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Present</p><p className="mt-2 text-3xl font-extrabold">{summary.present}</p></div>
        <div className="card p-4"><p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Late / Absent</p><p className="mt-2 text-3xl font-extrabold">{summary.late + summary.absent}</p></div>
        <div className="card p-4"><p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Confidence Queue</p><p className="mt-2 text-3xl font-extrabold">{summary.lowConfidence}</p></div>
      </div>

      {role !== "student" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <QueueCard title="Low-Confidence Review Queue" rows={lowConfidenceRows} role={role} onOverride={overrideStatus} />
          <QueueCard title="Late & Exception Queue" rows={exceptionRows} role={role} onOverride={overrideStatus} />
        </div>
      )}

      {role !== "student" && (
        <div className="card p-5">
          <h3 className="text-xl font-bold">Attendance Audit Timeline</h3>
          <div className="mt-4 space-y-3">
            {logs.slice(0, 12).map((row) => (
              <div key={row._id} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-bold">{row.action}</p>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                      {row.actorRole || "system"} {row.subjectId ? `• ${row.subjectId}` : ""}
                    </p>
                  </div>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{new Date(row.timestamp).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-auto p-5">
        <h3 className="text-xl font-bold">Attendance Ledger</h3>
        {loading ? (
          <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>Loading attendance records...</p>
        ) : rows.length === 0 ? (
          <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>No attendance records found for this date.</p>
        ) : (
          <table className="mt-4 w-full min-w-[980px] text-sm">
            <thead>
              <tr className="text-left">
                <th className="pb-3">Student</th>
                <th className="pb-3">Roll</th>
                <th className="pb-3">Branch</th>
                <th className="pb-3">Faculty</th>
                <th className="pb-3">Time</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Confidence</th>
                {role !== "student" && <th className="pb-3">Review</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                  <td className="py-3 font-semibold">{row.studentName}</td>
                  <td>{row.rollNumber}</td>
                  <td>{row.department || "-"}</td>
                  <td>{row.assignedFacultyName || "-"}</td>
                  <td>{row.time || "-"}</td>
                  <td><span className="pill">{row.status}</span></td>
                  <td>{row.confidenceScore ? `${(row.confidenceScore * 100).toFixed(1)}%` : "-"}</td>
                  {role !== "student" && (
                    <td>
                      <div className="flex gap-2">
                        {["present", "late", "absent"].map((status) => (
                          <button key={status} className="rounded-xl border px-3 py-1.5 text-xs font-semibold" onClick={() => overrideStatus(row.id, status)}>
                            {status}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
