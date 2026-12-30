import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";

export default function AdminBookings() {
  const { token } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api("GET", "/api/admin/bookings", token)
      .then((d) => setBookings(d.bookings))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (b, status) => {
    try {
      await api("PATCH", "/api/admin/bookings/" + b.id + "/status", token, { status });
      toast("Marked " + status);
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const confirmPayment = async (b) => {
    if (!confirm("Confirm payment on arrival for this booking?")) return;
    try {
      await api("POST", "/api/payments/confirm-on-arrival/" + b.id, token);
      toast("Payment confirmed");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const deleteBooking = async (b) => {
    const name = b.guest_name || `booking #${b.id}`;
    if (!confirm(`Permanently delete booking #${b.id} for ${name}? This cannot be undone.`)) return;
    try {
      await api("DELETE", "/api/admin/bookings/" + b.id, token);
      toast("Booking deleted");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  return (
    <>
      <div className="page-head">
        <h1>Bookings</h1>
        <p>Approve, reject, confirm payment, contact the guest, or delete.</p>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty">Loading…</div>
        ) : bookings.length === 0 ? (
          <div className="empty">No bookings yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Guest</th>
                <th>Apartment</th>
                <th>Dates</th>
                <th>Total</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>#{b.id}</td>
                  <td>
                    <b>{b.guest_name || "—"}</b>
                    {b.guest_email && (
                      <div className="contact-line"><a href={"mailto:" + b.guest_email}>✉ {b.guest_email}</a></div>
                    )}
                    {b.guest_phone && (
                      <div className="contact-line">
                        <a href={"tel:" + b.guest_phone}>☎ {b.guest_phone}</a>
                        <a
                          href={"https://wa.me/" + b.guest_phone.replace(/[^0-9]/g, "").replace(/^0/, "254")}
                          target="_blank" rel="noreferrer" className="wa-link"
                        >WhatsApp</a>
                      </div>
                    )}
                  </td>
                  <td>#{b.apartment_id}</td>
                  <td className="muted">{b.check_in} → {b.check_out}</td>
                  <td>KES {Number(b.total_amount).toLocaleString()}</td>
                  <td><span className={"pill " + b.status}>{b.status}</span></td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {b.status === "pending" && (
                      <>
                        <button className="btn sm" onClick={() => setStatus(b, "approved")}>Approve</button>{" "}
                        <button className="btn danger sm" onClick={() => setStatus(b, "rejected")}>Reject</button>
                      </>
                    )}
                    {b.status === "approved" && (
                      <button className="btn accent sm" style={{ marginRight: 6 }} onClick={() => confirmPayment(b)}>
                        Confirm payment
                      </button>
                    )}
                    <button className="btn danger sm" onClick={() => deleteBooking(b)} title="Delete permanently">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
