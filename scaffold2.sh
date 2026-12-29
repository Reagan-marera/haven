#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
mkdir -p src/pages/admin

# ---------- App.jsx ----------
cat > src/App.jsx <<'EOF'
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import Explore from "./pages/Explore.jsx";
import Location from "./pages/Location.jsx";
import Property from "./pages/Property.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Account from "./pages/Account.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import Contact from "./pages/Contact.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import AdminDashboard from "./pages/admin/Dashboard.jsx";
import AdminUsers from "./pages/admin/Users.jsx";
import AdminLocations from "./pages/admin/Locations.jsx";
import AdminApartments from "./pages/admin/Apartments.jsx";
import AdminBookings from "./pages/admin/Bookings.jsx";

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main className="page"><Outlet /></main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/locations/:slug" element={<Location />} />
        <Route path="/apartments/:slug" element={<Property />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
        <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute roles={["admin", "super_admin"]}><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="locations" element={<AdminLocations />} />
        <Route path="apartments" element={<AdminApartments />} />
        <Route path="bookings" element={<AdminBookings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
EOF

# ---------- Home.jsx ----------
cat > src/pages/Home.jsx <<'EOF'
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import SearchBar from "../components/SearchBar.jsx";
import PropertyCard from "../components/PropertyCard.jsx";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    api("GET", "/api/apartments", null).then((d) => setFeatured(d.apartments.slice(0, 6))).catch(() => {});
    api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="eyebrow">Accommodation • Short stays • Experiences</div>
          <h1>Stay somewhere you’ll remember.</h1>
          <p>Curated apartments in Ngong, Zambia and Ongata Rongai. Beautiful spaces, simple booking.</p>
          <SearchBar variant="hero" />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Explore by location</h2>
          <p className="muted">Pick a place and see what’s available.</p>
        </div>
        <div className="grid cols-3">
          {locations.map((l) => (
            <Link key={l.id} to={"/locations/" + l.slug} className="loc-card">
              <div className="loc-name">{l.name}</div>
              <div className="loc-desc">{l.description || "Stays in " + l.name}</div>
              <div className="loc-cta">Browse stays →</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Featured stays</h2>
          <p className="muted">A taste of what’s waiting.</p>
        </div>
        {featured.length === 0 ? (
          <div className="empty">No apartments yet — check back soon.</div>
        ) : (
          <div className="grid cols-3">
            {featured.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}
          </div>
        )}
        <div style={{ textAlign: "center", marginTop: 28 }}>
          <Link to="/explore" className="btn primary">See all stays</Link>
        </div>
      </section>
    </>
  );
}
EOF

# ---------- Explore.jsx ----------
cat > src/pages/Explore.jsx <<'EOF'
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import PropertyCard from "../components/PropertyCard.jsx";

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const [apartments, setApartments] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const location = params.get("location") || "";
  const guests = params.get("guests") || "";
  const q = params.get("q") || "";

  useEffect(() => {
    api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (location) qs.set("location", location);
    if (guests) qs.set("guests", guests);
    if (q) qs.set("q", q);
    api("GET", "/api/apartments" + (qs.toString() ? "?" + qs : ""), null)
      .then((d) => setApartments(d.apartments))
      .catch(() => setApartments([]))
      .finally(() => setLoading(false));
  }, [location, guests, q]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next);
  };

  return (
    <>
      <section className="page-hero">
        <h1>Explore stays</h1>
        <p>All available apartments, in one place.</p>
      </section>

      <section className="section">
        <div className="filters">
          <select value={location} onChange={(e) => setParam("location", e.target.value)}>
            <option value="">All locations</option>
            {locations.map((l) => <option key={l.id} value={l.slug}>{l.name}</option>)}
          </select>
          <input placeholder="Search by name…" defaultValue={q}
            onKeyDown={(e) => { if (e.key === "Enter") setParam("q", e.target.value); }} />
          <input type="number" min="1" placeholder="Guests" defaultValue={guests}
            onBlur={(e) => setParam("guests", e.target.value)} />
        </div>

        {loading ? (
          <div className="empty">Loading stays…</div>
        ) : apartments.length === 0 ? (
          <div className="empty"><div className="big">No matches</div>Try clearing filters or picking another location.</div>
        ) : (
          <div className="grid cols-3">
            {apartments.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}
          </div>
        )}
      </section>
    </>
  );
}
EOF

# ---------- Location.jsx ----------
cat > src/pages/Location.jsx <<'EOF'
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import PropertyCard from "../components/PropertyCard.jsx";

export default function Location() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api("GET", "/api/locations/" + slug, null)
      .then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="empty">Loading…</div>;
  if (!data) return <div className="empty"><div className="big">Location not found</div><Link to="/explore">Back to explore</Link></div>;

  return (
    <>
      <section className="page-hero">
        <div className="eyebrow">Location</div>
        <h1>{data.location.name}</h1>
        <p>{data.location.description || "Beautiful stays in " + data.location.name}</p>
      </section>
      <section className="section">
        {data.apartments.length === 0 ? (
          <div className="empty"><div className="big">No apartments here yet</div>Check another location.</div>
        ) : (
          <div className="grid cols-3">
            {data.apartments.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}
          </div>
        )}
      </section>
    </>
  );
}
EOF

