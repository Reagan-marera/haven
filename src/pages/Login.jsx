import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      const name = u?.name || u?.user?.name || "there";
      const role = u?.role || u?.user?.role || "guest";
      toast("Welcome back, " + name, "ok");
      nav(["admin", "super_admin"].includes(role) ? "/admin" : "/account", { replace: true });
    } catch (err) {
      const msg = err?.message || "Sign in failed";
      setError(msg);
      toast(msg, "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Sign in</h1>
        <p className="muted">Welcome back to HavenBnbs.</p>

        <div className="field">
          <label>Email</label>
          <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </div>

        <div className="field">
          <label>Password</label>
          <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </div>

        {error && <div className="warn-banner" style={{ marginBottom: 12 }}>{error}</div>}

        <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <div style={{ marginTop: 14, textAlign: "center" }}>
          <Link to="/forgot-password" className="muted"><u>Forgot password?</u></Link>
        </div>

        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          New here? <Link to="/register"><b>Create an account</b></Link>
        </p>
      </form>
    </section>
  );
}
