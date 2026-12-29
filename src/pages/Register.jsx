import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Register() {
  const { register, login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^(\+?254|0)7\d{8}$/.test(form.phone.replace(/\s/g, ""))) {
      toast("Enter a valid Kenyan phone: 2547XXXXXXXX or 07XXXXXXXX", "err");
      return;
    }
    setBusy(true);
    try {
      await register(form);
      await login(form.email, form.password);
      toast("Account created — welcome!");
      nav("/account");
    } catch (err) { toast(err.message, "err"); }
    setBusy(false);
  };

  return (
    <section className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Join HavenBnbs</h1>
        <p className="muted">Create an account to book stays.</p>

        <div className="field">
          <label>Full name</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>

        <div className="field">
          <label>Email</label>
          <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <div className="hint">We'll use this to confirm bookings and send receipts — make sure it's correct.</div>
        </div>

        <div className="field">
          <label>Phone (M-PESA)</label>
          <input
            className="input"
            value={form.phone}
            placeholder="2547XXXXXXXX or 07XXXXXXXX"
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <div className="hint">The host will call or SMS you about your stay using this number.</div>
        </div>

        <div className="field">
          <label>Password</label>
          <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </div>

        <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>

        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          Already have an account? <Link to="/login"><b>Sign in</b></Link>
        </p>
      </form>
    </section>
  );
}