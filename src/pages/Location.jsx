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
