import { useEffect, useState } from "react";

import { studentService } from "../services/endpoints";

const StudentManagementPage = () => {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ name: "", rollNumber: "", department: "", year: 1 });

  const loadStudents = async () => {
    const res = await studentService.list();
    setStudents(res.data);
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const createStudent = async (e) => {
    e.preventDefault();
    await studentService.create(form);
    setForm({ name: "", rollNumber: "", department: "", year: 1 });
    await loadStudents();
  };

  const remove = async (id) => {
    await studentService.remove(id);
    await loadStudents();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <form onSubmit={createStudent} className="card space-y-3 p-4">
        <h3 className="text-lg font-bold">Add Student</h3>
        <input className="w-full rounded-lg border p-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="w-full rounded-lg border p-2" placeholder="Roll Number" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
        <input className="w-full rounded-lg border p-2" placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
        <input className="w-full rounded-lg border p-2" type="number" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} />
        <button className="w-full rounded-lg bg-teal-600 p-2 font-semibold text-white">Create Student</button>
      </form>

      <div className="card overflow-auto p-4">
        <h3 className="mb-3 text-lg font-bold">Students</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left">
              <th>Name</th><th>Roll</th><th>Dept</th><th>Year</th><th>Face</th><th></th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="py-2">{s.name}</td>
                <td>{s.rollNumber}</td>
                <td>{s.department}</td>
                <td>{s.year}</td>
                <td>{s.hasFace ? "Yes" : "No"}</td>
                <td>
                  <button onClick={() => remove(s.id)} className="rounded bg-red-100 px-2 py-1 text-red-700">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StudentManagementPage;
