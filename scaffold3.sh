#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
mkdir -p src/pages/admin

# ============ App.jsx ============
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

# ============ AdminLayout.jsx ============
cat > src/pages/admin/AdminLayout.jsx <<'EOF'
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth.jsx";
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const signOut = () => { logout(); nav("/"); };
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link to="/" className="brand" style={{ marginBottom: 22 }}>
          <span className="brand-mark">H</span>
          <span className="brand-name">Haven<span>Bnbs</span></span>
        </Link>
        <NavLink to="/admin" end className="nav-item">Dashboard</NavLink>
        <NavLink to="/admin/users" className="nav-item">Users</NavLink>
        <NavLink to="/admin/locations" className="nav-item">Locations</NavLink>
        <NavLink to="/admin/apartments" className="nav-item">Apartments</NavLink>
        <NavLink to="/admin/bookings" className="nav-item">Bookings</NavLink>
        <div className="admin-side-foot">
          <div className="muted" style={{ marginBottom: 8 }}>{user?.name}</div>
          <div className={"pill " + user?.role}>{user?.role?.replace("_", " ")}</div>
          <button className="btn ghost sm" onClick={signOut} style={{ marginTop: 12 }}>Sign out</button>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
EOF

# ============ Admin Dashboard ============
cat > src/pages/admin/Dashboard.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
export default function AdminDashboard() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState(null);
  useEffect(() => { api("GET", "/api/admin/stats", token).then(setStats).catch(() => {}); }, [token]);
  if (!stats) return <div className="empty">Loading stats…</div>;
  return (
    <>
      <div className="page-head"><h1>Dashboard</h1><p>Signed in as <b>{user?.name}</b></p></div>
      <div className="grid cols-4">
        <div className="card"><div className="stat-label">Users</div><div className="stat-value">{stats.users}</div></div>
        <div className="card"><div className="stat-label">Apartments</div><div className="stat-value">{stats.apartments}</div></div>
        <div className="card"><div className="stat-label">Bookings</div><div className="stat-value">{stats.bookings}</div></div>
        <div className="card"><div className="stat-label">Revenue</div><div className="stat-value">KES {Number(stats.revenue || 0).toLocaleString()}</div></div>
      </div>
      {user?.role === "super_admin" && (
        <div className="grid cols-3" style={{ marginTop: 18 }}>
          <div className="card"><div className="stat-label">Admins</div><div className="stat-value">{stats.admins}</div></div>
          <div className="card"><div className="stat-label">Super admins</div><div className="stat-value">{stats.super_admins}</div></div>
          <div className="card"><div className="stat-label">Suspended</div><div className="stat-value">{stats.suspended_users}</div></div>
        </div>
      )}
    </>
  );
}
EOF