# ---------- Property.jsx ----------
cat > src/pages/Property.jsx <<'EOF'
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, fileUrl } from "../api";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Property() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { token } = useAuth();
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

  useEffect(() => {
    setLoading(true);
    api("GET", "/api/apartments/" + slug, null)
      .then((d) => {
        setApt(d.apartment);
        return api("GET", "/api/reviews/apartment/" + d.apartment.id, null);
      })
      .then(setReviews).catch(() => setApt(null)).finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!apt || !checkIn || !checkOut) { setAvailable(null); return; }
    api("GET", `/api/apartments/${apt.id}/availability?check_in=${checkIn}&check_out=${checkOut}`, null)
      .then((d) => setAvailable(d.available)).catch(() => setAvailable(null));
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
      await api("POST", "/api/bookings", token, {
        apartment_id: apt.id, check_in: checkIn, check_out: checkOut, guests: Number(guests),
      });
      toast("Booking requested — awaiting approval", "ok");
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
          <div className="prop-meta">{apt.location} · {apt.guests} guests · {apt.bedrooms} bed · {apt.bathrooms} bath</div>
        </div>
        <button className="btn ghost sm" onClick={addWishlist}>♡ Save</button>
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
        </div>

        <aside className="booking-card">
          <div className="price-line">KES {Number(apt.nightly_price).toLocaleString()}<span> / night</span></div>
          <div className="field"><label>Check in</label><input className="input" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></div>
          <div className="field"><label>Check out</label><input className="input" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></div>
          <div className="field"><label>Guests</label><input className="input" type="number" min="1" max={apt.guests} value={guests} onChange={(e) => setGuests(e.target.value)} /></div>
          {available === false && <div className="avail no">Not available for those dates</div>}
          {available === true && <div className="avail yes">Available ✓</div>}
          {nights > 0 && <div className="total"><span>{nights} night{nights > 1 ? "s" : ""}</span><b>KES {total.toLocaleString()}</b></div>}
          <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy || available === false} onClick={book}>
            {busy ? "Requesting…" : "Book now"}
          </button>
          <p className="muted" style={{ marginTop: 10, textAlign: "center" }}>Payment via M-PESA — coming soon.</p>
        </aside>
      </div>
    </section>
  );
}
EOF

# ---------- Login.jsx ----------
cat > src/pages/Login.jsx <<'EOF'
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast("Welcome back, " + u.name);
      nav(["admin", "super_admin"].includes(u.role) ? "/admin" : "/account");
    } catch (err) { toast(err.message, "err"); }
    setBusy(false);
  };

  return (
    <section className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Sign in</h1>
        <p className="muted">Welcome back to HavenBnbs.</p>
        <div className="field"><label>Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
        <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>New here? <Link to="/register"><b>Create an account</b></Link></p>
      </form>
    </section>
  );
}
EOF

# ---------- Register.jsx ----------
cat > src/pages/Register.jsx <<'EOF'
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
        <div className="field"><label>Full name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
        <div className="field"><label>Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
        <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>Already have an account? <Link to="/login"><b>Sign in</b></Link></p>
      </form>
    </section>
  );
}
EOF

# ---------- Account.jsx ----------
cat > src/pages/Account.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Account() {
  const { token, user } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api("GET", "/api/bookings/mine", token)
      .then((d) => setBookings(d.bookings))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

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
      <section className="page-hero"><h1>Hello, {user?.name}</h1><p>{user?.email}</p></section>
      <section className="section">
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
                    <div className="pill ${b.status}"><span className={"pill " + b.status}>{b.status}</span></div>
                    <div className="muted" style={{ marginTop: 6 }}>KES {Number(b.total_amount).toLocaleString()}</div>
                  </div>
                </div>
                {["pending", "approved"].includes(b.status) && (
                  <div style={{ marginTop: 12 }}>
                    <button className="btn danger sm" onClick={() => cancel(b)}>Cancel booking</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
EOF

# ---------- Wishlist.jsx ----------
cat > src/pages/Wishlist.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth.jsx";
import PropertyCard from "../components/PropertyCard.jsx";

export default function Wishlist() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("GET", "/api/wishlist", token)
      .then((d) => setItems(d.wishlist))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="page-hero"><h1>Wishlist</h1><p>Stays you’ve saved for later.</p></section>
      <section className="section">
        {loading ? <div className="empty">Loading…</div> : items.length === 0 ? (
          <div className="empty"><div className="big">Nothing saved yet</div>Tap ♡ Save on any apartment.</div>
        ) : (
          <div className="grid cols-3">
            {items.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}
          </div>
        )}
      </section>
    </>
  );
}
EOF

# ---------- Contact.jsx ----------
cat > src/pages/Contact.jsx <<'EOF'
export default function Contact() {
  return (
    <section className="section contact">
      <div className="eyebrow">Contact</div>
      <h1>Talk to HavenBnbs</h1>
      <p className="muted">Questions about a stay? We reply fast on WhatsApp.</p>
      <div className="contact-actions">
        <a className="btn accent" href="https://wa.me/254700000000" target="_blank" rel="noreferrer">WhatsApp us</a>
        <a className="btn" href="mailto:hello@havenbnbs.co.ke">Email</a>
      </div>
    </section>
  );
}
EOF

echo "✅ part 2 done (App + public pages)"
