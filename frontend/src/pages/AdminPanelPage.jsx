import { useEffect, useMemo, useState } from "react";

import { authService, principalService, studentService } from "../services/endpoints";
import { useUIStore } from "../store/uiStore";
import { BRANCH_OPTIONS } from "../utils/branches";
import { getRoleLabel } from "../utils/roles";

const defaultUserForm = {
  id: "",
  name: "",
  email: "",
  password: "",
  role: "teacher",
  branch: "",
  linkedStudentId: "",
  studentRollNumber: "",
  studentDepartment: "",
  studentYear: 1,
  assignedFacultyId: "",
};

const AdminPanelPage = () => {
  const pushNotification = useUIStore((state) => state.pushNotification);
  const [stats, setStats] = useState({});
  const [logs, setLogs] = useState([]);
  const [diagnostics, setDiagnostics] = useState(null);
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(defaultUserForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const [statsRes, logsRes, usersRes, studentsRes, diagnosticsRes] = await Promise.all([
        principalService.stats(),
        principalService.logs(),
        authService.listUsers(),
        studentService.list(),
        principalService.diagnostics(),
      ]);
      setStats(statsRes.data);
      setLogs(logsRes.data);
      setUsers(usersRes.data);
      setStudents(studentsRes.data);
      setDiagnostics(diagnosticsRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load principal workspace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => setForm(defaultUserForm);

  const startEdit = (user) => {
    setForm({
      ...defaultUserForm,
      id: user._id || user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      branch: user.branch || "",
      linkedStudentId: user.linkedStudentId || "",
    });
  };

  const resetUserPassword = async (userId) => {
    const temporaryPassword = "welcome123";
    try {
      await authService.resetPassword(userId, { newPassword: temporaryPassword });
      pushNotification({ title: "Password reset", message: `Temporary password set to ${temporaryPassword}` });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to reset password");
    }
  };

  const branches = useMemo(
    () => Array.from(new Set([...BRANCH_OPTIONS, ...students.map((student) => student.department).filter(Boolean)])).sort(),
    [students]
  );

  const faculties = useMemo(
    () => users.filter((user) => user.role === "teacher"),
    [users]
  );

  const branchFacultyOptions = useMemo(
    () => faculties.filter((faculty) => !form.studentDepartment || faculty.branch === form.studentDepartment),
    [faculties, form.studentDepartment]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((user) =>
      [user.name, user.email, user.role, user.branch, user.linkedStudentName, user.linkedStudentRollNumber]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [users, search]);

  const availableStudents = useMemo(
    () => students.filter((student) => !form.studentDepartment || student.department === form.studentDepartment),
    [students, form.studentDepartment]
  );

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");

      let linkedStudentId = form.role === "student" ? form.linkedStudentId || null : null;

      if (form.role === "student" && !linkedStudentId) {
        if (!form.studentRollNumber || !form.studentDepartment || !form.assignedFacultyId) {
          setError("Choose an existing student profile or create one below with branch and faculty assignment.");
          return;
        }

        const createdStudentRes = await studentService.create({
          name: form.name,
          rollNumber: form.studentRollNumber,
          department: form.studentDepartment,
          year: form.studentYear,
          assignedFacultyId: form.assignedFacultyId,
        });
        linkedStudentId = createdStudentRes.data.id || createdStudentRes.data._id;
      }

      const payload = {
        name: form.name,
        email: form.email,
        role: form.role,
        branch: form.role === "teacher" ? form.branch : null,
        linkedStudentId,
      };

      if (form.password) payload.password = form.password;

      if (form.id) {
        await authService.updateUser(form.id, payload);
        pushNotification({ title: "User updated", message: `${form.name} was updated successfully.` });
      } else {
        if (!form.password) {
          setError("Temporary password is required for new users");
          return;
        }
        await authService.createUser(payload);
        pushNotification({ title: "User created", message: `${form.name} can now sign in as ${getRoleLabel(form.role)}.` });
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save user");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden p-6" style={{ background: "linear-gradient(145deg, rgba(0,105,92,0.1), rgba(22,135,167,0.08), rgba(255,255,255,0.92)), var(--bg-soft)" }}>
        <p className="pill inline-flex">Administration</p>
        <h2 className="mt-3 text-3xl font-extrabold">Principal Hub</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6" style={{ color: "var(--muted)" }}>
          Manage users, student linkage, and recognition readiness.
        </p>
      </section>

      {error && <div className="card p-4 text-sm text-red-600">{error}</div>}

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {(loading ? [] : Object.entries(stats)).map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>{label}</p>
            <p className="mt-2 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      {diagnostics && (
        <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <div className="card p-5">
            <h3 className="text-xl font-bold">Recognition Health Diagnostics</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                <p className="font-bold">Face Recognition Engine</p>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{diagnostics.faceRecognitionAvailable ? "Available" : "Unavailable"}</p>
              </div>
              <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                <p className="font-bold">Model Package</p>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{diagnostics.modelsAvailable ? "Loaded" : "Missing"}</p>
              </div>
              <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                <p className="font-bold">Students With Encodings</p>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{diagnostics.studentsWithEncodings}</p>
              </div>
              <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                <p className="font-bold">Emotion Layer</p>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
                  {diagnostics.emotionDetection.enabled ? "Experimental heuristic active" : "Disabled"}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-xl font-bold">Branch Distribution</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {(diagnostics.branchBreakdown || []).map((item) => (
                <div key={item.branch} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
                  <p className="font-bold">{item.branch}</p>
                  <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{item.count} students</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[430px_1fr]">
        <form onSubmit={onSubmit} className="card space-y-4 p-5">
          <div>
            <h3 className="text-xl font-bold">{form.id ? "Edit User Access" : "Create User Access"}</h3>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              Faculty accounts belong to a branch. Student accounts can be linked to an existing profile or created here.
            </p>
          </div>

          <input className="w-full rounded-xl border p-3" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="w-full rounded-xl border p-3" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="w-full rounded-xl border p-3" type="password" placeholder={form.id ? "New password (optional)" : "Temporary password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select
            className="w-full rounded-xl border p-3"
            value={form.role}
            onChange={(e) => setForm({ ...defaultUserForm, name: form.name, email: form.email, password: form.password, role: e.target.value })}
          >
            <option value="teacher">Faculty</option>
            <option value="student">Student</option>
            <option value="principal">Principal</option>
          </select>

          {form.role === "teacher" && (
            <select className="w-full rounded-xl border p-3" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} required>
              <option value="">Assign branch</option>
              {branches.map((branch) => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
          )}

          {form.role === "student" && (
            <div className="space-y-4 rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "rgba(0,105,92,0.03)" }}>
              <div>
                <p className="text-sm font-semibold">Student profile setup</p>
                <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                  Choose an existing student profile or create a new one with branch and faculty assignment.
                </p>
              </div>

              <select
                className="w-full rounded-xl border p-3"
                value={form.linkedStudentId}
                onChange={(e) => setForm({ ...form, linkedStudentId: e.target.value })}
              >
                <option value="">{availableStudents.length ? "Create a new student profile below" : "No existing student profiles yet"}</option>
                {availableStudents.map((student) => (
                  <option key={student.id || student._id} value={student.id || student._id}>
                    {student.name} ({student.rollNumber}) • {student.department} • {student.assignedFacultyName || "No faculty"}
                  </option>
                ))}
              </select>

              {!form.linkedStudentId && (
                <div className="grid gap-3">
                  <input
                    className="w-full rounded-xl border p-3"
                    placeholder="Roll number"
                    value={form.studentRollNumber}
                    onChange={(e) => setForm({ ...form, studentRollNumber: e.target.value })}
                    required
                  />
                  <select
                    className="w-full rounded-xl border p-3"
                    value={form.studentDepartment}
                    onChange={(e) => setForm({ ...form, studentDepartment: e.target.value, assignedFacultyId: "" })}
                    required
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch} value={branch}>{branch}</option>
                    ))}
                  </select>
                  <input
                    className="w-full rounded-xl border p-3"
                    type="number"
                    min="1"
                    max="8"
                    placeholder="Year"
                    value={form.studentYear}
                    onChange={(e) => setForm({ ...form, studentYear: Number(e.target.value) || 1 })}
                    required
                  />
                  <select
                    className="w-full rounded-xl border p-3"
                    value={form.assignedFacultyId}
                    onChange={(e) => setForm({ ...form, assignedFacultyId: e.target.value })}
                    disabled={!form.studentDepartment}
                    required
                  >
                    <option value="">{form.studentDepartment ? "Assign faculty owner" : "Select branch first"}</option>
                    {branchFacultyOptions.map((faculty) => (
                      <option key={faculty._id || faculty.id} value={faculty._id || faculty.id}>
                        {faculty.name} • {faculty.branch}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl p-4 text-sm" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}>
            {form.role === "student"
              ? "Student accounts should be linked to a student profile before use."
              : form.role === "teacher"
                ? "Faculty accounts are limited to their assigned branch."
                : "Principal accounts have institution-wide access."}
          </div>

          <div className="flex gap-2">
            <button disabled={saving} className="flex-1 rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white disabled:opacity-60">
              {saving ? "Saving..." : form.id ? "Update User" : "Create User"}
            </button>
            {form.id && (
              <button type="button" className="rounded-xl border px-4 py-3 font-semibold" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b p-5 md:flex-row md:items-center md:justify-between" style={{ borderColor: "var(--border)" }}>
            <div>
              <h3 className="text-xl font-bold">Identity Directory</h3>
              <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                Review existing accounts, connected student profiles, and reset passwords when needed.
              </p>
            </div>
            <input className="w-full rounded-xl border p-3 md:w-72" placeholder="Search name, email, role, branch" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <div className="overflow-auto p-5">
            {loading ? (
              <p className="text-sm" style={{ color: "var(--muted)" }}>Loading users...</p>
            ) : (
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Branch</th>
                    <th className="pb-3">Connected Student Profile</th>
                    <th className="pb-3">Created</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user._id || user.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                      <td className="py-3 font-semibold">{user.name}</td>
                      <td>{user.email}</td>
                      <td><span className="pill">{getRoleLabel(user.role)}</span></td>
                      <td>{user.branch || "All"}</td>
                      <td>{user.linkedStudentName ? `${user.linkedStudentName} (${user.linkedStudentRollNumber})` : "Not connected"}</td>
                      <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-"}</td>
                      <td className="space-x-2">
                        <button className="rounded-xl border px-3 py-1.5 font-semibold" onClick={() => startEdit(user)}>
                          Edit
                        </button>
                        <button className="rounded-xl bg-amber-100 px-3 py-1.5 font-semibold text-amber-800" onClick={() => resetUserPassword(user._id || user.id)}>
                          Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-xl font-bold">Attendance Audit Timeline</h3>
        <div className="mt-4 space-y-3">
          {logs.map((row) => (
            <div key={row._id} className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-bold">{row.action}</p>
                  <p className="text-sm" style={{ color: "var(--muted)" }}>
                    {row.actorRole || "system"} {row.actorId ? `• ${row.actorId}` : ""} {row.subjectType ? `• ${row.subjectType}` : ""}
                  </p>
                </div>
                <p className="text-xs" style={{ color: "var(--muted)" }}>{new Date(row.timestamp).toLocaleString()}</p>
              </div>
              {row.meta && Object.keys(row.meta).length > 0 && (
                <div className="mt-3 rounded-xl p-3 text-xs" style={{ background: "rgba(0,105,92,0.06)" }}>
                  <pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify(row.meta, null, 2)}</pre>
                </div>
              )}
            </div>
          ))}
          {!loading && logs.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>No audit events recorded yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default AdminPanelPage;
