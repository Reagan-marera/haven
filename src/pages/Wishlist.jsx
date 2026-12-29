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
