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
