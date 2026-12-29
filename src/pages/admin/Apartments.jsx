import { useEffect, useRef, useState } from "react";
import { api, fileUrl } from "../../api";
import { useAuth } from "../../auth.jsx";
import { useToast } from "../../components/Toast.jsx";

export default function AdminApartments() {
  const { token } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "", slug: "", location_id: "", nightly_price: "",
    description: "", guests: 2, bedrooms: 1, bathrooms: 1,
  });

  const load = () => {
    api("GET", "/api/apartments", null).then((d) => setItems(d.apartments)).catch(() => {});
    api("GET", "/api/locations", null).then((d) => setLocations(d.locations)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const autoSlug = (name) => setForm({
    ...form, name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  });

  const reset = () => setForm({
    name: "", slug: "", location_id: "", nightly_price: "",
    description: "", guests: 2, bedrooms: 1, bathrooms: 1,
  });

  const create = async (e) => {
    e.preventDefault();
    try {
      await api("POST", "/api/apartments", token, {
        ...form,
        location_id: Number(form.location_id),
        nightly_price: Number(form.nightly_price),
        guests: Number(form.guests),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
      });
      toast("Apartment created");
      reset();
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const startEdit = (apt) => {
    setEditing(apt.id);
    setForm({
      name: apt.name,
      slug: apt.slug,
      location_id: String(apt.location_id),
      nightly_price: String(apt.nightly_price),
      description: apt.description || "",
      guests: apt.guests,
      bedrooms: apt.bedrooms,
      bathrooms: apt.bathrooms,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api("PATCH", "/api/apartments/" + editing, token, {
        name: form.name,
        slug: form.slug,
        location_id: Number(form.location_id),
        nightly_price: Number(form.nightly_price),
        description: form.description,
        guests: Number(form.guests),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
      });
      toast("Apartment updated");
      setEditing(null);
      reset();
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const upload = async (apt, file) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch(
        (import.meta.env.VITE_API_URL || "") + "/api/apartments/" + apt.id + "/photos",
        { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      toast("Photo uploaded");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const removePhoto = async (photo) => {
    if (!confirm("Delete this photo?")) return;
    try {
      await api("DELETE", "/api/apartments/photos/" + photo.id, token);
      toast("Photo deleted");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const del = async (apt) => {
    if (!confirm("Delete " + apt.name + "?")) return;
    try {
      await api("DELETE", "/api/apartments/" + apt.id, token);
      toast("Deleted");
      load();
    } catch (e) { toast(e.message, "err"); }
  };

  const locName = (id) => (locations.find((l) => l.id === id) || {}).name || "—";

  return (
    <>
      <div className="page-head">
        <h1>Apartments</h1>
        <p>Photos, prices and availability.</p>
      </div>

      <form className="card" style={{ marginBottom: 18 }} onSubmit={editing ? saveEdit : create}>
        <div className="section-title">{editing ? "Edit apartment" : "Add an apartment"}</div>
        <div className="row">
          <div className="field">
            <label>Name</label>
            <input className="input" value={form.name} onChange={(e) => autoSlug(e.target.value)} required />
          </div>
          <div className="field">
            <label>Slug</label>
            <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
          </div>
        </div>
        <div className="row">
          <div className="field">
            <label>Location</label>
            <select className="input" value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })} required>
              <option value="">Select…</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Nightly price (KES)</label>
            <input className="input" type="number" value={form.nightly_price} onChange={(e) => setForm({ ...form, nightly_price: e.target.value })} required />
          </div>
        </div>
        <div className="row">
          <div className="field"><label>Guests</label><input className="input" type="number" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} /></div>
          <div className="field"><label>Bedrooms</label><input className="input" type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} /></div>
          <div className="field"><label>Bathrooms</label><input className="input" type="number" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} /></div>
        </div>
        <div className="field"><label>Description</label><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div className="row" style={{ justifyContent: "flex-start" }}>
          <button className="btn accent" style={{ flex: "0 0 auto" }}>{editing ? "Save changes" : "Add apartment"}</button>
          {editing && (
            <button type="button" className="btn ghost" style={{ flex: "0 0 auto" }} onClick={() => { setEditing(null); reset(); }}>Cancel</button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="section-title">All apartments</div>
        {items.length === 0 ? (
          <div className="empty">No apartments yet — add one above.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Photos</th>
                <th>Name</th>
                <th>Location</th>
                <th>Price</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((apt) => (
                <ApartmentRow
                  key={apt.id}
                  apt={apt}
                  locName={locName(apt.location_id)}
                  onUpload={upload}
                  onRemovePhoto={removePhoto}
                  onEdit={startEdit}
                  onDelete={del}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function ApartmentRow({ apt, locName, onUpload, onRemovePhoto, onEdit, onDelete }) {
  const fileRef = useRef(null);
  const photos = apt.photos || [];

  return (
    <tr>
      <td>
        <div className="photo-strip">
          {photos.length === 0 && <span className="muted">No photos</span>}
          {photos.map((p) => (
            <div key={p.id} className="photo-thumb" title="Click × to remove">
              <img src={fileUrl(p.url)} alt="" />
              <button type="button" className="photo-x" onClick={() => onRemovePhoto(p)} aria-label="Remove photo">×</button>
            </div>
          ))}
        </div>
      </td>
      <td><b>{apt.name}</b><div className="muted">/{apt.slug}</div></td>
      <td className="muted">{locName}</td>
      <td>KES {Number(apt.nightly_price).toLocaleString()}</td>
      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files[0];
            if (f) onUpload(apt, f);
            e.target.value = "";
          }}
        />
        <button type="button" className="btn sm" style={{ marginRight: 6 }} onClick={() => fileRef.current?.click()}>
          📷 Upload photo
        </button>
        <button type="button" className="btn sm" style={{ marginRight: 6 }} onClick={() => onEdit(apt)}>Edit</button>
        <button type="button" className="btn danger sm" onClick={() => onDelete(apt)}>Delete</button>
      </td>
    </tr>
  );
}
