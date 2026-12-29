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
