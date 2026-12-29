import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import SearchBar from "../components/SearchBar.jsx";
import PropertyCard from "../components/PropertyCard.jsx";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    api("GET", "/api/apartments", null)
      .then((d) => setFeatured(d.apartments.slice(0, 6)))
      .catch(() => {});
    api("GET", "/api/locations", null)
      .then((d) => setLocations(d.locations))
      .catch(() => {});
  }, []);

  return (
    <div className="home">
      <section className="hero hero-compact">
        <div className="hero-inner">
          <div className="eyebrow">Accommodation • Short stays • Experiences</div>
          <h1 className="hero-title">Welcome to Tranquil Haven Studios</h1>
          <p className="hero-sub">
            Where privacy, homeliness and tranquillity are our top priority.
            Our studios are designed to be a peaceful and private escape from the
            stress of everyday life — so you can indulge in some much-needed relaxation.
          </p>
          <SearchBar variant="hero" />
        </div>
      </section>

      <section className="section section-tight">
        <div className="section-head">
          <h2>Explore by location</h2>
          <p className="muted">Pick a place and see what’s available.</p>
        </div>
        <div className="grid cols-3">
          {locations.map((l) => (
            <Link key={l.id} to={"/locations/" + l.slug} className="loc-card">
              <div className="loc-name">{l.name}</div>
              <div className="loc-desc">{l.description || "Stays in " + l.name}</div>
              <div className="loc-cta">Browse stays →</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section section-tight">
        <div className="section-head">
          <h2>Featured stays</h2>
          <p className="muted">A taste of what’s waiting.</p>
        </div>
        {featured.length === 0 ? (
          <div className="empty">No apartments yet — check back soon.</div>
        ) : (
          <div className="grid cols-3">
            {featured.map((apt) => (
              <PropertyCard key={apt.id} apt={apt} />
            ))}
          </div>
        )}
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <Link to="/explore" className="btn primary">See all stays</Link>
        </div>
      </section>
    </div>
  );
}
