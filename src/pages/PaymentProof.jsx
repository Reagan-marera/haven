import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth.jsx";

export default function PaymentProof() {
  const { bookingId } = useParams();
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api("GET", "/api/payments/proof/" + bookingId, token)
      .then(setData)
      .catch((e) => setErr(e.message));
  }, [bookingId, token]);

  if (err) {
    return (
      <section className="receipt-wrap">
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <div className="receipt-oops">!</div>
          <h2 style={{ marginTop: 12 }}>No receipt available</h2>
          <p className="muted" style={{ marginTop: 6 }}>{err}</p>
          <Link to="/account" className="btn" style={{ marginTop: 20 }}>← Back to bookings</Link>
        </div>
      </section>
    );
  }
  if (!data) return <div className="empty">Loading receipt…</div>;

  const { proof, booking, apartment, guest } = data;
  const nights = Math.max(0, Math.round((new Date(booking.check_out) - new Date(booking.check_in)) / 86400000));

  return (
    <section className="receipt-wrap">
      <Link to="/account" className="muted no-print">← My bookings</Link>

      <div className="receipt">
        {/* header */}
        <div className="rcpt-head">
          <div className="brand">
            <span className="brand-mark">H</span>
            <span className="brand-name">Haven<span>Bnbs</span></span>
          </div>
          <div className="rcpt-status">
            <span className="rcpt-check">✓</span>
            <div>
              <b>PAID</b>
              <span>{new Date(proof.issued_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* title */}
        <div className="rcpt-title">
          <div className="rcpt-eyebrow">Official receipt</div>
          <h1>Payment Confirmed</h1>
          <p className="muted">Thank you for choosing HavenBnbs.</p>
        </div>

        {/* ref + amount */}
        <div className="rcpt-hero">
          <div>
            <span className="rcpt-label">Reference</span>
            <div className="rcpt-ref">{proof.reference}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span className="rcpt-label">Amount paid</span>
            <div className="rcpt-amount">KES {Number(proof.amount).toLocaleString()}</div>
          </div>
        </div>

        {/* details */}
        <div className="rcpt-grid">
          <Row label="Guest" value={guest.name} />
          <Row label="Email" value={guest.email} />
          <Row label="Apartment" value={apartment.name} />
          <Row label="Location" value={apartment.location} />
          <Row label="Check-in" value={booking.check_in} />
          <Row label="Check-out" value={booking.check_out} />
          <Row label="Nights" value={nights} />
          <Row label="Guests" value={booking.guests} />
          <Row label="Booking" value={"#" + booking.id} />
          <Row label="Payment method" value={prettyMethod(proof.method)} />
          {proof.mpesa_receipt && (
            <Row label="M-PESA receipt" value={proof.mpesa_receipt} />
          )}
        </div>

        {/* line item */}
        <div className="rcpt-lines">
          <div className="rcpt-line">
            <span>{apartment.name} — {nights} night{nights !== 1 ? "s" : ""} × KES {Number(apartment.nightly_price).toLocaleString()}</span>
            <b>KES {Number(booking.total_amount).toLocaleString()}</b>
          </div>
          <div className="rcpt-line total">
            <span>Total paid</span>
            <b>KES {Number(proof.amount).toLocaleString()}</b>
          </div>
        </div>

        {/* footer */}
        <div className="rcpt-foot">
          <div>
            <div className="rcpt-label">Issued</div>
            <div>{new Date(proof.issued_at).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="rcpt-label">HavenBnbs</div>
            <div>Accommodation • Short stays • Experiences</div>
          </div>
        </div>

        <div className="rcpt-actions no-print">
          <button className="btn primary" onClick={() => window.print()}>Print / Save as PDF</button>
          <Link to="/account" className="btn">Back to bookings</Link>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }) {
  return (
    <div className="rcpt-row">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function prettyMethod(m) {
  if (m === "mpesa") return "M-PESA";
  if (m === "on_arrival") return "On arrival";
  return m.charAt(0).toUpperCase() + m.slice(1);
}
