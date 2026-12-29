#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
mkdir -p src/components src/pages/admin

# ---------- vite config ----------
cat > vite.config.js <<'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://127.0.0.1:5000',
      '/uploads': 'http://127.0.0.1:5000',
    },
  },
})
EOF

# ---------- index.html ----------
cat > index.html <<'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HavenBnbs — Accommodation • Short Stays • Experiences</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
EOF

# ---------- main.jsx ----------
cat > src/main.jsx <<'EOF'
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";
import { ToastProvider } from "./components/Toast.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
EOF

# ---------- api.js ----------
cat > src/api.js <<'EOF'
const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function fileUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return API + path;
}

export async function api(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { data, status: res.status });
  return data;
}
EOF

# ---------- auth.jsx ----------
cat > src/auth.jsx <<'EOF'
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("hb_token") || "");
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!token) { setReady(true); return; }
    api("GET", "/api/auth/me", token)
      .then((d) => setUser(d.user))
      .catch(() => { localStorage.removeItem("hb_token"); setToken(""); })
      .finally(() => setReady(true));
  }, [token]);

  const login = useCallback(async (email, password) => {
    const d = await api("POST", "/api/auth/login", null, { email, password });
    localStorage.setItem("hb_token", d.access_token);
    setToken(d.access_token);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (payload) => {
    const d = await api("POST", "/api/auth/register", null, payload);
    return d.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("hb_token");
    setToken("");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
EOF

# ---------- Toast.jsx ----------
cat > src/components/Toast.jsx <<'EOF'
import { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={"toast " + t.type}>{t.msg}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() { return useContext(ToastContext); }
EOF

# ---------- ProtectedRoute.jsx ----------
cat > src/components/ProtectedRoute.jsx <<'EOF'
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function ProtectedRoute({ children, roles }) {
  const { token, user, ready } = useAuth();
  if (!ready) return <div className="loading-page">Loading…</div>;
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
EOF

# ---------- Navbar.jsx ----------
cat > src/components/Navbar.jsx <<'EOF'
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => { logout(); navigate("/"); };

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">H</span>
          <span className="brand-name">Haven<span>Bnbs</span></span>
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/explore">Explore stays</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="nav-actions">
          {token ? (
            <>
              {user && ["admin","super_admin"].includes(user.role) && (
                <Link to="/admin" className="btn ghost sm">Admin</Link>
              )}
              <Link to="/wishlist" className="btn ghost sm">Wishlist</Link>
              <Link to="/account" className="btn sm">{user?.name?.split(" ")[0] || "Account"}</Link>
              <button className="btn ghost sm" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost sm">Sign in</Link>
              <Link to="/register" className="btn primary sm">Join</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
EOF

# ---------- Footer.jsx ----------
cat > src/components/Footer.jsx <<'EOF'
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="brand">
            <span className="brand-mark">H</span>
            <span className="brand-name">Haven<span>Bnbs</span></span>
          </div>
          <p className="muted" style={{ marginTop: 12, maxWidth: 320 }}>
            Accommodation • Short stays • Experiences.
          </p>
        </div>
        <div className="footer-cols">
          <div>
            <div className="footer-title">Explore</div>
            <Link to="/explore">All stays</Link>
            <Link to="/locations/ngong">Ngong</Link>
            <Link to="/locations/zambia">Zambia</Link>
            <Link to="/locations/ongata-rongai">Ongata Rongai</Link>
          </div>
          <div>
            <div className="footer-title">Account</div>
            <Link to="/account">My bookings</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Join</Link>
          </div>
          <div>
            <div className="footer-title">Contact</div>
            <Link to="/contact">Get in touch</Link>
          </div>
        </div>
      </div>
      <div className="footer-base">© {new Date().getFullYear()} HavenBnbs. All rights reserved.</div>
    </footer>
  );
}
EOF

# ---------- SearchBar.jsx ----------
cat > src/components/SearchBar.jsx <<'EOF'
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function SearchBar({ variant = "hero" }) {
  const nav = useNavigate();
  const [locations, setLocations] = useState([]);
  const [location, setLocation] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("");

  useEffect(() => {
    api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {});
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (location) p.set("location", location);
    if (guests) p.set("guests", guests);
    if (checkIn) p.set("check_in", checkIn);
    if (checkOut) p.set("check_out", checkOut);
    nav("/explore" + (p.toString() ? "?" + p : ""));
  };

  return (
    <form className={"searchbar " + variant} onSubmit={submit}>
      <div className="sb-field">
        <label>Location</label>
        <select value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="">Anywhere</option>
          {locations.map((l) => <option key={l.id} value={l.slug}>{l.name}</option>)}
        </select>
      </div>
      <div className="sb-field">
        <label>Check in</label>
        <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
      </div>
      <div className="sb-field">
        <label>Check out</label>
        <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </div>
      <div className="sb-field">
        <label>Guests</label>
        <input type="number" min="1" placeholder="Any" value={guests} onChange={(e) => setGuests(e.target.value)} />
      </div>
      <button className="btn accent sb-submit">Search</button>
    </form>
  );
}
EOF

# ---------- PropertyCard.jsx ----------
cat > src/components/PropertyCard.jsx <<'EOF'
import { Link } from "react-router-dom";
import { fileUrl } from "../api";

export default function PropertyCard({ apt }) {
  const cover = apt.photos?.[0]?.url ? fileUrl(apt.photos[0].url) : null;
  return (
    <Link to={"/apartments/" + apt.slug} className="pcard">
      <div className="pcard-img" style={{ backgroundImage: cover ? `url(${cover})` : "none" }}>
        {!cover && <div className="pcard-placeholder">No photo yet</div>}
      </div>
      <div className="pcard-body">
        <div className="pcard-top">
          <span className="pcard-name">{apt.name}</span>
          <span className="pcard-loc">{apt.location}</span>
        </div>
        <p className="pcard-desc">{apt.description || "Beautiful short stay."}</p>
        <div className="pcard-foot">
          <span className="pcard-price">KES {Number(apt.nightly_price).toLocaleString()}<span> / night</span></span>
          <span className="pcard-cta">View →</span>
        </div>
      </div>
    </Link>
  );
}
EOF

echo "✅ part 1 done (config, api, auth, components)"

# ============ Home.jsx ============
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
      <section className="hero"><div className="hero-inner">
        <div className="eyebrow">Accommodation • Short stays • Experiences</div>
        <h1>Stay somewhere you’ll remember.</h1>
        <p>Curated apartments in Ngong, Zambia and Ongata Rongai. Beautiful spaces, simple booking.</p>
        <SearchBar variant="hero" />
      </div></section>
      <section className="section">
        <div className="section-head"><h2>Explore by location</h2><p className="muted">Pick a place and see what’s available.</p></div>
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
        <div className="section-head"><h2>Featured stays</h2><p className="muted">A taste of what’s waiting.</p></div>
        {featured.length === 0 ? <div className="empty">No apartments yet — check back soon.</div> : (
          <div className="grid cols-3">{featured.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}</div>
        )}
        <div style={{ textAlign: "center", marginTop: 28 }}><Link to="/explore" className="btn primary">See all stays</Link></div>
      </section>
    </>
  );
}
EOF

# ============ Explore.jsx ============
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
  useEffect(() => { api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (location) qs.set("location", location);
    if (guests) qs.set("guests", guests);
    if (q) qs.set("q", q);
    api("GET", "/api/apartments" + (qs.toString() ? "?" + qs : ""), null)
      .then((d) => setApartments(d.apartments)).catch(() => setApartments([])).finally(() => setLoading(false));
  }, [location, guests, q]);
  const setParam = (k, v) => { const next = new URLSearchParams(params); if (v) next.set(k, v); else next.delete(k); setParams(next); };
  return (
    <>
      <section className="page-hero"><h1>Explore stays</h1><p>All available apartments, in one place.</p></section>
      <section className="section">
        <div className="filters">
          <select value={location} onChange={(e) => setParam("location", e.target.value)}>
            <option value="">All locations</option>
            {locations.map((l) => <option key={l.id} value={l.slug}>{l.name}</option>)}
          </select>
          <input placeholder="Search by name…" defaultValue={q} onKeyDown={(e) => { if (e.key === "Enter") setParam("q", e.target.value); }} />
          <input type="number" min="1" placeholder="Guests" defaultValue={guests} onBlur={(e) => setParam("guests", e.target.value)} />
        </div>
        {loading ? <div className="empty">Loading stays…</div> : apartments.length === 0 ? (
          <div className="empty"><div className="big">No matches</div>Try clearing filters or picking another location.</div>
        ) : (
          <div className="grid cols-3">{apartments.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}</div>
        )}
      </section>
    </>
  );
}
EOF

# ============ Location.jsx ============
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
    api("GET", "/api/locations/" + slug, null).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, [slug]);
  if (loading) return <div className="empty">Loading…</div>;
  if (!data) return <div className="empty"><div className="big">Location not found</div><Link to="/explore">Back to explore</Link></div>;
  return (
    <>
      <section className="page-hero"><div className="eyebrow">Location</div><h1>{data.location.name}</h1><p>{data.location.description || "Beautiful stays in " + data.location.name}</p></section>
      <section className="section">
        {data.apartments.length === 0 ? <div className="empty"><div className="big">No apartments here yet</div>Check another location.</div> : (
          <div className="grid cols-3">{data.apartments.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}</div>
        )}
      </section>
    </>
  );
}
EOF

