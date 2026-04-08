import api from "./api";

export const authService = {
  login: (payload) => api.post("/auth/login", payload),
  me: () => api.get("/auth/me"),
  listUsers: () => api.get("/auth/users"),
  createUser: (payload) => api.post("/auth/register", payload),
  updateUser: (id, payload) => api.put(`/auth/users/${id}`, payload),
  changePassword: (payload) => api.post("/auth/change-password", payload),
  resetPassword: (id, payload) => api.post(`/auth/users/${id}/reset-password`, payload),
};

export const studentService = {
  list: () => api.get("/students"),
  create: (payload) => api.post("/students", payload),
  update: (id, payload) => api.put(`/students/${id}`, payload),
  remove: (id) => api.delete(`/students/${id}`),
  registerFace: (id, payload) => api.post(`/students/${id}/register-face`, payload),
};

export const attendanceService = {
  recognize: (payload) => api.post("/attendance/recognize", payload),
  autoMark: (payload) => api.post("/attendance/auto-mark", payload),
  override: (id, status) => api.patch(`/attendance/${id}`, null, { params: { status } }),
  daily: (date) => api.get("/attendance/daily", { params: { date } }),
  dashboard: () => api.get("/attendance/dashboard"),
  monthly: (year, month) => api.get("/attendance/monthly", { params: { year, month } }),
  exportCsv: (date) => api.get("/attendance/export", { params: { date }, responseType: "blob" }),
};

export const principalService = {
  stats: () => api.get("/admin/stats"),
  logs: () => api.get("/admin/logs"),
  diagnostics: () => api.get("/admin/diagnostics"),
};
