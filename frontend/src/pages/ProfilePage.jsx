import { useState } from "react";

import { authService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";
import { getRoleLabel } from "../utils/roles";

const ProfilePage = () => {
  const { user } = useAuthStore();
  const pushNotification = useUIStore((state) => state.pushNotification);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      pushNotification({ title: "Password updated", message: "Your password has been changed successfully." });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="card p-6">
        <p className="pill inline-flex">{getRoleLabel(user?.role)}</p>
        <h2 className="mt-3 text-3xl font-extrabold">{user?.name}</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{user?.email}</p>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
            <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Role</p>
            <p className="mt-2 text-lg font-bold">{getRoleLabel(user?.role)}</p>
          </div>
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
            <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Branch</p>
            <p className="mt-2 text-lg font-bold">{user?.branch || "Institution-wide"}</p>
          </div>
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--border)" }}>
            <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Linked Student</p>
            <p className="mt-2 text-lg font-bold break-all">{user?.linkedStudentId ? "Connected" : "Not linked"}</p>
          </div>
        </div>
      </div>

      <form onSubmit={changePassword} className="card space-y-4 p-5">
        <div>
          <h3 className="text-xl font-bold">Change Password</h3>
          <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
            Use your current password to securely rotate access credentials.
          </p>
        </div>
        <input className="w-full rounded-xl border p-3" type="password" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        <input className="w-full rounded-xl border p-3" type="password" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={saving} className="w-full rounded-xl bg-teal-600 p-3 font-semibold text-white disabled:opacity-60">
          {saving ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;
