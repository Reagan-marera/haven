import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Account() {
  const { token, user } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState(user?.phone || "");
  const [paying, setPaying] = useState(null);
  const [cooldownUntil, setCooldownUntil] = useState({});
  const [checking, setChecking] = useState(null);

  const load = () => {
    setLoading(true);
    api("GET", "/api/bookings/mine", token)
      .then((d) => setBookings(Array.isArray(d?.bookings) ? d.bookings : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [token]);

  const cancel = async (b) => {
    if (!confirm("Cancel this booking?")) return;
    try {
      await api("PATCH", "/api/bookings/" + b.id + "/cancel", token);
      toast("Booking cancelled", "ok");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const checkStatus = async (b) => {
    setChecking(b.id);
    try {
      const d = await api("GET", "/api/payments/status/" + b.id, token);
      if (d.status === "paid") {
        toast("Payment confirmed ✓ " + (d.mpesa_receipt || ""), "ok");
        setTimeout(() => window.location.reload(), 600);
        return;
      }
      toast("Still pending — status: " + d.status, "err");
    } catch (e) {
      toast(e.message || "Status check failed", "err");
    }
    setChecking(null);
  };

  const sendStk = async (b) => {
    if (!phone) { toast("Enter your M-PESA phone first", "err"); return; }
    setPaying(b.id);
    try {
      await api("POST", "/api/payments/stk-push", token, { booking_id: b.id, phone });
      toast("STK sent — enter your M-PESA PIN on your phone", "ok");
      setCooldownUntil((prev) => ({ ...prev, [b.id]: Date.now() + 60000 }));

      let tries = 0;
      const timer = setInterval(async () => {
        tries++;
        try {
          const d = await api("GET", "/api/payments/status/" + b.id, token);
          if (d.status === "paid") {
            clearInterval(timer);
            setPaying(null);
            toast("Payment confirmed ✓", "ok");
            setTimeout(() => window.location.reload(), 600);
          } else if (tries >= 60) {
            clearInterval(timer);
            setPaying(null);
            toast("Still waiting — hit Check status to verify", "err");
          }
        } catch {
          clearInterval(timer);
          setPaying(null);
        }
      }, 3000);
    } catch (e) {
      setPaying(null);
      toast(e.data?.error || e.message || "STK failed", "err");
    }
  };

  const cooldownLeft = (b) => {
    const until = cooldownUntil[b.id] || 0;
    const ms = until - Date.now();
    return ms > 0 ? Math.ceil(ms / 1000) : 0;
  };

  return (
    <>
      <section className="page-hero">
        <h1>Hello, {user?.name || "there"}</h1>
        <p>{user?.email || "—"}</p>
      </section>

      <section className="section acct-section">
        <div className="card contact-card">
          <div className="contact-head">
            <span className="contact-kicker">Contact on file</span>
            <span className="contact-hint">Hosts and admins use this to reach you</span>
          </div>
          <div className="contact-grid">
            <div className="contact-tile">
              <div className="contact-tile-label">Email</div>
              <div className="contact-tile-value">{user?.email || "—"}</div>
            </div>
            <div className="contact-tile">
              <div className="contact-tile-label">Phone</div>
              <div className="contact-tile-value">{user?.phone || "— not set —"}</div>
            </div>
          </div>
          {!user?.phone && (
            <div className="warn-banner">
              ⚠ You haven't added a phone number. Hosts won't be able to call you.
            </div>
          )}
          <div className="contact-pay">
            <label className="contact-tile-label">M-PESA phone for payments</label>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="2547XXXXXXXX"
            />
          </div>
        </div>
      </section>

      <section className="section acct-section">
        <div className="section-title">My bookings</div>
        {loading ? (
          <div className="empty">Loading…</div>
        ) : bookings.length === 0 ? (
          <div className="empty">
            <div className="big">No bookings yet</div>
            <Link to="/explore" className="btn primary" style={{ marginTop: 16 }}>Browse stays</Link>
          </div>
        ) : (
          <div className="grid">
            {bookings.map((b) => {
              const isPaid = b.status === "paid";
              const hasReceipt = !!b.mpesa_receipt;
              // CAN'T PAY if already paid OR has a receipt (payment confirmed)
              const canPay = !isPaid && !hasReceipt && (b.status === "approved" || b.status === "pending");
              const isPaying = paying === b.id;
              const isChecking = checking === b.id;
              const cd = cooldownLeft(b);
              const hasPendingStk = !!b.mpesa_checkout_id && canPay;

              return (
                <div key={b.id} className="card booking-card">
                  <div className="flex-between">
                    <div>
                      <b>{b.apartment_name || ("Apartment #" + b.apartment_id)}</b>
                      <div className="muted">{b.check_in} → {b.check_out} · {b.guests} guest(s)</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className={"pill " + b.status}>{b.status}</span>
                      <div className="muted" style={{ marginTop: 6 }}>
                        KES {Number(b.total_amount).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {b.mpesa_receipt && (
                    <div className="muted" style={{ marginTop: 8 }}>
                      M-PESA receipt: <b>{b.mpesa_receipt}</b>
                    </div>
                  )}

                  <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    {isPaid && (
                      <Link to={"/proof/" + b.id} className="btn sm">View proof</Link>
                    )}

                    {hasReceipt && !isPaid && (
                      <Link to={"/proof/" + b.id} className="btn sm">View proof</Link>
                    )}

                    {canPay && (
                      <button
                        className="btn accent sm"
                        disabled={isPaying || cd > 0}
                        onClick={() => sendStk(b)}
                      >
                        {isPaying
                          ? "Waiting for PIN…"
                          : cd > 0
                            ? `Resend in ${cd}s`
                            : hasPendingStk
                              ? "Resend STK prompt"
                              : "Pay with M-PESA"}
                      </button>
                    )}

                    {hasPendingStk && canPay && (
                      <button
                        className="btn sm"
                        disabled={isChecking}
                        onClick={() => checkStatus(b)}
                      >
                        {isChecking ? "Checking…" : "Check status"}
                      </button>
                    )}

                    {["pending", "approved"].includes(b.status) && (
                      <button className="btn danger sm" onClick={() => cancel(b)}>
                        Cancel booking
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
