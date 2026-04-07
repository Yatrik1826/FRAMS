import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { authService } from "../services/endpoints";
import { useAuthStore } from "../store/authStore";

const LoginPage = () => {
  const [email, setEmail] = useState("admin@attendance.com");
  const [password, setPassword] = useState("admin123");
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
      setError(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={onSubmit} className="card w-full max-w-md space-y-4 p-6">
        <div>
          <h1 className="text-2xl font-extrabold">Secure Login</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Face Recognition Attendance Platform
          </p>
        </div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border p-3" placeholder="Email" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="w-full rounded-lg border p-3" placeholder="Password" />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button disabled={loading} className="w-full rounded-lg bg-teal-600 p-3 font-bold text-white disabled:opacity-50">
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
};

export default LoginPage;
