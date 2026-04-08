import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { authService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const loginRes = await authService.login({ email, password });
      const token = loginRes.data.access_token;
      setAuth({ token, user: null });
      const meRes = await authService.me();
      setAuth({ token, user: meRes.data });
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 14% 16%, rgba(58,210,197,0.2), transparent 22%), radial-gradient(circle at 82% 12%, rgba(11,108,255,0.18), transparent 20%), linear-gradient(135deg, rgba(255,255,255,0.12), transparent 42%)",
        }}
      />

      <div className="relative grid w-full max-w-6xl gap-6 lg:grid-cols-[1.2fr_480px]">
        <section className="card hidden p-8 lg:block xl:p-10">
          <p className="pill">Campus Attendance</p>
          <h1 className="mt-6 max-w-2xl text-5xl font-extrabold leading-[1.05]">
            Attendance management for modern institutions.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8" style={{ color: "var(--muted)" }}>
            FRAMS combines attendance capture, identity control, and review workflows in one platform.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="metric-card p-5">
              <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Roles</p>
              <p className="mt-3 text-xl font-bold">Principal, faculty, student</p>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>Separate workspaces for administration, teaching, and student access.</p>
            </div>
            <div className="metric-card p-5">
              <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Review</p>
              <p className="mt-3 text-xl font-bold">Clear audit trail</p>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>Attendance review, logs, and account linkage support verification.</p>
            </div>
            <div className="metric-card p-5">
              <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Structure</p>
              <p className="mt-3 text-xl font-bold">Branch-based management</p>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>Faculty and student records stay aligned to branch ownership.</p>
            </div>
          </div>
        </section>

        <form onSubmit={onSubmit} className="card w-full p-6 lg:p-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="pill">Secure Sign-In</p>
              <h2 className="mt-4 text-3xl font-extrabold">Enter workspace</h2>
            </div>
            <div
              className="flex h-14 w-14 items-center justify-center rounded-[20px] text-sm font-bold"
              style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))", color: "white" }}
            >
              FR
            </div>
          </div>

          <p className="mt-4 text-sm leading-6" style={{ color: "var(--muted)" }}>
            Use the credentials issued by your institution administrator.
          </p>

          <div className="mt-8 space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-semibold">Institution email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl px-4 py-3.5"
                placeholder="name@university.edu"
                autoComplete="username"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-semibold">Password</span>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="w-full rounded-2xl px-4 py-3.5"
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </label>
          </div>

          {error && (
            <div className="mt-4 rounded-2xl px-4 py-3 text-sm" style={{ background: "rgba(180,66,52,0.12)", color: "var(--danger)" }}>
              {error}
            </div>
          )}

          <button
            disabled={loading}
            className="mt-6 w-full rounded-2xl px-4 py-3.5 text-base font-bold text-white disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))", boxShadow: "0 18px 40px rgba(11,108,255,0.24)" }}
          >
            {loading ? "Signing in..." : "Continue to FRAMS"}
          </button>

          <div className="mt-6 grid gap-3">
            <div className="panel p-4">
              <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>First-run principal</p>
              <p className="mt-2 text-sm">
                <code>principal@frams.edu</code> / <code>principal123</code>
              </p>
            </div>
            <div className="panel p-4">
              <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>Access model</p>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--muted)" }}>
                Principal creates faculty and student accounts. Student access is linked to a student profile.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
