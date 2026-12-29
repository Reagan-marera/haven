import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="brand">
            <span className="brand-mark">H</span>
            <span className="brand-name">Haven<span>Bnbs</span></span>
          </div>
          <p className="footer-tagline">
            Accommodation • Short stays • Experiences.
          </p>
          <p className="footer-sub">
            Curated stays in Ngong, Zambia &amp; Ongata Rongai — book a place that feels like home.
          </p>
        </div>

        <div className="footer-cols">
          <div>
            <div className="footer-title">Explore</div>
            <Link to="/explore" className="footer-link">All stays</Link>
            <Link to="/contact" className="footer-link">Get in touch</Link>
            <a
              href="https://wa.me/254708183593?text=Hi%20HavenBnbs%2C%20I%27d%20like%20to%20ask%20about%20a%20stay."
              target="_blank"
              rel="noreferrer"
              className="footer-link"
            >
              WhatsApp
            </a>
          </div>

          <div>
            <div className="footer-title">Account</div>
            <Link to="/account" className="footer-link">My bookings</Link>
            <Link to="/wishlist" className="footer-link">Wishlist</Link>
            <Link to="/login" className="footer-link">Sign in</Link>
            <Link to="/register" className="footer-link">Join HavenBnbs</Link>
          </div>

          <div>
            <div className="footer-title">Reach us</div>
            <a href="mailto:marierareagan@gmail.com" className="footer-link footer-contact">
              <span className="fc-icon">✉</span> marierareagan@gmail.com
            </a>
            <a href="tel:+254708183593" className="footer-link footer-contact">
              <span className="fc-icon">☎</span> 0708 183 593
            </a>
            <a
              href="https://wa.me/254708183593"
              target="_blank"
              rel="noreferrer"
              className="footer-link footer-contact"
            >
              <span className="fc-icon">💬</span> WhatsApp us
            </a>
          </div>
        </div>
      </div>

      <div className="footer-base">
        <span className="footer-copy">
          © {new Date().getFullYear()} <b>HavenBnbs</b>. All rights reserved.
        </span>
        <span className="footer-credit">
          Code engineered &amp; maintained by <b>Reagan</b> ·{" "}
          <a href="mailto:marierareagan@gmail.com">marierareagan@gmail.com</a> ·{" "}
          <a href="tel:+254708183593">0708 183 593</a>
        </span>
      </div>
    </footer>
  );
}
