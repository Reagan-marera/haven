import { Link } from "react-router-dom";
import { fileUrl } from "../api";

export default function PropertyCard({ apt }) {
  const cover = apt.photos?.[0]?.url ? fileUrl(apt.photos[0].url) : null;
  return (
    <Link to={"/apartments/" + apt.slug} className="pcard">
      <div className="pcard-img" style={{ backgroundImage: cover ? `url(${cover})` : "none" }}>
        {!cover && <div className="pcard-placeholder">No photo yet</div>}
      </div>
      <div className="pcard-body">
        <div className="pcard-top">
          <span className="pcard-name">{apt.name}</span>
          <span className="pcard-loc">{apt.location}</span>
        </div>
        <p className="pcard-desc">{apt.description || "Beautiful short stay."}</p>
        <div className="pcard-foot">
          <span className="pcard-price">KES {Number(apt.nightly_price).toLocaleString()}<span> / night</span></span>
          <span className="pcard-cta">View →</span>
        </div>
      </div>
    </Link>
  );
}
