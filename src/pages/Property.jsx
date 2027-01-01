import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, fileUrl } from "../api";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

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
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setLoading(true);
    api("GET", "/api/apartments/" + slug, null)
      .then((d) => {
        setApt(d.apartment);
        return api("GET", "/api/reviews/apartment/" + d.apartment.id, null);
      })
      .then(setReviews)
      .catch(() => setApt(null))
      .finally(() => setLoading(false));
  }, [slug]);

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
      toast("Booking created — complete payment or pay on arrival", "ok");
    } catch (e) { toast(e.message, "err"); }
    setBusy(false);
  };

  const sendStk = async () => {
    if (!booking) return;
    if (!phone) { toast("Enter your M-PESA phone first", "err"); return; }
    setPaying(true);
    try {
      await api("POST", "/api/payments/stk-push", token, { booking_id: booking.id, phone });
      toast("STK sent — enter your M-PESA PIN on your phone", "ok");
      setCooldownUntil(Date.now() + 60000);

      let tries = 0;
      const timer = setInterval(async () => {
        tries++;
        try {
          const d = await api("GET", "/api/payments/status/" + booking.id, token);
          if (d.status === "paid") {
            clearInterval(timer);
            setPaying(false);
            setBooking({ ...booking, status: "paid", mpesa_receipt: d.mpesa_receipt, paid_amount: d.paid_amount });
            toast("Payment confirmed ✓", "ok");
          } else if (tries >= 60) {
            clearInterval(timer);
            setPaying(false);
            toast("Still waiting — hit Check status or refresh", "err");
          }
        } catch {
          clearInterval(timer);
          setPaying(false);
        }
      }, 3000);
    } catch (e) {
      setPaying(false);
      toast(e.data?.error || e.message || "STK failed", "err");
    }
  };

  const checkStatus = async () => {
    if (!booking) return;
    setChecking(true);
    try {
      const d = await api("GET", "/api/payments/status/" + booking.id, token);
      if (d.status === "paid") {
        toast("Payment confirmed ✓ " + (d.mpesa_receipt || ""), "ok");
        setBooking({ ...booking, status: "paid", mpesa_receipt: d.mpesa_receipt, paid_amount: d.paid_amount });
      } else {
        toast("Still pending — status: " + d.status, "err");
      }
    } catch (e) { toast(e.message || "Status check failed", "err"); }
    setChecking(false);
  };

  const addWishlist = async () => {
    if (!token) { nav("/login"); return; }
    try {
      await api("POST", "/api/wishlist/" + apt.id, token);
      toast("Saved to wishlist", "ok");
    } catch (e) { toast(e.message, "err"); }
  };

  if (loading) return <div className="empty">Loading…</div>;
  if (!apt) return <div className="empty"><div className="big">Not found</div><Link to="/explore">Back</Link></div>;

  const photos = apt.photos || [];
  const cdLeft = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
  const isPaid = booking?.status === "paid";
  const hasReceipt = !!booking?.mpesa_receipt;
  const canPay = !isPaid && !hasReceipt && (booking?.status === "approved" || booking?.status === "pending");
  const hasPendingStk = !!booking?.mpesa_checkout_id && canPay;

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
        <button className="btn ghost sm" onClick={addWishlist}>♡ Save</button>
      </div>

      <div className="gallery">
        <div
          className="gallery-main"
          style={{
            backgroundImage: photos[activePhoto]
              ? `url(${fileUrl(photos[activePhoto].url)})`
              : "none",
          }}
        >
          {photos.length === 0 && <div className="gallery-empty">No photo yet</div>}
        </div>
        {photos.length > 1 && (
          <div className="gallery-thumbs">
            {photos.map((p, i) => (
              <button
                key={p.id}
                className={"thumb" + (i === activePhoto ? " active" : "")}
                style={{ backgroundImage: `url(${fileUrl(p.url)})` }}
                onClick={() => setActivePhoto(i)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="prop-body">
        <div>
          <p className="prop-desc">{apt.description || "Beautiful short stay."}</p>

          {reviews.count > 0 && (
            <div className="reviews">
              <div className="section-title">
                ★ {reviews.average_rating} · {reviews.count} review{reviews.count > 1 ? "s" : ""}
              </div>
              {reviews.reviews.slice(0, 5).map((r) => (
                <div key={r.id} className="review">
                  <div className="review-rating">{"★".repeat(r.rating)}</div>
                  <div>{r.comment || "No comment."}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="booking-card">
          <div className="price-line">
            KES {Number(apt.nightly_price).toLocaleString()}<span> / night</span>
          </div>

          <div className="field"><label>Check in</label>
            <input className="input" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></div>
          <div className="field"><label>Check out</label>
            <input className="input" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></div>
          <div className="field"><label>Guests</label>
            <input className="input" type="number" min="1" max={apt.guests} value={guests} onChange={(e) => setGuests(e.target.value)} /></div>

          {available === false && <div className="avail no">Not available for those dates</div>}
          {available === true && <div className="avail yes">Available ✓</div>}

          {nights > 0 && (
            <div className="total">
              <span>{nights} night{nights > 1 ? "s" : ""}</span>
              <b>KES {total.toLocaleString()}</b>
            </div>
          )}

          {!booking ? (
            <>
              {token && (
                <div className="contact-reminder">
                  Host will contact <b>{user?.phone || "you"}</b> · {user?.email}
                </div>
              )}
              <button
                className="btn accent"
                style={{ width: "100%", justifyContent: "center" }}
                disabled={busy || available === false}
                onClick={book}
              >
                {busy ? "Requesting…" : "Book now"}
              </button>
              <p className="muted" style={{ marginTop: 10, textAlign: "center" }}>
                Pay now via M-PESA, or pay on arrival.
              </p>
            </>
          ) : (
            <div style={{ marginTop: 16 }}>
              <div className="section-title" style={{ fontSize: 18 }}>Complete payment</div>

              {(isPaid || hasReceipt) ? (
                <div className="avail yes">
                  Paid ✓ {booking.mpesa_receipt ? `· Receipt ${booking.mpesa_receipt}` : ""}
                  {isPaid && (
                    <>
                      {" "}
                      <Link to={"/proof/" + booking.id} className="btn sm" style={{ marginLeft: 8 }}>View proof</Link>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="field">
                    <label>M-PESA phone</label>
                    <input
                      className="input"
                      value={phone}
                      placeholder="2547XXXXXXXX"
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  {canPay && (
                    <button
                      className="btn accent"
                      style={{ width: "100%", justifyContent: "center" }}
                      disabled={paying || cdLeft > 0}
                      onClick={sendStk}
                    >
                      {paying
                        ? "Waiting for PIN…"
                        : cdLeft > 0
                          ? `Resend in ${cdLeft}s`
                          : hasPendingStk
                            ? "Resend STK prompt"
                            : "Pay with M-PESA"}
                    </button>
                  )}

                  {hasPendingStk && canPay && (
                    <button
                      className="btn"
                      style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
                      disabled={checking}
                      onClick={checkStatus}
                    >
                      {checking ? "Checking…" : "Check status"}
                    </button>
                  )}

                  <p className="muted" style={{ marginTop: 10, textAlign: "center" }}>
                    Or pay on arrival — the host will confirm when you check in.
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
