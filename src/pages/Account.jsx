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
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

  const load = () => {
    setLoading(true);
    api("GET", "/api/bookings/mine", token)
      .then((d) => setBookings(d.bookings))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [token]);

  const savePhone = async () => {
    if (!/^(\+?254|0)7\d{8}$/.test(phoneInput.replace(/\s/g, ""))) {
      toast("Enter a valid Kenyan phone: 2547XXXXXXXX or 07XXXXXXXX", "err");
      return;
    }
    setSavingPhone(true);
    try {
      await api("PATCH", "/api/auth/update-phone", token, { phone: phoneInput });
      toast("Phone updated", "ok");
      setEditingPhone(false);
      window.location.reload();
    } catch (e) { toast(e.message, "err"); }
    setSavingPhone(false);
  };

  const cancel = async (b) => {
    if (!confirm("Cancel this booking?")) return;
    try {
      await api("PATCH", "/api/bookings/" + b.id + "/cancel", token);
      toast("Booking cancelled", "ok");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  return (
    <>
      <section className="page-hero">
        <h1>Hello, {user?.name}</h1>
        <p>{user?.email}</p>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="card contact-card">
          <div className="section-title" style={{ fontSize: 20 }}>Contact on file</div>
          <p className="muted" style={{ marginBottom: 14 }}>
            Hosts and HavenBnbs admins will contact you on this email and phone about your bookings.
          </p>
          <div className="contact-grid">
            <div><span>Email</span><b>{user?.email || "—"}</b></div>
            <div>
              <span>Phone</span>
              {editingPhone ? (
                <div>
                  <input
                    className="input"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button type="button" className="btn accent sm" disabled={savingPhone} onClick={savePhone}>
                      {savingPhone ? "Saving…" : "Save"}
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => setEditingPhone(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <b>{user?.phone || "— not set —"}</b>
                  <button
                    type="button"
                    className="btn ghost sm"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={() => { setPhoneInput(user?.phone || ""); setEditingPhone(true); }}
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>
          </div>
          {!user?.phone && !editingPhone && (
            <div className="warn-banner">
              ⚠ You haven't added a phone number. Hosts won't be able to call you about your booking.
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-title">My bookings</div>
        {loading ? <div className="empty">Loading…</div> : bookings.length === 0 ? (
          <div className="empty"><div className="big">No bookings yet</div>Browse stays and book your first trip.</div>
        ) : (
          <div className="grid">
            {bookings.map((b) => (
              <div key={b.id} className="card">
                <div className="flex-between">
                  <div>
                    <b>Apartment #{b.apartment_id}</b>
                    <div className="muted">{b.check_in} → {b.check_out} · {b.guests} guest(s)</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={"pill " + b.status}>{b.status}</span>
                    <div className="muted" style={{ marginTop: 6 }}>KES {Number(b.total_amount).toLocaleString()}</div>
                  </div>
                </div>
                {b.mpesa_receipt && (
                  <div className="muted" style={{ marginTop: 8 }}>M-PESA receipt: <b>{b.mpesa_receipt}</b></div>
                )}
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {b.status === "paid" && <Link to={"/proof/" + b.id} className="btn sm">View proof</Link>}
                  {["pending", "approved"].includes(b.status) && (
                    <button className="btn danger sm" onClick={() => cancel(b)}>Cancel booking</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
