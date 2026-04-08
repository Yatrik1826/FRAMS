import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useAsync } from "../hooks/useAsync";
import { attendanceService, studentService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";
import { getRoleLabel } from "../utils/roles";

const today = new Date().toISOString().slice(0, 10);

const MetricCard = ({ label, value, note, tone = "default" }) => {
  const tones = {
    default: { bg: "var(--surface-strong)", color: "var(--text)" },
    brand: { bg: "linear-gradient(135deg, var(--brand), var(--brand-2))", color: "white" },
    success: { bg: "rgba(17,121,92,0.12)", color: "var(--success)" },
    warning: { bg: "rgba(178,115,7,0.12)", color: "var(--warning)" },
  };

  return (
    <div className="metric-card p-5" style={{ background: tones[tone].bg, color: tones[tone].color }}>
      <p className="text-xs uppercase tracking-[0.14em]" style={{ color: tone === "default" ? "var(--muted)" : "inherit", opacity: tone === "default" ? 1 : 0.82 }}>
        {label}
      </p>
      <p className="mt-3 text-3xl font-extrabold">{value}</p>
      {note && (
        <p className="mt-2 text-sm leading-6" style={{ color: tone === "default" ? "var(--muted)" : "inherit", opacity: tone === "default" ? 1 : 0.9 }}>
          {note}
        </p>
      )}
    </div>
  );
};

const DashboardPage = () => {
  const role = useAuthStore((state) => state.user?.role);
  const user = useAuthStore((state) => state.user);
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");

  const summary = useAsync(async () => (await attendanceService.dashboard()).data, []);
  const daily = useAsync(async () => (await attendanceService.daily(today)).data, []);
  const students = useAsync(
    async () => {
      if (role === "student") return [];
      return (await studentService.list()).data;
    },
    [role]
  );
  const monthly = useAsync(async () => {
    const now = new Date();
    return (await attendanceService.monthly(now.getUTCFullYear(), now.getUTCMonth() + 1)).data;
  }, []);

  const quickActions = {
    principal: [
      { to: "/principal", label: "Manage users", note: "Create faculty and student accounts with the correct branch assignment." },
      { to: "/reports", label: "Review records", note: "Check exceptions and low-confidence attendance entries." },
      { to: "/attendance-monitoring", label: "Open live monitor", note: "Run and observe a live attendance session." },
    ],
    teacher: [
      { to: "/students", label: "Review roster", note: "Check assigned students and face registration status." },
      { to: "/attendance-monitoring", label: "Start attendance session", note: "Capture live attendance for the current class." },
      { to: "/reports", label: "Review results", note: "Check late and low-confidence attendance marks." },
    ],
    student: [
      { to: "/reports", label: "Attendance history", note: "Review recorded attendance entries." },
      { to: "/profile", label: "Account details", note: "Check your account and linked student record." },
    ],
  };

  const summaryData = summary.data || {};
  const studentsData = students.data || [];
  const dailyRows = daily.data || [];
  const monthlyRows = monthly.data || [];

  const departments = useMemo(
    () => Array.from(new Set(studentsData.map((student) => student.department))).sort(),
    [studentsData]
  );

  const years = useMemo(
    () => Array.from(new Set(studentsData.map((student) => student.year))).sort((a, b) => a - b),
    [studentsData]
  );

  const filteredStudents = useMemo(
    () =>
      studentsData.filter((student) => {
        const departmentOk = selectedDepartment === "all" || student.department === selectedDepartment;
        const yearOk = selectedYear === "all" || String(student.year) === selectedYear;
        return departmentOk && yearOk;
      }),
    [selectedDepartment, selectedYear, studentsData]
  );

  const cohortMetrics = useMemo(() => {
    if (role === "student") return null;
    const studentMap = new Map(filteredStudents.map((student) => [student.id, student]));
    const rows = dailyRows.filter((row) => studentMap.has(row.studentId));
    const present = rows.filter((row) => row.status === "present").length;
    const late = rows.filter((row) => row.status === "late").length;
    const absent = Math.max(filteredStudents.length - rows.length, 0);
    const faceReady = filteredStudents.filter((student) => student.hasFace).length;

    return {
      roster: filteredStudents.length,
      present,
      late,
      absent,
      faceReady,
      lowConfidence: rows.filter((row) => row.confidenceScore !== null && row.confidenceScore < 0.8).length,
      coverage: filteredStudents.length ? Math.round(((present + late) / filteredStudents.length) * 100) : 0,
    };
  }, [dailyRows, filteredStudents, role]);

  const recentActivity = useMemo(() => monthlyRows.slice(-6).reverse(), [monthlyRows]);

  const priorityRows = useMemo(() => {
    if (role === "student") return [];
    return [...dailyRows]
      .filter((row) => row.confidenceScore !== null && row.confidenceScore < 0.82)
      .slice(0, 5);
  }, [dailyRows, role]);

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden p-6 lg:p-7">
        <div className="grid gap-5 xl:grid-cols-[1.3fr_0.9fr]">
          <div>
            <p className="pill">{getRoleLabel(role)} workspace</p>
            <h2 className="mt-4 text-3xl font-extrabold lg:text-[42px]">
              {role === "student" ? "Your attendance summary." : "Attendance overview."}
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 lg:text-base" style={{ color: "var(--muted)" }}>
              {role === "student"
                ? "This dashboard shows data for the student profile linked to your account."
                : "Review daily attendance, roster coverage, and records that need attention."}
            </p>
          </div>

          <div className="grid gap-3">
            {(quickActions[role] || []).map((item) => (
              <Link key={item.to} to={item.to} className="panel rounded-[22px] p-4">
                <p className="text-sm font-bold">{item.label}</p>
                <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                  {item.note}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {summary.error && (
        <div className="panel rounded-[22px] px-4 py-3 text-sm" style={{ color: "var(--danger)" }}>
          Dashboard data could not be loaded: {summary.error}
        </div>
      )}

      {summaryData.roleScope === "unlinkedStudent" ? (
        <section className="panel p-6">
          <h3 className="text-2xl font-bold">Student profile not linked yet</h3>
          <p className="mt-3 max-w-2xl text-sm leading-7" style={{ color: "var(--muted)" }}>
            Your login exists, but it is not connected to a student record. Until that link is created, the platform cannot safely show attendance data.
          </p>
          <div className="mt-5 rounded-[22px] px-4 py-4" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}>
            Ask the principal to open Principal Hub and link your account to the correct student profile.
          </div>
        </section>
      ) : role === "student" ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Student" value={summaryData.linkedStudentName || user?.name || "-"} note={summaryData.linkedStudentRollNumber ? `Roll ${summaryData.linkedStudentRollNumber}` : "Linked profile"} tone="brand" />
            <MetricCard label="Today" value={summaryData.statusToday || "-"} note="Current attendance status for today" />
            <MetricCard label="Month rate" value={`${summaryData.monthAttendanceRate || 0}%`} note="Attendance rate for this month" tone="success" />
            <MetricCard label="Recorded days" value={summaryData.recordsThisMonth || 0} note={`Present ${summaryData.presentDaysThisMonth || 0} • Late ${summaryData.lateDaysThisMonth || 0}`} />
          </div>

          <section className="panel p-5 lg:p-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold">Recent attendance rhythm</h3>
                <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                  Recent attendance records linked to your account.
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
              {recentActivity.map((item) => (
                <div key={item.date} className="metric-card p-4">
                  <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>
                    {new Date(item.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </p>
                  <p className="mt-3 text-2xl font-extrabold">{item.present + item.late}</p>
                  <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                    Present {item.present} • Late {item.late}
                  </p>
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  No attendance data has been recorded for this month yet.
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="panel p-5 lg:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h3 className="text-2xl font-bold">{role === "principal" ? "Institution operations board" : "Faculty operations board"}</h3>
                <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                  Filter by branch and year to review the selected cohort.
                </p>
              </div>
              <div className="flex flex-col gap-2 md:flex-row">
                <select className="rounded-2xl px-4 py-3" value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)}>
                  <option value="all">All branches</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>{department}</option>
                  ))}
                </select>
                <select className="rounded-2xl px-4 py-3" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
                  <option value="all">All years</option>
                  {years.map((year) => (
                    <option key={year} value={String(year)}>Year {year}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
              <MetricCard label="Roster" value={cohortMetrics?.roster ?? 0} note="Students in selected cohort" tone="brand" />
              <MetricCard label="Coverage" value={`${cohortMetrics?.coverage ?? 0}%`} note="Share of students marked today" />
              <MetricCard label="Present" value={cohortMetrics?.present ?? 0} note="Confirmed present today" tone="success" />
              <MetricCard label="Late" value={cohortMetrics?.late ?? 0} note="Present after start time" tone="warning" />
              <MetricCard label="Absent" value={cohortMetrics?.absent ?? 0} note="No attendance row recorded" />
              <MetricCard label="Face ready" value={cohortMetrics?.faceReady ?? 0} note="Profiles ready for recognition" />
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <section className="panel p-5 lg:p-6">
              <h3 className="text-2xl font-bold">Recent attendance signal</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                The last six recorded attendance days.
              </p>

              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {recentActivity.map((item) => (
                  <div key={item.date} className="metric-card p-4">
                    <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>
                      {new Date(item.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </p>
                    <p className="mt-3 text-2xl font-extrabold">{item.count}</p>
                    <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                      Present {item.present} • Late {item.late}
                    </p>
                  </div>
                ))}
                {recentActivity.length === 0 && (
                  <p className="text-sm" style={{ color: "var(--muted)" }}>
                    No attendance records have been saved this month yet.
                  </p>
                )}
              </div>
            </section>

            <section className="panel p-5 lg:p-6">
              <h3 className="text-2xl font-bold">Priority review</h3>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                Records with lower confidence scores appear here first.
              </p>

              <div className="mt-5 space-y-3">
                {priorityRows.map((row) => (
                  <div key={row.id} className="metric-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold">{row.studentName}</p>
                        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                          Roll {row.rollNumber} • {row.department || "Branch not set"}
                        </p>
                      </div>
                      <span className="pill">#{Math.round((row.confidenceScore || 0) * 100)}%</span>
                    </div>
                    <p className="mt-3 text-sm leading-6" style={{ color: "var(--muted)" }}>
                      {row.status} at {row.time}
                    </p>
                  </div>
                ))}

                {priorityRows.length === 0 && (
                  <div className="metric-card p-4">
                    <p className="font-bold">Queue is clear</p>
                    <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                      No low-confidence records are available for the current view.
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
