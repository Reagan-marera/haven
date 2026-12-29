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
