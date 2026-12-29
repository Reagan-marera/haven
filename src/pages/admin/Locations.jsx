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