# ============ Property.jsx ============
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
      .then((d) => { setApt(d.apartment); return api("GET", "/api/reviews/apartment/" + d.apartment.id, null); })
      .then(setReviews).catch(() => setApt(null)).finally(() => setLoading(false));
  }, [slug]);
  useEffect(() => {
    if (!apt || !checkIn || !checkOut) { setAvailable(null); return; }
    api("GET", `/api/apartments/${apt.id}/availability?check_in=${checkIn}&check_out=${checkOut}`, null)
      .then((d) => setAvailable(d.available)).catch(() => setAvailable(null));
  }, [apt, checkIn, checkOut]);
  const nights = (() => { if (!checkIn || !checkOut) return 0; return Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000)); })();
  const total = apt ? nights * Number(apt.nightly_price) : 0;
  const book = async () => {
    if (!token) { nav("/login"); return; }
    if (!checkIn || !checkOut) { toast("Pick dates first", "err"); return; }
    setBusy(true);
    try {
      await api("POST", "/api/bookings", token, { apartment_id: apt.id, check_in: checkIn, check_out: checkOut, guests: Number(guests) });
      toast("Booking requested — awaiting approval", "ok");
      nav("/account");
    } catch (e) { toast(e.message, "err"); }
    setBusy(false);
  };
  const addWishlist = async () => {
    if (!token) { nav("/login"); return; }
    try { await api("POST", "/api/wishlist/" + apt.id, token); toast("Saved to wishlist", "ok"); } catch (e) { toast(e.message, "err"); }
  };
  if (loading) return <div className="empty">Loading…</div>;
  if (!apt) return <div className="empty"><div className="big">Not found</div><Link to="/explore">Back</Link></div>;
  const photos = apt.photos || [];
  return (
    <section className="section prop">
      <Link to="/explore" className="muted">← All stays</Link>
      <div className="prop-head">
        <div><h1>{apt.name}</h1><div className="prop-meta">{apt.location} · {apt.guests} guests · {apt.bedrooms} bed · {apt.bathrooms} bath</div></div>
        <button className="btn ghost sm" onClick={addWishlist}>♡ Save</button>
      </div>
      <div className="gallery">
        <div className="gallery-main" style={{ backgroundImage: photos[activePhoto] ? `url(${fileUrl(photos[activePhoto].url)})` : "none" }}>
          {photos.length === 0 && <div className="gallery-empty">No photo yet</div>}
        </div>
        {photos.length > 1 && (
          <div className="gallery-thumbs">
            {photos.map((p, i) => <button key={p.id} className={"thumb" + (i === activePhoto ? " active" : "")} style={{ backgroundImage: `url(${fileUrl(p.url)})` }} onClick={() => setActivePhoto(i)} />)}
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
                <div key={r.id} className="review"><div className="review-rating">{"★".repeat(r.rating)}</div><div>{r.comment || "No comment."}</div></div>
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
          <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy || available === false} onClick={book}>{busy ? "Requesting…" : "Book now"}</button>
          <p className="muted" style={{ marginTop: 10, textAlign: "center" }}>Payment via M-PESA — coming soon.</p>
        </aside>
      </div>
    </section>
  );
}
EOF

