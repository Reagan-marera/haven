import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, fileUrl } from "../api";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

const PHONE_RE = /^(\+?254|0)(7|1)\d{8}$/;

export default function Property() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { token, user } = useAuth();
  const toast = useToast();

  const [apt, setApt] = useState(null);
  const [reviews, setReviews] = useState({ reviews: [], average_rating: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [available, setAvailable] = useState(null);
  const [busy, setBusy] = useState(false);

  const [booking, setBooking] = useState(null);
  const [phone, setPhone] = useState(user?.phone || "");
  const [paying, setPaying] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [reviewBookingId, setReviewBookingId] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadAll = () => {
    setLoading(true);
    api("GET", "/api/apartments/" + slug, null)
      .then((d) => {
        setApt(d.apartment);
        return api("GET", "/api/reviews/apartment/" + d.apartment.id, null);
      })
      .then(setReviews)
      .catch(() => setApt(null))
      .finally(() => setLoading(false));
  };
  useEffect(() => { loadAll(); }, [slug]);

  useEffect(() => {
    if (!token) return;
    api("GET", "/api/reviews/mine", token)
      .then((d) => setMyBookings(d.bookings))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!apt || !checkIn || !checkOut) { setAvailable(null); return; }
    api("GET", `/api/apartments/${apt.id}/availability?check_in=${checkIn}&check_out=${checkOut}`, null)
      .then((d) => setAvailable(d.available))
      .catch(() => setAvailable(null));
  }, [apt, checkIn, checkOut]);

  const nights = (() => {
    if (!checkIn || !checkOut) return 0;
    return Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
  })();
  const total = apt ? nights * Number(apt.nightly_price) : 0;

  const book = async () => {
    if (!token) { nav("/login"); return; }
    if (!checkIn || !checkOut) { toast("Pick dates first", "err"); return; }
    setBusy(true);
    try {
      const d = await api("POST", "/api/bookings", token, {
        apartment_id: apt.id,
        check_in: checkIn,
        check_out: checkOut,
        guests: Number(guests),
      });
      setBooking(d.booking);
      toast("Booking created — pay now or on arrival", "ok");
    } catch (e) { toast(e.message, "err"); }
    setBusy(false);
  };

  const payNow = async () => {
    if (!booking) return;
    const clean = phone.replace(/[\s-]/g, "");
    if (!PHONE_RE.test(clean)) {
      toast("Enter a valid phone: 07…, 01… or 254…", "err");
      return;
    }
    setPaying(true);
    try {
      await api("POST", "/api/payments/stk-push", token, { booking_id: booking.id, phone: clean });
      toast("STK sent — enter your M-PESA PIN");

      let tries = 0;
      const timer = setInterval(async () => {
        tries++;
        try {
          const d = await api("GET", "/api/payments/status/" + booking.id, token);
          if (d.status === "paid") {
            clearInterval(timer);
            setPaying(false);
            setBooking({ ...booking, status: "paid", mpesa_receipt: d.mpesa_receipt });
            toast("Payment confirmed ✓ — receipt emailed", "ok");
          } else if (tries >= 20) {
            clearInterval(timer);
            setPaying(false);
            toast("Still waiting — check My bookings", "err");
          }
        } catch { clearInterval(timer); setPaying(false); }
      }, 3000);
    } catch (e) { setPaying(false); toast(e.message, "err"); }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!token) { nav("/login"); return; }
    if (!reviewBookingId) { toast("Pick a booking to review", "err"); return; }
    setSubmittingReview(true);
    try {
      await api("POST", "/api/reviews", token, {
        booking_id: Number(reviewBookingId),
        rating: Number(rating),
        comment,
      });
      toast("Review submitted — thank you!", "ok");
      setComment(""); setRating(5); setReviewBookingId("");
      loadAll();
    } catch (e) { toast(e.message, "err"); }
    setSubmittingReview(false);
  };

  if (loading) return <div className="empty">Loading…</div>;
  if (!apt) return <div className="empty"><div className="big">Not found</div><Link to="/explore">Back</Link></div>;

  const photos = apt.photos || [];
  const aptBookings = myBookings.filter((b) => b.apartment_id === apt.id);

  return (
    <section className="section prop">
      <Link to="/explore" className="muted">← All stays</Link>

      <div className="prop-head">
        <div>
          <h1>{apt.name}</h1>
          <div className="prop-meta">
            {apt.location} · {apt.guests} guests · {apt.bedrooms} bed · {apt.bathrooms} bath
          </div>
        </div>
      </div>

      <div className="gallery">
        <div className="gallery-main" style={{ backgroundImage: photos[activePhoto] ? `url(${fileUrl(photos[activePhoto].url)})` : "none" }}>
          {photos.length === 0 && <div className="gallery-empty">No photo yet</div>}
        </div>
        {photos.length > 1 && (
          <div className="gallery-thumbs">
            {photos.map((p, i) => (
              <button key={p.id} className={"thumb" + (i === activePhoto ? " active" : "")}
                style={{ backgroundImage: `url(${fileUrl(p.url)})` }} onClick={() => setActivePhoto(i)} />
            ))}
          </div>
        )}
      </div>

      <div className="prop-body">
        <div>
          <p className="prop-desc">{apt.description || "Beautiful short stay."}</p>

          {reviews.count > 0 && (
            <div className="reviews">
              <div className="section-title">★ {reviews.average_rating} · {reviews.count} review{reviews.count > 1 ? "s" : ""}</div>
              {reviews.reviews.slice(0, 5).map((r) => (
                <div key={r.id} className="review">
                  <div className="review-rating">{"★".repeat(r.rating)}</div>
                  <div>{r.comment || "No comment."}</div>
                </div>
              ))}
            </div>
          )}

          {token && (
            <div className="card" style={{ marginTop: 24 }}>
              <div className="section-title" style={{ fontSize: 20 }}>Leave a review</div>
              {aptBookings.length === 0 ? (
                <p className="muted">You can leave a review after your booking is paid or approved.</p>
              ) : (
                <form onSubmit={submitReview}>
                  <div className="row">
                    <div className="field">
                      <label>Booking</label>
                      <select className="input" value={reviewBookingId}
                        onChange={(e) => setReviewBookingId(e.target.value)} required>
                        <option value="">Select a booking…</option>
                        {aptBookings.map((b) => (
                          <option key={b.id} value={b.id}>
                            #{b.id} · {b.check_in} → {b.check_out} · {b.status}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Rating</label>
                      <select className="input" value={rating} onChange={(e) => setRating(e.target.value)}>
                        <option value="5">★★★★★ — Excellent</option>
                        <option value="4">★★★★ — Good</option>
                        <option value="3">★★★ — Okay</option>
                        <option value="2">★★ — Poor</option>
                        <option value="1">★ — Bad</option>
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label>Remark</label>
                    <textarea className="input" value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="How was your stay?" />
                  </div>
                  <button className="btn accent" disabled={submittingReview}>
                    {submittingReview ? "Submitting…" : "Submit review"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <aside className="booking-card">
          <div className="price-line">KES {Number(apt.nightly_price).toLocaleString()}<span> / night</span></div>

          <div className="field"><label>Check in</label><input className="input" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></div>
          <div className="field"><label>Check out</label><input className="input" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></div>
          <div className="field"><label>Guests</label><input className="input" type="number" min="1" max={apt.guests} value={guests} onChange={(e) => setGuests(e.target.value)} /></div>

          {available === false && <div className="avail no">Not available for those dates</div>}
          {available === true && <div className="avail yes">Available ✓</div>}

          {nights > 0 && <div className="total"><span>{nights} night{nights > 1 ? "s" : ""}</span><b>KES {total.toLocaleString()}</b></div>}

          {!booking ? (
            <>
              {token && (
                <div className="contact-reminder">
                  Host will contact <b>{user?.phone || "you"}</b> · {user?.email}
                </div>
              )}
              <button className="btn accent" style={{ width: "100%", justifyContent: "center" }}
                disabled={busy || available === false} onClick={book}>
                {busy ? "Requesting…" : "Book now"}
              </button>
            </>
          ) : (
            <div style={{ marginTop: 16 }}>
              <div className="section-title" style={{ fontSize: 18 }}>Complete payment</div>

              {booking.status === "paid" ? (
                <div className="avail yes">
                  Paid ✓ {booking.mpesa_receipt ? `· Receipt ${booking.mpesa_receipt}` : ""}
                </div>
              ) : (
                <>
                  <div className="field">
                    <label>M-PESA phone (07…, 01… or 254…)</label>
                    <input className="input" value={phone} placeholder="07XXXXXXXX"
                      onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <button className="btn accent" style={{ width: "100%", justifyContent: "center" }}
                    disabled={paying} onClick={payNow}>
                    {paying ? "Waiting for PIN…" : "Pay Now with M-PESA"}
                  </button>
                  <p className="muted" style={{ marginTop: 10, textAlign: "center" }}>
                    Or pay on arrival — the host will confirm.
                  </p>
                </>
              )}

              <p className="muted" style={{ marginTop: 10 }}>
                Booking #{booking.id} · {booking.status}
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}