import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="brand">
            <span className="brand-mark">H</span>
            <span className="brand-name">Haven<span>Bnbs</span></span>
          </div>
          <p className="muted" style={{ marginTop: 12, maxWidth: 320 }}>
            Accommodation • Short stays • Experiences.
          </p>
        </div>
        <div className="footer-cols">
          <div>
            <div className="footer-title">Explore</div>
            <Link to="/explore">All stays</Link>
            <Link to="/locations/ngong">Ngong</Link>
            <Link to="/locations/zambia">Zambia</Link>
            <Link to="/locations/ongata-rongai">Ongata Rongai</Link>
          </div>
          <div>
            <div className="footer-title">Account</div>
            <Link to="/account">My bookings</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Join</Link>
          </div>
          <div>
            <div className="footer-title">Contact</div>
            <Link to="/contact">Get in touch</Link>
          </div>
        </div>
      </div>
      <div className="footer-base">© {new Date().getFullYear()} HavenBnbs. All rights reserved.</div>
    </footer>
  );
}
