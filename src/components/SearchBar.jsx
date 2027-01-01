import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function SearchBar({ variant = "hero" }) {
  const nav = useNavigate();
  const [locations, setLocations] = useState([]);
  const [location, setLocation] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("");

  useEffect(() => {
    api("GET", "/api/locations", null)
      .then((d) => setLocations(Array.isArray(d?.locations) ? d.locations : []))
      .catch(() => setLocations([]));
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (location) p.set("location", location);
    if (guests) p.set("guests", guests);
    if (checkIn) p.set("check_in", checkIn);
    if (checkOut) p.set("check_out", checkOut);
    nav("/explore" + (p.toString() ? "?" + p : ""));
  };

  return (
    <form className={"searchbar " + variant} onSubmit={submit}>
      <div className="sb-field">
        <label>Location</label>
        <select value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="">Anywhere</option>
          {(locations || []).map((l) => (
            <option key={l.id} value={l.slug}>{l.name}</option>
          ))}
        </select>
      </div>
      <div className="sb-field">
        <label>Check in</label>
        <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
      </div>
      <div className="sb-field">
        <label>Check out</label>
        <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </div>
      <div className="sb-field">
        <label>Guests</label>
        <input
          type="number" min="1" placeholder="Any"
          value={guests} onChange={(e) => setGuests(e.target.value)}
        />
      </div>
      <button className="btn accent sb-submit">Search</button>
    </form>
  );
}
