export const ROLE_LABELS = {
  principal: "Principal",
  teacher: "Faculty",
  student: "Student",
};

export const normalizeRole = (role) => {
  const value = String(role || "").trim().toLowerCase();
  if (value === "admin") return "principal";
  if (value === "principal" || value === "teacher" || value === "student") return value;
  return "";
};

export const getRoleLabel = (role) => ROLE_LABELS[normalizeRole(role)] || "User";

export const navigationByRole = {
  principal: [
    ["/dashboard", "Dashboard"],
    ["/students", "Student Directory"],
    ["/face-registration", "Face Registration"],
    ["/attendance-monitoring", "Live Attendance"],
    ["/reports", "Reports & Review"],
    ["/settings", "Settings"],
    ["/profile", "Profile"],
    ["/principal", "Principal Hub"],
  ],
  teacher: [
    ["/dashboard", "Dashboard"],
    ["/students", "Student Directory"],
    ["/face-registration", "Face Registration"],
    ["/attendance-monitoring", "Live Attendance"],
    ["/reports", "Reports & Review"],
    ["/settings", "Settings"],
    ["/profile", "Profile"],
  ],
  student: [
    ["/dashboard", "Dashboard"],
    ["/reports", "Attendance History"],
    ["/settings", "Settings"],
    ["/profile", "Profile"],
  ],
};
