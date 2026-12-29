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