# ============ Login.jsx ============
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
        <h1>Sign in</h1><p className="muted">Welcome back to HavenBnbs.</p>
        <div className="field"><label>Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
        <button className="btn accent" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>New here? <Link to="/register"><b>Create an account</b></Link></p>
      </form>
    </section>
  );
}
EOF

# ============ Register.jsx ============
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
        <h1>Join HavenBnbs</h1><p className="muted">Create an account to book stays.</p>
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

# ============ Account.jsx (FIXED) ============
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
    api("GET", "/api/bookings/mine", token).then((d) => setBookings(d.bookings)).catch(() => setBookings([])).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [token]);
  const cancel = async (b) => {
    if (!confirm("Cancel this booking?")) return;
    try { await api("PATCH", "/api/bookings/" + b.id + "/cancel", token); toast("Booking cancelled", "ok"); load(); } catch (e) { toast(e.message, "err"); }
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
                  <div><b>Apartment #{b.apartment_id}</b><div className="muted">{b.check_in} → {b.check_out} · {b.guests} guest(s)</div></div>
                  <div style={{ textAlign: "right" }}>
                    <span className={"pill " + b.status}>{b.status}</span>
                    <div className="muted" style={{ marginTop: 6 }}>KES {Number(b.total_amount).toLocaleString()}</div>
                  </div>
                </div>
                {["pending", "approved"].includes(b.status) && (
                  <div style={{ marginTop: 12 }}><button className="btn danger sm" onClick={() => cancel(b)}>Cancel booking</button></div>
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

# ============ Wishlist.jsx ============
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
    api("GET", "/api/wishlist", token).then((d) => setItems(d.wishlist)).catch(() => setItems([])).finally(() => setLoading(false));
  }, [token]);
  return (
    <>
      <section className="page-hero"><h1>Wishlist</h1><p>Stays you’ve saved for later.</p></section>
      <section className="section">
        {loading ? <div className="empty">Loading…</div> : items.length === 0 ? (
          <div className="empty"><div className="big">Nothing saved yet</div>Tap ♡ Save on any apartment.</div>
        ) : (
          <div className="grid cols-3">{items.map((apt) => <PropertyCard key={apt.id} apt={apt} />)}</div>
        )}
      </section>
    </>
  );
}
EOF

