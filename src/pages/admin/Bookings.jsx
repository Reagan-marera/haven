import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";

export default function AdminBookings() {
  const { token, user } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);

  const load = () => api("GET", "/api/admin/bookings", token)
    .then((d) => setBookings(Array.isArray(d?.bookings) ? d.bookings : []))
    .catch(() => {});
  useEffect(() => { load(); }, []);

  const setStatus = async (b, status) => {
    try {
      await api("PATCH", "/api/admin/bookings/" + b.id + "/status", token, { status });
      toast("Marked " + status);
      load();
    } catch (e) { toast(e.data?.error || e.message, "err"); }
  };

  const confirmPayment = async (b) => {
    if (!confirm("Confirm payment on arrival for this booking?")) return;
    try {
      await api("POST", "/api/payments/confirm-on-arrival/" + b.id, token);
      toast("Payment confirmed");
      load();
    } catch (e) { toast(e.data?.error || e.message, "err"); }
  };

  const del = async (b) => {
    if (!confirm(`Delete booking #${b.id}? This cannot be undone.`)) return;
    try {
      await api("DELETE", "/api/admin/bookings/" + b.id, token);
      toast("Booking deleted");
      load();
    } catch (e) { toast(e.data?.error || e.message, "err"); }
  };

  return (
    <>
      <div className="page-head">
        <h1>Bookings</h1>
        <p>Approve, confirm payment, or delete. Paid bookings are locked.</p>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Guest</th><th>Apartment</th><th>Dates</th>
              <th>Total</th><th>Status</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => {
              const isPaid = b.status === "paid";
              return (
                <tr key={b.id}>
                  <td>#{b.id}</td>
                  <td>
                    <b>{b.guest_name || "—"}</b>
                    {b.guest_email && (
                      <div className="contact-line">
                        <a href={"mailto:" + b.guest_email}>✉ {b.guest_email}</a>
                      </div>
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
                  <td>
                    <span className={"pill " + b.status}>{b.status}</span>
                    {b.mpesa_receipt && (
                      <div className="muted" style={{ marginTop: 4, fontSize: 11 }}>
                        {b.mpesa_receipt}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {b.status === "pending" && (
                      <>
                        <button className="btn sm" onClick={() => setStatus(b, "approved")}>Approve</button>{" "}
                        <button className="btn danger sm" onClick={() => setStatus(b, "rejected")}>Reject</button>
                      </>
                    )}
                    {b.status === "approved" && (
                      <button className="btn accent sm" onClick={() => confirmPayment(b)}>Confirm payment</button>
                    )}
                    {isPaid && (
                      <button className="btn danger sm" onClick={() => del(b)}>Delete</button>
                    )}
                    {!isPaid && b.status !== "pending" && b.status !== "approved" && (
                      <button className="btn danger sm" onClick={() => del(b)}>Delete</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
