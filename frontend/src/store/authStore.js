import { create } from "zustand";
import { normalizeRole } from "../utils/roles";

const normalizeAuth = (value) => {
  const token = value?.token || null;
  const user = value?.user
    ? {
        ...value.user,
        role: normalizeRole(value.user.role),
      }
    : null;
  return { token, user };
};

// Always start from a signed-out state when the app loads locally.
const initial = { token: null, user: null };

try {
  localStorage.removeItem("auth");
} catch {
  // Ignore storage access issues and keep the in-memory signed-out state.
}

export const useAuthStore = create((set) => ({
  token: initial.token,
  user: initial.user,
  setAuth: ({ token, user }) => {
    const value = normalizeAuth({ token, user });
    set(value);
  },
  clearAuth: () => {
    set({ token: null, user: null });
  },
}));