# ============ Contact.jsx ============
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

echo "✅ public pages written"

# ============ styles.css ============
cat > src/styles.css <<'EOF'
:root{
  --bg:#fff; --soft:#fafaf9; --ink:#1a1a1a; --ink2:#6b6b6b; --line:#ececec;
  --accent:#c8422c; --accent2:#fdf3f1; --gold:#b8893a; --ok:#1f8a4c; --err:#c0392b;
  --r:18px; --rs:10px; --sh:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.06);
  --shh:0 2px 4px rgba(0,0,0,.05),0 16px 40px rgba(0,0,0,.1);
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:var(--bg);color:var(--ink);font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
button,input,select,textarea{font-family:inherit;font-size:inherit}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}

/* nav */
.nav{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.9);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.nav-inner{max-width:1240px;margin:0 auto;padding:14px 24px;display:flex;align-items:center;gap:24px}
.brand{display:flex;align-items:center;gap:10px}
.brand-mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--accent),#e07a5f);display:grid;place-items:center;color:#fff;font-weight:700;font-size:15px}
.brand-name{font-family:'Playfair Display',serif;font-size:20px;font-weight:600;letter-spacing:-.3px}
.brand-name span{color:var(--accent)}
.nav-links{display:flex;gap:6px;margin-left:8px}
.nav-links a{padding:8px 14px;border-radius:999px;font-size:14px;font-weight:500;color:var(--ink2);transition:.18s}
.nav-links a:hover{background:var(--soft);color:var(--ink)}
.nav-links a.active{background:var(--accent2);color:var(--accent);font-weight:600}
.nav-actions{margin-left:auto;display:flex;gap:8px;align-items:center}
@media(max-width:860px){.nav-links{display:none}.nav-inner{padding:12px 16px}}

