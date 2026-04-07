import { create } from "zustand";

const loadTheme = () => {
  const persisted = localStorage.getItem("theme");
  return persisted || "light";
};

export const useUIStore = create((set, get) => ({
  theme: loadTheme(),
  notifications: [],
  toggleTheme: () => {
    const next = get().theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
    set({ theme: next });
  },
  pushNotification: (payload) =>
    set((state) => ({
      notifications: [{ id: crypto.randomUUID(), ...payload }, ...state.notifications].slice(0, 5),
    })),
  dismissNotification: (id) =>
    set((state) => ({ notifications: state.notifications.filter((n) => n.id !== id) })),
}));

export const initTheme = () => {
  const theme = loadTheme();
  document.documentElement.setAttribute("data-theme", theme);
};
