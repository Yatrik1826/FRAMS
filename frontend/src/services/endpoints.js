import api from "./api";

export const authService = {
  login: (payload) => api.post("/auth/login", payload),
  me: () => api.get("/auth/me"),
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
  daily: (date) => api.get("/attendance/daily", { params: { date } }),
  dashboard: () => api.get("/attendance/dashboard"),
  monthly: (year, month) => api.get("/attendance/monthly", { params: { year, month } }),
  exportCsvUrl: () => `${api.defaults.baseURL}/attendance/export`,
};

export const adminService = {
  stats: () => api.get("/admin/stats"),
  logs: () => api.get("/admin/logs"),
};