# ============ Admin Users ============
cat > src/pages/admin/Users.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";
export default function AdminUsers() {
  const { token, user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    api("GET", "/api/admin/users", token).then((d) => setUsers(d.users)).catch((e) => toast(e.message, "err")).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);
  const changeRole = async (u, role) => {
    try { await api("PATCH", "/api/admin/users/" + u.id + "/role", token, { role }); toast(u.name + " → " + role); load(); } catch (e) { toast(e.message, "err"); }
  };
  const suspend = async (u) => {
    const reason = prompt("Reason for suspension?", "Policy violation");
    if (reason === null) return;
    try { await api("PATCH", "/api/admin/users/" + u.id + "/suspend", token, { reason }); toast(u.name + " suspended"); load(); } catch (e) { toast(e.message, "err"); }
  };
  const unsuspend = async (u) => {
    try { await api("PATCH", "/api/admin/users/" + u.id + "/unsuspend", token); toast(u.name + " reactivated"); load(); } catch (e) { toast(e.message, "err"); }
  };
  const canManage = (u) => me.role === "super_admin" ? u.id !== me.id : ["guest", "host"].includes(u.role);
  return (
    <>
      <div className="page-head"><h1>Users</h1><p>{me.role === "super_admin" ? "Everyone — guests, hosts, admins." : "Guests and hosts only."}</p></div>
      <div className="card">
        {loading ? <div className="empty">Loading…</div> : (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b></td>
                  <td className="muted">{u.email}</td>
                  <td>
                    {me.role === "super_admin" && canManage(u) ? (
                      <select className="input" style={{ padding: "5px 8px", fontSize: 12 }} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                        <option value="guest">guest</option><option value="host">host</option><option value="admin">admin</option><option value="super_admin">super_admin</option>
                      </select>
                    ) : <span className={"pill " + u.role}>{u.role.replace("_", " ")}</span>}
                  </td>
                  <td><span className={"pill " + u.status}>{u.status}</span></td>
                  <td style={{ textAlign: "right" }}>
                    {canManage(u) && (u.status === "active"
                      ? <button className="btn danger sm" onClick={() => suspend(u)}>Suspend</button>
                      : <button className="btn sm" onClick={() => unsuspend(u)}>Reactivate</button>)}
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
EOF

# ============ Admin Locations ============
cat > src/pages/admin/Locations.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";
export default function AdminLocations() {
  const { token } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", slug: "", description: "" });
  const load = () => api("GET", "/api/locations", null).then((d) => setItems(d.locations)).catch(() => {});
  useEffect(() => { load(); }, []);
  const create = async (e) => {
    e.preventDefault();
    try { await api("POST", "/api/locations", token, form); toast("Location added"); setForm({ name: "", slug: "", description: "" }); load(); } catch (e) { toast(e.message, "err"); }
  };
  const autoSlug = (name) => setForm({ ...form, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") });
  return (
    <>
      <div className="page-head"><h1>Locations</h1><p>Ngong · Zambia · Ongata Rongai and more.</p></div>
      <div className="grid cols-2">
        <form className="card" onSubmit={create}>
          <div className="section-title">Add a location</div>
          <div className="field"><label>Name</label><input className="input" value={form.name} onChange={(e) => autoSlug(e.target.value)} required /></div>
          <div className="field"><label>Slug</label><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required /></div>
          <div className="field"><label>Description</label><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <button className="btn accent">Add location</button>
        </form>
        <div className="card">
          <div className="section-title">All locations</div>
          <table>
            <thead><tr><th>Name</th><th>Slug</th></tr></thead>
            <tbody>{items.map((l) => <tr key={l.id}><td><b>{l.name}</b></td><td className="muted">/{l.slug}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  );
}
EOF

# ============ Admin Apartments ============
cat > src/pages/admin/Apartments.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";
export default function AdminApartments() {
  const { token } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ name: "", slug: "", location_id: "", nightly_price: "", description: "", guests: 2, bedrooms: 1, bathrooms: 1 });
  const load = () => {
    api("GET", "/api/apartments", null).then((d) => setItems(d.apartments)).catch(() => {});
    api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  const autoSlug = (name) => setForm({ ...form, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") });
  const create = async (e) => {
    e.preventDefault();
    try {
      await api("POST", "/api/apartments", token, { ...form, location_id: Number(form.location_id), nightly_price: Number(form.nightly_price), guests: Number(form.guests), bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms) });
      toast("Apartment created");
      setForm({ name: "", slug: "", location_id: "", nightly_price: "", description: "", guests: 2, bedrooms: 1, bathrooms: 1 });
      load();
    } catch (e) { toast(e.message, "err"); }
  };
  const upload = async (apt, file) => {
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch((import.meta.env.VITE_API_URL || "") + "/api/apartments/" + apt.id + "/photos", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      toast("Photo uploaded"); load();
    } catch (e) { toast(e.message, "err"); }
  };
  const del = async (apt) => {
    if (!confirm("Delete " + apt.name + "?")) return;
    try { await api("DELETE", "/api/apartments/" + apt.id, token); toast("Deleted"); load(); } catch (e) { toast(e.message, "err"); }
  };
  const locName = (id) => (locations.find((l) => l.id === id) || {}).name || "—";
  return (
    <>
      <div className="page-head"><h1>Apartments</h1><p>Photos, prices and availability.</p></div>
      <form className="card" style={{ marginBottom: 18 }} onSubmit={create}>
        <div className="section-title">Add an apartment</div>
        <div className="row">
          <div className="field"><label>Name</label><input className="input" value={form.name} onChange={(e) => autoSlug(e.target.value)} required /></div>
          <div className="field"><label>Slug</label><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required /></div>
        </div>
        <div className="row">
          <div className="field"><label>Location</label>
            <select className="input" value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })} required>
              <option value="">Select…</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div className="field"><label>Nightly price (KES)</label><input className="input" type="number" value={form.nightly_price} onChange={(e) => setForm({ ...form, nightly_price: e.target.value })} required /></div>
        </div>
        <div className="row">
          <div className="field"><label>Guests</label><input className="input" type="number" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} /></div>
          <div className="field"><label>Bedrooms</label><input className="input" type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} /></div>
          <div className="field"><label>Bathrooms</label><input className="input" type="number" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} /></div>
        </div>
        <div className="field"><label>Description</label><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <button className="btn accent">Add apartment</button>
      </form>
      <div className="card">
        <div className="section-title">All apartments</div>
        <table>
          <thead><tr><th>Name</th><th>Location</th><th>Price</th><th>Photos</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
          <tbody>
            {items.map((apt) => (
              <tr key={apt.id}>
                <td><b>{apt.name}</b></td>
                <td className="muted">{locName(apt.location_id)}</td>
                <td>KES {Number(apt.nightly_price).toLocaleString()}</td>
                <td>{(apt.photos || []).length}</td>
                <td style={{ textAlign: "right" }}>
                  <label className="btn sm" style={{ marginRight: 8 }}>Upload<input type="file" style={{ display: "none" }} onChange={(e) => e.target.files[0] && upload(apt, e.target.files[0])} /></label>
                  <button className="btn danger sm" onClick={() => del(apt)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
EOF

# ============ Admin Bookings ============
cat > src/pages/admin/Bookings.jsx <<'EOF'
import { useEffect, useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";
export default function AdminBookings() {
  const { token } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const load = () => api("GET", "/api/admin/bookings", token).then((d) => setBookings(d.bookings)).catch(() => {});
  useEffect(() => { load(); }, []);
  const setStatus = async (b, status) => {
    try { await api("PATCH", "/api/admin/bookings/" + b.id + "/status", token, { status }); toast("Marked " + status); load(); } catch (e) { toast(e.message, "err"); }
  };
  return (
    <>
      <div className="page-head"><h1>Bookings</h1><p>Approve, reject or mark paid.</p></div>
      <div className="card">
        <table>
          <thead><tr><th>#</th><th>Apartment</th><th>Dates</th><th>Total</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>#{b.id}</td>
                <td>#{b.apartment_id}</td>
                <td className="muted">{b.check_in} → {b.check_out}</td>
                <td>KES {Number(b.total_amount).toLocaleString()}</td>
                <td><span className={"pill " + b.status}>{b.status}</span></td>
                <td style={{ textAlign: "right" }}>
                  {b.status === "pending" && (<><button className="btn sm" onClick={() => setStatus(b, "approved")}>Approve</button> <button className="btn danger sm" onClick={() => setStatus(b, "rejected")}>Reject</button></>)}
                  {b.status === "approved" && <button className="btn accent sm" onClick={() => setStatus(b, "paid")}>Mark paid</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
EOF

echo "✅ App.jsx + admin pages written"
