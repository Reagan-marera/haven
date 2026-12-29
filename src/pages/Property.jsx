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

  // phone edit
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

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

  const savePhone = async () => {
    if (!/^(\+?254|0)7\d{8}$/.test(phoneInput.replace(/\s/g, ""))) {
      toast("Enter a valid Kenyan phone: 2547XXXXXXXX or 07XXXXXXXX", "err");
      return;
    }
    setSavingPhone(true);
    try {
      const d = await api("PATCH", "/api/auth/update-phone", token, { phone: phoneInput });
      toast("Phone updated", "ok");
      setEditingPhone(false);
      // update local user state — reload to reflect new phone
      window.location.reload();
    } catch (e) {
      toast(e.message, "err");
    }
    setSavingPhone(false);
  };

  const book = async () => {
    if (!token) { nav("/login"); return; }
    if (!checkIn || !checkOut) { toast("Pick dates first", "err"); return; }
    setBusy(true);
    try {
      await api("POST", "/api/bookings", token, {
        apartment_id: apt.id,
        check_in: checkIn,
        check_out: checkOut,
        guests: Number(guests),
      });
      toast("Booking requested — pay on arrival", "ok");
      nav("/account");
    } catch (e) { toast(e.message, "err"); }
    setBusy(false);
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

          <div className="field">
            <label>Check in</label>
            <input className="input" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
          </div>
          <div className="field">
            <label>Check out</label>
            <input className="input" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
          </div>
          <div className="field">
            <label>Guests</label>
            <input className="input" type="number" min="1" max={apt.guests} value={guests} onChange={(e) => setGuests(e.target.value)} />
          </div>

          {available === false && <div className="avail no">Not available for those dates</div>}
          {available === true && <div className="avail yes">Available ✓</div>}

          {nights > 0 && (
            <div className="total">
              <span>{nights} night{nights > 1 ? "s" : ""}</span>
              <b>KES {total.toLocaleString()}</b>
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

          {/* Contact reminder with edit phone */}
          {token && (
            <div className="contact-reminder">
              {editingPhone ? (
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Update your phone number</div>
                  <input
                    className="input"
                    value={phoneInput}
                    placeholder="2547XXXXXXXX"
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn accent sm"
                      disabled={savingPhone}
                      onClick={savePhone}
                    >
                      {savingPhone ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => setEditingPhone(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  Host will contact <b>{user?.phone || "you"}</b> · {user?.email}{" "}
                  <button
                    type="button"
                    className="btn ghost sm"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={() => {
                      setPhoneInput(user?.phone || "");
                      setEditingPhone(true);
                    }}
                  >
                    Edit phone
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="pay-note">
            <strong>Book now, pay on arrival.</strong> Settle directly with the host when you check in — no upfront payment required.
          </div>
        </aside>
      </div>
    </section>
  );
}
