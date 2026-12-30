import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useToast } from "../components/Toast.jsx";

export default function ForgotPassword() {
  const nav = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const sendOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("POST", "/api/auth/forgot-password", null, { email });
      toast("Verification code sent — check your email", "ok");
      setStep(2);
    } catch (err) { toast(err.message, "err"); }
    setBusy(false);
  };

  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("POST", "/api/auth/verify-otp", null, { email, code });
      toast("Code verified", "ok");
      setStep(3);
    } catch (err) { toast(err.message, "err"); }
    setBusy(false);
  };

  const reset = async (e) => {
    e.preventDefault();
    if (password !== confirm) { toast("Passwords don't match", "err"); return; }
    if (password.length < 6) { toast("Use at least 6 characters", "err"); return; }
    setBusy(true);
    try {
      await api("POST", "/api/auth/reset-password", null, { email, code, password });
      toast("Password reset — sign in now", "ok");
      nav("/login");
    } catch (err) { toast(err.message, "err"); }
    setBusy(false);
  };

  return (
    <section className="auth">
      <div className="card auth-card">
        <h1>Forgot password</h1>
        <p className="muted">
          {step === 1 && "Enter your email and we'll send you a 6-digit verification code."}
          {step === 2 && "Check your email for the code we just sent."}
          {step === 3 && "Choose a new password."}
        </p>

        {step === 1 && (
          <form onSubmit={sendOtp}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
              {busy ? "Sending…" : "Send code"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verify}>
            <div className="field">
              <label>6-digit code</label>
              <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" required />
            </div>
            <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
              {busy ? "Verifying…" : "Verify code"}
            </button>
            <div style={{ marginTop: 10, textAlign: "center" }}>
              <button type="button" className="btn ghost sm" onClick={() => setStep(1)}>← Change email</button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={reset}>
            <div className="field">
              <label>New password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="field">
              <label>Confirm password</label>
              <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
              {busy ? "Saving…" : "Reset password"}
            </button>
          </form>
        )}

        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
          <Link to="/login"><b>← Back to sign in</b></Link>
        </p>
      </div>
    </section>
  );
}
