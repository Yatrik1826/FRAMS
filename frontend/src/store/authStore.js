import { create } from "zustand";

const persisted = localStorage.getItem("auth");
const initial = persisted ? JSON.parse(persisted) : { token: null, user: null };

export const useAuthStore = create((set) => ({
  token: initial.token,
  user: initial.user,
  setAuth: ({ token, user }) => {
    const value = { token, user };
    localStorage.setItem("auth", JSON.stringify(value));
    set(value);
  },
  clearAuth: () => {
    localStorage.removeItem("auth");
    set({ token: null, user: null });
  },
}));
