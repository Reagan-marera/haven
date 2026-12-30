import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        {/* brand column */}
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-mark">H</span>
            <span className="brand-name">Haven<span>Bnbs</span></span>
          </Link>

          <div className="footer-tag">
            <span className="footer-eyebrow">Accommodation</span>
            <span className="footer-dot">•</span>
            <span className="footer-eyebrow">Short stays</span>
            <span className="footer-dot">•</span>
            <span className="footer-eyebrow">Experiences</span>
          </div>

          <p className="footer-blurb">
            Curated stays in Ngong, Nairobi &amp; Ongata Rongai — book a place
            that feels like home.
          </p>

          <a
            href="https://wa.me/254708183593"
            target="_blank"
            rel="noreferrer"
            className="footer-wa"
          >
            <span className="footer-wa-dot" />
            Chat with us on WhatsApp
          </a>
        </div>

        {/* link columns */}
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
            <Link to="/register">Join HavenBnbs</Link>
          </div>

          <div>
            <div className="footer-title">Reach us</div>
            <a href="mailto:marierareagan@gmail.com" className="footer-contact">
              <span className="fc-icon">✉</span> marierareagan@gmail.com
            </a>
            <a href="tel:+254708183593" className="footer-contact">
              <span className="fc-icon">☎</span> 0708 183 593
            </a>
            <a
              href="https://wa.me/254708183593"
              target="_blank"
              rel="noreferrer"
              className="footer-contact footer-contact-wa"
            >
              <span className="fc-icon">💬</span> WhatsApp us
            </a>
          </div>
        </div>
      </div>

      <div className="footer-base">
        <span>© {new Date().getFullYear()} HavenBnbs. All rights reserved.</span>
        <span className="footer-motto">Stay somewhere you’ll remember.</span>
      </div>
    </footer>
  );
}