/* buttons */
.btn{padding:10px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);font-weight:500;font-size:13px;cursor:pointer;transition:.18s;display:inline-flex;align-items:center;gap:6px}
.btn:hover{border-color:#d6d6d6;transform:translateY(-1px)}
.btn.primary{background:var(--ink);color:#fff;border-color:var(--ink)}
.btn.primary:hover{background:#000}
.btn.accent{background:var(--accent);color:#fff;border-color:var(--accent)}
.btn.accent:hover{background:#b03a26}
.btn.danger{color:var(--err);border-color:#f3d6d2}
.btn.danger:hover{background:#fdf3f1;border-color:var(--err)}
.btn.ghost{border-color:transparent;background:transparent;color:var(--ink2)}
.btn.ghost:hover{color:var(--ink);background:#f5f5f4}
.btn.sm{padding:6px 12px;font-size:12px}
.btn:disabled{opacity:.45;cursor:not-allowed;transform:none}

/* layout */
.page{min-height:70vh}
.section{max-width:1240px;margin:0 auto;padding:56px 24px}
.section-head{margin-bottom:24px}
.section-head h2,.section-title{font-family:'Playfair Display',serif;font-size:26px;font-weight:600;letter-spacing:-.4px;margin-bottom:6px}
.page-head{margin-bottom:24px}
.page-head h1,.page-hero h1{font-family:'Playfair Display',serif;font-size:38px;font-weight:600;letter-spacing:-.6px;margin-bottom:6px}
.page-hero{max-width:1240px;margin:0 auto;padding:64px 24px 24px}
.page-hero p,.page-head p{color:var(--ink2);font-size:15px;max-width:560px}
.muted{color:var(--ink2);font-size:13px}
.eyebrow{font-size:11px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:var(--accent);margin-bottom:14px}

/* hero */
.hero{background:linear-gradient(180deg,var(--soft) 0%,#fff 100%);padding:88px 24px 64px;border-bottom:1px solid var(--line)}
.hero-inner{max-width:960px;margin:0 auto;text-align:center}
.hero h1{font-family:'Playfair Display',serif;font-size:56px;font-weight:600;letter-spacing:-1.2px;line-height:1.05;margin-bottom:14px}
.hero p{color:var(--ink2);font-size:16px;max-width:520px;margin:0 auto 32px}
@media(max-width:700px){.hero h1{font-size:38px}.hero{padding:56px 20px 40px}}

/* searchbar */
.searchbar{display:flex;gap:10px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px;box-shadow:var(--sh);align-items:stretch}
.searchbar .sb-field{flex:1;padding:8px 18px;border-right:1px solid var(--line);display:flex;flex-direction:column;justify-content:center;min-width:0}
.searchbar .sb-field:last-of-type{border-right:none}
.sb-field label{font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--ink2);margin-bottom:2px}
.sb-field select,.sb-field input{border:none;outline:none;font-size:14px;background:transparent;width:100%}
.sb-submit{margin:0;flex-shrink:0;align-self:center;padding:14px 26px}
@media(max-width:860px){.searchbar{flex-direction:column;border-radius:var(--r);padding:14px}.searchbar .sb-field{border-right:none;border-bottom:1px solid var(--line);padding:10px 4px}.sb-submit{width:100%;justify-content:center}}

/* cards & grid */
.card{background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:24px;box-shadow:var(--sh);transition:.25s}
.card:hover{box-shadow:var(--shh)}
.grid{display:grid;gap:20px}
.grid.cols-2{grid-template-columns:repeat(2,1fr)}
.grid.cols-3{grid-template-columns:repeat(3,1fr)}
.grid.cols-4{grid-template-columns:repeat(4,1fr)}
@media(max-width:960px){.grid.cols-3,.grid.cols-4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.grid.cols-2,.grid.cols-3,.grid.cols-4{grid-template-columns:1fr}}

/* location card */
.loc-card{display:block;padding:26px;border:1px solid var(--line);border-radius:var(--r);background:#fff;transition:.25s;box-shadow:var(--sh)}
.loc-card:hover{transform:translateY(-3px);box-shadow:var(--shh);border-color:#e0e0e0}
.loc-name{font-family:'Playfair Display',serif;font-size:24px;font-weight:600;margin-bottom:4px}
.loc-desc{color:var(--ink2);font-size:13px;margin-bottom:16px}
.loc-cta{font-size:13px;font-weight:600;color:var(--accent)}

/* property card */
.pcard{display:block;border:1px solid var(--line);border-radius:var(--r);overflow:hidden;background:#fff;box-shadow:var(--sh);transition:.25s}
.pcard:hover{transform:translateY(-3px);box-shadow:var(--shh)}
.pcard-img{aspect-ratio:4/3;background-size:cover;background-position:center;background-color:var(--soft)}
.pcard-placeholder{width:100%;height:100%;display:grid;place-items:center;color:var(--ink2);font-size:12px}
.pcard-body{padding:16px 18px 18px}
.pcard-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px}
.pcard-name{font-weight:600;font-size:15px}
.pcard-loc{font-size:12px;color:var(--ink2);white-space:nowrap}
.pcard-desc{font-size:13px;color:var(--ink2);margin-bottom:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pcard-foot{display:flex;justify-content:space-between;align-items:center}
.pcard-price{font-weight:600;font-size:15px}
.pcard-price span{font-weight:400;color:var(--ink2);font-size:12px}
.pcard-cta{font-size:12px;font-weight:600;color:var(--accent)}

/* filters */
.filters{display:flex;gap:10px;margin-bottom:24px;flex-wrap:wrap}
.filters select,.filters input{padding:10px 14px;border:1px solid var(--line);border-radius:999px;font-size:13px;background:#fff;outline:none;transition:.18s}
.filters select:focus,.filters input:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent2)}

/* property page */
.prop{padding-top:32px}
.prop-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin:14px 0 20px}
.prop-head h1{font-family:'Playfair Display',serif;font-size:34px;font-weight:600;letter-spacing:-.5px;margin-bottom:4px}
.prop-meta{color:var(--ink2);font-size:13px}
.gallery{margin-bottom:28px}
.gallery-main{aspect-ratio:16/9;border-radius:var(--r);background-size:cover;background-position:center;background-color:var(--soft);border:1px solid var(--line)}
.gallery-empty{width:100%;height:100%;display:grid;place-items:center;color:var(--ink2);font-size:13px}
.gallery-thumbs{display:flex;gap:8px;margin-top:10px;overflow-x:auto}
.thumb{width:84px;height:64px;border-radius:8px;background-size:cover;background-position:center;border:2px solid transparent;cursor:pointer;flex-shrink:0;transition:.15s}
.thumb.active{border-color:var(--accent)}
.prop-body{display:grid;grid-template-columns:1fr 360px;gap:32px;align-items:start}
@media(max-width:860px){.prop-body{grid-template-columns:1fr}}
.prop-desc{font-size:15px;line-height:1.7;color:#333;margin-bottom:24px}
.booking-card{border:1px solid var(--line);border-radius:var(--r);padding:22px;box-shadow:var(--sh);position:sticky;top:90px}
.price-line{font-family:'Playfair Display',serif;font-size:24px;font-weight:600;margin-bottom:16px}
.price-line span{font-family:Inter,sans-serif;font-weight:400;font-size:13px;color:var(--ink2)}
.avail{padding:10px 14px;border-radius:var(--rs);font-size:13px;font-weight:500;margin:10px 0}
.avail.yes{background:#e7f6ee;color:var(--ok)}
.avail.no{background:#fdecea;color:var(--err)}
.total{display:flex;justify-content:space-between;align-items:center;padding:14px 0;border-top:1px solid var(--line);margin-top:8px;font-size:14px}
.reviews{margin-top:24px}
.review{padding:14px 0;border-top:1px solid var(--line)}
.review-rating{color:var(--gold);font-size:13px;margin-bottom:4px}

/* forms */
.field{margin-bottom:14px}
.field label{display:block;font-size:11px;font-weight:700;color:var(--ink2);margin-bottom:6px;text-transform:uppercase;letter-spacing:.6px}
.input{width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:var(--rs);background:#fff;font-size:14px;transition:.18s}
.input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent2)}
textarea.input{resize:vertical;min-height:76px}
.row{display:flex;gap:12px;flex-wrap:wrap}
.row>*{flex:1;min-width:0}

/* auth */
.auth{min-height:70vh;display:grid;place-items:center;padding:48px 24px;background:var(--soft)}
.auth-card{width:100%;max-width:420px;padding:36px}
.auth-card h1{font-family:'Playfair Display',serif;font-size:28px;margin-bottom:6px}
.auth-card>p{margin-bottom:24px}

/* admin */
.admin-shell{display:grid;grid-template-columns:240px 1fr;min-height:100vh}
.admin-side{background:var(--soft);border-right:1px solid var(--line);padding:24px 16px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh}
.admin-side .nav-item{padding:10px 14px;border-radius:var(--rs);font-size:14px;font-weight:500;color:var(--ink2);transition:.18s}
.admin-side .nav-item:hover{background:#f2f1ef;color:var(--ink)}
.admin-side .nav-item.active{background:var(--accent2);color:var(--accent);font-weight:600}
.admin-side-foot{margin-top:auto;padding-top:16px;border-top:1px solid var(--line)}
.admin-main{padding:36px 40px;max-width:1240px;width:100%}
@media(max-width:900px){.admin-shell{grid-template-columns:1fr}.admin-side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;gap:6px}.admin-side-foot{width:100%;margin-top:12px}.admin-main{padding:24px 20px}}

/* stats */
.stat-label{font-size:11px;color:var(--ink2);text-transform:uppercase;letter-spacing:.8px;font-weight:600}
.stat-value{font-family:'Playfair Display',serif;font-size:30px;font-weight:600;margin-top:8px;letter-spacing:-.5px}

/* table */
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.7px;color:var(--ink2);padding:10px 12px;border-bottom:1px solid var(--line);font-weight:600}
td{padding:12px;border-bottom:1px solid var(--line);vertical-align:middle}
tr:last-child td{border-bottom:none}
tr:hover td{background:var(--soft)}

/* pills */
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:.3px;text-transform:capitalize;background:#f2f2f1;color:#555}
.pill.guest{background:#f2f2f1;color:#555}
.pill.host{background:#e8f1fb;color:#2c6cb0}
.pill.admin{background:#fff2dd;color:#b8791a}
.pill.super_admin{background:#f3e8ff;color:#7c3aed}
.pill.active,.pill.approved,.pill.paid{background:#e7f6ee;color:var(--ok)}
.pill.suspended,.pill.rejected,.pill.cancelled{background:#fdecea;color:var(--err)}
.pill.pending{background:#fff6e0;color:#c98a00}

/* misc */
.flex-between{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.empty{text-align:center;padding:56px 24px;color:var(--ink2);font-size:13px}
.empty .big{font-family:'Playfair Display',serif;font-size:22px;color:var(--ink);margin-bottom:6px}
.loading-page{min-height:100vh;display:grid;place-items:center;color:var(--ink2)}
.contact{text-align:center;padding:88px 24px}
.contact h1{font-family:'Playfair Display',serif;font-size:40px;margin-bottom:10px}
.contact-actions{display:flex;gap:10px;justify-content:center;margin-top:24px;flex-wrap:wrap}

/* toasts */
.toasts{position:fixed;top:20px;right:20px;z-index:1000;display:flex;flex-direction:column;gap:8px}
.toast{background:var(--ink);color:#fff;padding:12px 18px;border-radius:var(--rs);font-size:13px;box-shadow:var(--shh);animation:slidein .25s ease;max-width:340px;line-height:1.4}
.toast.ok{background:var(--ok)}
.toast.err{background:var(--err)}
@keyframes slidein{from{transform:translateX(20px);opacity:0}to{transform:none;opacity:1}}

/* footer */
.footer{border-top:1px solid var(--line);margin-top:40px;background:var(--soft)}
.footer-inner{max-width:1240px;margin:0 auto;padding:48px 24px 24px;display:flex;justify-content:space-between;gap:40px;flex-wrap:wrap}
.footer-cols{display:flex;gap:56px;flex-wrap:wrap}
.footer-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;margin-bottom:12px}
.footer-cols a{display:block;font-size:13px;color:var(--ink2);margin-bottom:8px;transition:.15s}
.footer-cols a:hover{color:var(--ink)}
.footer-base{max-width:1240px;margin:0 auto;padding:20px 24px;border-top:1px solid var(--line);font-size:12px;color:var(--ink2)}
EOF

echo "✅ styles written"
echo ""
echo "🎉 HavenBnbs frontend fully scaffolded."
