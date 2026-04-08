import { useEffect, useMemo, useState } from "react";

import { authService, studentService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";
import { BRANCH_OPTIONS } from "../utils/branches";

const emptyForm = { name: "", rollNumber: "", department: "", year: 1, assignedFacultyId: "" };

const StudentManagementPage = () => {
  const user = useAuthStore((state) => state.user);
  const role = user?.role;
  const pushNotification = useUIStore((state) => state.pushNotification);
  const [students, setStudents] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const studentRes = await studentService.list();
      setStudents(studentRes.data);
      if (role === "principal") {
        const usersRes = await authService.listUsers();
        setFaculties(usersRes.data.filter((item) => item.role === "teacher"));
      } else {
        setFaculties([{ _id: user?._id || user?.id, name: user?.name, branch: user?.branch }]);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load student operations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (role === "teacher" && user?.branch) {
      setForm((current) => ({ ...current, department: user.branch, assignedFacultyId: user?._id || user?.id || "" }));
    }
  }, [role, user]);

  const resetForm = () => {
    setForm(role === "teacher" && user?.branch
      ? { ...emptyForm, department: user.branch, assignedFacultyId: user?._id || user?.id || "" }
      : emptyForm);
    setEditingId("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      if (editingId) {
        await studentService.update(editingId, form);
        pushNotification({ title: "Student updated", message: `${form.name} was updated successfully.` });
      } else {
        await studentService.create(form);
        pushNotification({ title: "Student created", message: `${form.name} is ready for attendance workflows.` });
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save student");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (student) => {
    setEditingId(student.id);
    setForm({
      name: student.name,
      rollNumber: student.rollNumber,
      department: student.department,
      year: student.year,
      assignedFacultyId: student.assignedFacultyId || "",
    });
  };

  const removeStudent = async (student) => {
    if (role !== "principal") return;
    try {
      await studentService.remove(student.id);
      pushNotification({ title: "Student deleted", message: `${student.name} was removed from the directory.` });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete student");
    }
  };

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [student.name, student.rollNumber, student.department, student.assignedFacultyName].some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [search, students]);

  const selectedBranchFaculties = useMemo(
    () => faculties.filter((faculty) => !form.department || faculty.branch === form.department),
    [faculties, form.department]
  );

  return (
    <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
      <form onSubmit={onSubmit} className="card space-y-4 p-5">
        <div>
          <h3 className="text-xl font-bold">{editingId ? "Edit Student Profile" : "Add Student Profile"}</h3>
          <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
            Students belong to a branch and each student must be assigned to one faculty owner.
          </p>
        </div>
        <input className="w-full rounded-xl border p-3" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="w-full rounded-xl border p-3" placeholder="Roll Number" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} required />
        {role === "teacher" ? (
          <input className="w-full rounded-xl border p-3" placeholder="Branch" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, assignedFacultyId: form.assignedFacultyId })} required readOnly />
        ) : (
          <select className="w-full rounded-xl border p-3" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, assignedFacultyId: "" })} required>
            <option value="">Select branch</option>
            {BRANCH_OPTIONS.map((branch) => (
              <option key={branch} value={branch}>{branch}</option>
            ))}
          </select>
        )}
        <input className="w-full rounded-xl border p-3" type="number" min="1" max="8" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} required />
        <select className="w-full rounded-xl border p-3" value={form.assignedFacultyId} onChange={(e) => setForm({ ...form, assignedFacultyId: e.target.value })} required>
          <option value="">Assign faculty owner</option>
          {selectedBranchFaculties.map((faculty) => (
            <option key={faculty._id || faculty.id} value={faculty._id || faculty.id}>
              {faculty.name} {faculty.branch ? `• ${faculty.branch}` : ""}
            </option>
          ))}
        </select>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button disabled={submitting} className="flex-1 rounded-xl bg-teal-600 p-3 font-semibold text-white disabled:opacity-60">
            {submitting ? "Saving..." : editingId ? "Update Student" : "Create Student"}
          </button>
          {editingId && (
            <button type="button" className="rounded-xl border px-4 py-3 font-semibold" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
        <div className="rounded-2xl p-4 text-sm" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}>
          {role === "principal"
            ? "Principals can assign students to any faculty within the matching branch."
            : "Faculty members can manage students only within their own branch, and students stay assigned to their faculty account."}
        </div>
      </form>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-5 md:flex-row md:items-center md:justify-between" style={{ borderColor: "var(--border)" }}>
          <div>
            <h3 className="text-xl font-bold">Student Directory</h3>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Branch-aware roster with faculty ownership and face registration readiness.
            </p>
          </div>
          <input className="w-full rounded-xl border p-3 md:w-72" placeholder="Search name, roll, branch, faculty" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="overflow-auto p-5">
          {loading ? (
            <p className="text-sm" style={{ color: "var(--muted)" }}>Loading students...</p>
          ) : filteredStudents.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--muted)" }}>No students match your search yet.</p>
          ) : (
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Roll</th>
                  <th className="pb-3">Branch</th>
                  <th className="pb-3">Year</th>
                  <th className="pb-3">Faculty Owner</th>
                  <th className="pb-3">Face</th>
                  <th className="pb-3">Created</th>
                  <th className="pb-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                    <td className="py-3 font-semibold">{student.name}</td>
                    <td>{student.rollNumber}</td>
                    <td>{student.department}</td>
                    <td>{student.year}</td>
                    <td>{student.assignedFacultyName || "Unassigned"}</td>
                    <td><span className="pill">{student.hasFace ? "Registered" : "Pending"}</span></td>
                    <td>{student.createdAt ? new Date(student.createdAt).toLocaleDateString() : "-"}</td>
                    <td className="space-x-2">
                      <button className="rounded-xl border px-3 py-1.5 font-semibold" onClick={() => startEdit(student)}>
                        Edit
                      </button>
                      {role === "principal" && (
                        <button className="rounded-xl bg-red-100 px-3 py-1.5 font-semibold text-red-700" onClick={() => removeStudent(student)}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentManagementPage;
