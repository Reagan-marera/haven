import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { api } from "../api";

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!token) return;
    const load = () => {
      api("GET", "/api/notifications", token)
        .then((d) => { setNotifs(d.notifications); setUnread(d.unread); })
        .catch(() => {});
    };
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [token]);

  const markRead = async (n) => {
    if (!n.read) {
      try { await api("PATCH", "/api/notifications/" + n.id + "/read", token); } catch {}
    }
    setOpen(false);
    if (n.link) navigate(n.link);
  };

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
              <div className="notif-wrap">
                <button className="btn ghost sm" onClick={() => setOpen(!open)}>
                  🔔 {unread > 0 && <span className="notif-badge">{unread}</span>}
                </button>
                {open && (
                  <div className="notif-drop">
                    {notifs.length === 0 ? (
                      <div className="notif-empty">No notifications</div>
                    ) : notifs.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className={"notif-item" + (n.read ? "" : " unread")}
                        onClick={() => markRead(n)}
                      >
                        <div className="notif-title">{n.title}</div>
                        {n.body && <div className="notif-body">{n.body}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link to="/account" className="btn ghost sm">My bookings</Link>
              <Link to="/wishlist" className="btn ghost sm">Wishlist</Link>
              {user && ["admin", "super_admin"].includes(user.role) && (
                <Link to="/admin" className="btn ghost sm">Admin</Link>
              )}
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